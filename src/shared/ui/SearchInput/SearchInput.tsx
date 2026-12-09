import { useId } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import styles from "./SearchInput.module.css";

type Props = {
  label?: string;
  value: string;
  onChange: (next: string) => void;
  /** Fired on Enter and on the clear action, for submit-driven filter bars. */
  onSubmit?: () => void;
  placeholder?: string;
  disabled?: boolean;
};

/**
 * Search field matching the UI kit's control height and radius.
 *
 * The older shared SearchField is 35px tall with a 10px radius, which sat a
 * few pixels off the 42px controls in a filter row and had to be corrected
 * with !important overrides at each call site.
 */
export default function SearchInput({
  label,
  value,
  onChange,
  onSubmit,
  placeholder = "Search",
  disabled = false,
}: Props) {
  const id = useId();

  return (
    <div className={styles.field}>
      {label && (
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      )}
      <div className={styles.wrap}>
        <LuSearch size={14} className={styles.icon} />
        <input
          id={id}
          type="text"
          className={styles.input}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSubmit?.();
            }
          }}
        />
        {value && !disabled && (
          <button
            type="button"
            className={styles.clear}
            onClick={() => {
              onChange("");
              onSubmit?.();
            }}
            aria-label="Clear search"
          >
            <LuX size={13} />
          </button>
        )}
      </div>
    </div>
  );
}
