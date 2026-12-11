import "../../shared/ui/theme.css";
import { pillKeyFor, type PillKey } from "./weekFormat";
import styles from "./WeekStatusPill.module.css";

const TONE: Record<PillKey, string> = {
	draft: styles.draft,
	pending: styles.pending,
	approved: styles.approved,
	rejected: styles.rejected,
	partial: styles.partial,
	neutral: styles.neutral,
};

interface Props {
	status?: string | null;
	/** Shown when status is empty, rather than rendering an unlabelled pill. */
	fallback?: string;
	className?: string;
}

/** Timesheet status as a compact pill. Shared by the rail and the topbar. */
export default function WeekStatusPill({
	status,
	fallback = "Unknown",
	className = "",
}: Props) {
	const tone = TONE[pillKeyFor(status)];
	return (
		<span className={`${styles.pill} ${tone} ${className}`}>
			<i className={styles.dot} aria-hidden />
			{status || fallback}
		</span>
	);
}
