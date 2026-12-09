import type { CSSProperties, ReactNode } from "react";
import type { IconType } from "react-icons";
import styles from "./MetricCard.module.css";

type Props = {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: string;
  icon: IconType;
  /** Accent colour for the icon tile and the share meter. */
  accent: string;
  /** 0 to 1. Renders a share-of-total meter on the bottom edge. */
  share?: number;
  loading?: boolean;
};

/**
 * Compact KPI tile.
 *
 * Its own module rather than a function declared inside a page body, which is
 * where this used to live: a component created during render is a new type on
 * every pass, so React remounted every tile on each state change.
 */
export default function MetricCard({
  label,
  value,
  unit,
  hint,
  icon: Icon,
  accent,
  share,
  loading = false,
}: Props) {
  const style = { "--accent": accent } as CSSProperties;

  return (
    <article className={styles.card} style={style}>
      <span className={styles.icon}>
        <Icon size={16} />
      </span>

      <div className={styles.body}>
        <span className={styles.label}>{label}</span>
        {loading ? (
          <div className={styles.skeleton} />
        ) : (
          <p className={styles.value}>
            {value}
            {unit && <span className={styles.unit}>{unit}</span>}
          </p>
        )}
        {hint && !loading && <span className={styles.hint}>{hint}</span>}
      </div>

      {typeof share === "number" && !loading && (
        <div
          className={styles.meter}
          role="progressbar"
          aria-valuenow={Math.round(share * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label} share`}
        >
          <div
            className={styles.meterFill}
            style={{ width: `${Math.max(0, Math.min(1, share)) * 100}%` }}
          />
        </div>
      )}
    </article>
  );
}
