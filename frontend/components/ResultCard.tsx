import type { ReactNode } from "react";

import CopyButton from "./CopyButton";

type Props = {
  title: string;
  copyText: string;
  onRegenerate: () => void;
  regenerating: boolean; // this card is being regenerated
  busy: boolean; // any request is running, so actions are paused
  children: ReactNode;
};

/** A titled card for one result section, with Regenerate and Copy buttons in the header. */
export default function ResultCard({ title, copyText, onRegenerate, regenerating, busy, children }: Props) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">{title}</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRegenerate}
            disabled={busy}
            className="flex items-center gap-1.5 rounded-md border border-zinc-700 px-3 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {regenerating && <span className="h-3 w-3 animate-spin rounded-full border-2 border-zinc-500 border-t-white" />}
            {regenerating ? "Regenerating…" : "Regenerate"}
          </button>
          <CopyButton text={copyText} />
        </div>
      </div>
      <div className={`transition-opacity ${regenerating ? "opacity-40" : ""}`}>{children}</div>
    </section>
  );
}
