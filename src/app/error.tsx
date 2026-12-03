"use client";

import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Shows in the browser console and Vercel logs; the user sees plain words only.
    console.error("score card failed to render", error);
  }, [error]);

  return (
    <main className="page message-page">
      <h1>Something went wrong</h1>
      <p>The score card could not load. Your selections were not saved anywhere.</p>
      <button type="button" className="reset" onClick={() => retry()}>
        Try again
      </button>
    </main>
  );
}
