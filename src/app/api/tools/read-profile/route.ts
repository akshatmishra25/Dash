import { z } from "zod";
import {
  cleanTemplateString,
  findProfileById,
  findProfileByPhone,
  isUuid,
  normalizePhoneNumber,
  sanitizeProfileContent,
  verifyBearerSecret,
} from "@/lib/profiles";

const readProfileSchema = z.object({
  phone_number: z.union([z.string(), z.number()]).optional(),
  phone: z.union([z.string(), z.number()]).optional(),
  user_id: z.string().optional(),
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

  const parsed = readProfileSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Provide phone_number or user_id", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const rawPhone = parsed.data.phone_number ?? parsed.data.phone;
  const cleanedPhone = typeof rawPhone === "string" ? cleanTemplateString(rawPhone) : rawPhone;
  const normalizedPhone = normalizePhoneNumber(cleanedPhone);
  const cleanedUserId = cleanTemplateString(parsed.data.user_id);

  try {
    let row = null;
    if (cleanedUserId && isUuid(cleanedUserId)) {
      row = await findProfileById(cleanedUserId);
    }
    if (!row && normalizedPhone !== null) {
      row = await findProfileByPhone(normalizedPhone);
    }

    if (!row) {
      return Response.json({
        found: false,
        message: "No existing profile found. Treat this caller as a brand-new user (Call 1 onboarding).",
      });
    }

    return Response.json({
      found: true,
      user_id: row.id,
      phone_number: row.phone_number,
      profile: sanitizeProfileContent(row.content),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to look up profile";
    return Response.json({ error: message }, { status: 500 });
  }
}
