import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { LuInbox } from "react-icons/lu";
import styles from "./ChartCard.module.css";

type Props = {
  title: string;
  icon: IconType;
  /** Short line under the title, usually the applied range. */
  subtitle?: string;
  /** Visible height of the chart area, in pixels. */
  height?: number;
  /**
   * Natural height of the series. When taller than `height` the body scrolls,
   * which keeps bars readable for long lists instead of compressing them.
   */
  innerHeight?: number;
  loading?: boolean;
  /** When true the card shows its empty state instead of the chart. */
  isEmpty?: boolean;
  emptyMessage?: string;
  emptyHint?: string;
  action?: ReactNode;
  children: ReactNode;
};

/**
 * Consistent frame for every chart, including a real empty state.
 *
 * An empty result previously rendered bare axes with no explanation, which
 * reads as a broken screen rather than as "nothing matched".
 */
export default function ChartCard({
  title,
  icon: Icon,
  subtitle,
  height = 340,
  innerHeight,
  loading = false,
  isEmpty = false,
  emptyMessage = "No data for these filters",
  emptyHint = "Try a wider date range or add more projects.",
  action,
  children,
}: Props) {
  return (
    <section className={styles.card} aria-label={title}>
      <header className={styles.head}>
        <span className={styles.icon}>
          <Icon size={16} />
        </span>
        <div className={styles.titles}>
          <h3 className={styles.title}>{title}</h3>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        <span className={styles.spacer} />
        {action}
      </header>

      <div className={styles.body} style={{ height }}>
        {loading ? (
          <div className={styles.skeleton} />
        ) : isEmpty ? (
          <div className={styles.empty}>
            <div className={styles.emptyInner}>
              <span className={styles.emptyIcon}>
                <LuInbox size={20} />
              </span>
              <p className={styles.emptyTitle}>{emptyMessage}</p>
              <p className={styles.emptyHint}>{emptyHint}</p>
            </div>
          </div>
        ) : innerHeight && innerHeight > height ? (
          <div className={styles.scrollArea}>
            <div style={{ height: innerHeight }}>{children}</div>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}
