import { findCompatibleMatches } from "@/lib/matching";
import { findProfileById, type ActiveMatch, type ProfileRow } from "@/lib/profiles";
import { createAdminClient } from "@/lib/supabase/admin";

const WAITING_TTL_MS = 5 * 60 * 1000; // 5 minutes
const ACTIVE_MATCH_TTL_MS = 10 * 60 * 1000; // 10 minutes

function isFreshTimestamp(iso: string | null | undefined, ttlMs: number): boolean {
  if (!iso) return false;
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return false;
  return Date.now() - ts <= ttlMs;
}

export type HandshakeResult =
  | {
      matched: true;
      match: ActiveMatch;
      intro_line: string;
    }
  | {
      matched: false;
      waiting: true;
      message: string;
    };

export async function getMatchStatus(userId: string): Promise<
  | { status: "matched"; match: ActiveMatch }
  | { status: "waiting"; waiting_at: string }
  | { status: "idle" }
> {
  const row = await findProfileById(userId);
  if (!row) return { status: "idle" };

  const active = row.content?.active_match;
  if (active && active.partner_id && isFreshTimestamp(active.matched_at, ACTIVE_MATCH_TTL_MS)) {
    return { status: "matched", match: active };
  }

  const waitingAt = row.content?.waiting_at;
  if (waitingAt && isFreshTimestamp(waitingAt, WAITING_TTL_MS)) {
    return { status: "waiting", waiting_at: waitingAt };
  }

  return { status: "idle" };
}

export async function clearMatchState(userId: string): Promise<void> {
  const row = await findProfileById(userId);
  if (!row) return;
  const supabase = createAdminClient();
  const nextContent = {
    ...(row.content ?? {}),
    waiting_at: null,
    active_match: null,
    updated_at: new Date().toISOString(),
  };
  await supabase.from("profiles").update({ content: nextContent }).eq("id", userId);
}

export async function setWaitingAndTryMatch(userRow: ProfileRow): Promise<HandshakeResult> {
  const supabase = createAdminClient();
  const nowIso = new Date().toISOString();

  // If the other phone just completed a handshake for us, return that match immediately.
  const freshRow = (await findProfileById(userRow.id)) ?? userRow;
  const existingMatch = freshRow.content?.active_match;
  if (existingMatch && existingMatch.partner_id && isFreshTimestamp(existingMatch.matched_at, ACTIVE_MATCH_TTL_MS)) {
    const partnerName = existingMatch.partner_name || "your match";
    return {
      matched: true,
      match: existingMatch,
      intro_line: `Great news! I just found ${partnerName} online right now — connecting you two in a second!`,
    };
  }

  // Mark caller as online & waiting before scanning compatible candidates.
  const selfName = freshRow.content?.name?.trim() || "your match";
  await supabase
    .from("profiles")
    .update({
      content: {
        ...(freshRow.content ?? {}),
        waiting_at: nowIso,
        active_match: null,
        updated_at: nowIso,
      },
    })
    .eq("id", freshRow.id);

  // Pull compatible matches (allow any city during handshake so online pairs always connect cleanly;
  // same-city candidates still score higher in matching.ts).
  const candidateResult = await findCompatibleMatches(freshRow, {
    sameCityOnly: false,
    maxAgeGap: 20,
    limit: 20,
  });

  if (candidateResult.matches.length === 0) {
    return {
      matched: false,
      waiting: true,
      message: "You're online and first in line — waiting for a compatible match to finish their call.",
    };
  }

  // Check which compatible candidates are actively waiting right now (in ranked order!).
  const candidateIds = candidateResult.matches.map((m) => m.user_id);
  const { data: liveRows, error } = await supabase
    .from("profiles")
    .select("id, created_at, phone_number, content")
    .in("id", candidateIds);

  if (error) {
    throw new Error(error.message);
  }

  const byId = new Map<string, ProfileRow>();
  for (const r of (liveRows ?? []) as ProfileRow[]) {
    byId.set(r.id, r);
  }

  let chosenRow: ProfileRow | null = null;
  for (const ranked of candidateResult.matches) {
    const candidateRow = byId.get(ranked.user_id);
    if (!candidateRow) continue;
    const cWaiting = candidateRow.content?.waiting_at;
    const cActive = candidateRow.content?.active_match;
    const isWaiting = isFreshTimestamp(cWaiting, WAITING_TTL_MS);
    const alreadyPaired = Boolean(cActive && isFreshTimestamp(cActive.matched_at, ACTIVE_MATCH_TTL_MS));
    if (isWaiting && !alreadyPaired) {
      chosenRow = candidateRow;
      break;
    }
  }

  if (!chosenRow) {
    return {
      matched: false,
      waiting: true,
      message: "You're online and waiting — Mira will connect you the second a compatible match finishes their call.",
    };
  }

  const partnerName = chosenRow.content?.name?.trim() || "your match";
  const matchForSelf: ActiveMatch = {
    partner_id: chosenRow.id,
    partner_name: partnerName,
    partner_age: chosenRow.content?.age ?? null,
    partner_city: chosenRow.content?.city ?? null,
    partner_summary: chosenRow.content?.summary ?? null,
    matched_at: nowIso,
  };

  const matchForPartner: ActiveMatch = {
    partner_id: freshRow.id,
    partner_name: selfName,
    partner_age: freshRow.content?.age ?? null,
    partner_city: freshRow.content?.city ?? null,
    partner_summary: freshRow.content?.summary ?? null,
    matched_at: nowIso,
  };

  // Write symmetric handshake atomically on both profiles and clear waiting_at.
  await Promise.all([
    supabase
      .from("profiles")
      .update({
        content: {
          ...(freshRow.content ?? {}),
          waiting_at: null,
          active_match: matchForSelf,
          updated_at: nowIso,
        },
      })
      .eq("id", freshRow.id),
    supabase
      .from("profiles")
      .update({
        content: {
          ...(chosenRow.content ?? {}),
          waiting_at: null,
          active_match: matchForPartner,
          updated_at: nowIso,
        },
      })
      .eq("id", chosenRow.id),
  ]);

  return {
    matched: true,
    match: matchForSelf,
    intro_line: `Amazing news! I just found ${partnerName} online right now — I'm introducing you both and connecting your call in just a second!`,
  };
}
