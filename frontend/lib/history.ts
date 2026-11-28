// Recent generations, saved in the browser (localStorage). Nothing is sent to a server.
// Exposed as a tiny store for React's useSyncExternalStore, so the page reads it safely after hydration.

import type { GenerateRequest, ReleaseKit } from "./api";

export type HistoryEntry = {
  id: string;
  createdAt: number; // ms since epoch
  request: GenerateRequest;
  kit: ReleaseKit;
};

const STORAGE_KEY = "idea-machine-history-v1";
const MAX_ENTRIES = 10;
const EMPTY: HistoryEntry[] = [];

let cache: HistoryEntry[] | null = null; // parsed once, then kept in memory
const listeners = new Set<() => void>();

/** Reads saved entries, skipping anything malformed (e.g. edited by hand or from an older version). */
function read(): HistoryEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isEntry).slice(0, MAX_ENTRIES) : [];
  } catch {
    return []; // storage blocked (private mode) or corrupted JSON
  }
}

function write(entries: HistoryEntry[]): void {
  cache = entries;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Storage full or blocked: keep the in-memory list, history is a nice-to-have.
  }
  listeners.forEach((notify) => notify());
}

// --- useSyncExternalStore API ---

export function subscribeHistory(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function getHistory(): HistoryEntry[] {
  cache ??= read();
  return cache;
}

export const getServerHistory = (): HistoryEntry[] => EMPTY; // no localStorage while prerendering

// --- Changes ---

/** Saves a new generation at the top (newest first), keeps the last 10, and returns its id. */
export function addToHistory(request: GenerateRequest, kit: ReleaseKit): string {
  const entry: HistoryEntry = { id: crypto.randomUUID(), createdAt: Date.now(), request, kit };
  write([entry, ...getHistory()].slice(0, MAX_ENTRIES));
  return entry.id;
}

/** Replaces the kit of an existing entry (after a section is regenerated). */
export function updateHistoryKit(id: string, kit: ReleaseKit): void {
  write(getHistory().map((e) => (e.id === id ? { ...e, kit } : e)));
}

export function clearHistory(): void {
  write([]);
}

/** "just now", "5 min ago", "3 h ago", or a date for older entries. */
export function timeAgo(createdAt: number, now = Date.now()): string {
  const minutes = Math.floor((now - createdAt) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} h ago`;
  return new Date(createdAt).toLocaleDateString();
}

function isEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== "object" || value === null) return false;
  const e = value as Record<string, unknown>;
  const kit = e.kit as Record<string, unknown> | undefined;
  const req = e.request as Record<string, unknown> | undefined;
  return (
    typeof e.id === "string" &&
    typeof e.createdAt === "number" &&
    typeof req?.topic === "string" &&
    Array.isArray(kit?.titles) &&
    Array.isArray(kit?.hashtags) &&
    Array.isArray(kit?.thumbnail_texts) &&
    typeof kit?.description === "object"
  );
}
