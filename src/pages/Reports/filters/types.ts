/**
 * Filters the reports screens can apply. Both tabs share the shape even though
 * each surfaces a subset, so persistence and dirty-checking stay in one place.
 */
export type ReportFilters = {
  search: string;
  statuses: string[];
  projects: string[];
  users: string[];
  startDate: Date | null;
  endDate: Date | null;
};

/** Persistence is namespaced per tab so selections cannot leak between them. */
export type FilterScope = "reports:timesheet" | "reports:weekly";
