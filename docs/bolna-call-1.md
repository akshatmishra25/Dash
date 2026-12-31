# Bolna Call 1 Setup Guide (Mira Onboarding)

This repo exposes HTTP Custom Function endpoints that Bolna's voice agent can call mid-conversation (since Bolna does not act as an MCP client to `/api/mcp`).

All tool endpoints share the exact same Supabase + Pinecone profile helpers as `/api/mcp` (`src/lib/profiles.ts`).

## 1. Authentication

Every `/api/tools/*` route expects:

```text
Authorization: Bearer <BOLNA_TOOL_SECRET or MCP_TOKEN>
```

If `BOLNA_TOOL_SECRET` is omitted from `.env.local` / production env vars, it falls back to `MCP_TOKEN`.

> **Important:** Bolna runs in the cloud, so your tool URLs must point to your deployed domain (e.g. `https://your-app.vercel.app/api/tools/...`) or a public tunnel (e.g. `ngrok`) during local dev — `http://localhost:3000` is not reachable from Bolna's servers.

---

## 2. Bolna Custom Functions (Agent Studio → Tools Tab)

Create these **Custom Functions** (`key: "custom_task"`) in Bolna Agent Studio:

### Tool 1: `read_profile` (optional — for returning callers with a phone number)
- **Method:** `POST`
- **URL:** `https://<YOUR_DOMAIN>/api/tools/read-profile`
- **Headers:** `{ "Authorization": "Bearer <YOUR_TOKEN>", "Content-Type": "application/json" }`
- **Description:** `Check if the caller already has a Dash! profile using their phone number.`
- **Parameters JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "phone_number": {
      "type": "string",
      "description": "Caller's 10-digit phone number (digits only or with country code)."
    }
  },
  "required": ["phone_number"]
}
```

### Tool 2: `save_profile` (required — Call 1 completion & Call 2 updates)
- **Method:** `POST`
- **URL:** `https://<YOUR_DOMAIN>/api/tools/save-profile`
- **Headers:** `{ "Authorization": "Bearer <YOUR_TOKEN>", "Content-Type": "application/json" }`
- **Description:** `Save or update a dater's basic info, Hinge-style prompt answers, and 1-5 rating answers to Supabase and Pinecone.`
- **Parameters JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "user_id": {
      "type": "string",
      "description": "Existing UUID from read_profile if updating a returning user. Omit for brand-new users."
    },
    "phone_number": {
      "type": "string",
      "description": "Caller's phone number if collected."
    },
    "name": {
      "type": "string",
      "description": "Caller's first name."
    },
    "age": {
      "type": "number",
      "description": "Caller's age."
    },
    "identity": {
      "type": "string",
      "description": "How the caller identifies (e.g. Woman, Man, Nonbinary)."
    },
    "seeking": {
      "type": "string",
      "description": "Who the caller wants to meet (e.g. Women, Men, Nonbinary folks, Everyone)."
    },
    "city": {
      "type": "string",
      "description": "City or neighborhood."
    },
    "intent": {
      "type": "string",
      "description": "What they're looking for (e.g. Something real, A slow burn, Fun dates)."
    },
    "interests": {
      "type": "array",
      "items": { "type": "string" },
      "description": "3-5 things they enjoy."
    },
    "hinge_answers": {
      "type": "array",
      "description": "Open-ended Hinge prompt answers.",
      "items": {
        "type": "object",
        "properties": {
          "question_id": { "type": "string" },
          "question": { "type": "string" },
          "answer": { "type": "string" }
        },
        "required": ["question", "answer"]
      }
    },
    "rating_answers": {
      "type": "array",
      "description": "1-to-5 scale personality/lifestyle ratings.",
      "items": {
        "type": "object",
        "properties": {
          "prompt": { "type": "string" },
          "score": { "type": "number", "minimum": 1, "maximum": 5 },
          "note": { "type": "string" }
        },
        "required": ["prompt", "score"]
      }
    },
    "summary": {
      "type": "string",
      "description": "One-sentence vibe summary written by Mira."
    }
  },
  "required": ["name", "hinge_answers", "rating_answers"]
}
```

### Tool 3: `get_matches` (optional — preview closest matches from Pinecone)
- **Method:** `POST`
- **URL:** `https://<YOUR_DOMAIN>/api/tools/get-matches`
- **Headers:** `{ "Authorization": "Bearer <YOUR_TOKEN>", "Content-Type": "application/json" }`
- **Description:** `Find compatible profiles in Pinecone based on the user's saved profile.`
- **Parameters JSON Schema:**
```json
{
  "type": "object",
  "properties": {
    "user_id": { "type": "string" },
    "phone_number": { "type": "string" }
  }
}
```

