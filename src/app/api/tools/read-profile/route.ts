import { z } from "zod";
import {
  findProfileById,
  findProfileByPhone,
  isUuid,
  normalizePhoneNumber,
  verifyBearerSecret,
} from "@/lib/profiles";

const readProfileSchema = z.object({
  phone_number: z.union([z.string(), z.number()]).optional(),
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

  const { phone_number, user_id } = parsed.data;
  const normalizedPhone = normalizePhoneNumber(phone_number);

  try {
    let row = null;
    if (user_id && isUuid(user_id)) {
      row = await findProfileById(user_id);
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
      profile: row.content,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to look up profile";
    return Response.json({ error: message }, { status: 500 });
  }
}
