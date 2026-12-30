import { connection, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { findProfileById, sanitizeProfileContent } from "@/lib/profiles";

export async function GET() {
  await connection();
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json(
      { authenticated: false, user_id: null, phone_number: null, profile: null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const row = await findProfileById(userId);
    if (!row) {
      return NextResponse.json(
        { authenticated: false, user_id: null, phone_number: null, profile: null },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    return NextResponse.json(
      {
        authenticated: true,
        user_id: row.id,
        phone_number: row.phone_number,
        created_at: row.created_at,
        profile: sanitizeProfileContent(row.content),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load profile";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
