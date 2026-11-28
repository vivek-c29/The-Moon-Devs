"use client";

import { useEffect, useRef, useState } from "react";

type Status = "idle" | "copied" | "failed";

const LABELS: Record<Status, string> = {
  idle: "Copy",
  copied: "Copied!",
  failed: "Copy failed. Select the text manually.",
};

export default function CopyButton({ text }: { text: string }) {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    let next: Status = "copied";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = "failed"; // e.g. clipboard blocked by the browser or a non-HTTPS page
    }
    setStatus(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus("idle"), next === "copied" ? 1500 : 4000);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`shrink-0 rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
        status === "copied"
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
          : status === "failed"
            ? "border-red-500/40 bg-red-500/10 text-red-300"
            : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white"
      }`}
    >
      {LABELS[status]}
    </button>
  );
}
