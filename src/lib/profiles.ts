import { timingSafeEqual } from "node:crypto";
import { getMatches, upsertProfileDoc } from "@/lib/pinecone";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type HingeAnswer = {
  question_id?: string;
  question: string;
  answer: string;
};

export type RatingAnswer = {
  prompt: string;
  score: number;
  note?: string;
};

export type ActiveMatch = {
  partner_id: string;
  partner_name: string;
  partner_age?: number | string | null;
  partner_city?: string | null;
  partner_summary?: string | null;
  matched_at: string;
};

export type StoredProfileContent = {
  name?: string;
  age?: number | string;
  identity?: string;
  seeking?: string;
  city?: string;
  intent?: string;
  interests?: string[];
  hinge_answers?: HingeAnswer[];
  rating_answers?: RatingAnswer[];
  summary?: string;
  profile_doc?: string;
  pin_hash?: string;
  waiting_at?: string | null;
  active_match?: ActiveMatch | null;
  updated_at?: string;
  [key: string]: unknown;
};

export function sanitizeProfileContent(content: StoredProfileContent): Omit<StoredProfileContent, "pin_hash"> {
  const copy = { ...content };
  delete copy.pin_hash;
  return copy;
}

export type ProfileRow = {
  id: string;
  created_at: string;
  phone_number: number | null;
  content: StoredProfileContent;
};

export type SaveProfileInput = {
  user_id?: string;
  phone_number?: string | number | null;
  name?: string;
  age?: number | string;
  identity?: string;
  seeking?: string;
  city?: string;
  intent?: string;
  interests?: string[];
  hinge_answers?: HingeAnswer[];
  rating_answers?: RatingAnswer[];
  summary?: string;
  pin_hash?: string;
};

export function cleanTemplateString(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined;
  const trimmed = String(value).trim();
  if (!trimmed || /^%\([^)]+\)s$/.test(trimmed)) return undefined;
  const lower = trimmed.toLowerCase();
  if (lower === "null" || lower === "undefined" || lower === "none" || lower === "n/a") {
    return undefined;
  }
  return trimmed;
}

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function normalizePhoneNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const digits = String(value).replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  const numeric = Number(digits);
  return Number.isSafeInteger(numeric) ? numeric : null;
}

export async function searchPineconeMatches(profileDoc: string) {
  return getMatches(profileDoc);
}

export async function findProfileByPhone(phoneNumber: number): Promise<ProfileRow | null> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, created_at, phone_number, content")
    .eq("phone_number", phoneNumber)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return (data as ProfileRow | null) ?? null;
}

export async function findProfileById(userId: string): Promise<ProfileRow | null> {
  if (!isUuid(userId)) return null;
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, created_at, phone_number, content")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  return (data as ProfileRow | null) ?? null;
}

export function formatProfileDoc(
  userId: string,
  phoneNumber: number | null,
  content: StoredProfileContent,
): string {
  const frontmatter = ["---", `user-id: ${userId}`];
  if (phoneNumber !== null) {
    frontmatter.push(`phone-number: ${phoneNumber}`);
  }
  frontmatter.push("---");

  const lines: string[] = [...frontmatter, ""];

  const basics: string[] = [];
  if (content.name) basics.push(`Name: ${content.name}`);
  if (content.age !== undefined && content.age !== "") basics.push(`Age: ${content.age}`);
  if (content.identity) basics.push(`Identity: ${content.identity}`);
  if (content.seeking) basics.push(`Seeking: ${content.seeking}`);
  if (content.city) basics.push(`City: ${content.city}`);
  if (content.intent) basics.push(`Intent: ${content.intent}`);
  if (Array.isArray(content.interests) && content.interests.length > 0) {
    basics.push(`Interests: ${content.interests.join(", ")}`);
  }
  if (basics.length > 0) {
    lines.push(...basics, "");
  }

  if (Array.isArray(content.hinge_answers)) {
    for (const item of content.hinge_answers) {
      const code = item.question_id ? `[${item.question_id}] ` : "";
      lines.push(`Q. ${code}${item.question}`);
      lines.push(`A. ${item.answer}`, "");
    }
  }

  if (Array.isArray(content.rating_answers)) {
    content.rating_answers.forEach((item, index) => {
      lines.push(`R. [${index + 1}] ${item.prompt}`);
      const note = item.note ? ` — ${item.note}` : "";
      lines.push(`A. ${item.score}/5${note}`, "");
    });
  }

  if (content.summary) {
    lines.push(`Summary: ${content.summary}`);
  }

  return lines.join("\n").trim();
}

function mergeAnswersByKey<T>(
  existing: T[] | undefined,
  incoming: T[] | undefined,
  getKey: (item: T) => string,
): T[] | undefined {
  if (!incoming || incoming.length === 0) return existing;
  const map = new Map<string, T>();
  for (const item of existing ?? []) {
    map.set(getKey(item), item);
  }
  for (const item of incoming) {
    map.set(getKey(item), item);
  }
  return Array.from(map.values());
}

