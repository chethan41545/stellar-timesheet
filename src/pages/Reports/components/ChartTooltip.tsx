import styles from "./ChartTooltip.module.css";
import { formatHours } from "./chartTokens";

type Entry = {
  name?: string | number;
  value?: string | number;
  color?: string;
  payload?: Record<string, unknown>;
};

type Props = {
  active?: boolean;
  payload?: Entry[];
  label?: string | number;
  /** Overrides the heading, e.g. to show an untruncated name. */
  titleKey?: string;
  /** Hides series names when the chart only has one. */
  singleSeries?: boolean;
  total?: number;
};

/**
 * Recharts tooltip rendered with CSS modules rather than inline MUI styling,
 * so every chart on the page shares one look.
 */
export default function ChartTooltip({
  active,
  payload,
  label,
  titleKey,
  singleSeries = false,
  total,
}: Props) {
  if (!active || !payload || payload.length === 0) return null;

  const rows = payload.filter(
    (entry) => entry.value !== undefined && Number(entry.value) !== 0,
  );
  if (rows.length === 0) return null;

  const first = payload[0]?.payload;
  const heading =
    (titleKey && first && typeof first[titleKey] === "string"
      ? (first[titleKey] as string)
      : undefined) ?? String(label ?? "");

  const sum = rows.reduce((acc, entry) => acc + Number(entry.value ?? 0), 0);

  return (
    <div className={styles.tip}>
      {heading && <p className={styles.heading}>{heading}</p>}

      <ul className={styles.list}>
        {rows.map((entry) => {
          const value = Number(entry.value ?? 0);
          return (
            <li key={String(entry.name)} className={styles.row}>
              <span
                className={styles.swatch}
                style={{ background: entry.color ?? "var(--ui-navy-800)" }}
              />
              {!singleSeries && (
                <span className={styles.name}>
                  {String(entry.name ?? "").replace(/_/g, " ")}
                </span>
              )}
              <span className={styles.value}>
                {formatHours(value)}
                <span className={styles.suffix}>h</span>
                {typeof total === "number" && total > 0 && (
                  <span className={styles.pct}>
                    {((value / total) * 100).toFixed(1)}%
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {rows.length > 1 && (
        <p className={styles.total}>
          Total <strong>{formatHours(sum)}h</strong>
        </p>
      )}
    </div>
  );
}
