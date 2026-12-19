import { timingSafeEqual } from "node:crypto";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { Pinecone } from "@pinecone-database/pinecone";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const INDEX_NAME = "dash-profiles";

// Profile docs have YAML frontmatter with a user-id; that id keys the
// stored document in the vector DB.
function extractUserId(profile: string): string | null {
  const match = profile.match(/^user-id:\s*(\S+)\s*$/m);
  return match ? match[1] : null;
}

function getIndex() {
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) {
    throw new Error("PINECONE_API_KEY is not set");
  }
  const pc = new Pinecone({ apiKey });
  return pc.index({ name: INDEX_NAME });
}

// Upsert the profile doc into the vector DB, keyed by its user-id.
async function upsertProfileDoc(profile: string): Promise<string> {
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

const handler = createMcpHandler((server) => {
  server.registerTool(
    "save_profile",
    {
      description:
        "Save a profile doc (YAML frontmatter with user-id, phone-number, then Q/A content) to the vector DB",
      inputSchema: z.object({ profile: z.string() }),
    },
    async ({ profile }) => {
      const userId = await upsertProfileDoc(profile);
      return {
        content: [
          { type: "text", text: `Profile ${userId} saved to ${INDEX_NAME}.` },
        ],
      };
    },
  );

  server.registerTool(
    "update_profile",
    {
      description:
        "Update the profile stored in the DB for the given user-id. The profile doc should preserve the original and add new things to create the updated document",
      inputSchema: z.object({ profile: z.string() }),
    },
    async ({ profile }) => {
      const userId = await upsertProfileDoc(profile);
      return {
        content: [
          { type: "text", text: `Profile ${userId} updated in ${INDEX_NAME}.` },
        ],
      };
    },
  );

  server.registerTool(
    "get_match",
    {
      description:
        "Run a cosine similarity search on the vector DB for the given profile, excluding the querying user's own profile",
      inputSchema: z.object({ profile: z.string() }),
    },
    async ({ profile }) => {
      const selfId = extractUserId(profile);
      const index = getIndex();
      const result = await index.documents.search({
        scoreBy: [
          { type: "embed", field: "chunk_text", query: profile },
        ],
        topK: 6,
        includeFields: ["chunk_text"],
      });
      // Exclude the querying user's own profile, keep at most 5 matches.
      const matches = result.matches
        .filter((m) => m._id !== selfId)
        .slice(0, 5)
        .map((m) => ({
          id: m._id,
          score: m._score,
          chunk_text: m.chunk_text,
        }));
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({ query: profile, matches }),
          },
        ],
      };
    },
  );

  server.registerTool(
    "read_profile",
    {
      description: "Get the profile for the given phone number",
      inputSchema: z.object({ phone_number: z.number() }),
    },
    async ({ phone_number }) => {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("profiles")
        .select()
        .eq("phone_number", phone_number)
        .maybeSingle();
      if (error) {
        throw new Error(error.message);
      }
      if (!data) {
        return {
          content: [{ type: "text", text: "Profile not found." }],
        };
      }
      return {
        content: [{ type: "text", text: JSON.stringify(data) }],
      };
    },
  );
});

const verifyToken = async (
  _req: Request,
  bearerToken?: string,
): Promise<AuthInfo | undefined> => {
  const expected = process.env.MCP_TOKEN;
  if (!expected || !bearerToken) {
    return undefined;
  }

  const actual = Buffer.from(bearerToken);
  const wanted = Buffer.from(expected);
  if (
    actual.length !== wanted.length ||
    !timingSafeEqual(actual, wanted)
  ) {
    return undefined;
  }

  return {
    token: bearerToken,
    scopes: ["profiles:read", "profiles:write"],
    clientId: "shared-token-client",
  };
};

const authHandler = withMcpAuth(handler, verifyToken, {
  required: true,
  requiredScopes: ["profiles:read", "profiles:write"],
  resourceMetadataPath: "/.well-known/oauth-protected-resource",
});

export { authHandler as GET, authHandler as POST };
