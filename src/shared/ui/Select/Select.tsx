import { useEffect, useId, useMemo, useRef, useState } from "react";
import { LuCheck, LuChevronDown, LuCircleAlert, LuSearch } from "react-icons/lu";
import type { SelectOption } from "../types";
import styles from "./Select.module.css";

type Props = {
  label: string;
  value: string;
  onChange: (next: string) => void;
  options: SelectOption[];
  placeholder?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  /** Renders the chosen label as static text instead of a control. */
  readOnly?: boolean;
  /** Search box appears once the list is longer than this. */
  searchThreshold?: number;
  /** Side the panel anchors to, for fields near a container edge. */
  align?: "left" | "right";
  /**
   * Small inline control with no visible label, for use beside other text
   * such as a table's rows-per-page picker. The label still reaches screen
   * readers through aria-label.
   */
  compact?: boolean;
  /** Open upward for controls sitting near the bottom of a container. */
  openDirection?: "down" | "up";
};

/**
 * Single-select dropdown built from plain elements.
 *
 * Replaces the native <select>, whose popup is drawn by the browser and
 * cannot be styled to match the rest of the kit. An option whose value is an
 * empty string is treated as a real choice, which is how filters offer an
 * explicit "all" entry.
 */
export default function Select({
  label,
  value,
  onChange,
  options,
  placeholder = "Select…",
  hint,
  error,
  required = false,
  disabled = false,
  readOnly = false,
  searchThreshold = 8,
  align = "left",
  compact = false,
  openDirection = "down",
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const labelId = useId();

  const selected = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(term),
    );
  }, [options, query]);

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  // Focus the search box once the panel is on screen.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => searchRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const openPanel = () => {
    setQuery("");
    const current = options.findIndex((option) => option.value === value);
    setActiveIndex(current >= 0 ? current : 0);
    setOpen(true);
  };

  const commit = (next: string) => {
    onChange(next);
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
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option) commit(option.value);
    }
  };

  if (readOnly) {
    return (
      <div className={styles.field}>
        <span className={styles.label}>{label}</span>
        <span className={styles.readValue}>
          {selected?.label ? (
            selected.label
          ) : (
            <span className={styles.readEmpty}>Not set</span>
          )}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${styles.field} ${compact ? styles.fieldCompact : ""}`}
      ref={rootRef}
      onKeyDown={onKeyDown}
    >
      {!compact && (
        <span className={styles.label} id={labelId}>
          {label}
          {required && (
            <span className={styles.required} aria-hidden>
              *
            </span>
          )}
        </span>
      )}

      <button
        type="button"
        className={`${styles.trigger} ${compact ? styles.triggerCompact : ""} ${
          open ? styles.open : ""
        } ${error ? styles.invalid : ""}`}
        onClick={() => (open ? setOpen(false) : openPanel())}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={compact ? label : undefined}
        aria-labelledby={compact ? undefined : labelId}
      >
        <span className={selected ? styles.valueText : styles.placeholder}>
          {selected?.label ?? placeholder}
        </span>
        <LuChevronDown
          size={15}
          className={`${styles.caret} ${open ? styles.caretOpen : ""}`}
        />
      </button>

      {error ? (
        <span className={styles.error} role="alert">
          <LuCircleAlert size={12} />
          {error}
        </span>
      ) : (
        hint && <span className={styles.hint}>{hint}</span>
      )}

      {open && (
        <div
          className={`${styles.panel} ${
            align === "right" ? styles.panelRight : ""
          } ${openDirection === "up" ? styles.panelUp : ""}`}
          role="listbox"
        >
          {options.length > searchThreshold && (
            <div className={styles.panelHead}>
              <div className={styles.searchWrap}>
                <LuSearch size={14} className={styles.searchIcon} />
                <input
                  ref={searchRef}
                  className={styles.search}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder={`Search ${label.toLowerCase()}`}
                  aria-label={`Search ${label}`}
                />
              </div>
            </div>
          )}

          <div className={styles.list}>
            {filtered.length === 0 ? (
              <p className={styles.empty}>
                {options.length === 0 ? "Nothing to choose from" : "No matches"}
              </p>
            ) : (
              filtered.map((option, index) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value || "__all"}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`${styles.option} ${
                      index === activeIndex ? styles.optionActive : ""
                    } ${isSelected ? styles.optionSelected : ""}`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => commit(option.value)}
                  >
                    <span className={styles.optionLabel}>{option.label}</span>
                    {isSelected && <LuCheck size={14} strokeWidth={3} />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
