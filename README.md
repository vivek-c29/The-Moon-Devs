# Idea Machine

Turn a song or film idea into a ready-to-post YouTube release kit: **8 titles, a description (hook, summary, call to action) and 15 hashtags**, in the tone you pick. Built for a small AI film and music studio that releases content every week.

**Live demo:** https://the-moon-devs.vercel.app
**API health:** https://idea-machine-api.onrender.com/health

> The backend runs on Render's free tier, so the first request after a quiet period can take up to a minute while the server wakes up. The app tells you when this happens.

## How to use
1. Describe the song or film in one line.
2. Pick the content type (Song, Short Film, Music Video) and the tone (Emotional, Hype, Dark, Funny, Cinematic).
3. Click **Generate** and copy each section straight into YouTube Studio.

## Tech stack
- **Frontend:** Next.js (App Router, TypeScript), Tailwind CSS, deployed on Vercel
- **Backend:** FastAPI, Pydantic, deployed on Render
- **AI:** Google Gemini with structured JSON output, validated by Pydantic on the server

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
pytest                            # optional: run the tests (no API key needed)
```

**Frontend** (http://localhost:3000)
```bash
cd frontend
npm install
cp .env.local.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
```

## Environment variables
| Where | Name | Purpose |
|---|---|---|
| backend | `GEMINI_API_KEY` | Gemini API key (secret, only on the server) |
| backend | `GEMINI_MODEL` | Gemini model name, e.g. `gemini-3.5-flash-lite` |
| backend | `ALLOWED_ORIGINS` | Comma-separated frontend URLs allowed by CORS |
| frontend | `NEXT_PUBLIC_API_URL` | Backend base URL (public, no secrets) |

The API key never reaches the browser: the frontend only talks to the backend, and the backend calls Gemini.

## API
- `GET /health` → `{"status": "ok"}`
- `POST /api/generate` with `{"topic": "...", "content_type": "song", "tone": "emotional"}` → `{"titles": [...], "description": {"hook", "summary", "cta"}, "hashtags": [...]}`

Errors always come back as `{"detail": "a message you can show the user"}`. See [SPEC.md](SPEC.md) for the full contract.
