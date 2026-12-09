import type { CSSProperties } from "react";
import { getStatusColor } from "../../../constants/constants";
import styles from "./StatusPill.module.css";

type Props = { status?: string };

/**
 * Status as a tinted pill rather than bare coloured text.
 *
 * The table used to paint the label in the status colour on a transparent
 * background, leaving the paler statuses low-contrast on white rows.
 */
export default function StatusPill({ status }: Props) {
  if (!status) return <span className={styles.none}>—</span>;

  const color = getStatusColor(status);
  // Alpha suffixes rather than CSS color-mix, which still has patchy support.
  const style = {
    "--tone": color,
    "--toneBg": `${color}16`,
    "--toneBorder": `${color}3d`,
  } as CSSProperties;

  return (
    <span className={styles.pill} style={style} title={status}>
      <span className={styles.dot} aria-hidden />
      <span className={styles.text}>{status}</span>
    </span>
  );
}
