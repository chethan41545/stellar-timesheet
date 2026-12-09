import type { ReactNode } from "react";
import {
  LuArrowDown,
  LuArrowUp,
  LuArrowUpDown,
  LuChevronLeft,
  LuChevronRight,
  LuInbox,
  LuInfo,
} from "react-icons/lu";
import Select from "../Select/Select";
import styles from "./DataTable.module.css";

export type Column<T> = {
  id: string;
  label: string;
  align?: "left" | "right" | "center";
  width?: string;
  sortable?: boolean;
  render: (row: T) => ReactNode;
};

export type Sort = { by: string; direction: "asc" | "desc" };

type Selection = {
  selected: Set<string>;
  /** Keys on the current page that may be selected. */
  selectableKeys: string[];
  onToggle: (key: string) => void;
  onToggleAll: () => void;
};

type Props<T> = {
  title: string;
  meta?: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  notice?: string;
  toolbar?: ReactNode;
  bulkBar?: ReactNode;
  selection?: Selection;
  sort?: Sort;
  onSortChange?: (next: Sort) => void;
  page: number;
  pageSize: number;
  total: number;
  pageSizeOptions?: number[];
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  /**
   * Width below which the table scrolls horizontally instead of compressing
   * cells. Set it to roughly the sum of the column widths.
   */
  minWidth?: number;
};

/**
 * Table for the reports screens, built from a plain <table> and CSS modules.
 *
 * Written rather than reusing the shared CustomTable for two reasons: that one
 * is MUI-based, and its pagination keeps page number in internal state with no
 * way for a parent to reset it after a filter change.
 */
export default function DataTable<T>({
  title,
  meta,
  columns,
  rows,
  rowKey,
  loading = false,
  emptyTitle = "Nothing to show",
  emptyHint = "Adjust the filters and apply again.",
  notice,
  toolbar,
  bulkBar,
  selection,
  sort,
  onSortChange,
  page,
  pageSize,
  total,
  pageSizeOptions = [10, 20, 50],
  onPageChange,
  onPageSizeChange,
  minWidth = 960,
}: Props<T>) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const firstRow = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const lastRow = Math.min(safePage * pageSize, total);
  const columnCount = columns.length + (selection ? 1 : 0);

  const allOnPageSelected =
    selection !== undefined &&
    selection.selectableKeys.length > 0 &&
    selection.selectableKeys.every((key) => selection.selected.has(key));
  const someOnPageSelected =
    selection !== undefined &&
    selection.selectableKeys.some((key) => selection.selected.has(key));

  const toggleSort = (columnId: string) => {
    if (!onSortChange) return;
    const direction =
      sort?.by === columnId && sort.direction === "asc" ? "desc" : "asc";
    onSortChange({ by: columnId, direction });
  };

  const sortIcon = (columnId: string) => {
    if (sort?.by !== columnId) return <LuArrowUpDown size={12} className={styles.sortIcon} />;
    return sort.direction === "asc" ? (
      <LuArrowUp size={12} className={styles.sortIcon} />
    ) : (
      <LuArrowDown size={12} className={styles.sortIcon} />
    );
  };

  const alignClass = (align?: Column<T>["align"]) =>
    align === "right"
      ? styles.alignRight
      : align === "center"
        ? styles.alignCenter
        : "";

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <div>
          <h3 className={styles.heading}>{title}</h3>
          {meta && <p className={styles.meta}>{meta}</p>}
        </div>
        <span className={styles.spacer} />
        {bulkBar}
        {toolbar}
      </div>

      {notice && (
        <div className={styles.notice}>
          <LuInfo size={14} className={styles.noticeIcon} />
          {notice}
        </div>
      )}

      <div className={styles.scroll}>
        <table className={styles.table} style={{ minWidth }}>
          <thead>
            <tr>
              {selection && (
                <th className={styles.checkCell} scope="col">
                  <input
                    type="checkbox"
                    className={styles.check}
                    checked={allOnPageSelected}
                    ref={(node) => {
                      if (node)
                        node.indeterminate =
                          someOnPageSelected && !allOnPageSelected;
                    }}
                    onChange={selection.onToggleAll}
                    disabled={selection.selectableKeys.length === 0}
                    aria-label="Select all reviewable rows on this page"
                  />
                </th>
              )}
              {columns.map((column) => (
                <th
                  key={column.id}
                  scope="col"
                  style={column.width ? { width: column.width } : undefined}
                  className={alignClass(column.align)}
                  aria-sort={
                    sort?.by === column.id
                      ? sort.direction === "asc"
                        ? "ascending"
                        : "descending"
                      : undefined
                  }
                >
                  {column.sortable && onSortChange ? (
                    <button
                      type="button"
                      className={`${styles.sortBtn} ${
                        sort?.by === column.id ? styles.sortActive : ""
                      }`}
                      onClick={() => toggleSort(column.id)}
                    >
                      {column.label}
                      {sortIcon(column.id)}
                    </button>
                  ) : (
                    column.label
                  )}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <tr key={`skeleton-${index}`} className={styles.skelRow}>
                  {Array.from({ length: columnCount }).map((__, cell) => (
                    <td key={`cell-${cell}`}>
                      <div
                        className={styles.skel}
                        style={{ width: cell === 0 ? "60%" : "80%" }}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columnCount} className={styles.stateCell}>
                  <div className={styles.state}>
                    <span className={styles.stateIcon}>
                      <LuInbox size={21} />
                    </span>
                    <p className={styles.stateTitle}>{emptyTitle}</p>
                    <p className={styles.stateHint}>{emptyHint}</p>
                  </div>
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const key = rowKey(row);
                const isSelected = selection?.selected.has(key) ?? false;
                const selectable =
                  selection?.selectableKeys.includes(key) ?? false;
                return (
                  <tr
                    key={key}
                    className={`${styles.row} ${
                      isSelected ? styles.rowSelected : ""
                    }`}
                  >
                    {selection && (
                      <td className={styles.checkCell}>
                        <input
                          type="checkbox"
                          className={styles.check}
                          checked={isSelected}
                          disabled={!selectable}
                          onChange={() => selection.onToggle(key)}
                          aria-label={`Select row ${key}`}
                        />
                      </td>
                    )}
                    {columns.map((column) => (
                      <td
                        key={column.id}
                        className={alignClass(column.align)}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.footer}>
        <div className={styles.pageSize}>
          <span>Rows</span>
          <Select
            label="Rows per page"
            compact
            openDirection="up"
            searchThreshold={99}
            value={String(pageSize)}
            options={pageSizeOptions.map((option) => ({
              value: String(option),
              label: String(option),
            }))}
            onChange={(next) => onPageSizeChange(Number(next))}
          />
        </div>

        <span className={styles.spacer} />

        <span className={styles.range}>
          {firstRow.toLocaleString()}–{lastRow.toLocaleString()} of{" "}
          {total.toLocaleString()}
        </span>

        <div className={styles.pager}>
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => onPageChange(safePage - 1)}
            disabled={safePage <= 1 || loading}
            aria-label="Previous page"
          >
            <LuChevronLeft size={16} />
          </button>
          <span className={styles.pageNow}>
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            className={styles.pageBtn}
            onClick={() => onPageChange(safePage + 1)}
            disabled={safePage >= totalPages || loading}
            aria-label="Next page"
          >
            <LuChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
