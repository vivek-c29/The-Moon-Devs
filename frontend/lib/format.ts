// Turns each result section into plain text for the clipboard.

import type { Description, ReleaseKit } from "./api";

export const titlesText = (titles: string[]): string => titles.join("\n");

export const descriptionText = (d: Description): string => [d.hook, d.summary, d.cta].join("\n\n");

export const hashtagsText = (hashtags: string[]): string => hashtags.join(" ");

export const thumbnailText = (texts: string[]): string => texts.join("\n");

/**
 * Ready to paste into YouTube Studio: the chosen title, then the full description with the
 * hashtags at the end (YouTube shows the first 3 hashtags above the video title).
 */
export const copyAllText = (kit: ReleaseKit, titleIndex: number): string =>
  [kit.titles[titleIndex] ?? kit.titles[0], descriptionText(kit.description), hashtagsText(kit.hashtags)].join("\n\n");

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/** Counts characters the way people see them: an emoji or a Devanagari letter with its vowel sign counts as 1. */
export const charCount = (text: string): number => Array.from(graphemes.segment(text)).length;
