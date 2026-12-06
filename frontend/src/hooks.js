import { useCallback, useEffect, useState } from "react";
export function useFetch(fn) {
  const [state, set] = useState({ data: null, loading: true, error: "" });
  const load = useCallback(() => {
    set((s) => ({ ...s, loading: true, error: "" }));
    fn().then((data) => set({ data, loading: false, error: "" })).catch((e) => set({ data: null, loading: false, error: e.message }));
  }, [fn]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}
