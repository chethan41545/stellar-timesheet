import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  addYears,
  format,
  isAfter,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns";
import {
  LuCalendar,
  LuChevronLeft,
  LuChevronRight,
  LuX,
} from "react-icons/lu";
import styles from "./DatePicker.module.css";

type Props = {
  label: string;
  value: Date | null;
  onChange: (next: Date | null) => void;
  min?: Date | null;
  max?: Date | null;
  error?: string;
  disabled?: boolean;
  /** Renders the date as static text, matching the Field controls' read mode. */
  readOnly?: boolean;
  /** Side the panel is anchored to, for fields near the edge of a container. */
  align?: "left" | "right";
};

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/**
 * Calendar built in-app rather than relying on the browser's native date
 * control, so it matches the rest of the reports surface and behaves the same
 * on every platform. Weeks start on Monday to line up with timesheet periods.
 */
export default function DatePicker({
  label,
  value,
  onChange,
  min,
  max,
  error,
  disabled = false,
  readOnly = false,
  align = "left",
}: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"days" | "months">("days");
  const [cursor, setCursor] = useState<Date>(() => value ?? new Date());
  const [focusDay, setFocusDay] = useState<Date>(() => value ?? new Date());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const labelId = useId();

  const minDay = useMemo(() => (min ? startOfDay(min) : null), [min]);
  const maxDay = useMemo(() => (max ? startOfDay(max) : null), [max]);
  const today = useMemo(() => startOfDay(new Date()), []);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const isDisabledDay = (day: Date) =>
    (minDay !== null && isBefore(day, minDay)) ||
    (maxDay !== null && isAfter(day, maxDay));

  // 6 rows of 7 keeps the panel height stable as months change.
  const days = useMemo(() => {
    const first = startOfWeek(startOfMonth(cursor), { weekStartsOn: 1 });
    return Array.from({ length: 42 }, (_, index) => addDays(first, index));
  }, [cursor]);

  const openPanel = () => {
    const anchor = value ?? today;
    setCursor(anchor);
    setFocusDay(anchor);
    setView("days");
    setOpen(true);
  };

  const commit = (day: Date) => {
    if (isDisabledDay(day)) return;
    onChange(startOfDay(day));
    setOpen(false);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!open) {
      if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
        event.preventDefault();
        openPanel();
      }
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      return;
    }

    if (view !== "days") return;

    const step: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };

    if (event.key in step) {
      event.preventDefault();
      const next = addDays(focusDay, step[event.key]);
      setFocusDay(next);
      if (!isSameMonth(next, cursor)) setCursor(next);
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      commit(focusDay);
    }
  };

  if (readOnly) {
    return (
      <div className={styles.field}>
        <span className={styles.label}>{label}</span>
        <span className={styles.readValue}>
          {value && !Number.isNaN(value.getTime()) ? (
            format(value, "dd MMM yyyy")
          ) : (
            <span className={styles.readEmpty}>Not set</span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div className={styles.field} ref={rootRef} onKeyDown={onKeyDown}>
      <span className={styles.label} id={labelId}>
        {label}
      </span>

      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.open : ""} ${
          error ? styles.invalid : ""
        }`}
        onClick={() => (open ? setOpen(false) : openPanel())}
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-labelledby={labelId}
      >
        <LuCalendar size={14} className={styles.triggerIcon} />
        <span className={value ? styles.valueText : styles.placeholder}>
          {value ? format(value, "dd MMM yyyy") : "Select date"}
        </span>
        {value && !disabled && (
          <span
            role="button"
            tabIndex={-1}
            aria-label={`Clear ${label}`}
            className={styles.clear}
            onClick={(event) => {
              event.stopPropagation();
              onChange(null);
            }}
          >
            <LuX size={12} />
          </span>
        )}
      </button>

      {error && (
        <span className={styles.error} role="alert">
          {error}
        </span>
      )}

      {open && (
        <div
          className={`${styles.panel} ${align === "right" ? styles.panelRight : ""}`}
          role="dialog"
          aria-label={`Choose ${label}`}
        >
          <div className={styles.head}>
            <button
              type="button"
              className={styles.navBtn}
              onClick={() =>
                view === "days"
                  ? setCursor(addMonths(cursor, -1))
                  : setCursor(addYears(cursor, -1))
              }
              aria-label={view === "days" ? "Previous month" : "Previous year"}
            >
              <LuChevronLeft size={15} />
            </button>

            <button
              type="button"
              className={styles.headLabel}
              onClick={() => setView(view === "days" ? "months" : "days")}
            >
              {view === "days"
                ? format(cursor, "MMMM yyyy")
                : format(cursor, "yyyy")}
            </button>

            <button
              type="button"
              className={styles.navBtn}
              onClick={() =>
                view === "days"
                  ? setCursor(addMonths(cursor, 1))
                  : setCursor(addYears(cursor, 1))
              }
              aria-label={view === "days" ? "Next month" : "Next year"}
            >
              <LuChevronRight size={15} />
            </button>
          </div>

          {view === "days" ? (
            <>
              <div className={styles.weekdays}>
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>

              <div className={styles.grid}>
                {days.map((day) => {
                  const outside = !isSameMonth(day, cursor);
                  const selected = value ? isSameDay(day, value) : false;
                  const blocked = isDisabledDay(day);
                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      className={[
                        styles.day,
                        outside ? styles.outside : "",
                        selected ? styles.selected : "",
                        isSameDay(day, today) && !selected ? styles.today : "",
                        isSameDay(day, focusDay) && !selected
                          ? styles.focused
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      disabled={blocked}
                      onMouseEnter={() => setFocusDay(day)}
                      onClick={() => commit(day)}
                      aria-current={selected ? "date" : undefined}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className={styles.monthGrid}>
              {MONTHS.map((month, index) => (
                <button
                  key={month}
                  type="button"
                  className={`${styles.month} ${
                    cursor.getMonth() === index ? styles.monthActive : ""
                  }`}
                  onClick={() => {
                    setCursor(new Date(cursor.getFullYear(), index, 1));
                    setView("days");
                  }}
                >
                  {month}
                </button>
              ))}
            </div>
          )}

          <div className={styles.foot}>
            <button
              type="button"
              className={styles.footBtn}
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
              disabled={!value}
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
