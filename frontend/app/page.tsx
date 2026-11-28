"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type HealthState = "checking" | "ok" | "error";

// Phase 1 placeholder: calls the backend /health endpoint to prove the setup and CORS work.
// Replaced by the real form and results in Phase 3.
export default function Home() {
  const [health, setHealth] = useState<HealthState>("checking");

  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data: { status: string }) => setHealth(data.status === "ok" ? "ok" : "error"))
      .catch(() => setHealth("error"));
  }, []);

  const label = {
    checking: "Checking backend…",
    ok: "Backend connected ✓",
    error: `Can't reach backend at ${API_URL}`,
  }[health];

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-3xl font-semibold">Idea Machine</h1>
      <p className="text-zinc-500">YouTube titles, descriptions and hashtags for your next release.</p>
      <p
        className={`rounded-full px-4 py-1 text-sm ${
          health === "ok"
            ? "bg-green-100 text-green-800"
            : health === "error"
              ? "bg-red-100 text-red-800"
              : "bg-zinc-100 text-zinc-600"
        }`}
      >
        {label}
      </p>
    </main>
  );
}
