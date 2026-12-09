import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LuDownload, LuExternalLink } from "react-icons/lu";
import axios from "axios";
import { toast } from "react-toastify";

import apiService from "../../services/apiService";
import { API_ENDPOINTS } from "../../constants/apiUrls";
import Button from "../../shared/Button/Button";
import { formatDate, getCurrentWeekDates } from "../../utils/dateUtils";
import ReportFilterBar from "./filters/ReportFilters";
import { useFilters } from "../../shared/ui/useFilters";
import { validateReportFilters } from "./filters/validateReportFilters";
import type { ReportFilters } from "./filters/types";
import DataTable, { type Column, type Sort } from "../../shared/ui/DataTable/DataTable";
import StatusPill from "../../shared/ui/StatusPill/StatusPill";
import { avatarColor, initials } from "../../shared/ui/avatar";
import { useLookupOptions } from "./useLookupOptions";
import Modal from "../../shared/ui/Modal/Modal";
import styles from "./TimesheetList.module.css";

type TimesheetRow = {
  timesheet_code: string;
  user_name: string;
  user_email: string | null;
  timesheet_status: string;
  week_start: string;
  week_end: string;
  total_hours: number;
  entry_count: number;
  projects: string[];
  updated_at: string | null;
};

const BULK_ELIGIBLE = new Set([
  "Pending Approval",
  "Partially Approved",
  "Partially Rejected",
]);

/** Reference for the per-row hours meter: a full-time week. */
const FULL_WEEK_HOURS = 40;

