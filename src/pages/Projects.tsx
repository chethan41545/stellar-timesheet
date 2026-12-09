import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuCirclePause,
  LuFolderKanban,
  LuListChecks,
  LuPlus,
  LuSquareCheckBig,
} from "react-icons/lu";
import axios from "axios";

import apiService from "../services/apiService";
import { API_ENDPOINTS } from "../constants/apiUrls";
import Button from "../shared/Button/Button";
import "../shared/ui/theme.css";
import FilterShell from "../shared/ui/FilterShell/FilterShell";
import MultiSelect from "../shared/ui/MultiSelect/MultiSelect";
import Select from "../shared/ui/Select/Select";
import SearchInput from "../shared/ui/SearchInput/SearchInput";
import DataTable, { type Column, type Sort } from "../shared/ui/DataTable/DataTable";
import MetricCard from "../shared/ui/MetricCard/MetricCard";
import { avatarColor, initials } from "../shared/ui/avatar";
import { useFilters } from "../shared/ui/useFilters";
import type { SelectOption } from "../shared/ui/types";
import styles from "./Projects.module.css";

type ProjectRow = {
  code: string;
  name: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  active: boolean;
  manager_name: string | null;
  manager_code: string | null;
  task_count: number;
  member_count: number;
};

type ProjectFilters = {
  search: string;
  managers: string[];
  status: string;
};

/* The API takes one status, with an empty string meaning both. Modelling that
   as an explicit option is what a MultiSelect could not express: picking its
   "Select all" produced an array, and the handler collapsed it to whichever
   value happened to be last. */
const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Active and inactive" },
  { value: "active", label: "Active only" },
  { value: "inactive", label: "Inactive only" },
];

const DEFAULTS: ProjectFilters = { search: "", managers: [], status: "" };

