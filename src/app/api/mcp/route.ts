import { timingSafeEqual } from "node:crypto";
import type { AuthInfo } from "@modelcontextprotocol/server";
import { createMcpHandler, withMcpAuth } from "mcp-handler";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import {
  INDEX_NAME,
  getMatches,
  upsertProfileDoc,
} from "@/lib/pinecone";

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
      const matches = await getMatches(profile);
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
        content: [
          { type: "text", text: JSON.stringify(data) }],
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