const TimesheetList = () => {
  const { projects: projectOptions, statuses: statusOptions } =
    useLookupOptions();

  const [rows, setRows] = useState<TimesheetRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<Sort>({
    by: "timesheet_status",
    direction: "asc",
  });

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const defaults = useMemo<ReportFilters>(() => {
    const { monday, sunday } = getCurrentWeekDates();
    return {
      search: "",
      statuses: statusOptions.map((option) => option.value),
      projects: projectOptions.map((option) => option.value),
      users: [],
      startDate: monday,
      endDate: sunday,
    };
  }, [statusOptions, projectOptions]);

  const filters = useFilters("reports:timesheet", defaults, validateReportFilters);
  const { applied, hydrate } = filters;

  useEffect(() => {
    hydrate({
      statuses: statusOptions.map((option) => option.value),
      projects: projectOptions.map((option) => option.value),
    });
  }, [statusOptions, projectOptions, hydrate]);

  const buildPayload = useCallback(
    (active: ReportFilters, pageNumber: number, size: number) => ({
      page: pageNumber,
      per_page: size,
      sort_by: sort.by,
      sort_direction: sort.direction,
      search: active.search.trim(),
      timesheet_status: active.statuses,
      projects: active.projects,
      start_date: active.startDate
        ? formatDate(active.startDate, "YYYY-MM-DD")
        : null,
      end_date: active.endDate ? formatDate(active.endDate, "YYYY-MM-DD") : null,
    }),
    [sort],
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiService.postMethod(
        API_ENDPOINTS.ALL_CANDIDATE_TIMESHEET_SEARCH,
        buildPayload(applied, page, pageSize),
      );
      const payload = response.data?.data ?? {};
      setRows(payload.timesheet ?? []);
      setTotal(payload.meta?.total ?? 0);
    } catch (error) {
      logError(error);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [applied, page, pageSize, buildPayload]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  // A new filter set invalidates the page position and any row selection.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPage(1);
    setSelected(new Set());
  }, [applied]);

  const selectableKeys = useMemo(
    () =>
      rows
        .filter((row) => BULK_ELIGIBLE.has(row.timesheet_status))
        .map((row) => row.timesheet_code),
    [rows],
  );

  // Bulk review posts a single project_code, so it needs exactly one project.
  const bulkEnabled = applied.projects.length === 1;

  const columns = useMemo<Column<TimesheetRow>[]>(
    () => [
      {
        id: "user_name",
        label: "Employee",
        width: "230px",
        sortable: true,
        render: (row) => (
          <div className={styles.person}>
            <span
              className={styles.avatar}
              style={{ background: avatarColor(row.user_name) }}
              aria-hidden
            >
              {initials(row.user_name)}
            </span>
            <span className={styles.personText}>
              <a
                className={styles.personName}
                href={`/timesheets/${row.timesheet_code}`}
                title={row.user_name}
              >
                {row.user_name}
                <LuExternalLink size={11} className={styles.linkIcon} />
              </a>
              {row.user_email && (
                <span className={styles.personEmail} title={row.user_email}>
                  {row.user_email}
                </span>
              )}
            </span>
          </div>
        ),
      },
      {
        id: "projects",
        label: "Projects",
        width: "205px",
        render: (row) => {
          const names = row.projects ?? [];
          if (names.length === 0)
            return <span className={styles.muted}>No entries</span>;
          const shown = names.slice(0, 2);
          return (
            <span className={styles.tags} title={names.join(", ")}>
              {shown.map((name) => (
                <span key={name} className={styles.tag}>
                  {name}
                </span>
              ))}
              {names.length > shown.length && (
                <span className={styles.tagMore}>
                  +{names.length - shown.length}
                </span>
              )}
            </span>
          );
        },
      },
      {
        id: "entry_count",
        label: "Entries",
        width: "90px",
        align: "center",
        render: (row) => (
          <span className={styles.entries}>{row.entry_count ?? 0}</span>
        ),
      },
      {
        id: "timesheet_status",
        label: "Status",
        width: "165px",
        sortable: true,
        render: (row) => <StatusPill status={row.timesheet_status} />,
      },
      {
        id: "week_start",
        label: "Period",
        width: "200px",
        sortable: true,
        render: (row) => (
          <span className={styles.period}>
            {row.week_start}
            <span className={styles.periodArrow}>→</span>
            {row.week_end}
          </span>
        ),
      },
      {
        id: "total_hours",
        label: "Hours",
        width: "140px",
        align: "right",
        sortable: true,
        render: (row) => {
          const hours = Number(row.total_hours ?? 0);
          const over = hours > FULL_WEEK_HOURS;
          return (
            <span className={styles.hours}>
              <span className={styles.hoursTop}>
                <span className={styles.hoursValue}>{hours.toFixed(2)}</span>
                <span className={styles.hoursOf}>/ {FULL_WEEK_HOURS}</span>
              </span>
              <span className={styles.hoursBar}>
                <span
                  className={`${styles.hoursFill} ${over ? styles.hoursOver : ""}`}
                  style={{
                    width: `${Math.min(100, (hours / FULL_WEEK_HOURS) * 100)}%`,
                  }}
                />
              </span>
            </span>
          );
        },
      },
      {
        id: "updated_at",
        label: "Last activity",
        width: "135px",
        align: "right",
        render: (row) =>
          row.updated_at ? (
            <span className={styles.updated} title={row.updated_at}>
              {relativeTime(row.updated_at)}
            </span>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
    ],
    [],
  );

  const handleBulkReview = async (action: "approve" | "reject") => {
    if (selected.size === 0) return;
    setSubmitting(true);
    try {
      const response = await apiService.postMethod(
        API_ENDPOINTS.TIMESHEET_BULK_REVIEW,
        {
          timesheet_codes: Array.from(selected),
          action,
          project_code: applied.projects[0],
          comment: rejectReason,
        },
      );
      if (response.data?.status === "success") {
        toast.success(response.data.message || `Timesheets ${action}d`);
      }
      setSelected(new Set());
      setRejectOpen(false);
      setRejectReason("");
      await fetchData();
    } catch (error) {
      logError(error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const response = await apiService.postMethod(
        API_ENDPOINTS.DOWNLOAD_TIMESHEET,
        buildPayload(applied, page, pageSize),
      );
      const base64 = response.data?.data;
      if (typeof base64 !== "string" || base64.length === 0) {
        toast.error("The export came back empty");
        return;
      }
      downloadXlsx(base64, response.data?.filename || "timesheets.xlsx");
    } catch (error) {
      logError(error);
      toast.error("Could not download the export");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <ReportFilterBar
        draft={filters.draft}
        errors={filters.errors}
        isDirty={filters.isDirty}
        canApply={filters.canApply}
        fields={["search", "statuses", "projects"]}
        options={{ statuses: statusOptions, projects: projectOptions }}
        busy={loading}
        onChange={filters.setField}
        onApply={filters.apply}
        onReset={filters.reset}
      />

      <DataTable<TimesheetRow>
        title="Timesheets"
        meta={
          loading
            ? "Loading…"
            : `${total.toLocaleString()} record${total === 1 ? "" : "s"}`
        }
        columns={columns}
        rows={rows}
        rowKey={(row) => row.timesheet_code}
        loading={loading}
        emptyTitle="No timesheets match these filters"
        emptyHint="Widen the date range or include more statuses, then apply again."
        notice={
          bulkEnabled
            ? undefined
            : "Select exactly one project in the filters to enable bulk approve and reject."
        }
        selection={
          bulkEnabled
            ? {
                selected,
                selectableKeys,
                onToggle: (key) =>
                  setSelected((previous) => {
                    const next = new Set(previous);
                    if (next.has(key)) next.delete(key);
                    else next.add(key);
                    return next;
                  }),
                onToggleAll: () =>
                  setSelected((previous) => {
                    const next = new Set(previous);
                    const allOn = selectableKeys.every((key) => next.has(key));
                    selectableKeys.forEach((key) =>
                      allOn ? next.delete(key) : next.add(key),
                    );
                    return next;
                  }),
              }
            : undefined
        }
        bulkBar={
          selected.size > 0 ? (
            <div className={styles.bulkBar}>
              <span className={styles.bulkCount}>{selected.size} selected</span>
              <Button
                variant="secondary"
                label="Clear"
                onClick={() => setSelected(new Set())}
                disabled={submitting}
                sx={{ fontSize: "12px", padding: "6px 11px" }}
              />
              <Button
                variant="danger"
                label="Reject"
                onClick={() => setRejectOpen(true)}
                disabled={submitting}
                sx={{ fontSize: "12px", padding: "6px 11px" }}
              />
              <Button
                variant="success"
                label="Approve"
                onClick={() => handleBulkReview("approve")}
                disabled={submitting}
                sx={{ fontSize: "12px", padding: "6px 11px" }}
              />
            </div>
          ) : undefined
        }
        toolbar={
          <Button
            variant="secondary"
            label={downloading ? "Preparing…" : "Export"}
            leftIcon={<LuDownload size={14} />}
            onClick={handleDownload}
            disabled={downloading || loading}
            sx={{ fontSize: "12px", padding: "8px 13px" }}
          />
        }
        sort={sort}
        onSortChange={setSort}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        minWidth={1120}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />

      <Modal
        open={rejectOpen}
        title={`Reject ${selected.size} ${selected.size === 1 ? "timesheet" : "timesheets"}`}
        subtitle="The reason is recorded in the timesheet history."
        onClose={() => setRejectOpen(false)}
        busy={submitting}
        footer={
          <>
            <Button
              variant="secondary"
              label="Cancel"
              onClick={() => setRejectOpen(false)}
              disabled={submitting}
            />
            <Button
              variant="danger"
              label={submitting ? "Rejecting…" : "Reject"}
              onClick={() => handleBulkReview("reject")}
              disabled={submitting || !rejectReason.trim()}
            />
          </>
        }
      >
        <label className={styles.reasonLabel} htmlFor="reject-reason">
          Reason for rejection
        </label>
        <textarea
          id="reject-reason"
          className={styles.reason}
          value={rejectReason}
          onChange={(event) => setRejectReason(event.target.value)}
          maxLength={500}
          rows={4}
          placeholder="Explain what needs correcting…"
        />
        <p className={styles.counter}>{rejectReason.length}/500</p>
      </Modal>
    </>
  );
};

/**
 * "3 days ago" style label. The API sends a preformatted IST string such as
 * "Jun 14, 2026 05:30 PM", so it is parsed back before comparing.
 */
const relativeTime = (value: string): string => {
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return value;

  const minutes = Math.round((Date.now() - then) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.round(days / 30);
  return months < 12 ? `${months}mo ago` : `${Math.round(months / 12)}y ago`;
};

const logError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error(
      "Timesheet report error:",
      error.response?.data ?? error.message,
    );
  } else {
    console.error("Unexpected timesheet report error:", error);
  }
};

const downloadXlsx = (base64: string, filename: string) => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  const blob = new Blob([bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export default TimesheetList;
