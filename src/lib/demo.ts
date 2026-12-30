export type Profile = {
  user_id?: string;
  phone_number?: string;
  name: string;
  age: string;
  identity: string;
  seeking: string;
  interests: string[];
  intent: string;
};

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

export type LiveProfileContent = {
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
  updated_at?: string;
};

export type MeResponse = {
  authenticated: boolean;
  user_id: string | null;
  phone_number: number | null;
  created_at?: string;
  profile: LiveProfileContent | null;
};

export async function fetchMe(signal?: AbortSignal): Promise<MeResponse> {
  const response = await fetch("/api/me", { method: "GET", cache: "no-store", signal });
  if (!response.ok) {
    return { authenticated: false, user_id: null, phone_number: null, profile: null };
  }
  return (await response.json()) as MeResponse;
}

export type QuestionId = "evening" | "compliment" | "lookingFor" | "loveLanguage" | "firstDate";

export type CallAnswers = Partial<Record<QuestionId, string>>;

export type Recap = {
  profile: Profile;
  answers: CallAnswers;
  durationSeconds: number;
  matchName: string;
};

export type CallQuestion = {
  id: QuestionId;
  prompt: string;
  options: string[];
};

export const IDENTITY_OPTIONS = ["Woman", "Man", "Nonbinary", "Prefer not to say"];

export const SEEKING_OPTIONS = ["Women", "Men", "Nonbinary folks", "Everyone"];

export const INTEREST_OPTIONS = [
  "Slow mornings",
  "Live music",
  "Cooking for friends",
  "Long walks",
  "Film photography",
  "Board games",
  "Thrifting",
  "Dance floors",
  "Sad books",
  "Road trips",
  "Plants",
  "Stand-up",
];

export const INTENT_OPTIONS = [
  { label: "Something real", description: "No games. Just getting to know someone properly." },
  { label: "A slow burn", description: "Let it unfold. No rush, no labels on day one." },
  { label: "Fun dates, see where it goes", description: "Good company first. We'll figure out the rest." },
];

export const CALL_QUESTIONS: CallQuestion[] = [
  {
    id: "evening",
    prompt: "Picture a perfect low-key evening. What are we doing?",
    options: [
      "Cooking something ambitious",
      "Blanket + a beautifully bad movie",
      "A long walk with a shared playlist",
      "Dancing until our feet hurt",
    ],
  },
  {
    id: "compliment",
    prompt: "Which compliment actually lands on you?",
    options: [
      "You make me feel really safe",
      "You're the funniest person in the room",
      "You notice the little things",
      "I love how your brain works",
    ],
  },
  {
    id: "lookingFor",
    prompt: "What are you hoping to find on Dash!?",
    options: ["Something real, no rush", "A slow burn", "Someone to explore the city with", "Honestly? Surprise me"],
  },
  {
    id: "loveLanguage",
    prompt: "Pick your love language.",
    options: ["Words of affirmation", "Quality time", "Tiny thoughtful favors", "Big hugs, longer goodbyes"],
  },
  {
    id: "firstDate",
    prompt: "Last one: your ideal first date with a stranger?",
    options: [
      "Coffee that turns into a walk",
      "A record shop and snacks",
      "One drink, low stakes",
      "Something a little adventurous",
    ],
  },
];

export const MIRA_REACTIONS: Record<QuestionId, string> = {
  evening: "Excellent. I can picture it already.",
  compliment: "Ooh, that tells me more than you think.",
  lookingFor: "Okay, writing that in my little heart notebook.",
  loveLanguage: "Classic. And honestly? Very you.",
  firstDate: "Perfect. That's everything I needed.",
};

export const ICEBREAKERS = [
  "What's a small thing that instantly makes your day better?",
  "What's a hill you will happily die on?",
  "What's the most 'you' thing in your camera roll right now?",
];

export const DEMO_PROFILE: Profile = {
  name: "Alex",
  age: "29",
  identity: "Woman",
  seeking: "Women",
  interests: ["Live music", "Film photography", "Long walks"],
  intent: "A slow burn",
};

