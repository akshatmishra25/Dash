import { unauthorizedIfBadApiKey } from "@/lib/api-key";
import { getMatches } from "@/lib/pinecone";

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
    const matches = await getMatches(body.profile);
    return Response.json({ matches });
  } catch (e) {
    return new Response((e as Error).message, { status: 500 });
  }
}
