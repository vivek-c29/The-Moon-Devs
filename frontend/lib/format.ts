// Turns each result section into plain text for the clipboard.

import type { Description } from "./api";

export const titlesText = (titles: string[]): string => titles.join("\n");

export const descriptionText = (d: Description): string => [d.hook, d.summary, d.cta].join("\n\n");

export const hashtagsText = (hashtags: string[]): string => hashtags.join(" ");
