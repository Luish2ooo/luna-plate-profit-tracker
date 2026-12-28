import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { errorMessage } from "./errors";

// The last answer per screen, so a screen never opens blank while it refreshes.
const cache = new Map<string, unknown>();

export function clearLoadCache() {
  cache.clear();
}

/** Loads on every focus of the screen, keeping what was already shown. */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [state, setState] = useState<{ key: string; data: T | undefined; error: string | null }>({
    key,
    data: cache.get(key) as T | undefined,
    error: null,
  });
  const loader = useRef(load);
  loader.current = load;
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const run = ++latest.current;
    try {
      const data = await loader.current();
      if (run !== latest.current) return;
      cache.set(key, data);
      setState({ key, data, error: null });
    } catch (error) {
      if (run !== latest.current) return;
      setState({ key, data: cache.get(key) as T | undefined, error: errorMessage(error) });
    }
  }, [key]);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const current = state.key === key ? state : { key, data: cache.get(key) as T | undefined, error: null };
  return { data: current.data, error: current.error, reload };
}
