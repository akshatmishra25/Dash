import { getMatches } from "@/lib/pinecone";
import {
  formatProfileDoc,
  type HingeAnswer,
  type ProfileRow,
  type RatingAnswer,
} from "@/lib/profiles";
import { createAdminClient } from "@/lib/supabase/admin";

const CITY_ALIASES: Record<string, string> = {
  bangalore: "bengaluru",
  bengaluru: "bengaluru",
  blr: "bengaluru",
  bombay: "mumbai",
  mumbai: "mumbai",
  gurgaon: "gurugram",
  gurugram: "gurugram",
  calcutta: "kolkata",
  kolkata: "kolkata",
  madras: "chennai",
  chennai: "chennai",
  newdelhi: "delhi",
  delhi: "delhi",
  ncr: "delhi",
  hyd: "hyderabad",
  hyderabad: "hyderabad",
};

export type MatchOptions = {
  sameCityOnly?: boolean;
  maxAgeGap?: number;
  limit?: number;
  excludeIds?: string[];
};

export type MatchCandidate = {
  user_id: string;
  name: string;
  age: number | string | null;
  city: string | null;
  identity: string | null;
  seeking: string | null;
  intent: string | null;
  interests: string[];
  summary: string | null;
  hinge_answers: HingeAnswer[];
  score: number;
  breakdown: {
    semantic: number | null;
    ratings: number | null;
    interests: number | null;
  };
  reasons: string[];
};

export type MatchResult = {
  matches: MatchCandidate[];
  total_candidates_checked: number;
  has_more_in_other_cities: boolean;
  filters_applied: {
    same_city_only: boolean;
    max_age_gap: number | null;
    mutual_seeking: true;
  };
};

function normalizeCity(raw?: string): string {
  if (!raw) return "";
  const cleaned = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
  return CITY_ALIASES[cleaned] ?? cleaned;
}

function normalizeIdentity(raw?: string): "woman" | "man" | "nonbinary" | "any" | "" {
  if (!raw) return "";
  const s = raw.toLowerCase().trim();
  if (s.includes("woman") || s.includes("women") || s === "female" || s === "f") return "woman";
  if (s.includes("nonbinary") || s.includes("non-binary") || s.includes("enby")) return "nonbinary";
  if (s.includes("man") || s.includes("men") || s === "male" || s === "m") return "man";
  if (s.includes("prefer not") || s.includes("any") || s.includes("everyone")) return "any";
  return "";
}

function normalizeSeeking(raw?: string): Set<"woman" | "man" | "nonbinary"> | "everyone" | "unspecified" {
  if (!raw) return "unspecified";
  const s = raw.toLowerCase().trim();
  if (s.includes("everyone") || s.includes("anyone") || s.includes("all") || s.includes("open")) {
    return "everyone";
  }
  const set = new Set<"woman" | "man" | "nonbinary">();
  if (s.includes("women") || s.includes("woman") || s.includes("female")) set.add("woman");
  if (s.includes("nonbinary") || s.includes("non-binary") || s.includes("enby")) set.add("nonbinary");
  // Check standalone "men"/"man" carefully so "women" doesn't trigger "men".
  if (/\b(men|man|male)\b/.test(s)) set.add("man");
  return set.size > 0 ? set : "unspecified";
}

function seeksIdentity(seekerRaw?: string, targetIdentityRaw?: string): boolean {
  const seeker = normalizeSeeking(seekerRaw);
  const target = normalizeIdentity(targetIdentityRaw);
  if (seeker === "everyone" || seeker === "unspecified") return true;
  if (target === "any" || target === "") return true;
  return seeker.has(target);
}

function parseAge(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) return Math.round(raw);
  if (typeof raw === "string") {
    const match = raw.match(/\d{2,3}/);
    if (match) {
      const n = Number(match[0]);
      if (n >= 18 && n <= 99) return n;
    }
  }
  return null;
}

