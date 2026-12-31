import { connection, NextResponse } from "next/server";
import { getAuthenticatedUserId } from "@/lib/auth";
import { clearMatchState, getMatchStatus, setWaitingAndTryMatch } from "@/lib/handshake";
import { findProfileById } from "@/lib/profiles";

export async function GET() {
  await connection();
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await getMatchStatus(userId);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to check match status";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userRow = await findProfileById(userId);
    if (!userRow) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    const result = await setWaitingAndTryMatch(userRow);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to start matching";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await clearMatchState(userId);
    return NextResponse.json({ cleared: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to clear match state";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
