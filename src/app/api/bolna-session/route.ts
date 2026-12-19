import { connection } from "next/server";
import { z } from "zod";

const BOLNA_SESSION_ENDPOINT = "https://api.bolna.ai/web-call/freeswitch-session";

const requestBodySchema = z
  .object({
    user_data: z.record(z.string(), z.unknown()).optional(),
  })
  .optional();

function getBolnaConfig() {
  const apiKey = process.env.BOLNA_API_KEY?.trim();
  const agentId = process.env.BOLNA_AGENT_ID?.trim();
  if (!apiKey || !agentId) return null;
  return { apiKey, agentId };
}

export async function GET() {
  await connection();
  return Response.json(
    { configured: getBolnaConfig() !== null },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  const config = getBolnaConfig();
  if (!config) {
    return Response.json(
      {
        error: "Bolna webcall is not configured. Set BOLNA_API_KEY and BOLNA_AGENT_ID on the server.",
        code: "not_configured",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let userData: Record<string, unknown> | undefined;
  const rawBody = await request.text();
  if (rawBody.trim().length > 0) {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return Response.json(
        { error: "Request body must be valid JSON." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }

    const parsed = requestBodySchema.safeParse(parsedJson);
    if (!parsed.success) {
      return Response.json(
        { error: "Invalid request payload. Expected optional user_data object." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    userData = parsed.data?.user_data;
  }

  try {
    const upstream = await fetch(BOLNA_SESSION_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        agent_id: config.agentId,
        ...(userData ? { user_data: userData } : {}),
      }),
      cache: "no-store",
    });

    const data = await upstream.json().catch(() => null);
    if (data === null) {
      return Response.json(
        { error: "Bolna session endpoint returned an empty or non-JSON response." },
        { status: upstream.ok ? 502 : upstream.status, headers: { "Cache-Control": "no-store" } },
      );
    }

    return Response.json(data, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json(
      { error: "Could not reach Bolna to start a webcall session." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
