// Turns result sections into plain text for the clipboard, and the whole kit into a downloadable file.

import { CONTENT_TYPES, LANGUAGES, TONES, type Description, type GenerateRequest, type Platform, type ReleaseKit } from "./api";

export const titlesText = (titles: string[]): string => titles.join("\n");

export const descriptionText = (d: Description): string => [d.hook, d.summary, d.cta].join("\n\n");

export const hashtagsText = (hashtags: string[]): string => hashtags.join(" ");

export const thumbnailText = (texts: string[]): string => texts.join("\n");

export const platformText = (p: Platform): string =>
  `YouTube Shorts title:\n${p.shorts_title}\n\nInstagram caption:\n${p.instagram_caption}`;

/**
 * Ready to paste into YouTube Studio: the chosen title, then the full description with the
 * hashtags at the end (YouTube shows the first 3 hashtags above the video title).
 */
export const copyAllText = (kit: ReleaseKit, titleIndex: number): string =>
  [kit.titles[titleIndex] ?? kit.titles[0], descriptionText(kit.description), hashtagsText(kit.hashtags)].join("\n\n");

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Counts characters the way people see them: an emoji or a Devanagari letter with its vowel sign counts as 1. */
export const charCount = (text: string): number => Array.from(graphemes.segment(text)).length;

// --- Export as a file ---

const labelOf = <T extends string>(options: { value: T; label: string }[], value: T): string =>
  options.find((o) => o.value === value)?.label ?? value;

/** One-line summary of the inputs, e.g. "Song · Emotional · Hindi". */
export const settingsLabel = (req: GenerateRequest): string =>
  [labelOf(CONTENT_TYPES, req.content_type), labelOf(TONES, req.tone), labelOf(LANGUAGES, req.language)].join(" · ");

/** The full release kit as Markdown (also readable as plain text when `markdown` is false). */
export function kitToDocument(kit: ReleaseKit, req: GenerateRequest, titleIndex: number, markdown: boolean): string {
  const h1 = (t: string) => (markdown ? `# ${t}` : `${t.toUpperCase()}\n${"=".repeat(t.length)}`);
  const h2 = (t: string) => (markdown ? `## ${t}` : `${t.toUpperCase()}\n${"-".repeat(t.length)}`);
  const item = (t: string, i: number) => `${i + 1}. ${t}`;

  const parts = [
    h1(`Release kit: ${req.topic}`),
    `${settingsLabel(req)}${req.context ? `\nDetails: ${req.context}` : ""}`,
    h2("Selected title"),
    kit.titles[titleIndex] ?? kit.titles[0],
    h2("All titles"),
    kit.titles.map(item).join("\n"),
    h2("Description"),
    descriptionText(kit.description),
    h2("Hashtags"),
    hashtagsText(kit.hashtags),
    h2("Thumbnail text"),
    kit.thumbnail_texts.map((t) => (markdown ? `- ${t}` : `* ${t}`)).join("\n"),
  ];
  if (kit.platform) {
    parts.push(h2("YouTube Shorts title"), kit.platform.shorts_title, h2("Instagram caption"), kit.platform.instagram_caption);
  }
  parts.push(markdown ? "---\n_Made with Idea Machine_" : "Made with Idea Machine");
  return parts.join("\n\n") + "\n";
}

/** A safe file name from the topic, e.g. "idea-machine-lo-fi-song-about-rain.md". */
export function exportFileName(topic: string, extension: "md" | "txt"): string {
  let slug = topic
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // drop accents: "déjà" -> "deja"
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length > 40) slug = slug.slice(0, 41).replace(/-[^-]*$/, ""); // cut at a whole word
  return `idea-machine${slug ? `-${slug}` : ""}.${extension}`;
}

/** Makes the browser download `content` as a file, with no server involved. */
export function downloadFile(content: string, fileName: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}
