import { createHash } from "node:crypto";
import { connection, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import { findProfileById, isUuid } from "@/lib/profiles";

const DAILY_API_BASE = "https://api.daily.co/v1";
const ROOM_TTL_SECONDS = 60 * 60; // 1 hour

const createRoomSchema = z.object({
  partner_id: z.string().trim().min(1),
});

function getDailyApiKey(): string | null {
  const key = process.env.DAILY_API_KEY?.trim();
  return key || null;
}

function buildDeterministicRoomName(userA: string, userB: string): string {
  const pairKey = [userA, userB].sort().join("--");
  const digest = createHash("sha256").update(pairKey).digest("hex").slice(0, 16);
  return `dash-${digest}`;
}

type DailyRoomResponse = {
  name: string;
  url: string;
};

async function ensureDailyRoom(apiKey: string, roomName: string): Promise<DailyRoomResponse> {
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };

  // Reuse an active deterministic room if the partner already opened it.
  const existingRes = await fetch(`${DAILY_API_BASE}/rooms/${encodeURIComponent(roomName)}`, {
    method: "GET",
    headers,
    cache: "no-store",
  });

  if (existingRes.ok) {
    const existing = (await existingRes.json()) as Partial<DailyRoomResponse> & {
      config?: { exp?: number };
    };
    const isExpired =
      typeof existing.config?.exp === "number" && existing.config.exp < Math.floor(Date.now() / 1000) + 60;
    if (!isExpired && existing.name && existing.url) {
      return { name: existing.name, url: existing.url };
    }
    if (isExpired) {
      await fetch(`${DAILY_API_BASE}/rooms/${encodeURIComponent(roomName)}`, {
        method: "DELETE",
        headers,
      }).catch(() => undefined);
    }
  }

  const exp = Math.floor(Date.now() / 1000) + ROOM_TTL_SECONDS;
  const createRes = await fetch(`${DAILY_API_BASE}/rooms`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      name: roomName,
      privacy: "private",
      properties: {
        exp,
        eject_at_room_exp: true,
        max_participants: 2,
        enable_chat: false,
        enable_screenshare: false,
        start_video_off: true,
        start_audio_off: false,
      },
    }),
    cache: "no-store",
  });

  if (!createRes.ok) {
    const detail = await createRes.text().catch(() => "");
    // Handle simultaneous join race: if the other phone just created the room, fetch and reuse it.
    if (createRes.status === 400 && detail.toLowerCase().includes("already exists")) {
      const retryRes = await fetch(`${DAILY_API_BASE}/rooms/${encodeURIComponent(roomName)}`, {
        method: "GET",
        headers,
        cache: "no-store",
      });
      if (retryRes.ok) {
        const retryRoom = (await retryRes.json()) as Partial<DailyRoomResponse>;
        if (retryRoom.name && retryRoom.url) {
          return { name: retryRoom.name, url: retryRoom.url };
        }
      }
    }
    throw new Error(`Daily room creation failed (${createRes.status}): ${detail}`);
  }

  const created = (await createRes.json()) as DailyRoomResponse;
  return { name: created.name, url: created.url };
}

async function createMeetingToken(params: {
  apiKey: string;
  roomName: string;
  userId: string;
  userName: string;
}): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ROOM_TTL_SECONDS;
  const res = await fetch(`${DAILY_API_BASE}/meeting-tokens`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      properties: {
        room_name: params.roomName,
        user_id: params.userId,
        user_name: params.userName,
        exp,
        start_video_off: true,
        start_audio_off: false,
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Daily token creation failed (${res.status}): ${detail}`);
  }

  const data = (await res.json()) as { token?: string };
  if (!data.token) {
    throw new Error("Daily token response did not include a token.");
  }
  return data.token;
}

export async function GET() {
  await connection();
  return NextResponse.json(
    { configured: getDailyApiKey() !== null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Log in first to join a date room." }, { status: 401 });
  }

  const apiKey = getDailyApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "Daily.co is not configured yet. Add DAILY_API_KEY in .env.local / Vercel.",
        code: "not_configured",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createRoomSchema.safeParse(body);
  if (!parsed.success || !isUuid(parsed.data.partner_id)) {
    return NextResponse.json({ error: "Provide a valid partner_id UUID." }, { status: 400 });
  }

  const partnerId = parsed.data.partner_id;
  if (partnerId === userId) {
    return NextResponse.json({ error: "Pick someone else to start a voice date." }, { status: 400 });
  }

  try {
    const [selfRow, partnerRow] = await Promise.all([
      findProfileById(userId),
      findProfileById(partnerId),
    ]);

    if (!selfRow) {
      return NextResponse.json({ error: "Your profile was not found." }, { status: 404 });
    }
    if (!partnerRow) {
      return NextResponse.json({ error: "That match profile was not found." }, { status: 404 });
    }

    const roomName = buildDeterministicRoomName(selfRow.id, partnerRow.id);
    const room = await ensureDailyRoom(apiKey, roomName);
    const selfName = selfRow.content.name?.trim() || "Dash! dater";
    const token = await createMeetingToken({
      apiKey,
      roomName: room.name,
      userId: selfRow.id,
      userName: selfName,
    });

    const p = partnerRow.content ?? {};
    // Safe public projection — never leak partner's phone_number or pin_hash.
    return NextResponse.json(
      {
        room_url: room.url,
        room_name: room.name,
        token,
        self_name: selfName,
        partner: {
          user_id: partnerRow.id,
          name: p.name?.trim() || "Your match",
          age: p.age ?? null,
          city: p.city ?? null,
          identity: p.identity ?? null,
          intent: p.intent ?? null,
          interests: Array.isArray(p.interests) ? p.interests : [],
          summary: p.summary ?? null,
          hinge_answers: Array.isArray(p.hinge_answers) ? p.hinge_answers : [],
        },
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[date-room] Failed:", error);
    const message = error instanceof Error ? error.message : "Could not prepare the date room.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