export async function saveOrUpdateProfile(input: SaveProfileInput) {
  const supabase = createAdminClient();
  const phoneNumber = normalizePhoneNumber(input.phone_number);

  let existing: ProfileRow | null = null;
  if (input.user_id && isUuid(input.user_id)) {
    existing = await findProfileById(input.user_id);
  }
  if (!existing && phoneNumber !== null) {
    existing = await findProfileByPhone(phoneNumber);
  }

  const prevContent = (existing?.content ?? {}) as StoredProfileContent;
  const mergedContent: StoredProfileContent = {
    ...prevContent,
    ...(input.name ? { name: input.name } : {}),
    ...(input.age !== undefined && input.age !== "" ? { age: input.age } : {}),
    ...(input.identity ? { identity: input.identity } : {}),
    ...(input.seeking ? { seeking: input.seeking } : {}),
    ...(input.city ? { city: input.city } : {}),
    ...(input.intent ? { intent: input.intent } : {}),
    ...(input.interests && input.interests.length > 0 ? { interests: input.interests } : {}),
    ...(input.summary ? { summary: input.summary } : {}),
    ...(input.pin_hash ? { pin_hash: input.pin_hash } : {}),
    updated_at: new Date().toISOString(),
  };

  const mergedHinge = mergeAnswersByKey(
    prevContent.hinge_answers,
    input.hinge_answers,
    (item) => (item.question_id || item.question).toLowerCase(),
  );
  if (mergedHinge) mergedContent.hinge_answers = mergedHinge;

  const mergedRatings = mergeAnswersByKey(
    prevContent.rating_answers,
    input.rating_answers,
    (item) => item.prompt.toLowerCase(),
  );
  if (mergedRatings) mergedContent.rating_answers = mergedRatings;

  let row: ProfileRow;
  if (existing) {
    const resolvedPhone = phoneNumber ?? existing.phone_number;
    const profileDoc = formatProfileDoc(existing.id, resolvedPhone, mergedContent);
    mergedContent.profile_doc = profileDoc;

    const { data, error } = await supabase
      .from("profiles")
      .update({
        ...(resolvedPhone !== null ? { phone_number: resolvedPhone } : {}),
        content: mergedContent,
      })
      .eq("id", existing.id)
      .select("id, created_at, phone_number, content")
      .single();

    if (error) throw new Error(error.message);
    row = data as ProfileRow;
  } else {
    const { data: inserted, error: insertError } = await supabase
      .from("profiles")
      .insert({
        ...(phoneNumber !== null ? { phone_number: phoneNumber } : {}),
        content: mergedContent,
      })
      .select("id, created_at, phone_number, content")
      .single();

    if (insertError) throw new Error(insertError.message);
    row = inserted as ProfileRow;

    const profileDoc = formatProfileDoc(row.id, row.phone_number, mergedContent);
    mergedContent.profile_doc = profileDoc;

    const { data: updated, error: updateError } = await supabase
      .from("profiles")
      .update({ content: mergedContent })
      .eq("id", row.id)
      .select("id, created_at, phone_number, content")
      .single();

    if (updateError) throw new Error(updateError.message);
    row = updated as ProfileRow;
  }

  let indexed = false;
  if (process.env.PINECONE_API_KEY?.trim() && row.content.profile_doc) {
    await upsertProfileDoc(row.content.profile_doc);
    indexed = true;
  }

  return {
    user_id: row.id,
    phone_number: row.phone_number,
    profile: row.content,
    indexed,
  };
}

function safeEqualStrings(a: string, b: string): boolean {
  const actual = Buffer.from(a);
  const wanted = Buffer.from(b);
  return actual.length === wanted.length && timingSafeEqual(actual, wanted);
}

export function verifyBearerSecret(request: Request): boolean {
  const configuredSecrets = [
    process.env.BOLNA_TOOL_SECRET?.trim(),
    process.env.MCP_TOKEN?.trim(),
    process.env.API_KEY_KEY?.trim(),
  ].filter((value): value is string => Boolean(value));

  if (configuredSecrets.length === 0) {
    console.warn("[tools-auth] 401: no server tool secret env var is set");
    return false;
  }

  const authHeader = request.headers.get("authorization")?.trim();
  const headerSecret =
    request.headers.get("x-tool-secret")?.trim() || request.headers.get("x-api-key")?.trim();

  const candidates: string[] = [];
  if (authHeader) {
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      candidates.push(authHeader.slice(7).trim());
    } else {
      // Bolna custom_task `api_token` sometimes sends raw token without "Bearer " prefix.
      candidates.push(authHeader);
    }
  }
  if (headerSecret) {
    candidates.push(headerSecret);
  }

  for (const candidate of candidates) {
    if (!candidate) continue;
    for (const secret of configuredSecrets) {
      if (safeEqualStrings(candidate, secret)) {
        return true;
      }
    }
  }

  console.warn("[tools-auth] 401: token missing or mismatched", {
    hasAuthorization: Boolean(authHeader),
    hasBearerPrefix: Boolean(authHeader?.toLowerCase().startsWith("bearer ")),
    hasAltHeader: Boolean(headerSecret),
    tokenLength: candidates[0]?.length ?? 0,
  });
  return false;
}
