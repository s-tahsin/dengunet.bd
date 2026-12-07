"use client";

/**
 * Thin data hooks. Every hook calls lib/api.ts only — when the backend
 * arrives, only lib/api.ts changes and these keep working as-is.
 *
 * Lint-friendly async pattern: loading is *derived* (key mismatch) rather
 * than set synchronously inside the effect, so there is no cascading render.
 */

import { useEffect, useState } from "react";
import { getDistricts, getHospitals, searchDistricts } from "@/lib/api";
import type { District, Hospital } from "@/lib/types";

interface AsyncState<T> {
  data: T | undefined;
  loading: boolean;
  error: string | undefined;
}

interface CacheEntry<T> {
  data: T | undefined;
  error: string | undefined;
  /** JSON key of the deps the result belongs to. */
  key: string;
}

function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  const key = JSON.stringify(deps ?? null);
  const [entry, setEntry] = useState<CacheEntry<T>>({
    data: undefined,
    error: undefined,
    key: "",
  });

  useEffect(() => {
    let alive = true;
    fn()
      .then((data) => {
        if (alive) setEntry({ data, error: undefined, key });
      })
      .catch((error: unknown) => {
        if (alive)
          setEntry({
            data: undefined,
            error: error instanceof Error ? error.message : "Something went wrong",
            key,
          });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  // No result yet for these deps → loading.
  const loading = entry.key !== key;

  return {
    data: loading ? undefined : entry.data,
    loading,
    error: loading ? undefined : entry.error,
  };
}

/** All districts ranked most → least dangerous. */
export function useDistricts(): AsyncState<District[]> {
  return useAsync(() => getDistricts(), []);
}

/** Districts filtered by a search query (debounced by the caller if needed). */
export function useDistrictSearch(query: string): AsyncState<District[]> {
  return useAsync(() => searchDistricts(query), [query]);
}

export function useHospitals(district?: string): AsyncState<Hospital[]> {
  return useAsync(() => getHospitals(district), [district]);
}

/** Look up one district from the already-loaded list (no extra fetch). */
export function useDistrict(
  districts: District[] | undefined,
  id: string | null,
): District | undefined {
  return districts?.find((d) => d.id === id);
}
