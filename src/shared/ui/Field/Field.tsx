import { useId, type ReactNode } from "react";
import { LuCircleAlert } from "react-icons/lu";
import styles from "./Field.module.css";

type Common = {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  /** Renders the value as static text instead of an editable control. */
  readOnly?: boolean;
};

/** Label, error and hint wrapper shared by every control below. */
function Shell({
  label,
  error,
  hint,
  required,
  id,
  children,
}: Common & { id: string; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
        {required && (
          <span className={styles.required} aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <span className={styles.error} role="alert">
          <LuCircleAlert size={12} />
          {error}
        </span>
      ) : (
        hint && <span className={styles.hint}>{hint}</span>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- text */

type TextFieldProps = Common & {
  value: string;
  onChange: (next: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  type?: "text" | "email" | "password";
  maxLength?: number;
};

export function TextField({
  value,
  onChange,
  onBlur,
  placeholder,
  type = "text",
  maxLength,
  ...common
}: TextFieldProps) {
  const id = useId();
  return (
    <Shell {...common} id={id}>
      {common.readOnly ? (
        <ReadValue value={value} />
      ) : (
        <input
          id={id}
          type={type}
          className={`${styles.control} ${styles.input} ${
            common.error ? styles.invalid : ""
          }`}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          disabled={common.disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(common.error)}
        />
      )}
    </Shell>
  );
}

/* ------------------------------------------------------------ textarea */

type TextAreaProps = Common & {
  value: string;
  onChange: (next: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  rows?: number;
  maxLength?: number;
};

export function TextArea({
  value,
  onChange,
  onBlur,
  placeholder,
  rows = 4,
  maxLength,
  ...common
}: TextAreaProps) {
  const id = useId();
  return (
    <Shell {...common} id={id}>
      {common.readOnly ? (
        <ReadValue value={value} />
      ) : (
        <textarea
          id={id}
          className={`${styles.control} ${styles.textarea} ${
            common.error ? styles.invalid : ""
          }`}
          value={value}
          placeholder={placeholder}
          rows={rows}
          maxLength={maxLength}
          disabled={common.disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(common.error)}
        />
      )}
    </Shell>
  );
}

/* -------------------------------------------------------------- toggle */

type ToggleProps = {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  onText?: string;
  offText?: string;
  hint?: string;
  disabled?: boolean;
  readOnly?: boolean;
};

export function Toggle({
  label,
  checked,
  onChange,
  onText = "Active",
  offText = "Inactive",
  hint,
  disabled = false,
  readOnly = false,
}: ToggleProps) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      <div className={styles.toggleRow}>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          className={`${styles.toggle} ${checked ? styles.toggleOn : ""}`}
          disabled={disabled || readOnly}
          onClick={() => onChange(!checked)}
        />
        <span>
          <span className={styles.toggleText}>
            {checked ? onText : offText}
          </span>
          {hint && (
            <>
              <br />
              <span className={styles.toggleHint}>{hint}</span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- read value */

function ReadValue({ value }: { value: string }) {
  const text = value?.trim();
  return (
    <span className={styles.readValue}>
      {text ? text : <span className={styles.readEmpty}>Not set</span>}
    </span>
  );
}
