import type { ReactNode } from "react";
import { LuSlidersHorizontal } from "react-icons/lu";
import Button from "../../Button/Button";
import styles from "./FilterShell.module.css";

type Props = {
  title?: string;
  isDirty: boolean;
  canApply: boolean;
  busy?: boolean;
  onApply: () => void;
  onReset: () => void;
  /** Extra controls rendered next to Apply, e.g. a view toggle. */
  actions?: ReactNode;
  /** The filter inputs. Laid out in a responsive auto-fit grid. */
  children: ReactNode;
};

/**
 * Chrome for a submit-driven filter bar: the card, the dirty marker and the
 * Apply/Reset pair. The fields themselves are passed in, so each screen
 * composes the controls it needs without this knowing their shape.
 *
 * Because a submit model hides the effect of an edit, the dirty state is shown
 * outright rather than left for the user to infer.
 */
export default function FilterShell({
  title = "Filters",
  isDirty,
  canApply,
  busy = false,
  onApply,
  onReset,
  actions,
  children,
}: Props) {
  return (
    <section
      className={styles.bar}
      aria-label={title}
      onKeyDown={(event) => {
        // Enter applies, unless a control already handled the key itself.
        if (event.key === "Enter" && canApply && !event.defaultPrevented) {
          onApply();
        }
      }}
    >
      <header className={styles.head}>
        <span className={styles.headIcon}>
          <LuSlidersHorizontal size={15} />
        </span>
        <h2 className={styles.title}>{title}</h2>

        {isDirty && (
          <span className={styles.dirty}>
            <span className={styles.dot} />
            Unapplied changes
          </span>
        )}

        <span className={styles.spacer} />

        <div className={styles.headActions}>
          {actions}
          <Button
            variant="tertiary"
            label="Reset"
            onClick={onReset}
            disabled={busy}
            sx={{ fontSize: "12px", padding: "9px 14px" }}
          />
          <Button
            variant="primary"
            label={busy ? "Loading…" : "Apply filters"}
            onClick={onApply}
            disabled={!canApply || busy}
            sx={{ fontSize: "12px", padding: "9px 18px" }}
          />
        </div>
      </header>

      <div className={styles.grid}>{children}</div>
    </section>
  );
}
