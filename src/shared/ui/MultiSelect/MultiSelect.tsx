import { useEffect, useId, useMemo, useRef, useState } from "react";
import { LuCheck, LuChevronDown, LuSearch } from "react-icons/lu";
import styles from "./MultiSelect.module.css";
import type { SelectOption } from "../types";

type Props = {
  label: string;
  options: SelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Search box appears once the list is longer than this. */
  searchThreshold?: number;
};

/**
 * Multi-select built from plain elements and CSS modules.
 *
 * Hooks all run unconditionally at the top, which is the bug the shared
 * SearchDropdown has. Selection is fully controlled, so the component never
 * seeds its own default and cannot fight the filter state that owns it.
 */
export default function MultiSelect({
  label,
  options,
  value,
  onChange,
  placeholder = "None selected",
  disabled = false,
  searchThreshold = 8,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const labelId = useId();

  const selected = useMemo(() => new Set(value), [value]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(term),
    );
  }, [options, query]);

  const allSelected = options.length > 0 && value.length === options.length;

  // Close on outside click.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  // Focus the search box once the panel is on screen. The effect only touches
  // the DOM; the transient state reset happens in openPanel below, because
  // setting state from an effect body causes a second render pass.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => searchRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const openPanel = () => {
    setQuery("");
    setActiveIndex(0);
    setOpen(true);
  };

  const toggle = (optionValue: string) => {
    const next = new Set(selected);
    if (next.has(optionValue)) next.delete(optionValue);
    else next.add(optionValue);
    // Preserve the option order rather than click order.
    onChange(
      options
        .map((option) => option.value)
        .filter((candidate) => next.has(candidate)),
    );
  };

  const summary = () => {
    if (value.length === 0)
      return <span className={styles.placeholder}>{placeholder}</span>;
    if (allSelected) return "All";
    if (value.length === 1) {
      const match = options.find((option) => option.value === value[0]);
      return match?.label ?? value[0];
    }
    return `${value.length} selected`;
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
      if (option) toggle(option.value);
    }
  };

  return (
    <div className={styles.field} ref={rootRef} onKeyDown={onKeyDown}>
      <span className={styles.label} id={labelId}>
        {label}
      </span>

      <button
        type="button"
        className={`${styles.trigger} ${open ? styles.open : ""}`}
        onClick={() => (open ? setOpen(false) : openPanel())}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
      >
        <span className={styles.summary}>{summary()}</span>
        {value.length > 0 && !allSelected && (
          <span className={styles.count}>{value.length}</span>
        )}
        <LuChevronDown
          size={15}
          className={`${styles.caret} ${open ? styles.caretOpen : ""}`}
        />
      </button>

      {open && (
        <div className={styles.panel}>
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

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => onChange(options.map((option) => option.value))}
              disabled={allSelected}
            >
              Select all
            </button>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => onChange([])}
              disabled={value.length === 0}
            >
              Clear
            </button>
            <span className={styles.selectedMeta}>
              {value.length}/{options.length}
            </span>
          </div>

          <div className={styles.list} role="listbox" aria-multiselectable>
            {filtered.length === 0 ? (
              <p className={styles.empty}>
                {options.length === 0 ? "Nothing to choose from" : "No matches"}
              </p>
            ) : (
              filtered.map((option, index) => {
                const isOn = selected.has(option.value);
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={isOn}
                    className={`${styles.option} ${
                      index === activeIndex ? styles.optionActive : ""
                    }`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => toggle(option.value)}
                  >
                    <span
                      className={`${styles.box} ${isOn ? styles.boxOn : ""}`}
                    >
                      {isOn && <LuCheck size={12} strokeWidth={3} />}
                    </span>
                    <span className={styles.optionLabel}>{option.label}</span>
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
