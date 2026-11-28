"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import ResultCard from "@/components/ResultCard";
import {
  ApiError,
  CONTENT_TYPES,
  TONES,
  TOPIC_MAX_LENGTH,
  generateKit,
  warmUpServer,
  type ContentType,
  type ReleaseKit,
  type Tone,
} from "@/lib/api";
import { descriptionText, hashtagsText, titlesText } from "@/lib/format";

export default function Home() {
  const [topic, setTopic] = useState("");
  const [contentType, setContentType] = useState<ContentType>("song");
  const [tone, setTone] = useState<Tone>("emotional");
  const [kit, setKit] = useState<ReleaseKit | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false); // request is taking long: probably a server cold start
  const resultsRef = useRef<HTMLDivElement>(null);

  // Start waking the backend as soon as the page opens (free hosting sleeps when idle).
  useEffect(() => warmUpServer(), []);

  const canSubmit = topic.trim().length > 0 && !loading;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError(null);
    const slowTimer = setTimeout(() => setSlow(true), 5000);
    try {
      const result = await generateKit({ topic: topic.trim(), content_type: contentType, tone });
      setKit(result);
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
    } catch (err) {
      // Keep the previous results on screen; only show the error.
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  }

  // Enter submits, Shift+Enter adds a new line. Ignore Enter while an IME (e.g. Hindi typing) is composing.
  function handleTopicKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-16">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Idea <span className="text-violet-400">Machine</span>
        </h1>
        <p className="mt-2 text-zinc-400">
          Describe your song or film. Get YouTube titles, a description and hashtags in seconds.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <label htmlFor="topic" className="text-sm font-medium text-zinc-200">
              Topic
            </label>
            <span className="text-xs text-zinc-500">
              {topic.length}/{TOPIC_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onKeyDown={handleTopicKeyDown}
            maxLength={TOPIC_MAX_LENGTH}
            rows={3}
            placeholder="e.g. a lo-fi song about missing home during monsoon"
            className="w-full resize-none rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
          />
        </div>

        <OptionGroup label="Content type" options={CONTENT_TYPES} value={contentType} onChange={setContentType} />
        <OptionGroup label="Tone" options={TONES} value={tone} onChange={setTone} />

        <button
          type="submit"
          disabled={!canSubmit}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-3 font-medium text-white transition-colors hover:bg-violet-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
        >
          {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
          {loading ? "Generating…" : kit ? "Generate again" : "Generate release kit"}
        </button>
        {slow && (
          <p aria-live="polite" className="text-center text-sm text-amber-300/90">
            Waking up the server (free hosting). The first request can take up to a minute…
          </p>
        )}
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <div ref={resultsRef} className="scroll-mt-6">
        {loading && !kit && <ResultsSkeleton />}
        {kit && (
          <div className={`mt-8 space-y-5 transition-opacity ${loading ? "opacity-50" : ""}`}>
            <ResultCard title="Titles" copyText={titlesText(kit.titles)}>
              <ol className="space-y-2">
                {kit.titles.map((title, i) => (
                  <li key={i} className="flex gap-3 text-zinc-100">
                    <span className="w-5 shrink-0 text-right text-zinc-500">{i + 1}.</span>
                    <span>{title}</span>
                  </li>
                ))}
              </ol>
            </ResultCard>

            <ResultCard title="Description" copyText={descriptionText(kit.description)}>
              <div className="space-y-3 text-zinc-200">
                <p className="font-medium text-zinc-100">{kit.description.hook}</p>
                <p>{kit.description.summary}</p>
                <p className="text-zinc-300">{kit.description.cta}</p>
              </div>
            </ResultCard>

            <ResultCard title="Hashtags" copyText={hashtagsText(kit.hashtags)}>
              <ul className="flex flex-wrap gap-2">
                {kit.hashtags.map((tag) => (
                  <li key={tag} className="rounded-full bg-violet-500/10 px-3 py-1 text-sm text-violet-300">
                    {tag}
                  </li>
                ))}
              </ul>
            </ResultCard>
          </div>
        )}
      </div>
    </main>
  );
}

type OptionGroupProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

/** A row of pill buttons that works like a radio group. */
function OptionGroup<T extends string>({ label, options, value, onChange }: OptionGroupProps<T>) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-zinc-200">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
              value === option.value
                ? "border-violet-500 bg-violet-500/15 text-violet-200"
                : "border-zinc-700 text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Grey placeholder cards shown during the first generation. */
function ResultsSkeleton() {
  return (
    <div className="mt-8 space-y-5" aria-hidden>
      {[8, 4, 3].map((lines, i) => (
        <div key={i} className="animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <div className="mb-4 h-3 w-24 rounded bg-zinc-800" />
          {Array.from({ length: lines }, (_, j) => (
            <div key={j} className="mb-2 h-3 rounded bg-zinc-800" style={{ width: `${90 - ((j * 13) % 35)}%` }} />
          ))}
        </div>
      ))}
    </div>
  );
}
