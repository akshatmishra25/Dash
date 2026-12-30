import { NextResponse } from "next/server";
import { z } from "zod";
import { buildSessionCookieOptions, createSessionToken, hashPin } from "@/lib/auth";
import {
  findProfileByPhone,
  normalizePhoneNumber,
  sanitizeProfileContent,
  saveOrUpdateProfile,
} from "@/lib/profiles";

const signupSchema = z.object({
  phone_number: z.string().trim().min(7, "Enter a valid phone number"),
  pin: z.string().regex(/^\d{4}$/, "Pick a 4-digit passcode"),
  name: z.string().trim().min(1, "Tell Mira what to call you"),
  age: z.union([z.string(), z.number()]),
  identity: z.string().trim().min(1),
  seeking: z.string().trim().min(1),
  interests: z.array(z.string().trim().min(1)).min(1),
  intent: z.string().trim().min(1),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Please check your sign-up details.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const phoneNumber = normalizePhoneNumber(parsed.data.phone_number);
  if (phoneNumber === null) {
    return NextResponse.json({ error: "Enter a valid phone number (7 to 15 digits)." }, { status: 400 });
  }

  try {
    const existing = await findProfileByPhone(phoneNumber);
    if (existing?.content?.pin_hash) {
      return NextResponse.json(
        { error: "That phone number already has a Dash! profile. Log in instead.", code: "account_exists" },
        { status: 409 },
      );
    }

    const result = await saveOrUpdateProfile({
      user_id: existing?.id,
      phone_number: phoneNumber,
      name: parsed.data.name,
      age: parsed.data.age,
      identity: parsed.data.identity,
      seeking: parsed.data.seeking,
      interests: parsed.data.interests,
      intent: parsed.data.intent,
      pin_hash: hashPin(parsed.data.pin),
    });

    const token = createSessionToken(result.user_id);
    const response = NextResponse.json(
      {
        user_id: result.user_id,
        phone_number: result.phone_number,
        profile: sanitizeProfileContent(result.profile),
      },
      { headers: { "Cache-Control": "no-store" } },
    );

    response.cookies.set({
      ...buildSessionCookieOptions(),
      value: token,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create your profile right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
