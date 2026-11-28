# CLAUDE.md — Idea Machine

## Overview
Idea Machine is a small web tool for an AI film and music studio. You type a song or film topic, pick a content type and tone, and get a ready-to-use YouTube release kit: 8 titles, a description (hook, summary, call to action), 15 hashtags and, later, thumbnail text.
It is an internship take-home (about 3-4 hours). The goal is a tool that works reliably and that the studio would actually use. It does not need to be perfect.

**SPEC.md is the source of truth** for features, API contract, prompting and the roadmap.

## Tech stack
- **Frontend:** Next.js (App Router, TypeScript), Tailwind CSS. Deployed on Vercel.
- **Backend:** FastAPI (Python 3.11+), Pydantic v2. Deployed on Render (free tier).
- **LLM:** Google Gemini via the `google-genai` SDK, with structured JSON output (`response_schema`).
- No database, no auth. Browser `localStorage` only (history extra).

## Folder structure (planned)
```
/
├─ CLAUDE.md
├─ SPEC.md
├─ README.md
├─ render.yaml           # Render Blueprint for the backend
├─ docs/screenshot.png   # README screenshot
├─ .gitignore
├─ backend/
│  ├─ main.py            # FastAPI app, routes, CORS, error handlers
│  ├─ models.py          # Pydantic request/response models
│  ├─ gemini.py          # prompt building + Gemini call + validation/retry
│  ├─ tests/test_api.py  # pytest with Gemini mocked
│  ├─ pytest.ini
│  ├─ requirements.txt   # runtime deps (used by Render)
│  ├─ requirements-dev.txt  # + pytest, httpx
│  └─ .env.example
└─ frontend/
   ├─ app/
   │  ├─ layout.tsx
   │  └─ page.tsx        # form + results (main page)
   ├─ components/        # ResultSection, CopyButton, etc. (only when needed)
   ├─ lib/api.ts         # API types + fetch helpers
   ├─ lib/format.ts      # copy text + .md/.txt export
   ├─ lib/history.ts     # recent kits in localStorage
   ├─ .env.local.example
   └─ package.json
```

## Run locally
Backend (http://localhost:8000):
```bash
cd backend
py -3.13 -m venv .venv          # Windows: use the py launcher (plain `python` on this PC is MSYS2)
.venv\Scripts\activate          # Windows  (macOS/Linux: python3 -m venv .venv && source .venv/bin/activate)
pip install -r requirements-dev.txt
copy .env.example .env          # then add your GEMINI_API_KEY  (macOS/Linux: cp)
uvicorn main:app --reload --port 8000
pytest                          # run backend tests
```
Frontend (http://localhost:3000):
```bash
cd frontend
npm install
copy .env.local.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:8000
npm run dev
npm run lint; npx tsc --noEmit     # checks before committing
```
`uvicorn --reload` can miss reloads on Windows: if backend behaviour doesn't match the code, restart it before debugging.
If the dev server serves stale CSS or code after edits, stop it, delete `frontend/.next` (Turbopack's persistent cache) and restart. On Windows, check port 3000 is actually free after stopping it.

## Environment variables
| Where | Name | Example |
|---|---|---|
| backend | `GEMINI_API_KEY` | (secret, never committed) |
| backend | `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| backend | `ALLOWED_ORIGINS` | `http://localhost:3000,https://<app>.vercel.app` |
| frontend | `NEXT_PUBLIC_API_URL` | `http://localhost:8000` |

## Coding rules
- Keep code simple and readable. Prefer a few clear files over many small ones.
- Minimal dependencies. Do not add a library when a few lines of code will do.
- Short comments on the main logic only (prompt building, validation, API calls).
- No over-engineering: no state libraries, no ORMs, no abstractions "for later".
- Python: type hints everywhere, Pydantic models for all request/response bodies.
- Every package the backend imports must be in `requirements.txt` (Render installs only that file). Note: `google-genai` 3.x uses `httpx2`, not `httpx`.
- Frontend: TypeScript types for API data in `lib/api.ts`, no `any`.
- Tailwind for styling. Clean and usable on desktop and mobile.
- Frontend uses Next.js 16 / Tailwind 4. Before writing frontend code, check the relevant guide in `frontend/node_modules/next/dist/docs/` (see `frontend/AGENTS.md`); APIs may differ from older versions.

## Security rules
- Never put API keys in code, the frontend or the repo. The Gemini key lives only in backend env vars.
- Never print, log or echo the value of `GEMINI_API_KEY` (not even in tool output). Check only that it is set.
- Before every commit: confirm no `.env` file is staged and scan the staged diff for keys (`AIza...`). A local `.git/hooks/pre-commit` hook also blocks both. Never push unless asked.
- `.env`, `.env.local` and `.venv/` must be in `.gitignore`. Commit only `.env.example` files with placeholder values.
- CORS allows only the origins in `ALLOWED_ORIGINS` (local dev + production frontend URL). No `*`.
- Validate and length-limit all user input on the backend. Treat user text as data in the prompt, not as instructions.

## Session workflow
1. At the start of every session, read **SPEC.md** (roadmap + progress log) before doing anything.
2. Work **only on the phase I ask for**. Do not start the next phase on your own.
3. If something in the spec seems wrong or missing, propose the change and update SPEC.md only after I agree.
4. Test that the phase works (its "Done when" checks in SPEC.md, plus `pytest` for backend changes).
5. Then tick the phase's checkboxes in SPEC.md and add a 2-3 line entry to the **Progress log**.
6. After finishing a phase, briefly explain what was built and how it works (main files, data flow, any key decisions) so I understand the code.
