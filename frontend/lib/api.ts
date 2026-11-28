// API types (mirroring backend/models.py) and the fetch helper for the Idea Machine backend.

export type ContentType = "song" | "short_film" | "music_video";
export type Tone = "emotional" | "hype" | "dark" | "funny" | "cinematic";

export type GenerateRequest = {
  topic: string;
  content_type: ContentType;
  tone: Tone;
};

export type Description = { hook: string; summary: string; cta: string };

export type ReleaseKit = {
  titles: string[];
  description: Description;
  hashtags: string[];
};

export const CONTENT_TYPES: { value: ContentType; label: string }[] = [
  { value: "song", label: "Song" },
  { value: "short_film", label: "Short Film" },
  { value: "music_video", label: "Music Video" },
];

export const TONES: { value: Tone; label: string }[] = [
  { value: "emotional", label: "Emotional" },
  { value: "hype", label: "Hype" },
  { value: "dark", label: "Dark" },
  { value: "funny", label: "Funny" },
  { value: "cinematic", label: "Cinematic" },
];

export const TOPIC_MAX_LENGTH = 200;

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");
const TIMEOUT_MS = 90_000; // generous, so a free-tier server cold start (~60 s) doesn't time out

/** Fire-and-forget request that wakes the free-tier backend while the user is still typing. */
export function warmUpServer(): void {
  fetch(`${API_URL}/health`).catch(() => {
    // Ignore: this is only a warm-up. Real errors are shown when the user clicks Generate.
  });
}

/** An error whose message is safe and friendly to show in the UI. */
export class ApiError extends Error {}

export async function generateKit(req: GenerateRequest): Promise<ReleaseKit> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError("The server took too long to respond. Please try again.");
    }
    throw new ApiError("Can't reach the server. Check your connection and try again.");
  }

  const data: unknown = await res.json().catch(() => null);

  // The backend always sends errors as {"detail": "<message for the user>"}.
  if (!res.ok) {
    const detail = isObject(data) && typeof data.detail === "string" ? data.detail : null;
    throw new ApiError(detail ?? `Something went wrong (error ${res.status}). Please try again.`);
  }
  if (!isReleaseKit(data)) {
    throw new ApiError("The server sent an unexpected response. Please try again.");
  }
  return data;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isReleaseKit(data: unknown): data is ReleaseKit {
  return (
    isObject(data) &&
    Array.isArray(data.titles) &&
    Array.isArray(data.hashtags) &&
    isObject(data.description) &&
    typeof data.description.hook === "string"
  );
}
