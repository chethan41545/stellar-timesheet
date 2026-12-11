import "../../shared/ui/theme.css";
import Skeleton from "./Skeleton";
import styles from "./WeekSkeleton.module.css";

/** Four cards, same box as the real strip, so the grid below does not move. */
export function SummarySkeleton() {
	return (
		<div className={styles.summary}>
			{[0, 1, 2, 3].map((index) => (
				<div key={index} className={styles.card}>
					<Skeleton width={30} height={30} radius={9} />
					<span className={styles.cardBody}>
						<Skeleton width="55%" height={8} />
						<Skeleton width="40%" height={14} />
					</span>
				</div>
			))}
		</div>
	);
}

/**
 * The whole main panel, for the first load.
 *
 * Until the rail returns a week there is nothing selected, so the detail
 * component has not mounted and cannot show its own placeholders. Without this
 * the panel showed a line of text reading "Loading timesheets…" and then
 * replaced it with a full screen of content.
 */
export function MainSkeleton() {
	return (
		<>
			<div className={styles.topbar}>
				<Skeleton width={30} height={30} radius={8} />
				<Skeleton width={132} height={14} />
				<Skeleton width={30} height={30} radius={8} />
				<Skeleton width={62} height={18} radius={999} />
				<span className={styles.spacer} />
				<Skeleton width={150} height={34} radius={7} />
				<Skeleton width={104} height={34} radius={7} />
			</div>
			<SummarySkeleton />
			<GridSkeleton />
		</>
	);
}

interface GridProps {
	/** Day columns to draw. Falls back to a week when the range is not known. */
	dayCount?: number;
	rowCount?: number;
}

/**
 * The grid's shape: project column, a day column per day, and a total column,
 * at the same widths the real table uses so the switch is not a jump.
 */
export function GridSkeleton({ dayCount = 7, rowCount = 2 }: GridProps) {
	const days = Array.from({ length: dayCount }, (_, index) => index);
	const rows = Array.from({ length: rowCount }, (_, index) => index);

	return (
		<div className={styles.gridCard}>
			<table className={styles.table}>
				<colgroup>
					<col style={{ width: 236 }} />
					{days.map((day) => (
						<col key={day} style={{ width: 92 }} />
					))}
					<col style={{ width: 104 }} />
				</colgroup>

				<thead>
					<tr>
						<th className={styles.th}>
							<Skeleton width={96} height={9} />
						</th>
						{days.map((day) => (
							<th key={day} className={styles.th}>
								<span className={styles.center}>
									<Skeleton width={38} height={9} />
								</span>
							</th>
						))}
						<th className={`${styles.th} ${styles.totalCol}`}>
							<span className={styles.center}>
								<Skeleton width={40} height={9} />
							</span>
						</th>
					</tr>
				</thead>

				<tbody>
					{rows.map((row) => (
						<tr key={row}>
							<td className={styles.td}>
								<span className={styles.left}>
									<Skeleton width="70%" height={12} />
									<Skeleton width="45%" height={9} />
								</span>
							</td>
							{days.map((day) => (
								<td key={day} className={styles.td}>
									<span className={styles.center}>
										{/* The real hour input is 68 by 36. */}
										<Skeleton width={68} height={36} radius={8} />
									</span>
								</td>
							))}
							<td className={`${styles.td} ${styles.totalCol}`}>
								<span className={styles.center}>
									<Skeleton width={46} height={14} />
								</span>
							</td>
						</tr>
					))}

					<tr className={styles.footRow}>
						<td className={styles.td}>
							<Skeleton width={120} height={12} />
						</td>
						{days.map((day) => (
							<td key={day} className={styles.td}>
								<span className={styles.center}>
									<Skeleton width={44} height={12} />
								</span>
							</td>
						))}
						<td className={`${styles.td} ${styles.totalCol}`}>
							<span className={styles.center}>
								<Skeleton width={56} height={16} />
							</span>
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	);
}
