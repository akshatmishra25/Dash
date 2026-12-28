import { z } from "zod";
import {
  findProfileById,
  findProfileByPhone,
  formatProfileDoc,
  isUuid,
  normalizePhoneNumber,
  searchPineconeMatches,
  verifyBearerSecret,
} from "@/lib/profiles";

const getMatchesSchema = z.object({
  user_id: z.string().optional(),
  phone_number: z.union([z.string(), z.number()]).optional(),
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

  const { user_id, phone_number, query } = parsed.data;
  const normalizedPhone = normalizePhoneNumber(phone_number);

  try {
    let selfId: string | null = user_id && isUuid(user_id) ? user_id : null;
    let queryDoc = query ?? "";

    if (!queryDoc) {
      let row = null;
      if (selfId) {
        row = await findProfileById(selfId);
      }
      if (!row && normalizedPhone !== null) {
        row = await findProfileByPhone(normalizedPhone);
      }
      if (!row) {
        return Response.json({
          count: 0,
          matches: [],
          message: "No profile found to match against yet.",
        });
      }
      selfId = row.id;
      queryDoc =
        typeof row.content.profile_doc === "string" && row.content.profile_doc.trim()
          ? row.content.profile_doc
          : formatProfileDoc(row.id, row.phone_number, row.content);
    }

    const matches = await searchPineconeMatches(queryDoc);
    return Response.json({
      count: matches.length,
      matches,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to search matches";
    return Response.json({ error: message }, { status: 500 });
  }
}
