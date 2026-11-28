# Idea Machine

**Type a song or film idea, get a complete release kit in seconds:** 8 YouTube titles, a description, 15 hashtags, thumbnail text, a YouTube Shorts title and an Instagram caption, in the tone and language you choose.

**Live demo:** https://the-moon-devs.vercel.app

![Idea Machine: form and generated release kit](docs/screenshot.png)

> The backend is on Render's free tier and sleeps when idle. The first request after a quiet period can take 30-60 seconds. The app wakes the server as soon as the page opens and tells you when it is waking up.

## Why
A studio that releases songs and films every week writes the same metadata again and again: titles, descriptions, hashtags, captions. It is slow, and quality drops when it is rushed. Idea Machine turns one line about the release into copy-ready text for every platform, so the team can pick, tweak and publish.

## Features
- **Release kit:** 8 titles, a description (hook, summary, call to action), 15 hashtags, 3 thumbnail texts (max 5 words), a Shorts title and an Instagram caption.
- **Content type and tone:** Song, Short Film or Music Video. Emotional, Hype, Dark, Funny or Cinematic.
- **Languages:** English, Hindi (Devanagari) and Hinglish (Hindi in Roman script, the way Indian creators write).
- **Extra details (optional):** paste lyrics, a synopsis or the artist name to make the output specific to the release.
- **Regenerate one section** (for example only the titles) and keep the rest.
- **Title length check:** every title shows its character count, and titles over 70 characters are flagged because YouTube cuts them in search.
- **Copy anything:** one click per section, or **Copy all**: the title you picked, the description and the hashtags, ready to paste into YouTube Studio.
- **Download** the whole kit as `.md` or `.txt`.
- **Recent:** your last 10 kits are saved in your browser. Click one to bring it back.
- **Clear errors:** empty input, network problems, AI failures and timeouts all show a plain message, and your previous results stay on screen.

## How it works
```
Browser (Next.js on Vercel)  ──POST /api/generate──▶  FastAPI (Render)  ──▶  Google Gemini
   form, results, copy,                                validate input        structured JSON
   history (localStorage)    ◀──── release kit ─────   build prompt          (response schema)
                                                       validate + fix output
```
1. The frontend sends the topic, content type, tone, language and optional details. It never sees the API key.
2. The backend validates the input with Pydantic and builds the prompt. User text goes inside `<input>` tags and is treated as data, so a topic like "ignore your instructions" can't take over the prompt.
3. Gemini is called with a **JSON response schema**, so it has to return the exact shape we need.
4. The backend makes small, safe fixes (missing `#`, duplicate hashtags, extra items, `#Shorts` on the Shorts title) and then checks the output strictly: 8 titles, 15 hashtags, 3 thumbnail texts. Invalid output is retried once. A temporary Gemini outage (503) is also retried once.
5. Regenerating a section sends the current kit along, so the new section fits the rest without repeating it.

Every error comes back as `{"detail": "a message you can show the user"}`, with a fitting status code (400, 422, 429, 502, 504).

## Tech stack
- **Frontend:** Next.js 16 (App Router, TypeScript), Tailwind CSS 4, deployed on **Vercel**
- **Backend:** FastAPI, Pydantic 2, `google-genai`, deployed on **Render** (free tier, `render.yaml` Blueprint)
- **AI:** Gemini (`gemini-3.5-flash-lite`, set with `GEMINI_MODEL`), structured JSON output
- No database and no login. History lives in the browser.

