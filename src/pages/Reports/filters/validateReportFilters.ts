import type { FieldErrors } from "../../../shared/ui/types";
import type { ReportFilters } from "./types";

/** Both dates are required and the range must not run backwards. */
export const validateReportFilters = (
  draft: ReportFilters,
): FieldErrors<ReportFilters> => {
  const errors: FieldErrors<ReportFilters> = {};
  const { startDate, endDate } = draft;

  if (!startDate) errors.startDate = "Start date is required";
  else if (Number.isNaN(startDate.getTime()))
    errors.startDate = "Enter a valid date";

  if (!endDate) errors.endDate = "End date is required";
  else if (Number.isNaN(endDate.getTime()))
    errors.endDate = "Enter a valid date";
  else if (startDate && !Number.isNaN(startDate.getTime()) && endDate < startDate)
    errors.endDate = "End date must be on or after the start date";

  return errors;
};
