"use client";

import { useEffect, useRef, useState } from "react";

type Status = "idle" | "copied" | "failed";

type Props = {
  text: string;
  label?: string;
  variant?: "small" | "primary";
};

export default function CopyButton({ text, label = "Copy", variant = "small" }: Props) {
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

  const shown = { idle: label, copied: "Copied!", failed: "Copy failed. Select the text manually." }[status];
  const base = variant === "primary" ? "rounded-lg px-4 py-2 text-sm" : "rounded-md px-3 py-1 text-xs";
  const colors =
    status === "copied"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
      : status === "failed"
        ? "border-red-500/40 bg-red-500/10 text-red-300"
        : variant === "primary"
          ? "border-violet-500/60 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20"
          : "border-zinc-700 text-zinc-300 hover:border-zinc-500 hover:text-white";

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className={`shrink-0 border font-medium transition-colors ${base} ${colors}`}
    >
      {shown}
    </button>
  );
}
