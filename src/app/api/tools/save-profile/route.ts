import { z } from "zod";
import { setWaitingAndTryMatch } from "@/lib/handshake";
import {
  cleanTemplateString,
  findProfileById,
  saveOrUpdateProfile,
  verifyBearerSecret,
  type HingeAnswer,
  type RatingAnswer,
} from "@/lib/profiles";

function maybeParseJson(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const cleaned = cleanTemplateString(value);
  if (!cleaned) return undefined;
  if (cleaned.startsWith("[") || cleaned.startsWith("{")) {
    try {
      return JSON.parse(cleaned);
    } catch {
      return cleaned;
    }
  }
  return cleaned;
}

function parseInterests(raw: unknown): string[] | undefined {
  const val = maybeParseJson(raw);
  if (val === undefined) return undefined;
  if (Array.isArray(val)) {
    const items = val.map((item) => cleanTemplateString(String(item))).filter((x): x is string => Boolean(x));
    return items.length > 0 ? items : undefined;
  }
  if (typeof val === "string") {
    const items = val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return items.length > 0 ? items : undefined;
  }
  return undefined;
}

function parseHingeAnswers(raw: unknown): HingeAnswer[] | undefined {
  const val = maybeParseJson(raw);
  if (val === undefined) return undefined;

  if (Array.isArray(val)) {
    const out: HingeAnswer[] = [];
    val.forEach((item, index) => {
      if (typeof item === "string") {
        const text = cleanTemplateString(item);
        if (text) out.push({ question: `Hinge prompt ${index + 1}`, answer: text });
      } else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const answer = cleanTemplateString(String(rec.answer ?? rec.response ?? rec.value ?? ""));
        const question =
          cleanTemplateString(String(rec.question ?? rec.prompt ?? "")) ?? `Hinge prompt ${index + 1}`;
        const questionId = cleanTemplateString(rec.question_id);
        if (answer) {
          out.push({ ...(questionId ? { question_id: questionId } : {}), question, answer });
        }
      }
    });
    return out.length > 0 ? out : undefined;
  }

  if (typeof val === "string") {
    return [{ question: "Hinge prompts", answer: val }];
  }
  return undefined;
}

function parseScore(raw: unknown): number | null {
  if (typeof raw === "number" && Number.isFinite(raw)) {
    return Math.min(5, Math.max(1, Math.round(raw)));
  }
  if (typeof raw === "string") {
    const match = raw.match(/([1-5])/);
    if (match) return Number(match[1]);
  }
  return null;
}

function parseRatingAnswers(raw: unknown): RatingAnswer[] | undefined {
  const val = maybeParseJson(raw);
  if (val === undefined) return undefined;

  if (Array.isArray(val)) {
    const out: RatingAnswer[] = [];
    val.forEach((item, index) => {
      if (typeof item === "number" || typeof item === "string") {
        const score = parseScore(item);
        if (score !== null) {
          out.push({
            prompt: `Rating ${index + 1}`,
            score,
            ...(typeof item === "string" && item.trim().length > 2 ? { note: item.trim() } : {}),
          });
        }
      } else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const score = parseScore(rec.score ?? rec.rating ?? rec.value);
        if (score !== null) {
          const prompt = cleanTemplateString(String(rec.prompt ?? rec.question ?? "")) ?? `Rating ${index + 1}`;
          const note = cleanTemplateString(rec.note);
          out.push({ prompt, score, ...(note ? { note } : {}) });
        }
      }
    });
    return out.length > 0 ? out : undefined;
  }

  if (typeof val === "string") {
    const score = parseScore(val) ?? 3;
    return [{ prompt: "Ratings", score, note: val }];
  }
  return undefined;
}

const rawBodySchema = z.record(z.string(), z.unknown());

export async function POST(request: Request) {
  if (!verifyBearerSecret(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawJson: unknown;
  try {
    rawJson = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsedRecord = rawBodySchema.safeParse(rawJson);
  if (!parsedRecord.success) {
    console.error("[save-profile] Expected JSON object, received:", typeof rawJson);
    return Response.json({ error: "Expected JSON object payload" }, { status: 400 });
  }

  const data = parsedRecord.data;
  const rawPhone =
    data.phone_number ?? data.phone ?? data.phoneNumber ?? data.mobile ?? data.user_number;
  const cleanedPhone = typeof rawPhone === "string" ? cleanTemplateString(rawPhone) : (rawPhone as number | null | undefined);

  const rawAge = data.age;
  let age: string | number | undefined;
  if (typeof rawAge === "number" && Number.isFinite(rawAge)) {
    age = rawAge;
  } else {
    const cleanedAge = cleanTemplateString(rawAge);
    if (cleanedAge) age = cleanedAge;
  }

  const payload = {
    user_id: cleanTemplateString(data.user_id),
    phone_number: cleanedPhone ?? null,
    name: cleanTemplateString(data.name),
    age,
    identity: cleanTemplateString(data.identity),
    seeking: cleanTemplateString(data.seeking),
    city: cleanTemplateString(data.city),
    intent: cleanTemplateString(data.intent),
    interests: parseInterests(data.interests),
    hinge_answers: parseHingeAnswers(data.hinge_answers),
    rating_answers: parseRatingAnswers(data.rating_answers),
    summary: cleanTemplateString(data.summary),
  };

  try {
    const result = await saveOrUpdateProfile(payload);

    // Auto-run the live online handshake once Call 1 answers are saved, so Mira can
    // immediately introduce a compatible online match without needing an extra tool.
    let handshake: Awaited<ReturnType<typeof setWaitingAndTryMatch>> | null = null;
    if ((payload.hinge_answers?.length ?? 0) > 0 || (payload.rating_answers?.length ?? 0) > 0) {
      try {
        const freshRow = await findProfileById(result.user_id);
        if (freshRow) {
          handshake = await setWaitingAndTryMatch(freshRow);
        }
      } catch (handshakeError) {
        console.warn("[save-profile] Auto-handshake skipped:", handshakeError);
      }
    }

    return Response.json({
      saved: true,
      user_id: result.user_id,
      phone_number: result.phone_number,
      indexed: result.indexed,
      ...(handshake?.matched
        ? {
            matched: true,
            partner_id: handshake.match.partner_id,
            partner_name: handshake.match.partner_name,
            partner_summary: handshake.match.partner_summary ?? null,
            say_intro: handshake.intro_line,
            message: `Profile saved AND live match found! Tell the caller: "${handshake.intro_line}"`,
          }
        : handshake
          ? {
              matched: false,
              waiting: true,
              message:
                "Profile saved! You are now in the live matching queue — tell the caller to hang tight for a moment while Mira checks who else is online.",
            }
          : {
              message: "Profile saved to Supabase and indexed for matching.",
            }),
    });
  } catch (error) {
    console.error("[save-profile] Failed:", error);
    const message = error instanceof Error ? error.message : "Failed to save profile";
    return Response.json({ error: message }, { status: 500 });
  }
}