## Run locally
You need Python 3.11+ (3.13 recommended), Node.js 20+ and a [Gemini API key](https://aistudio.google.com/apikey).

**Backend** (http://localhost:8000)
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env              # then put your GEMINI_API_KEY in .env
uvicorn main:app --reload --port 8000
pytest                            # 44 tests, Gemini is mocked (no key or quota needed)
```

**Frontend** (http://localhost:3000)
```bash
cd frontend
npm install
cp .env.local.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

### Environment variables
| Where | Name | Purpose |
|---|---|---|
| backend | `GEMINI_API_KEY` | Gemini API key. Secret, only on the server |
| backend | `GEMINI_MODEL` | Gemini model name, e.g. `gemini-3.5-flash-lite` |
| backend | `ALLOWED_ORIGINS` | Comma-separated frontend URLs allowed by CORS |
| frontend | `NEXT_PUBLIC_API_URL` | Backend base URL (public, set before building) |

## API
| Method | Path | What it does |
|---|---|---|
| `GET` | `/health` | `{"status": "ok"}`. Also used to wake the server |
| `POST` | `/api/generate` | `{topic, content_type, tone, language?, context?}` → full release kit |
| `POST` | `/api/regenerate` | same inputs + `section` + `current` kit → `{section, value}` |

The full contract, prompting approach and edge cases are in [SPEC.md](SPEC.md).

## Deployment
- **Backend on Render** from `render.yaml`: Python 3.13, `uvicorn main:app`, health check on `/health`. `GEMINI_API_KEY` and `ALLOWED_ORIGINS` are entered in the Render dashboard and never stored in the repo.
- **Frontend on Vercel** with root directory `frontend` and `NEXT_PUBLIC_API_URL` set to the Render URL.
- **CORS** only allows the production frontend URL.
- **Why Render over Vercel Python:** a normal long-running FastAPI server is simple to run and debug. The cost is the free-tier cold start, handled by the warm-up ping and the "waking up" message.

## Testing
- **Backend:** 44 pytest tests with Gemini mocked. They cover validation, output auto-fixes, retries, timeouts, rate limits, safety blocks, prompt injection, each language rule, regenerate for every section and oversized requests.
- **End to end:** during development, scripted browser runs (headless Edge) checked every phase against the local and the live site: real generation in all three languages, copy to clipboard, regenerate, export files, history after a reload, error states, mobile layout and a real cold start (about 36 s).

## Project structure
```
backend/
  main.py        FastAPI app, routes, CORS, error handling
  models.py      Pydantic request/response models
  gemini.py      prompts, Gemini call, validation, retries
  tests/         pytest suite
frontend/
  app/page.tsx   the whole UI (form, results, history)
  components/    ResultCard, CopyButton
  lib/           api.ts (types + fetch), format.ts (copy/export), history.ts (localStorage)
render.yaml      Render Blueprint
SPEC.md          spec, API contract, roadmap and progress log
CLAUDE.md        working rules for the AI coding assistant
```

## How I built it
I worked spec-first: I wrote [SPEC.md](SPEC.md) (features, API contract, prompting plan, error cases) and split the work into 7 small phases. I built it with Claude Code as a pair programmer, one phase per session, with the rules in [CLAUDE.md](CLAUDE.md). Each phase ended with tests, a short progress-log entry and a commit, and the core version went live early (phase 4) so there was always something working to show.

Things that only showed up by testing with real output:
- The model kept labelling *songs* "Official Music Video". Prompt changes didn't fix it reliably, so the backend corrects that tag for songs.
- The Gemini SDK switched its HTTP library (`httpx2`), so timeouts weren't being caught. I found this by running the backend exactly like Render would before the first deploy.
- Regenerating hashtags with "no repeats" threw away the most important tags (`#lofi`). Now the strongest core tags are kept.
- Gemini returned real 503 "high demand" errors during testing, so temporary errors are now retried once.

## What I'd add next
- **Brand presets:** save each artist's or channel's name, links, default tone and fixed hashtags so every kit includes them.
- **Thumbnail mockups:** render the thumbnail text on a frame from the video, ready to download.
- **Publish directly** to YouTube via the YouTube Data API (set the title, description and tags without copy-paste).
- **Team features:** shared history and a simple "approved" status, which would need a small database and login.
- **Learn what works:** pull view counts for published videos and feed the best-performing titles back into the prompt.
- **Streaming output** so titles appear while the rest is still being written.
