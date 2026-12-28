import { z } from "zod";
import { saveOrUpdateProfile, verifyBearerSecret } from "@/lib/profiles";

const hingeAnswerSchema = z.object({
  question_id: z.string().optional(),
  question: z.string().min(1),
  answer: z.string().min(1),
});

const ratingAnswerSchema = z.object({
  prompt: z.string().min(1),
  score: z.coerce.number().min(1).max(5),
  note: z.string().optional(),
});

const saveProfileSchema = z.object({
  user_id: z.string().optional(),
  phone_number: z.union([z.string(), z.number()]).nullable().optional(),
  name: z.string().trim().min(1).optional(),
  age: z.union([z.string(), z.number()]).optional(),
  identity: z.string().trim().optional(),
  seeking: z.string().trim().optional(),
  city: z.string().trim().optional(),
  intent: z.string().trim().optional(),
  interests: z.array(z.string().trim().min(1)).optional(),
  hinge_answers: z.array(hingeAnswerSchema).optional(),
  rating_answers: z.array(ratingAnswerSchema).optional(),
  summary: z.string().trim().optional(),
});

export async function POST(request: Request) {
  if (!verifyBearerSecret(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = saveProfileSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: "Invalid profile payload", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await saveOrUpdateProfile(parsed.data);
    return Response.json({
      saved: true,
      user_id: result.user_id,
      phone_number: result.phone_number,
      indexed: result.indexed,
      message: "Profile saved to Supabase and indexed for matching.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to save profile";
    return Response.json({ error: message }, { status: 500 });
  }
}
