"""Idea Machine API: FastAPI app, routes, CORS and error handling."""

import logging
import os
from collections.abc import Callable
from typing import TypeVar

from dotenv import load_dotenv
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from gemini import GenerationError, generate_kit, regenerate_section
from models import GenerateRequest, RegenerateRequest, RegenerateResponse, ReleaseKit

load_dotenv()  # reads backend/.env locally; on Render the env vars are set in the dashboard

logger = logging.getLogger("idea_machine")

app = FastAPI(title="Idea Machine API")

# Only the frontend origins listed in ALLOWED_ORIGINS may call the API (comma-separated).
allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


# --- Error handling: every error is returned as {"detail": "<message for the user>"} ---

@app.exception_handler(GenerationError)
def handle_generation_error(_: Request, exc: GenerationError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})


@app.exception_handler(RequestValidationError)
def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
    """Turn FastAPI's list of validation errors into one readable message (status 400)."""
    first = exc.errors()[0] if exc.errors() else {}
    field = first.get("loc", ["", ""])[-1]
    kind = first.get("type", "")

    if field == "topic" and kind in ("string_too_short", "missing"):
        message = "Please enter a topic."
    elif field == "topic" and kind == "string_too_long":
        message = "Topic is too long (max 200 characters)."
    elif field == "context" and kind == "string_too_long":
        message = "Extra details are too long (max 2000 characters)."
    elif field in ("content_type", "tone", "language", "section"):
        message = f"Please choose a valid {str(field).replace('_', ' ')}."
    else:
        message = "Invalid request. Please check your input."
    return JSONResponse(status_code=400, content={"detail": message})


# --- Routes ---

@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


T = TypeVar("T")


def run_safely(action: Callable[[], T]) -> T:
    """Run a route's work; turn unexpected crashes into a clean 500 instead of leaking details."""
    try:
        return action()
    except GenerationError:
        raise
    except Exception:
        # Converted here (not in a global handler) so the response still passes through CORS.
        logger.exception("Unexpected error")
        raise GenerationError(500, "Server error. Please try again later.")


# Sync routes: FastAPI runs them in a thread pool, so the blocking Gemini call doesn't freeze the server.
@app.post("/api/generate")
def generate(req: GenerateRequest) -> ReleaseKit:
    return run_safely(lambda: generate_kit(req))


@app.post("/api/regenerate")
def regenerate(req: RegenerateRequest) -> RegenerateResponse:
    value = run_safely(lambda: regenerate_section(req))
    return RegenerateResponse(section=req.section, value=value)
