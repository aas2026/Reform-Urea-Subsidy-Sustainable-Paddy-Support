"use client";

import { useSyncExternalStore } from "react";

/**
 * The activities ticked by hand, kept while the site stays open. Next.js can
 * drop or remake the score card when the officer visits the other tabs, so the
 * ticks live here instead of in the component. A reload still starts empty
 * (BRIEF.md). Changed only from the browser, so the server's copy stays empty.
 */
const NONE: ReadonlySet<string> = new Set();
let ticks = NONE;
const listeners = new Set<() => void>();

export function setHandTicks(next: ReadonlySet<string>) {
  ticks = next;
  listeners.forEach((fn) => fn());
}

export function toggleHandTick(id: string) {
  const next = new Set(ticks);
  if (!next.delete(id)) next.add(id);
  setHandTicks(next);
}

/** A saved record takes over from a hand tick, so removing the record later removes the points. */
export function dropHandTicks(ids: ReadonlySet<string>) {
  if ([...ids].some((id) => ticks.has(id))) setHandTicks(new Set([...ticks].filter((id) => !ids.has(id))));
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function useHandTicks(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => ticks, () => NONE);
}
