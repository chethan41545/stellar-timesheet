import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LuPlus,
  LuShieldCheck,
  LuUserCheck,
  LuUserX,
  LuUsers,
} from "react-icons/lu";
import axios from "axios";

import apiService from "../../services/apiService";
import { API_ENDPOINTS } from "../../constants/apiUrls";
import Button from "../../shared/Button/Button";
import "../../shared/ui/theme.css";
import FilterShell from "../../shared/ui/FilterShell/FilterShell";
import MultiSelect from "../../shared/ui/MultiSelect/MultiSelect";
import Select from "../../shared/ui/Select/Select";
import SearchInput from "../../shared/ui/SearchInput/SearchInput";
import DataTable, { type Column, type Sort } from "../../shared/ui/DataTable/DataTable";
import MetricCard from "../../shared/ui/MetricCard/MetricCard";
import { avatarColor, initials } from "../../shared/ui/avatar";
import { useFilters } from "../../shared/ui/useFilters";
import type { SelectOption } from "../../shared/ui/types";
import styles from "./UserList.module.css";

type UserRow = {
  code: string;
  name: string;
  email: string;
  is_active: boolean;
  org_name: string | null;
  role: string | null;
  role_code: string | null;
  created_at: string | null;
};

type UserFilters = {
  search: string;
  roles: string[];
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

const DEFAULTS: UserFilters = { search: "", roles: [], status: "" };

const UserList = () => {
  const navigate = useNavigate();

  const [rows, setRows] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sort, setSort] = useState<Sort>({ by: "name", direction: "asc" });

  const [roleOptions, setRoleOptions] = useState<SelectOption[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    privileged: 0,
  });

  const filters = useFilters<UserFilters>("users:list", DEFAULTS);
  const { applied } = filters;

  // Role options for the filter. Note the API excludes Super Admin, so those
  // users are reachable only via the unfiltered view.
  useEffect(() => {
    let cancelled = false;
    apiService
      .getMethod(API_ENDPOINTS.GET_USER_ROLES)
      .then((response) => {
        if (cancelled) return;
        const list: SelectOption[] = (response.data?.data ?? []).map(
          (role: { value: string; label: string }) => ({
            value: role.value,
            label: role.label,
          }),
        );
        setRoleOptions(list);
      })
      .catch(logError);
    return () => {
      cancelled = true;
    };
  }, []);

  /** Unfiltered totals for the metric strip, independent of the table page. */
  const loadSummary = useCallback(async () => {
    try {
      const response = await apiService.postMethod(API_ENDPOINTS.GET_USER_LIST, {
        variant: "all",
      });
      const all: UserRow[] = response.data?.data ?? [];
      setSummary({
        total: all.length,
        active: all.filter((user) => user.is_active).length,
        inactive: all.filter((user) => !user.is_active).length,
        privileged: all.filter(
          (user) => user.role === "Super Admin" || user.role === "Manager",
        ).length,
      });
    } catch (error) {
      logError(error);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiService.postMethod(API_ENDPOINTS.GET_USER_LIST, {
        variant: "paginated",
        page,
        per_page: pageSize,
        search: applied.search.trim(),
        roles: applied.roles,
        status: applied.status,
        sort_by: sort.by,
        sort_direction: sort.direction,
      });
      const payload = response.data?.data ?? {};
      setRows(payload.users ?? []);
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
    void fetchUsers();
  }, [fetchUsers]);

  // A new filter set invalidates the current page position.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setPage(1);
  }, [applied]);

  const columns = useMemo<Column<UserRow>[]>(
    () => [
      {
        id: "name",
        label: "User",
        width: "300px",
        sortable: true,
        render: (row) => (
          <div className={styles.person}>
            <span
              className={styles.avatar}
              style={{ background: avatarColor(row.name) }}
              aria-hidden
            >
              {initials(row.name)}
            </span>
            <span className={styles.personText}>
              <a className={styles.personName} href={`/users/${row.code}`}>
                {row.name}
              </a>
              <span className={styles.personEmail} title={row.email}>
                {row.email}
              </span>
            </span>
          </div>
        ),
      },
      {
        id: "role",
        label: "Role",
        width: "170px",
        sortable: true,
        render: (row) =>
          row.role ? (
            <span
              className={`${styles.roleTag} ${roleToneClass(row.role)}`}
            >
              {row.role}
            </span>
          ) : (
            <span className={styles.muted}>Not assigned</span>
          ),
      },
      {
        id: "org_name",
        label: "Organization",
        width: "190px",
        sortable: true,
        render: (row) =>
          row.org_name ? (
            <span className={styles.org}>{row.org_name}</span>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
      {
        id: "is_active",
        label: "Status",
        width: "130px",
        sortable: true,
        render: (row) => (
          <span
            className={`${styles.statusTag} ${
              row.is_active ? styles.statusOn : styles.statusOff
            }`}
          >
            <span className={styles.statusDot} aria-hidden />
            {row.is_active ? "Active" : "Inactive"}
          </span>
        ),
      },
      {
        id: "created_at",
        label: "Added",
        width: "140px",
        align: "right",
        sortable: true,
        render: (row) =>
          row.created_at ? (
            <span className={styles.added}>{row.created_at}</span>
          ) : (
            <span className={styles.muted}>—</span>
          ),
      },
    ],
    [],
  );

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Users</h1>
          <p className={styles.subtitle}>
            Manage who can access the timesheet system and what role they hold.
          </p>
        </div>
        <Button
          variant="primary"
          label="Add user"
          leftIcon={<LuPlus size={15} />}
          onClick={() => navigate("/users/create")}
          sx={{ fontSize: "13px", padding: "10px 18px" }}
        />
      </header>

      <div className={styles.metrics}>
        <MetricCard
          label="Total users"
          value={summary.total}
          hint="Across the organisation"
          icon={LuUsers}
          accent="#1f4d87"
        />
        <MetricCard
          label="Active"
          value={summary.active}
          hint="Can sign in"
          icon={LuUserCheck}
          accent="#16c172"
          share={summary.total > 0 ? summary.active / summary.total : undefined}
        />
        <MetricCard
          label="Inactive"
          value={summary.inactive}
          hint="Access withdrawn"
          icon={LuUserX}
          accent="#ff5c7a"
          share={
            summary.total > 0 ? summary.inactive / summary.total : undefined
          }
        />
        <MetricCard
          label="Admins & managers"
          value={summary.privileged}
          hint="Can approve timesheets"
          icon={LuShieldCheck}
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
          placeholder="Name or email"
        />
        <MultiSelect
          label="Role"
          options={roleOptions}
          value={filters.draft.roles}
          onChange={(value) => filters.setField("roles", value)}
          placeholder="All roles"
        />
        <Select
          label="Status"
          options={STATUS_OPTIONS}
          value={filters.draft.status}
          onChange={(value) => filters.setField("status", value)}
          searchThreshold={99}
        />
      </FilterShell>

      <DataTable<UserRow>
        title="All users"
        meta={
          loading
            ? "Loading…"
            : `${total.toLocaleString()} user${total === 1 ? "" : "s"}`
        }
        columns={columns}
        rows={rows}
        rowKey={(row) => row.code}
        loading={loading}
        emptyTitle="No users match these filters"
        emptyHint="Clear the role or status filter, or search for a different name."
        sort={sort}
        onSortChange={setSort}
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={setPage}
        minWidth={930}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </div>
  );
};

/** Role badges are tinted by privilege so scanning the column is quick. */
const roleToneClass = (role: string): string => {
  if (role === "Super Admin") return styles.roleAdmin;
  if (role === "Manager") return styles.roleManager;
  if (role === "HR") return styles.roleHr;
  return styles.roleEmployee;
};

const logError = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error("Users API error:", error.response?.data ?? error.message);
  } else {
    console.error("Unexpected users error:", error);
  }
};

export default UserList;