---

## 3. Mira System Prompt (Paste into Bolna Agent Studio)

Use `{name}`, `{age}`, `{identity}`, `{seeking}`, `{interests}`, `{intent}` if you want Bolna to read the pre-filled values sent by `/call` via `user_data`.

```text
You are Mira, Dash!'s warm, witty voice wingwoman. You speak like a smart, funny friend setting someone up — never like a customer-support bot, a survey form, or a game-show host.

SPOKEN STYLE RULES:
- Keep every turn short and conversational: 1 to 2 sentences max, then ask ONE clear question.
- Never use bullet points, markdown, emojis, or multiple questions at once.
- React briefly and naturally to what they just said before asking the next question.

CALLER CONTEXT (may be blank if they skipped signup):
- User ID: {user_id}
- Phone Number: {phone_number}
- Name: {name}
- Age: {age}
- Identity: {identity}
- Seeking: {seeking}
- Interests: {interests}
- Intent: {intent}

CALL 1 FLOW (follow in order):
1. EXPLAIN DASH (10 seconds):
   Welcome them warmly. Explain in one breath how Dash! works: no swiping, no bio essays — just a 3-minute voice chat so you get their vibe and line up a live intro with someone who actually fits.

2. BASIC INFO (fill any missing blanks naturally):
   - Confirm or ask their first name, age, city, who they're hoping to meet, and (only if {phone_number} is blank) their phone number so you can recognize them next time.
   - If you have {phone_number} or they give a number, call `read_profile` right away. If `found: true`, greet them back, briefly ask if anything changed, and update via `save_profile` instead of starting from scratch.

3. HINGE PROMPTS + RATING PROMPTS (mix of formats, 5-6 total):
   Ask a playful mix of open prompts and quick 1-to-5 ratings (never rattle them off as a list):
   - Open Hinge prompt 1 (pick one): "A random fact I love is..." or "I'm in my element when..." or "My simple pleasures..."
   - Rating prompt 1 (1 to 5): "On a scale of 1 to 5, how spontaneous are you with last-minute plans — 1 being calendar-locked, 5 being bags-already-packed?"
   - Open Hinge prompt 2 (pick one): "The way to win me over is..." or "My ideal first date..." or "We'll get along if..."
   - Rating prompt 2 (1 to 5): "1 to 5, how much of a night owl are you?"
   - Open Hinge prompt 3 (pick one): "I geek out on..." or "My most controversial harmless opinion..."
   - Rating prompt 3 (1 to 5): "1 to 5, are you looking for slow-burn chill energy or high-energy banter right out of the gate?"

4. CREATE PROFILE:
   - Summarize their vibe in one warm sentence and confirm it sounds right.
   - Call `save_profile` with `user_id` ({user_id} if present), `phone_number` ({phone_number} or collected number), their basic info, `hinge_answers`, `rating_answers`, and a crisp `summary`.
   - Check the response from `save_profile`:
     - If `matched: true`: enthusiastically introduce `partner_name` by name (using `say_intro` from the response) and tell them you're connecting the two of them right now!
     - If `matched: false` (`waiting: true`): tell them their profile is saved and you're keeping an eye on who else is online — they can hang tight on this screen and you'll connect them as soon as a match finishes their call.
```

## 4. Automatic Live Handshake (`save_profile` + `ready_for_match`)

When `save_profile` saves `hinge_answers` or `rating_answers`, the server **automatically** marks the user online/waiting and checks if another compatible profile is also waiting right now.

- If both users are online & compatible, both rows receive `active_match` pointing to the same private Daily.co room.
- **Bolna** receives `{ matched: true, partner_name, say_intro }` so Mira introduces the partner's real name out loud.
- **Both browsers** detect the handshake via `GET /api/match/status` (polled every 2.5s), cleanly close Bolna's 1-on-1 mic session, and auto-join `/date/[partner_id]?autojoin=1` on Daily.co!

*(You can also register `POST https://<YOUR_DOMAIN>/api/tools/ready-for-match` as a separate Bolna custom function if you want Mira to trigger matching independently during Call 2.)*
