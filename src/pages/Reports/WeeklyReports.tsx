import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  LuChartColumn,
  LuChartPie,
  LuClock3,
  LuFolderKanban,
  LuLayers,
  LuTrendingUp,
  LuUsers,
} from "react-icons/lu";
import axios from "axios";

import apiService from "../../services/apiService";
import { API_ENDPOINTS } from "../../constants/apiUrls";
import { formatDate, getCurrentWeekDates } from "../../utils/dateUtils";
import ReportFilterBar from "./filters/ReportFilters";
import { useFilters } from "../../shared/ui/useFilters";
import { validateReportFilters } from "./filters/validateReportFilters";
import type { ReportFilters } from "./filters/types";
import type { SelectOption } from "../../shared/ui/types";
import MetricCard from "../../shared/ui/MetricCard/MetricCard";
import ChartCard from "./components/ChartCard";
import ChartTooltip from "./components/ChartTooltip";
import {
  BAR_GRADIENT,
  CHART_CURSOR,
  CHART_GRID,
  axisTick,
  formatHours,
  seriesColor,
  truncate,
} from "./components/chartTokens";
import { useLookupOptions } from "./useLookupOptions";
import styles from "./WeeklyReports.module.css";

type ProjectSummary = { project_name: string; total_hours: number };
type EmployeeSummary = { user_full_name: string; total_hours: number };
type TaskSummaryRow = Record<string, string | number>;

type ReportResponse = {
  employee_summary: EmployeeSummary[];
  project_summary: ProjectSummary[];
  task_summary: TaskSummaryRow[];
};

const EMPTY_REPORT: ReportResponse = {
  employee_summary: [],
  project_summary: [],
  task_summary: [],
};

/** Shared chart height for the top row, so both cards line up. */
const ROW_CHART_HEIGHT = 380;
/** Vertical room each employee bar needs to stay legible. */
const BAR_SLOT = 34;

