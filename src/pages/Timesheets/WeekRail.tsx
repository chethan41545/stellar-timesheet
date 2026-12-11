import { useMemo } from "react";

import "../../shared/ui/theme.css";
import Skeleton from "./Skeleton";
import WeekStatusPill from "./WeekStatusPill";
import {
	WEEK_TARGET_HOURS,
	formatHoursShort,
	formatRangeShort,
	monthHeading,
	parseDmy,
	pillKeyFor,
	type PillKey,
} from "./weekFormat";
import styles from "./WeekRail.module.css";

export interface WeekRow {
	timesheet_code: string;
	week_start?: string;
	week_end?: string;
	total_hours?: number | string;
	timesheet_status?: string;
}

interface Props {
	rows: WeekRow[];
	loading: boolean;
	loadingMore?: boolean;
	hasMore: boolean;
	selectedCode: string | null;
	onSelect: (code: string) => void;
	onLoadMore: () => void;
}

/** Meter fill, matched to the pill of the same status. */
const FILL_CLASS: Record<PillKey, string> = {
	draft: styles.fillDraft,
	pending: styles.fillPending,
	approved: styles.fillApproved,
	rejected: styles.fillRejected,
	partial: styles.fillPartial,
	neutral: styles.fillNeutral,
};

export default function WeekRail({
	rows,
	loading,
	loadingMore,
	hasMore,
	selectedCode,
	onSelect,
	onLoadMore,
}: Props) {
	// Grouped by consecutive runs rather than sorted into buckets, so the order
	// the API returned is preserved exactly.
	const groups = useMemo(() => {
		const out: { label: string; rows: WeekRow[] }[] = [];
		rows.forEach((row) => {
			const label = monthHeading(parseDmy(row.week_start));
			const last = out[out.length - 1];
			if (last && last.label === label) last.rows.push(row);
			else out.push({ label, rows: [row] });
		});
		return out;
	}, [rows]);

	return (
		<aside className={styles.rail}>
			<div className={styles.head}>
				<h1 className={styles.title}>Timesheets</h1>
			</div>

			<div className={styles.scroll}>
				{loading && rows.length === 0 ? (
					<>
						{[0, 1, 2, 3, 4].map((index) => (
							<Skeleton
								key={index}
								className={styles.skeleton}
								height={72}
								radius={10}
							/>
						))}
					</>
				) : rows.length === 0 ? (
					<p className={styles.empty}>No timesheets yet.</p>
				) : (
					<>
						{groups.map((group) => (
							<div key={group.label}>
								<div className={styles.monthLabel}>{group.label}</div>

								{group.rows.map((row) => {
									const hours = Number(row.total_hours ?? 0) || 0;
									const key = pillKeyFor(row.timesheet_status);
									const selected = row.timesheet_code === selectedCode;
									const fill = Math.min(
										100,
										Math.round((hours / WEEK_TARGET_HOURS) * 100)
									);

									return (
										<button
											key={row.timesheet_code}
											type="button"
											className={`${styles.weekCard} ${selected ? styles.active : ""}`}
											onClick={() => onSelect(row.timesheet_code)}
											aria-current={selected ? "true" : undefined}
										>
											<span className={styles.weekTop}>
												<span className={styles.weekRange}>
													{formatRangeShort(
														parseDmy(row.week_start),
														parseDmy(row.week_end)
													)}
												</span>
												<span className={styles.weekHours}>
													{formatHoursShort(hours)}
													<span className={styles.target}>
														/{WEEK_TARGET_HOURS}
													</span>
												</span>
											</span>

											<span className={styles.meter}>
												<span
													className={`${styles.meterFill} ${FILL_CLASS[key]}`}
													style={{ width: `${fill}%` }}
												/>
											</span>

											<WeekStatusPill status={row.timesheet_status} />
										</button>
									);
								})}
							</div>
						))}

						{hasMore && (
							<button
								type="button"
								className={styles.more}
								onClick={onLoadMore}
								disabled={loadingMore}
							>
								{loadingMore ? "Loading…" : "Load earlier weeks"}
							</button>
						)}
					</>
				)}
			</div>
		</aside>
	);
}