const Projects = () => {
  const navigate = useNavigate();

  const [rows, setRows] = useState<ProjectRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<Sort>({ by: "name", direction: "asc" });

  const [managerOptions, setManagerOptions] = useState<SelectOption[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    tasks: 0,
  });

  const filters = useFilters<ProjectFilters>("projects:list", DEFAULTS);
  const { applied } = filters;

  useEffect(() => {
    let cancelled = false;
    apiService
      .postMethod(API_ENDPOINTS.GET_USER_LIST, { variant: "manager" })
      .then((response) => {
        if (cancelled) return;
        setManagerOptions(
          (response.data?.data ?? []).map(
            (user: { name: string; code: string }) => ({
              label: user.name,
              value: user.code,
            }),
          ),
        );
      })
      .catch(logError);
    return () => {
      cancelled = true;
    };
  }, []);

  /** Unfiltered totals for the metric strip, independent of the table page. */
  const loadSummary = useCallback(async () => {
    try {
      const response = await apiService.getMethodParams(
        API_ENDPOINTS.PROJECT_LIST,
        { variant: "all" },
      );
      const all: ProjectRow[] = response.data?.data ?? [];
      setSummary({
        total: all.length,
        active: all.filter((project) => project.active).length,
        inactive: all.filter((project) => !project.active).length,
        tasks: all.reduce((sum, project) => sum + (project.task_count ?? 0), 0),
      });
    } catch (error) {
      logError(error);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiService.getMethodParams(
        API_ENDPOINTS.PROJECT_LIST,
        {
          variant: "paginated",
          page,
          per_page: pageSize,
          search: applied.search.trim(),
          managers: applied.managers,
          status: applied.status,
          sort_by: sort.by,
          sort_direction: sort.direction,
        },
      );
      const payload = response.data?.data ?? {};
      setRows(payload.projects ?? []);
      setTotal(payload.meta?.total ?? 0);
    } catch (error) {
      logError(error);
      setRows([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [applied, page, pageSize, sort]);

  useEffect(() => {
    void fetchProjects();
  }, [fetchProjects]);

  // A new filter set invalidates the current page position.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPage(1);
  }, [applied]);

  const columns = useMemo<Column<ProjectRow>[]>(
    () => [
      {
        id: "name",
        label: "Project",
        width: "300px",
        sortable: true,
        render: (row) => (
          <div className={styles.project}>
            <a className={styles.projectName} href={`/projects/${row.code}`}>
              {row.name}
            </a>
            <span
              className={styles.projectDesc}
              title={row.description ?? undefined}
            >
              {row.description?.trim() || "No description"}
            </span>
          </div>
        ),
      },
      {
        id: "manager_name",
        label: "Manager",
        width: "210px",
        sortable: true,
        render: (row) =>
          row.manager_name ? (
            <span className={styles.person}>
              <span
                className={styles.avatar}
                style={{ background: avatarColor(row.manager_name) }}
                aria-hidden
              >
                {initials(row.manager_name)}
              </span>
              <span className={styles.personName}>{row.manager_name}</span>
            </span>
          ) : (
            <span className={styles.muted}>Unassigned</span>
          ),
      },
      {
        id: "member_count",
        label: "Team",
        width: "95px",
        align: "center",
        render: (row) => (
          <span className={styles.countTag}>{row.member_count ?? 0}</span>
        ),
      },
      {
        id: "task_count",
        label: "Tasks",
        width: "95px",
        align: "center",
        render: (row) => (
          <span className={styles.countTag}>{row.task_count ?? 0}</span>
        ),
      },
      {
        id: "start_date",
        label: "Timeline",
        width: "230px",
        sortable: true,
        render: (row) => (
          <span className={styles.timeline}>
            {row.start_date ?? "—"}
            <span className={styles.timelineArrow}>→</span>
            {row.end_date ?? "Open ended"}
          </span>
        ),
      },
      {
        id: "active",
        label: "Status",
        width: "125px",
        sortable: true,
        render: (row) => (
          <span
            className={`${styles.statusTag} ${
              row.active ? styles.statusOn : styles.statusOff
            }`}
          >
            <span className={styles.statusDot} aria-hidden />
            {row.active ? "Active" : "Inactive"}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Projects</h1>
          <p className={styles.subtitle}>
            Set up projects, assign a manager and team, and define the tasks
            people log time against.
          </p>
        </div>
        <Button
          variant="primary"
          label="New project"
          leftIcon={<LuPlus size={15} />}
          onClick={() => navigate("/projects/create")}
          sx={{ fontSize: "13px", padding: "10px 18px" }}
        />
      </header>

      <div className={styles.metrics}>
        <MetricCard
          label="Total projects"
          value={summary.total}
          hint="In this organisation"
          icon={LuFolderKanban}
          accent="#1f4d87"
        />
        <MetricCard
          label="Active"
          value={summary.active}
          hint="Accepting time"
          icon={LuSquareCheckBig}
          accent="#16c172"
          share={summary.total > 0 ? summary.active / summary.total : undefined}
        />
        <MetricCard
          label="Inactive"
          value={summary.inactive}
          hint="Closed to new entries"
          icon={LuCirclePause}
          accent="#ff5c7a"
          share={
            summary.total > 0 ? summary.inactive / summary.total : undefined
          }
        />
        <MetricCard
          label="Tasks defined"
          value={summary.tasks}
          hint="Across all projects"
          icon={LuListChecks}
          accent="#7c5cff"
        />
      </div>

      <FilterShell
        isDirty={filters.isDirty}
        canApply={filters.canApply}
        busy={loading}
        onApply={filters.apply}
        onReset={filters.reset}
      >
        <SearchInput
          label="Search"
          value={filters.draft.search}
          onChange={(value) => filters.setField("search", value)}
          onSubmit={filters.apply}
          placeholder="Name or description"
        />
        <MultiSelect
          label="Manager"
          options={managerOptions}
          value={filters.draft.managers}
          onChange={(value) => filters.setField("managers", value)}
          placeholder="All managers"
        />
        <Select
          label="Status"
          options={STATUS_OPTIONS}
          value={filters.draft.status}
          onChange={(value) => filters.setField("status", value)}
          searchThreshold={99}
        />
      </FilterShell>

      <DataTable<ProjectRow>
        title="All projects"
        meta={
          loading
            ? "Loading…"
            : `${total.toLocaleString()} project${total === 1 ? "" : "s"}`
        }
        columns={columns}
        rows={rows}
        rowKey={(row) => row.code}
        loading={loading}
        emptyTitle="No projects match these filters"
        emptyHint="Clear the manager or status filter, or search for a different name."
        sort={sort}
        onSortChange={setSort}
        page={page}
        pageSize={pageSize}
        total={total}
        minWidth={1060}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </div>
  );
};

const logError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error("Projects API error:", error.response?.data ?? error.message);
  } else {
    console.error("Unexpected projects error:", error);
  }
};

export default Projects;
