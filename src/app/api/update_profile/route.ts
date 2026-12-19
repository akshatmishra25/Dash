import { unauthorizedIfBadApiKey } from "@/lib/api-key";
import { upsertProfileDoc } from "@/lib/pinecone";

export async function POST(request: Request) {
  const authFailure = unauthorizedIfBadApiKey(
    request,
    "PINECONE_API_KEY",
  );
  if (authFailure) return authFailure;

  let body: { profile?: string };
  try {
    body = await request.json();
  } catch {
    return new Response("Invalid JSON body", { status: 400 });
  }
  if (typeof body.profile !== "string") {
    return new Response("profile must be a string", { status: 400 });
  }

  try {
    const userId = await upsertProfileDoc(body.profile);
    return Response.json({ ok: true, userId });
  } catch (e) {
    return new Response((e as Error).message, { status: 400 });
  }
}
