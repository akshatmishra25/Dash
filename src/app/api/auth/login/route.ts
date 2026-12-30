import { NextResponse } from "next/server";
import { z } from "zod";
import { buildSessionCookieOptions, createSessionToken, hashPin, verifyPin } from "@/lib/auth";
import {
  findProfileByPhone,
  normalizePhoneNumber,
  sanitizeProfileContent,
  saveOrUpdateProfile,
} from "@/lib/profiles";

const loginSchema = z.object({
  phone_number: z.string().trim().min(7, "Enter your phone number"),
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit passcode"),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Check your phone number and 4-digit passcode.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const phoneNumber = normalizePhoneNumber(parsed.data.phone_number);
  if (phoneNumber === null) {
    return NextResponse.json({ error: "Enter a valid phone number (7 to 15 digits)." }, { status: 400 });
  }

  try {
    const existing = await findProfileByPhone(phoneNumber);
    if (!existing) {
      return NextResponse.json(
        { error: "No Dash! profile found for that phone number. Sign up first.", code: "not_found" },
        { status: 404 },
      );
    }

    let profileContent = existing.content;

    if (existing.content?.pin_hash) {
      if (!verifyPin(parsed.data.pin, existing.content.pin_hash)) {
        return NextResponse.json({ error: "That passcode doesn’t match. Try again." }, { status: 401 });
      }
    } else {
      // If an earlier voice call created this row without a passcode, set the chosen PIN on first login.
      const updated = await saveOrUpdateProfile({
        user_id: existing.id,
        phone_number: phoneNumber,
        pin_hash: hashPin(parsed.data.pin),
      });
      profileContent = updated.profile;
    }

    const token = createSessionToken(existing.id);
    const response = NextResponse.json(
      {
        user_id: existing.id,
        phone_number: existing.phone_number,
        profile: sanitizeProfileContent(profileContent),
      },
      { headers: { "Cache-Control": "no-store" } },
    );

    response.cookies.set({
      ...buildSessionCookieOptions(),
      value: token,
    });
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not log you in right now.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