export const DEFAULT_ANSWERS: Required<CallAnswers> = {
  evening: "Blanket + a beautifully bad movie",
  compliment: "You notice the little things",
  lookingFor: "A slow burn",
  loveLanguage: "Quality time",
  firstDate: "A record shop and snacks",
};

export const DEMO_MATCH = {
  name: "Maya",
  age: 28,
  pronouns: "she/her",
  tags: ["Ceramics", "Vinyl hunting", "Slow Sundays"],
  opener: "Ask me about the worst karaoke night of my life.",
};

const PROFILE_KEY = "dash.profile";
const RECAP_KEY = "dash.recap";

export function firstName(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "friend";
  return trimmed.split(/\s+/)[0];
}

export function formatDuration(totalSeconds: number) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (safe % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function loadProfile(): Profile {
  if (typeof window === "undefined") return DEMO_PROFILE;
  try {
    const raw = window.sessionStorage.getItem(PROFILE_KEY);
    if (!raw) return DEMO_PROFILE;
    const parsed = JSON.parse(raw) as Partial<Profile>;
    return {
      user_id: typeof parsed.user_id === "string" && parsed.user_id ? parsed.user_id : undefined,
      phone_number: typeof parsed.phone_number === "string" && parsed.phone_number ? parsed.phone_number : undefined,
      name: typeof parsed.name === "string" && parsed.name.trim() ? parsed.name : DEMO_PROFILE.name,
      age: typeof parsed.age === "string" && parsed.age ? parsed.age : DEMO_PROFILE.age,
      identity: typeof parsed.identity === "string" && parsed.identity ? parsed.identity : DEMO_PROFILE.identity,
      seeking: typeof parsed.seeking === "string" && parsed.seeking ? parsed.seeking : DEMO_PROFILE.seeking,
      interests:
        Array.isArray(parsed.interests) && parsed.interests.length
          ? parsed.interests.filter((item): item is string => typeof item === "string")
          : DEMO_PROFILE.interests,
      intent: typeof parsed.intent === "string" && parsed.intent ? parsed.intent : DEMO_PROFILE.intent,
    };
  } catch {
    return DEMO_PROFILE;
  }
}

export function saveProfile(profile: Profile) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Storage can be blocked in private contexts; the flow still works with demo defaults.
  }
}

export function saveRecap(recap: Recap) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(RECAP_KEY, JSON.stringify(recap));
  } catch {
    // Ignore storage failures.
  }
}

export function loadRecap(): Recap | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(RECAP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Recap>;
    if (!parsed || typeof parsed !== "object") return null;
    const answers: CallAnswers = {};
    if (parsed.answers && typeof parsed.answers === "object") {
      for (const question of CALL_QUESTIONS) {
        const value = parsed.answers[question.id];
        if (typeof value === "string" && question.options.includes(value)) {
          answers[question.id] = value;
        }
      }
    }
    return {
      profile: parsed.profile && typeof parsed.profile === "object" ? { ...DEMO_PROFILE, ...parsed.profile } : DEMO_PROFILE,
      answers,
      durationSeconds: typeof parsed.durationSeconds === "number" ? parsed.durationSeconds : 0,
      matchName: "Maya",
    };
  } catch {
    return null;
  }
}

export function buildDefaultRecap(): Recap {
  return {
    profile: DEMO_PROFILE,
    answers: { ...DEFAULT_ANSWERS },
    durationSeconds: 194,
    matchName: "Maya",
  };
}

export type SharedReason = {
  label: string;
  text: string;
};

export function getSharedReasons(answers: CallAnswers): SharedReason[] {
  const merged = { ...DEFAULT_ANSWERS, ...answers };
  return [
    { label: "Same kind of night", text: `You both picked “${merged.evening}”.` },
    { label: "First-date energy", text: `You both chose “${merged.firstDate}”.` },
    { label: "What you're here for", text: `You both said “${merged.lookingFor}”.` },
  ];
}

export function resolveAnswers(answers: CallAnswers): Required<CallAnswers> {
  return { ...DEFAULT_ANSWERS, ...answers };
}
