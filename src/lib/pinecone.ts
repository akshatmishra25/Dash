import { Pinecone } from "@pinecone-database/pinecone";

export const INDEX_NAME = "dash-profiles";

// Profile docs have YAML frontmatter with a user-id; that id keys the
// stored document in the vector DB.
export function extractUserId(profile: string): string | null {
  const match = profile.match(/^user-id:\s*(\S+)\s*$/m);
  return match ? match[1] : null;
}

export function getIndex() {
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) {
    throw new Error("PINECONE_API_KEY is not set");
  }
  const pc = new Pinecone({ apiKey });
  return pc.index({ name: INDEX_NAME });
}

// Upsert the profile doc into the vector DB, keyed by its user-id.
export async function upsertProfileDoc(
  profile: string,
): Promise<string> {
  const userId = extractUserId(profile);
  if (!userId) {
    throw new Error(
      "profile must contain a user-id in its YAML frontmatter",
    );
  }
  const index = getIndex();
  await index.documents.upsert({
    documents: [{ _id: userId, chunk_text: profile }],
  });
  return userId;
}

export interface Match {
  id: string;
  score: number | null;
  chunk_text: string;
}

// Cosine similarity search for the given profile, excluding the
// querying user's own profile (top 5 by default).
export async function getMatches(
  profile: string,
  options?: { topK?: number; limit?: number },
): Promise<Match[]> {
  const selfId = extractUserId(profile);
  const topK = options?.topK ?? 6;
  const limit = options?.limit ?? 5;
  const index = getIndex();
  const result = await index.documents.search({
    scoreBy: [
      { type: "embed", field: "chunk_text", query: profile },
    ],
    topK,
    includeFields: ["chunk_text"],
  });
  // Exclude the querying user's own profile, keep at most `limit` matches.
  return result.matches
    .filter((m) => m._id !== selfId)
    .slice(0, limit)
    .map((m) => ({
      id: m._id,
      score: m._score,
      chunk_text: m.chunk_text,
    }));
}
