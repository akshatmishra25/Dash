import { z } from "zod";
import { findCompatibleMatches } from "@/lib/matching";
import {
  cleanTemplateString,
  findProfileById,
  findProfileByPhone,
  isUuid,
  normalizePhoneNumber,
  searchPineconeMatches,
  verifyBearerSecret,
} from "@/lib/profiles";

const getMatchesSchema = z.object({
  user_id: z.string().optional(),
  phone_number: z.union([z.string(), z.number()]).optional(),
  phone: z.union([z.string(), z.number()]).optional(),
  same_city_only: z.boolean().optional(),
  max_age_gap: z.coerce.number().min(0).max(60).optional(),
  query: z.string().trim().optional(),
});

export async function POST(request: Request) {
  if (!verifyBearerSecret(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = getMatchesSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Provide user_id, phone_number, or query", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const cleanedUserId = cleanTemplateString(parsed.data.user_id);
  const rawPhone = parsed.data.phone_number ?? parsed.data.phone;
  const cleanedPhone = typeof rawPhone === "string" ? cleanTemplateString(rawPhone) : rawPhone;
  const normalizedPhone = normalizePhoneNumber(cleanedPhone);
  const cleanedQuery = cleanTemplateString(parsed.data.query);

  try {
    let userRow = null;
    if (cleanedUserId && isUuid(cleanedUserId)) {
      userRow = await findProfileById(cleanedUserId);
    }
    if (!userRow && normalizedPhone !== null) {
      userRow = await findProfileByPhone(normalizedPhone);
    }

    if (userRow) {
      const result = await findCompatibleMatches(userRow, {
        sameCityOnly: parsed.data.same_city_only ?? true,
        maxAgeGap: parsed.data.max_age_gap,
        limit: 5,
      });
      return Response.json({
        count: result.matches.length,
        matches: result.matches,
        has_more_in_other_cities: result.has_more_in_other_cities,
        filters_applied: result.filters_applied,
      });
    }

    if (cleanedQuery) {
      const matches = await searchPineconeMatches(cleanedQuery);
      return Response.json({ count: matches.length, matches });
    }

    return Response.json({
      count: 0,
      matches: [],
      message: "No profile found to match against yet.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to search matches";
    return Response.json({ error: message }, { status: 500 });
  }
}
