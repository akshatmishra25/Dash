# Dash

## How to create the DOC?

Add the yaml frontmatter with fields =
1. `user-id`
2. `phone-number`

Then followed by the list of questions and answers in the format =

```
Q. [NMM] <question test>
A. <Answer>
```

Interleaved with newlines.
Each question has the format = `Q.` marker to suggest the starting of the question followed by another marker `[NMM]` where `N` is the number between 1 and 2 while `MM` indicates the number of the question. List of questions is under the `/static/hinge-prompts-and-questions.md`.

Sample question-answer list = 

```md
Q. [11] A random fact I love is…
A. A day on Venus is longer than a year on Venus. Space is weird.

Q. [166] I'm in my element when…
A. When I'm having long conversations that somehow turn into 3 AM.
```

## MCP server

The project exposes an MCP server (Streamable HTTP) at `/api/mcp` via `mcp-handler`.

### Setup

- Index `dash-profiles` (cosine metric) with integrated embedding on the `chunk_text` field, using the OpenAI `text-embedding-3-small` model (dimension 512). The text field also serves full-text search.
- Required env vars: `PINECONE_API_KEY` and `MCP_TOKEN` (the shared bearer token used for MCP authentication).

### Tools

| Tool | Input | Description |
| --- | --- | --- |
| `save_profile` | `{ profile: string }` | Save a profile doc (YAML frontmatter with `user-id`, `phone-number`, then Q/A content) to the vector DB. The `user-id` from the frontmatter is used as the document `_id`. |
| `get_match` | `{ profile: string }` | Run a cosine similarity search on the vector DB for the given profile, excluding the querying user's own profile (top 5). |
| `read_profile` | `{ phone_number: number }` | Get the profile from the `profiles` table for the given phone number. |
| `update_profile` | `{ profile: string }` | Update the profile stored in the DB for the given user-id. The profile doc should preserve the original and add new things to create the updated document. |

### How to test

Start the dev server (`npm run dev`), then call the tools over Streamable HTTP, e.g.:

```bash
npx @modelcontextprotocol/inspector@latest --cli http://localhost:3000/api/mcp \
  --transport http --method tools/call \
  --tool-name save_profile \
  --tool-arg 'profile=<profile doc as a string>' \
  --header "Authorization: Bearer <MCP_TOKEN value>"
```

Example `save_profile` argument (profile doc with frontmatter):

```md
---
user-id: uuid-111
phone-number: 1234567890
---

Q. [11] A random fact I love is…
A. A day on Venus is longer than a year on Venus. Space is weird.
```

After saving profiles, `get_match` with any profile doc returns the closest matches (cosine score + stored text) from the vector DB, excluding the querying user's own profile.

For `update_profile`, pass the updated doc (keeping the same `user-id` in the frontmatter) with the original content preserved and any new questions/answers added:

```md
---
user-id: uuid-111
phone-number: 1234567890
---

Q. [11] A random fact I love is…
A. A day on Venus is longer than a year on Venus. Space is weird.

Q. [200] A new fact I learned…
A. The Moon is tidally locked.
```

## Bolna AI Webcall

Browser-based voice calls with Mira are powered by [`@bolna/web-call`](https://www.npmjs.com/package/@bolna/web-call) over WebRTC.

### Setup

- Set `BOLNA_API_KEY` (your private `bn-` key from Bolna Developers → API Keys) and `BOLNA_AGENT_ID` in `.env.local` (see `.env.sample`). Never expose `BOLNA_API_KEY` to the browser.
- `GET /api/bolna-session` returns `{ configured: boolean }` so `/call` knows whether live calling is available.
- `POST /api/bolna-session` securely proxies session minting to `https://api.bolna.ai/web-call/freeswitch-session` and forwards optional `user_data` (name, age, identity, seeking, interests, intent) from the sign-up profile.
- When `BOLNA_API_KEY` / `BOLNA_AGENT_ID` are not set, `/call` stays in the simulated demo flow automatically.
- For **Call 1 tool calling & system prompt setup** (saving profiles to Supabase + Pinecone via `/api/tools/*`), see [docs/bolna-call-1.md](docs/bolna-call-1.md).

## Daily.co Live Date Rooms (Milestone 2)

Two matched daters connect in a private, audio-only WebRTC room powered by [Daily.co](https://www.daily.co/) (`10,000` free participant mins/mo, no card required).

- Set `DAILY_API_KEY` (from Daily Dashboard → Developers → API Keys) in `.env.local` and your production hosting env vars.
- `POST /api/date-room` creates or reuses a deterministic private 2-person room (`dash-<hash>`) for the pair and returns a short-lived meeting token.
- From `/profile`, both matched users click **Start voice date** (`/date/[partnerId]`) to drop straight into the same audio room with a 5-minute countdown timer and Mira's icebreakers.

### HTTP API equivalents

Each MCP tool also has a plain HTTP route (POST with a JSON body). They require the `X-API-Key` header, set to the value of the `API_KEY_KEY` env var.

- `POST /api/save_profile` with `{ "profile": "<profile doc>" }` — same as `save_profile`.
- `POST /api/update_profile` with `{ "profile": "<profile doc>" }` — same as `update_profile`.
- `POST /api/get_match` with `{ "profile": "<profile doc>" }` — same as `get_match`; returns `{ matches: [...] }`.
- `GET /api/profile?phone_number=<number>` with the `X-API-Key: API_KEY_KEY` header — same as `read_profile`.

Example for `/api/get_match`:

```bash
curl -X POST http://localhost:3000/api/get_match \
  -H "Content-Type: application/json" \
  -H "x-api-key: $API_KEY_KEY" \
  -d '{"profile":"---\nuser-id: uuid-999\nphone-number: 0000000000\n---\n\nQ. [5] What is love?\nA. Something."}'
```