function ratingBucket(prompt: string): string {
  const s = prompt.toLowerCase();
  if (s.includes("spontan") || s.includes("last-minute") || s.includes("last minute")) return "spontaneity";
  if (s.includes("night owl") || s.includes("morning")) return "night_owl";
  if (s.includes("slow-burn") || s.includes("slow burn") || s.includes("banter") || s.includes("energy")) {
    return "energy";
  }
  return s.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

function computeRatingScore(
  aRatings: RatingAnswer[],
  bRatings: RatingAnswer[],
): { score: number | null; matched: Array<{ bucket: string; a: number; b: number; prompt: string }> } {
  if (aRatings.length === 0 || bRatings.length === 0) {
    return { score: null, matched: [] };
  }

  const bByBucket = new Map<string, RatingAnswer>();
  for (const r of bRatings) {
    bByBucket.set(ratingBucket(r.prompt), r);
  }

  const matched: Array<{ bucket: string; a: number; b: number; prompt: string }> = [];
  let sum = 0;

  for (const a of aRatings) {
    const bucket = ratingBucket(a.prompt);
    const b = bByBucket.get(bucket);
    if (!b) continue;
    const diff = Math.abs(a.score - b.score);
    sum += Math.max(0, 1 - diff / 4);
    matched.push({ bucket, a: a.score, b: b.score, prompt: a.prompt });
  }

  if (matched.length === 0) return { score: null, matched: [] };
  return { score: sum / matched.length, matched };
}

function computeInterestOverlap(
  aInterests: string[],
  bInterests: string[],
): { score: number | null; shared: string[] } {
  if (aInterests.length === 0 || bInterests.length === 0) {
    return { score: null, shared: [] };
  }
  const bMap = new Map<string, string>();
  for (const tag of bInterests) {
    bMap.set(tag.toLowerCase().trim(), tag.trim());
  }

  const shared: string[] = [];
  for (const tag of aInterests) {
    const match = bMap.get(tag.toLowerCase().trim());
    if (match && !shared.includes(match)) shared.push(match);
  }

  const denom = Math.max(1, Math.min(aInterests.length, bInterests.length));
  return { score: Math.min(1, shared.length / denom), shared };
}

function normalizeSemanticScore(rawScore: number | null | undefined): number | null {
  if (typeof rawScore !== "number" || !Number.isFinite(rawScore)) return null;
  // Cosine similarity from embeddings typically spans 0..1 (clamp just in case).
  return Math.max(0, Math.min(1, rawScore));
}

function weightedAverage(entries: Array<{ value: number | null; weight: number }>): number {
  let totalWeight = 0;
  let weightedSum = 0;
  for (const entry of entries) {
    if (entry.value === null) continue;
    weightedSum += entry.value * entry.weight;
    totalWeight += entry.weight;
  }
  if (totalWeight === 0) return 0.5;
  return weightedSum / totalWeight;
}

function formatBucketLabel(bucket: string): string {
  if (bucket === "spontaneity") return "spontaneity";
  if (bucket === "night_owl") return "sleep rhythm";
  if (bucket === "energy") return "dating energy";
  return "vibe";
}

function buildReasons(params: {
  sameCity: boolean;
  cityLabel: string | null;
  sameIntent: boolean;
  intentLabel: string | null;
  sharedInterests: string[];
  matchedRatings: Array<{ bucket: string; a: number; b: number }>;
  semanticScore: number | null;
}): string[] {
  const reasons: string[] = [];
  if (params.sameCity && params.cityLabel) {
    reasons.push(`Both in ${params.cityLabel}`);
  }
  if (params.sameIntent && params.intentLabel) {
    reasons.push(`Both looking for ${params.intentLabel.toLowerCase()}`);
  }
  if (params.sharedInterests.length > 0) {
    reasons.push(`Shared interests: ${params.sharedInterests.slice(0, 2).join(" & ")}`);
  }
  const closeRating = params.matchedRatings.find((r) => Math.abs(r.a - r.b) <= 1);
  if (closeRating) {
    reasons.push(`Similar ${formatBucketLabel(closeRating.bucket)} (${closeRating.a}/5 & ${closeRating.b}/5)`);
  }
  if (reasons.length === 0 && params.semanticScore !== null && params.semanticScore >= 0.5) {
    reasons.push("Strong conversational vibe match");
  }
  return reasons.slice(0, 3);
}

export async function findCompatibleMatches(
  userRow: ProfileRow,
  options: MatchOptions = {},
): Promise<MatchResult> {
  const sameCityOnly = options.sameCityOnly ?? true;
  const maxAgeGap = typeof options.maxAgeGap === "number" ? options.maxAgeGap : 10;
  const limit = Math.max(1, Math.min(20, options.limit ?? 5));

  const userContent = userRow.content ?? {};
  const userCityNorm = normalizeCity(userContent.city);
  const userAge = parseAge(userContent.age);
  const userInterests = Array.isArray(userContent.interests) ? userContent.interests : [];
  const userRatings = Array.isArray(userContent.rating_answers) ? userContent.rating_answers : [];

  const excluded = new Set<string>([userRow.id, ...(options.excludeIds ?? [])]);
  if (Array.isArray(userContent.matched_ids)) {
    for (const id of userContent.matched_ids) {
      if (typeof id === "string") excluded.add(id);
    }
  }

  const supabase = createAdminClient();
  const { data: rowsData, error } = await supabase
    .from("profiles")
    .select("id, created_at, phone_number, content")
    .neq("id", userRow.id)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    throw new Error(error.message);
  }

  const allCandidates = (rowsData ?? []) as ProfileRow[];

  // Stage 2 semantic scores from Pinecone (optional fallback if Pinecone isn't reachable/configured).
  const semanticById = new Map<string, number>();
  if (process.env.PINECONE_API_KEY?.trim()) {
    try {
      const queryDoc =
        typeof userContent.profile_doc === "string" && userContent.profile_doc.trim()
          ? userContent.profile_doc
          : formatProfileDoc(userRow.id, userRow.phone_number, userContent);
      const vectorHits = await getMatches(queryDoc, { topK: 40, limit: 35 });
      for (const hit of vectorHits) {
        const normalized = normalizeSemanticScore(hit.score);
        if (normalized !== null) semanticById.set(hit.id, normalized);
      }
    } catch (pineconeError) {
      console.warn("[matching] Pinecone search skipped:", pineconeError);
    }
  }

  let hasMoreInOtherCities = false;
  const scored: MatchCandidate[] = [];

  for (const candidate of allCandidates) {
    if (excluded.has(candidate.id)) continue;
    const c = candidate.content ?? {};

    // Stage 1: Hard mutual seeking <-> identity check.
    if (!seeksIdentity(userContent.seeking, c.identity)) continue;
    if (!seeksIdentity(c.seeking, userContent.identity)) continue;

    // Age range filter (only applied when both ages are known).
    const cAge = parseAge(c.age);
    if (maxAgeGap > 0 && userAge !== null && cAge !== null && Math.abs(userAge - cAge) > maxAgeGap) {
      continue;
    }

    // City filter (only applied when both cities are known and sameCityOnly is true).
    const cCityNorm = normalizeCity(c.city);
    const sameCity = Boolean(userCityNorm && cCityNorm && userCityNorm === cCityNorm);
    if (sameCityOnly && userCityNorm && cCityNorm && !sameCity) {
      hasMoreInOtherCities = true;
      continue;
    }

    // Stage 2: Hybrid compatibility scoring.
    const semantic = semanticById.get(candidate.id) ?? null;
    const cRatings = Array.isArray(c.rating_answers) ? c.rating_answers : [];
    const cInterests = Array.isArray(c.interests) ? c.interests : [];
    const cHinge = Array.isArray(c.hinge_answers) ? c.hinge_answers : [];

    const ratingEval = computeRatingScore(userRatings, cRatings);
    const interestEval = computeInterestOverlap(userInterests, cInterests);

    const combined = weightedAverage([
      { value: semantic, weight: 0.5 },
      { value: ratingEval.score, weight: 0.3 },
      { value: interestEval.score, weight: 0.2 },
    ]);

    const sameIntent = Boolean(
      userContent.intent &&
        c.intent &&
        userContent.intent.toLowerCase().trim() === c.intent.toLowerCase().trim(),
    );

    const reasons = buildReasons({
      sameCity,
      cityLabel: c.city ?? userContent.city ?? null,
      sameIntent,
      intentLabel: c.intent ?? null,
      sharedInterests: interestEval.shared,
      matchedRatings: ratingEval.matched,
      semanticScore: semantic,
    });

    // Safe public projection — never include phone_number, pin_hash, or raw profile_doc.
    scored.push({
      user_id: candidate.id,
      name: c.name?.trim() || "Dash! dater",
      age: c.age ?? null,
      city: c.city ?? null,
      identity: c.identity ?? null,
      seeking: c.seeking ?? null,
      intent: c.intent ?? null,
      interests: cInterests,
      summary: c.summary ?? null,
      hinge_answers: cHinge,
      score: Math.round(combined * 100),
      breakdown: {
        semantic: semantic !== null ? Math.round(semantic * 100) : null,
        ratings: ratingEval.score !== null ? Math.round(ratingEval.score * 100) : null,
        interests: interestEval.score !== null ? Math.round(interestEval.score * 100) : null,
      },
      reasons,
    });
  }

  scored.sort((a, b) => b.score - a.score);

  return {
    matches: scored.slice(0, limit),
    total_candidates_checked: allCandidates.length,
    has_more_in_other_cities: hasMoreInOtherCities,
    filters_applied: {
      same_city_only: sameCityOnly,
      max_age_gap: maxAgeGap > 0 ? maxAgeGap : null,
      mutual_seeking: true,
    },
  };
}
