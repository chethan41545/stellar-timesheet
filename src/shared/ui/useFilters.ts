import { useCallback, useMemo, useRef, useState } from "react";
import type { FieldErrors } from "./types";

const STORAGE_PREFIX = "filters:";

/** Marker used to round-trip Date values through JSON. */
type DateMarker = { $date: string };

const isDateMarker = (value: unknown): value is DateMarker =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as DateMarker).$date === "string";

const serialize = (value: unknown): unknown => {
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : { $date: value.toISOString() };
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, serialize(item)]),
    );
  return value;
};

const deserialize = (value: unknown): unknown => {
  if (isDateMarker(value)) {
    const parsed = new Date(value.$date);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (Array.isArray(value)) return value.map(deserialize);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, deserialize(item)]),
    );
  return value;
};

/**
 * Accepts a restored value only when its shape matches the default's, so a
 * stale or hand-edited storage entry cannot put the wrong type into state.
 */
const shapeMatches = (restored: unknown, fallback: unknown): boolean => {
  if (Array.isArray(fallback)) return Array.isArray(restored);
  if (fallback instanceof Date || fallback === null)
    return restored instanceof Date || restored === null;
  return typeof restored === typeof fallback;
};

const readStored = (scope: string): Record<string, unknown> => {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${scope}`);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return deserialize(parsed) as Record<string, unknown>;
  } catch {
    return {};
  }
};

const writeStored = <T extends object>(scope: string, filters: T) => {
  try {
    localStorage.setItem(
      `${STORAGE_PREFIX}${scope}`,
      JSON.stringify(serialize(filters)),
    );
  } catch {
    /* storage unavailable: filters just will not survive a reload */
  }
};

const sameValue = (a: unknown, b: unknown): boolean => {
  if (a instanceof Date || b instanceof Date) {
    const left = a instanceof Date ? a.getTime() : null;
    const right = b instanceof Date ? b.getTime() : null;
    return left === right;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    const left = [...a].map(String).sort();
    const right = [...b].map(String).sort();
    return left.every((item, index) => item === right[index]);
  }
  if (typeof a === "string" && typeof b === "string") return a.trim() === b.trim();
  return a === b;
};

export type UseFilters<T> = {
  /** What the user is editing. */
  draft: T;
  /** What the last Apply committed. Data fetching keys off this only. */
  applied: T;
  errors: FieldErrors<T>;
  isDirty: boolean;
  canApply: boolean;
  setField: <K extends keyof T>(key: K, value: T[K]) => void;
  /**
   * Seed values only knowable after lookup data loads, such as "all roles
   * selected". A value the user already saved wins, and each key is seeded at
   * most once so a later render cannot overwrite a real choice.
   */
  hydrate: (patch: Partial<T>) => void;
  /** Commits the draft. Returns false and commits nothing when invalid. */
  apply: () => boolean;
  reset: () => void;
};

/**
 * Draft/applied filter state with per-scope persistence.
 *
 * The split is what makes a submit-driven filter bar work: editing only moves
 * `draft`, and nothing refetches until `apply` promotes it to `applied`.
 */
export function useFilters<T extends Record<string, unknown>>(
  scope: string,
  defaults: T,
  validate?: (draft: T) => FieldErrors<T>,
): UseFilters<T> {
  // Snapshot storage and the incoming defaults once, on mount. Held in state
  // rather than a ref so nothing reads a ref during render.
  const [initial] = useState(() => {
    const stored = readStored(scope);
    const filters = { ...defaults };
    (Object.keys(defaults) as (keyof T)[]).forEach((key) => {
      const candidate = stored[key as string];
      if (candidate !== undefined && shapeMatches(candidate, defaults[key])) {
        filters[key] = candidate as T[keyof T];
      }
    });
    return { stored, defaults, filters };
  });

  const hydratedKeysRef = useRef<Set<keyof T>>(new Set());
  const hydratedValuesRef = useRef<Partial<T>>({});

  const [draft, setDraft] = useState<T>(initial.filters);
  const [applied, setApplied] = useState<T>(initial.filters);

  const setField = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setDraft((previous) => ({ ...previous, [key]: value }));
  }, []);

  const hydrate = useCallback(
    (patch: Partial<T>) => {
      // Remember lookup-derived defaults so reset() can return to them, even
      // for keys not seeded now because the user already has a selection.
      Object.assign(hydratedValuesRef.current, patch);

      const pending = (Object.keys(patch) as (keyof T)[]).filter(
        (key) =>
          !hydratedKeysRef.current.has(key) &&
          initial.stored[key as string] === undefined,
      );
      if (pending.length === 0) return;

      const slice: Partial<T> = {};
      pending.forEach((key) => {
        hydratedKeysRef.current.add(key);
        Object.assign(slice, { [key]: patch[key] });
      });

      setDraft((previous) => ({ ...previous, ...slice }));
      setApplied((previous) => ({ ...previous, ...slice }));
    },
    [initial.stored],
  );

  const errors = useMemo<FieldErrors<T>>(
    () => validate?.(draft) ?? {},
    [draft, validate],
  );

  const isDirty = useMemo(
    () =>
      (Object.keys(draft) as (keyof T)[]).some(
        (key) => !sameValue(draft[key], applied[key]),
      ),
    [draft, applied],
  );

  const hasErrors = Object.keys(errors).length > 0;

  const apply = useCallback(() => {
    if (Object.keys(errors).length > 0) return false;
    setApplied(draft);
    writeStored(scope, draft);
    return true;
  }, [draft, errors, scope]);

  const reset = useCallback(() => {
    const next = {
      ...initial.defaults,
      ...hydratedValuesRef.current,
    } as T;
    setDraft(next);
    setApplied(next);
    writeStored(scope, next);
  }, [scope, initial.defaults]);

  return {
    draft,
    applied,
    errors,
    isDirty,
    canApply: isDirty && !hasErrors,
    setField,
    hydrate,
    apply,
    reset,
  };
}
