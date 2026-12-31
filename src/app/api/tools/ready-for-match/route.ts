import { z } from "zod";
import { setWaitingAndTryMatch } from "@/lib/handshake";
import {
  cleanTemplateString,
  findProfileById,
  findProfileByPhone,
  isUuid,
  normalizePhoneNumber,
  verifyBearerSecret,
} from "@/lib/profiles";

const readySchema = z.object({
  user_id: z.string().optional(),
  phone_number: z.union([z.string(), z.number()]).optional(),
  phone: z.union([z.string(), z.number()]).optional(),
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

  const parsed = readySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Provide user_id or phone_number" }, { status: 400 });
  }

  const cleanedUserId = cleanTemplateString(parsed.data.user_id);
  const rawPhone = parsed.data.phone_number ?? parsed.data.phone;
  const cleanedPhone = typeof rawPhone === "string" ? cleanTemplateString(rawPhone) : rawPhone;
  const normalizedPhone = normalizePhoneNumber(cleanedPhone);

  try {
    let userRow = null;
    if (cleanedUserId && isUuid(cleanedUserId)) {
      userRow = await findProfileById(cleanedUserId);
    }
    if (!userRow && normalizedPhone !== null) {
      userRow = await findProfileByPhone(normalizedPhone);
    }
    if (!userRow) {
      return Response.json({
        matched: false,
        waiting: false,
        message: "Profile not found yet. Call save_profile first.",
      });
    }

    const result = await setWaitingAndTryMatch(userRow);
    if (result.matched) {
      return Response.json({
        matched: true,
        partner_id: result.match.partner_id,
        partner_name: result.match.partner_name,
        partner_city: result.match.partner_city ?? null,
        partner_summary: result.match.partner_summary ?? null,
        say_intro: result.intro_line,
      });
    }

    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Handshake failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
