import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useSyncExternalStore } from "react";

import { errorMessage } from "./errors";

type Entry = { data: unknown; error: string | null };

// One answer per key, shared by every screen showing it, so an Undo or a save refreshes them all.
const cache = new Map<string, Entry>();
const runs = new Map<string, number>();
const listeners = new Set<() => void>();
const EMPTY: Entry = { data: undefined, error: null };
// Bumped on sign-out, so a late answer for the previous person is dropped.
let session = 0;

function notify() {
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function clearLoadCache() {
  session += 1;
  cache.clear();
  notify();
}

/** Loads on every focus of the screen, keeping what was already shown. */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const read = () => cache.get(key) ?? EMPTY;
  const entry = useSyncExternalStore(subscribe, read, read);
  const loader = useRef(load);
  loader.current = load;

  const reload = useCallback(async () => {
    const run = (runs.get(key) ?? 0) + 1;
    runs.set(key, run);
    const owner = session;
    let next: Entry;
    try {
      next = { data: await loader.current(), error: null };
    } catch (error) {
      next = { data: cache.get(key)?.data, error: errorMessage(error) };
    }
    if (runs.get(key) !== run || owner !== session) return;
    cache.set(key, next);
    notify();
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { data: entry.data as T | undefined, error: entry.error, reload };
}
