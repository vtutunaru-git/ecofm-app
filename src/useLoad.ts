import { DependencyList, useCallback, useEffect, useRef, useState } from 'react';
import type { Loaded } from './lib/api';

export function useLoad<X>(fn: () => Promise<Loaded<X>>, deps: DependencyList) {
  const [s, set] = useState<{ data?: X; stale: boolean; error: boolean; loading: boolean }>({ stale: false, error: false, loading: true });
  const run = useRef(0);
  const load = useCallback(async () => {
    const id = ++run.current;
    set((p) => ({ ...p, loading: true, error: false }));
    try {
      const r = await fn();
      if (id === run.current) set({ ...r, error: false, loading: false });
    } catch {
      if (id === run.current) set((p) => ({ ...p, error: true, loading: false }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => {
    set({ stale: false, error: false, loading: true });
    load();
    return () => void run.current++;
  }, [load]);
  return { ...s, reload: load };
}
