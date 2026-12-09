import FilterShell from "../../../shared/ui/FilterShell/FilterShell";
import MultiSelect from "../../../shared/ui/MultiSelect/MultiSelect";
import DatePicker from "../../../shared/ui/DatePicker/DatePicker";
import SearchInput from "../../../shared/ui/SearchInput/SearchInput";
import type { SelectOption, FieldErrors } from "../../../shared/ui/types";
import type { ReportFilters as Filters } from "./types";

type FieldKey = "search" | "users" | "statuses" | "projects";

type Props = {
  draft: Filters;
  errors: FieldErrors<Filters>;
  isDirty: boolean;
  canApply: boolean;
  /** Which inputs this tab surfaces, in display order. */
  fields: FieldKey[];
  options: {
    users?: SelectOption[];
    statuses?: SelectOption[];
    projects?: SelectOption[];
  };
  busy?: boolean;
  onChange: <K extends keyof Filters>(key: K, value: Filters[K]) => void;
  onApply: () => void;
  onReset: () => void;
};

/** Reports-specific field set composed into the shared filter shell. */
export default function ReportFilterBar({
  draft,
  errors,
  isDirty,
  canApply,
  fields,
  options,
  busy = false,
  onChange,
  onApply,
  onReset,
}: Props) {
  const renderField = (field: FieldKey) => {
    switch (field) {
      case "search":
        return (
          <SearchInput
            key="search"
            label="Employee"
            value={draft.search}
            onChange={(value) => onChange("search", value)}
            onSubmit={onApply}
            placeholder="Search by name"
          />
        );
      case "users":
        return (
          <MultiSelect
            key="users"
            label="Users"
            options={options.users ?? []}
            value={draft.users}
            onChange={(value) => onChange("users", value)}
            placeholder="No users"
          />
        );
      case "statuses":
        return (
          <MultiSelect
            key="statuses"
            label="Status"
            options={options.statuses ?? []}
            value={draft.statuses}
            onChange={(value) => onChange("statuses", value)}
            placeholder="Any status"
          />
        );
      case "projects":
        return (
          <MultiSelect
            key="projects"
            label="Projects"
            options={options.projects ?? []}
            value={draft.projects}
            onChange={(value) => onChange("projects", value)}
            placeholder="No projects"
          />
        );
      default:
        return null;
    }
  };

  return (
    <FilterShell
      isDirty={isDirty}
      canApply={canApply}
      busy={busy}
      onApply={onApply}
      onReset={onReset}
    >
      {fields.map(renderField)}
      <DatePicker
        label="From"
        value={draft.startDate}
        onChange={(value) => onChange("startDate", value)}
        max={draft.endDate}
        error={errors.startDate}
      />
      {/* Last control in the row, so the panel opens inward. */}
      <DatePicker
        label="To"
        value={draft.endDate}
        onChange={(value) => onChange("endDate", value)}
        min={draft.startDate}
        error={errors.endDate}
        align="right"
      />
    </FilterShell>
  );
}
