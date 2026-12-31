import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUserId } from "@/lib/auth";
import { findCompatibleMatches } from "@/lib/matching";
import { findProfileById } from "@/lib/profiles";

const findMatchSchema = z
  .object({
    same_city_only: z.boolean().optional(),
    max_age_gap: z.number().min(0).max(60).optional(),
    limit: z.number().min(1).max(20).optional(),
  })
  .optional();

export async function POST(request: Request) {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Log in first to find matches." }, { status: 401 });
  }

  let options: { sameCityOnly?: boolean; maxAgeGap?: number; limit?: number } = {};
  const rawBody = await request.text();
  if (rawBody.trim().length > 0) {
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = findMatchSchema.safeParse(parsedJson);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid match filter options" }, { status: 400 });
    }

    if (parsed.data) {
      options = {
        sameCityOnly: parsed.data.same_city_only,
        maxAgeGap: parsed.data.max_age_gap,
        limit: parsed.data.limit,
      };
    }
  }

  try {
    const userRow = await findProfileById(userId);
    if (!userRow) {
      return NextResponse.json({ error: "Profile not found." }, { status: 404 });
    }

    const result = await findCompatibleMatches(userRow, options);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to find matches";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
