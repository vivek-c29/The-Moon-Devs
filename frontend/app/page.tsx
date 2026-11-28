"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type SubmitEvent } from "react";

import CopyButton from "@/components/CopyButton";
import ResultCard from "@/components/ResultCard";
import {
  ApiError,
  CONTENT_TYPES,
  CONTEXT_MAX_LENGTH,
  LANGUAGES,
  TITLE_MAX_LENGTH,
  TONES,
  TOPIC_MAX_LENGTH,
  generateKit,
  regenerateSection,
  warmUpServer,
  type ContentType,
  type GenerateRequest,
  type Language,
  type ReleaseKit,
  type Section,
  type Tone,
} from "@/lib/api";
import {
  charCount,
  copyAllText,
  descriptionText,
  downloadFile,
  exportFileName,
  hashtagsText,
  kitToDocument,
  platformText,
  settingsLabel,
  thumbnailText,
  titlesText,
} from "@/lib/format";
import {
  addToHistory,
  clearHistory,
  getHistory,
  getServerHistory,
  subscribeHistory,
  timeAgo,
  updateHistoryKit,
  type HistoryEntry,
} from "@/lib/history";

const toMessage = (err: unknown): string =>
  err instanceof ApiError ? err.message : "Something went wrong. Please try again.";

export default function Home() {
  const [topic, setTopic] = useState("");
  const [context, setContext] = useState("");
  const [showContext, setShowContext] = useState(false);
  const [contentType, setContentType] = useState<ContentType>("song");
  const [tone, setTone] = useState<Tone>("emotional");
  const [language, setLanguage] = useState<Language>("english");

  const [kit, setKit] = useState<ReleaseKit | null>(null);
  const [kitRequest, setKitRequest] = useState<GenerateRequest | null>(null); // inputs that made `kit`
  const [selectedTitle, setSelectedTitle] = useState(0); // used by "Copy all" and exports

  // Saved in localStorage; empty during prerender, real list after hydration.
  const history = useSyncExternalStore(subscribeHistory, getHistory, getServerHistory);
  const [historyId, setHistoryId] = useState<string | null>(null); // history entry shown on screen

  const [loading, setLoading] = useState(false);
  const [regenerating, setRegenerating] = useState<Section | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slow, setSlow] = useState(false); // request is taking long: probably a server cold start
  const resultsRef = useRef<HTMLDivElement>(null);

  // Start waking the backend as soon as the page opens (free hosting sleeps when idle).
  useEffect(() => warmUpServer(), []);

  const busy = loading || regenerating !== null;
  const canSubmit = topic.trim().length > 0 && !busy;

  const scrollToResults = () =>
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    const request: GenerateRequest = { topic: topic.trim(), content_type: contentType, tone, language };
    if (context.trim()) request.context = context.trim();

    setLoading(true);
    setError(null);
    const slowTimer = setTimeout(() => setSlow(true), 5000);
    try {
      const result = await generateKit(request);
      setKit(result);
      setKitRequest(request);
      setSelectedTitle(0);
      setHistoryId(addToHistory(request, result));
      scrollToResults();
    } catch (err) {
      setError(toMessage(err)); // keep the previous results on screen; only show the error
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setLoading(false);
    }
  }

  // Regenerate one section with the same inputs that produced the kit, keeping the other sections.
  async function handleRegenerate(section: Section) {
    if (!kit || !kitRequest || busy) return;
    setRegenerating(section);
    setError(null);
    try {
      const value = await regenerateSection(kitRequest, section, kit);
      const updated: ReleaseKit = { ...kit, [section]: value };
      setKit(updated);
      if (section === "titles") setSelectedTitle(0);
      if (historyId) updateHistoryKit(historyId, updated);
    } catch (err) {
      setError(toMessage(err));
    } finally {
      setRegenerating(null);
    }
  }

  // Bring back a saved kit and the inputs that made it.
  function restore(entry: HistoryEntry) {
    if (busy) return;
    const r = entry.request;
    setTopic(r.topic);
    setContentType(r.content_type);
    setTone(r.tone);
    setLanguage(r.language ?? "english");
    setContext(r.context ?? "");
    setShowContext(Boolean(r.context));
    setKit(entry.kit);
    setKitRequest(r);
    setHistoryId(entry.id);
    setSelectedTitle(0);
    setError(null);
    scrollToResults();
  }

  function exportKit(extension: "md" | "txt") {
    if (!kit || !kitRequest) return;
    const content = kitToDocument(kit, kitRequest, selectedTitle, extension === "md");
    downloadFile(content, exportFileName(kitRequest.topic, extension), extension === "md" ? "text/markdown" : "text/plain");
  }

  // Enter submits, Shift+Enter adds a new line. Ignore Enter while an IME (e.g. Hindi typing) is composing.
  function handleTopicKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  }

  const cardProps = (section: Section) => ({
    onRegenerate: () => handleRegenerate(section),
    regenerating: regenerating === section,
    busy,
  });

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-16">
      <header className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Idea <span className="text-violet-400">Machine</span>
        </h1>
        <p className="mt-2 text-zinc-400">
          Describe your song or film. Get YouTube titles, a description, hashtags and thumbnail text in seconds.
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

          {showContext ? (
            <div className="mt-4">
              <div className="mb-2 flex items-baseline justify-between">
                <label htmlFor="context" className="text-sm font-medium text-zinc-200">
                  Extra details <span className="font-normal text-zinc-500">(optional)</span>
                </label>
                <span className="text-xs text-zinc-500">
                  {context.length}/{CONTEXT_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="context"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                maxLength={CONTEXT_MAX_LENGTH}
                rows={4}
                placeholder="Lyrics, a short synopsis or the artist name. Makes the results more specific."
                className="w-full resize-y rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-500 focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowContext(true)}
              className="mt-2 text-sm text-violet-300 hover:text-violet-200"
            >
              + Add details (lyrics, synopsis, artist name)
            </button>
          )}
        </div>

        <OptionGroup label="Content type" options={CONTENT_TYPES} value={contentType} onChange={setContentType} />
        <OptionGroup label="Tone" options={TONES} value={tone} onChange={setTone} />
        <OptionGroup label="Language" options={LANGUAGES} value={language} onChange={setLanguage} />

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

      {history.length > 0 && (
        <details className="group mt-4 rounded-xl border border-zinc-800 bg-zinc-900/40">
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3 text-sm text-zinc-300">
            <span>
              Recent <span className="text-zinc-500">({history.length})</span>
            </span>
            <span className="text-zinc-500 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="space-y-1 px-3 pb-3">
            {history.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => restore(entry)}
                  disabled={busy}
                  aria-current={entry.id === historyId}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors disabled:opacity-50 ${
                    entry.id === historyId ? "bg-violet-500/10" : "hover:bg-zinc-800/60"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-zinc-100">{entry.request.topic}</span>
                    <span className="block text-xs text-zinc-500">{settingsLabel(entry.request)}</span>
                  </span>
                  <span className="shrink-0 text-xs text-zinc-500">{timeAgo(entry.createdAt)}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-zinc-800 px-5 py-2 text-right">
            <button
              type="button"
              onClick={() => {
                clearHistory();
                setHistoryId(null);
              }}
              className="text-xs text-zinc-500 hover:text-red-300"
            >
              Clear history
            </button>
          </div>
        </details>
      )}

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <div ref={resultsRef} className="scroll-mt-6">
        {loading && !kit && <ResultsSkeleton />}
        {kit && (
          <div className={`mt-8 space-y-5 transition-opacity ${loading ? "opacity-50" : ""}`}>
            <div className="flex flex-col gap-3 rounded-xl border border-violet-500/30 bg-violet-500/5 p-4">
              <p className="text-sm text-zinc-300">
                <span className="font-medium text-zinc-100">Ready for YouTube Studio.</span> “Copy all” gives the
                selected title, the description and the hashtags. Download saves the whole kit as a file.
              </p>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={copyAllText(kit, selectedTitle)} label="Copy all" variant="primary" />
                <button
                  type="button"
                  onClick={() => exportKit("md")}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:border-zinc-500 hover:text-white"
                >
                  Download .md
                </button>
                <button
                  type="button"
                  onClick={() => exportKit("txt")}
                  className="rounded-lg border border-zinc-700 px-3 py-2 text-sm text-zinc-300 hover:border-zinc-500 hover:text-white"
                >
                  Download .txt
                </button>
              </div>
            </div>

            <ResultCard title="Titles" copyText={titlesText(kit.titles)} {...cardProps("titles")}>
              <p className="mb-3 text-xs text-zinc-500">Click a title to use it in “Copy all”.</p>
              <ol className="space-y-1">
                {kit.titles.map((title, i) => {
                  const count = charCount(title);
                  const tooLong = count > TITLE_MAX_LENGTH;
                  const selected = i === selectedTitle;
                  return (
                    <li key={i}>
                      <button
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedTitle(i)}
                        className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                          selected ? "border-violet-500/60 bg-violet-500/10" : "border-transparent hover:bg-zinc-800/60"
                        }`}
                      >
                        <span className="w-5 shrink-0 text-right text-zinc-500">{i + 1}.</span>
                        <span className="flex-1 text-zinc-100">
                          {title}
                          {tooLong && <span className="mt-0.5 block text-xs text-red-300">May be cut off in search</span>}
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-xs tabular-nums ${
                            tooLong ? "bg-red-500/15 text-red-300" : "text-zinc-500"
                          }`}
                          title={`${count} characters (aim for ${TITLE_MAX_LENGTH} or fewer)`}
                        >
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </ResultCard>

            <ResultCard title="Description" copyText={descriptionText(kit.description)} {...cardProps("description")}>
              <div className="space-y-3 text-zinc-200">
                <p className="font-medium text-zinc-100">{kit.description.hook}</p>
                <p>{kit.description.summary}</p>
                <p className="text-zinc-300">{kit.description.cta}</p>
              </div>
            </ResultCard>

            <ResultCard title="Hashtags" copyText={hashtagsText(kit.hashtags)} {...cardProps("hashtags")}>
              <ul className="flex flex-wrap gap-2">
                {kit.hashtags.map((tag) => (
                  <li key={tag} className="rounded-full bg-violet-500/10 px-3 py-1 text-sm text-violet-300">
                    {tag}
                  </li>
                ))}
              </ul>
            </ResultCard>

            <ResultCard title="Thumbnail text" copyText={thumbnailText(kit.thumbnail_texts)} {...cardProps("thumbnail_texts")}>
              <ul className="grid gap-3 sm:grid-cols-3">
                {kit.thumbnail_texts.map((text, i) => (
                  <li
                    key={i}
                    className="flex min-h-20 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-4 text-center text-lg font-bold uppercase leading-tight tracking-wide text-zinc-50"
                  >
                    {text}
                  </li>
                ))}
              </ul>
            </ResultCard>

            {kit.platform ? (
              <ResultCard title="Shorts & Instagram" copyText={platformText(kit.platform)} {...cardProps("platform")}>
                <div className="space-y-4">
                  <PlatformItem label="YouTube Shorts title" text={kit.platform.shorts_title} />
                  <PlatformItem label="Instagram caption" text={kit.platform.instagram_caption} />
                </div>
              </ResultCard>
            ) : (
              // Kits restored from older history have no platform variants yet: offer to create them.
              <button
                type="button"
                onClick={() => handleRegenerate("platform")}
                disabled={busy}
                className="w-full rounded-xl border border-dashed border-zinc-700 p-4 text-sm text-zinc-400 hover:border-zinc-500 hover:text-zinc-200 disabled:opacity-50"
              >
                {regenerating === "platform" ? "Creating…" : "+ Create YouTube Shorts title and Instagram caption"}
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

/** One platform variant with its own Copy button. */
function PlatformItem({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-xs font-medium uppercase tracking-wider text-zinc-500">{label}</h3>
        <CopyButton text={text} />
      </div>
      <p className="whitespace-pre-line text-zinc-100">{text}</p>
    </div>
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
