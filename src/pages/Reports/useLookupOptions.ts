import { useMemo } from "react";
import type { SelectOption } from "../../shared/ui/types";

type Lookup = {
  projects?: unknown;
  timesheet_status?: unknown;
};

const toOptions = (value: unknown): SelectOption[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const candidate = item as { value?: unknown; label?: unknown };
    if (typeof candidate.value !== "string" || typeof candidate.label !== "string")
      return [];
    return [{ value: candidate.value, label: candidate.label }];
  });
};

/**
 * Reads the cached lookup payload once per mount and returns stable arrays.
 *
 * The pages used to call JSON.parse(localStorage.getItem("lookup")) inline in
 * the render body, which produced a brand new options array on every render.
 * Anything depending on that identity, such as a select's init effect, re-ran
 * constantly.
 */
export function useLookupOptions() {
  return useMemo(() => {
    let lookup: Lookup = {};
    try {
      const raw = localStorage.getItem("lookup");
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        lookup = parsed as Lookup;
      }
    } catch {
      lookup = {};
    }

    return {
      projects: toOptions(lookup.projects),
      statuses: toOptions(lookup.timesheet_status),
    };
  }, []);
}
