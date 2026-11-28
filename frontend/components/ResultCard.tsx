import type { ReactNode } from "react";

import CopyButton from "./CopyButton";

type Props = {
  title: string;
  copyText: string;
  children: ReactNode;
};

/** A titled card for one result section, with a Copy button in the header. */
export default function ResultCard({ title, copyText, children }: Props) {
  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-zinc-400">{title}</h2>
        <CopyButton text={copyText} />
      </div>
      {children}
    </section>
  );
}