const WeeklyReports = () => {
  const { projects: projectOptions } = useLookupOptions();
  const [users, setUsers] = useState<SelectOption[]>([]);
  const [data, setData] = useState<ReportResponse>(EMPTY_REPORT);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingReport, setLoadingReport] = useState(true);

  const defaults = useMemo<ReportFilters>(() => {
    const { monday, sunday } = getCurrentWeekDates();
    return {
      search: "",
      statuses: [],
      projects: projectOptions.map((option) => option.value),
      users: [],
      startDate: monday,
      endDate: sunday,
    };
  }, [projectOptions]);

  const filters = useFilters("reports:weekly", defaults, validateReportFilters);
  const { applied, hydrate } = filters;

  useEffect(() => {
    let cancelled = false;

    const loadUsers = async () => {
      try {
        const response = await apiService.postMethod(
          API_ENDPOINTS.GET_USER_LIST,
          { variant: "all" },
        );
        if (cancelled) return;
        const list: SelectOption[] = (response.data?.data ?? []).map(
          (user: { name: string; code: string }) => ({
            label: user.name,
            value: user.code,
          }),
        );
        setUsers(list);
        // Everyone by default, unless a saved selection already exists.
        hydrate({ users: list.map((item) => item.value) });
      } catch (error) {
        if (!cancelled) logError(error);
      } finally {
        if (!cancelled) setLoadingUsers(false);
      }
    };

    void loadUsers();
    return () => {
      cancelled = true;
    };
  }, [hydrate]);

  useEffect(() => {
    hydrate({ projects: projectOptions.map((option) => option.value) });
  }, [projectOptions, hydrate]);

  const fetchReport = useCallback(async (active: ReportFilters) => {
    setLoadingReport(true);
    try {
      const response = await apiService.postMethod(
        API_ENDPOINTS.PROJECT_REPORTS,
        {
          user_codes: active.users,
          projects: active.projects,
          start_date: active.startDate
            ? formatDate(active.startDate, "YYYY-MM-DD")
            : null,
          end_date: active.endDate
            ? formatDate(active.endDate, "YYYY-MM-DD")
            : null,
        },
      );
      const payload = response.data?.data ?? {};
      setData({
        employee_summary: payload.employee_summary ?? [],
        project_summary: payload.project_summary ?? [],
        task_summary: payload.task_summary ?? [],
      });
    } catch (error) {
      logError(error);
      setData(EMPTY_REPORT);
    } finally {
      setLoadingReport(false);
    }
  }, []);

  // Only the applied filters trigger a fetch, so editing the bar is free.
  useEffect(() => {
    void fetchReport(applied);
  }, [applied, fetchReport]);

  const rangeLabel = useMemo(
    () => describeRange(applied.startDate, applied.endDate),
    [applied.startDate, applied.endDate],
  );

  const totals = useMemo(() => {
    const totalHours = data.project_summary.reduce(
      (sum, row) => sum + (Number(row.total_hours) || 0),
      0,
    );
    const days = countDays(applied.startDate, applied.endDate);
    const topProject = [...data.project_summary].sort(
      (a, b) => Number(b.total_hours) - Number(a.total_hours),
    )[0];
    return {
      totalHours,
      projects: data.project_summary.length,
      people: new Set(data.employee_summary.map((row) => row.user_full_name))
        .size,
      // Averaged over the selected range, not a hardcoded 7 days.
      averagePerDay: days > 0 ? totalHours / days : 0,
      days,
      topProject,
    };
  }, [data, applied.startDate, applied.endDate]);

  const employeeChartData = useMemo(
    () =>
      [...data.employee_summary]
        .sort((a, b) => Number(b.total_hours) - Number(a.total_hours))
        .map((row) => ({
          name: row.user_full_name,
          short: truncate(row.user_full_name, 16),
          hours: Number(row.total_hours) || 0,
        })),
    [data.employee_summary],
  );

  const projectChartData = useMemo(
    () =>
      [...data.project_summary]
        .sort((a, b) => Number(b.total_hours) - Number(a.total_hours))
        .map((row) => ({
          name: row.project_name,
          hours: Number(row.total_hours) || 0,
        })),
    [data.project_summary],
  );

  const taskKeys = useMemo(() => {
    const keys = new Set<string>();
    data.task_summary.forEach((row) => {
      Object.keys(row).forEach((key) => {
        if (key !== "project_name") keys.add(key);
      });
    });
    return [...keys];
  }, [data.task_summary]);

  const busy = loadingUsers || loadingReport;

  return (
    <>
      <ReportFilterBar
        draft={filters.draft}
        errors={filters.errors}
        isDirty={filters.isDirty}
        canApply={filters.canApply}
        fields={["users", "projects"]}
        options={{ users, projects: projectOptions }}
        busy={busy}
        onChange={filters.setField}
        onApply={filters.apply}
        onReset={filters.reset}
      />

      <div className={styles.metrics}>
        <MetricCard
          label="Total hours"
          value={formatHours(totals.totalHours)}
          unit="h"
          hint={rangeLabel}
          icon={LuClock3}
          accent="#1f4d87"
          loading={loadingReport}
        />
        <MetricCard
          label="Active projects"
          value={totals.projects}
          hint={
            totals.topProject
              ? `Top: ${truncate(totals.topProject.project_name, 18)}`
              : "With logged time"
          }
          icon={LuFolderKanban}
          accent="#06b6a4"
          loading={loadingReport}
        />
        <MetricCard
          label="Team members"
          value={totals.people}
          hint={
            users.length > 0
              ? `of ${users.length} in the organisation`
              : "Contributing hours"
          }
          icon={LuUsers}
          accent="#7c5cff"
          share={users.length > 0 ? totals.people / users.length : undefined}
          loading={loadingReport}
        />
        <MetricCard
          label="Avg hours / day"
          value={formatHours(totals.averagePerDay)}
          unit="h"
          hint={`Across ${totals.days} day${totals.days === 1 ? "" : "s"}`}
          icon={LuTrendingUp}
          accent="#f5a524"
          loading={loadingReport}
        />
      </div>

      <div className={styles.chartRow}>
        <div className={styles.chartWide}>
          <ChartCard
            title="Hours by employee"
            subtitle={
              employeeChartData.length > 10
                ? `${employeeChartData.length} people · scroll for more`
                : rangeLabel
            }
            icon={LuChartColumn}
            height={ROW_CHART_HEIGHT}
            innerHeight={employeeChartData.length * BAR_SLOT}
            loading={loadingReport}
            isEmpty={employeeChartData.length === 0}
          >
            <ResponsiveContainer width="100%" height="100%">
              {/* Horizontal bars keep long names readable instead of
                  rotating them 45 degrees under a vertical axis. */}
              <BarChart
                data={employeeChartData}
                layout="vertical"
                margin={{ top: 4, right: 36, left: 4, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="rpEmployeeBar" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={BAR_GRADIENT.from} />
                    <stop offset="100%" stopColor={BAR_GRADIENT.to} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke={CHART_GRID}
                  horizontal={false}
                  strokeDasharray="3 3"
                />
                <XAxis
                  type="number"
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="short"
                  width={126}
                  tick={axisTick}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: CHART_CURSOR }}
                  content={
                    <ChartTooltip
                      titleKey="name"
                      singleSeries
                      total={totals.totalHours}
                    />
                  }
                />
                <Bar
                  dataKey="hours"
                  fill="url(#rpEmployeeBar)"
                  radius={[0, 7, 7, 0]}
                  barSize={18}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        <div className={styles.chartNarrow}>
          <ChartCard
            title="Hours by project"
            subtitle={rangeLabel}
            icon={LuChartPie}
            height={ROW_CHART_HEIGHT}
            loading={loadingReport}
            isEmpty={projectChartData.length === 0}
          >
            {/* Donut plus a real breakdown list. Recharts' own legend only
                showed colour swatches against clipped names, and it squeezed
                the donut off-centre to make room. */}
            <div className={styles.breakdown}>
              <div className={styles.donutWrap}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={projectChartData}
                      dataKey="hours"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="56%"
                      outerRadius="84%"
                      paddingAngle={2}
                      stroke="#fff"
                      strokeWidth={2}
                    >
                      {projectChartData.map((row, index) => (
                        <Cell key={row.name} fill={seriesColor(index)} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={<ChartTooltip total={totals.totalHours} />}
                    />
                  </PieChart>
                </ResponsiveContainer>

                {/* Centre label carries the total so the donut reads at a glance */}
                <div className={styles.donutCentre} aria-hidden>
                  <span className={styles.donutValue}>
                    {formatHours(totals.totalHours)}
                  </span>
                  <span className={styles.donutLabel}>total hours</span>
                </div>
              </div>

              <ul className={styles.legendList}>
                {projectChartData.map((row, index) => (
                  <li key={row.name} className={styles.legendRow}>
                    <span
                      className={styles.legendDot}
                      style={{ background: seriesColor(index) }}
                      aria-hidden
                    />
                    <span className={styles.legendName} title={row.name}>
                      {row.name}
                    </span>
                    <span className={styles.legendMeta}>
                      <span className={styles.legendVal}>
                        {formatHours(row.hours)}h
                      </span>
                      <span className={styles.legendPct}>
                        {totals.totalHours > 0
                          ? `${((row.hours / totals.totalHours) * 100).toFixed(0)}%`
                          : "0%"}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </ChartCard>
        </div>
      </div>

      <div className={styles.chartFull}>
        <ChartCard
          title="Task hours by project"
          subtitle={rangeLabel}
          icon={LuLayers}
          height={400}
          loading={loadingReport}
          isEmpty={data.task_summary.length === 0 || taskKeys.length === 0}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.task_summary}
              margin={{ top: 4, right: 20, left: 4, bottom: 4 }}
              barGap={3}
              barCategoryGap="22%"
            >
              <CartesianGrid
                stroke={CHART_GRID}
                vertical={false}
                strokeDasharray="3 3"
              />
              <XAxis
                dataKey="project_name"
                tick={axisTick}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value: string) => truncate(value, 14)}
                interval={0}
              />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: CHART_CURSOR }}
                content={<ChartTooltip />}
              />
              <Legend
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ paddingTop: 10 }}
                formatter={(value: string) => (
                  <span className={styles.legendText}>
                    {value.replace(/_/g, " ")}
                  </span>
                )}
              />
              {taskKeys.map((task, index) => (
                <Bar
                  key={task}
                  dataKey={task}
                  name={task.replace(/_/g, " ")}
                  fill={seriesColor(index)}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={30}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </>
  );
};

const logError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error("Reports API error:", error.response?.data ?? error.message);
  } else {
    console.error("Unexpected reports error:", error);
  }
};

const countDays = (start: Date | null, end: Date | null): number => {
  if (!start || !end) return 0;
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const from = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  ).getTime();
  const to = new Date(
    end.getFullYear(),
    end.getMonth(),
    end.getDate(),
  ).getTime();
  if (to < from) return 0;
  return Math.round((to - from) / 86_400_000) + 1;
};

const describeRange = (start: Date | null, end: Date | null): string => {
  const format = (date: Date) =>
    date.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  if (!start || !end) return "Select a date range";
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
    return "Select a date range";
  return `${format(start)} – ${format(end)}`;
};

export default WeeklyReports;
