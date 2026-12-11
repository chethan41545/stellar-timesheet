import {
	LuCheck,
	LuClock,
	LuFolderKanban,
	LuPencil,
	LuTrendingUp,
	LuTriangleAlert,
} from "react-icons/lu";

import "../../shared/ui/theme.css";
import styles from "./SummaryStrip.module.css";

interface Props {
	loggedHours: number;
	targetHours: number;
	projectCount: number;
	noteCount: number;
}

/**
 * Logged, variance, projects and notes for the selected week.
 *
 * The variance card changes rather than being a permanent amber warning: short
 * reads amber, exactly on target reads green, and over target reads navy. A
 * card that always says "Short by" and always looks like a problem stops being
 * read at all.
 */
export default function SummaryStrip({
	loggedHours,
	targetHours,
	projectCount,
	noteCount,
}: Props) {
	const variance = Number((loggedHours - targetHours).toFixed(2));

	const varianceCard =
		variance < 0
			? {
					tone: styles.toneAmber,
					icon: <LuTriangleAlert aria-hidden />,
					label: "Short by",
					value: Math.abs(variance).toFixed(2),
					unit: "h",
				}
			: variance > 0
				? {
						tone: styles.toneNavy,
						icon: <LuTrendingUp aria-hidden />,
						label: "Over by",
						value: variance.toFixed(2),
						unit: "h",
					}
				: {
						tone: styles.toneGreen,
						icon: <LuCheck aria-hidden />,
						label: "Variance",
						value: "On target",
						unit: "",
					};

	return (
		<div className={styles.summary}>
			<div className={styles.card}>
				<span className={`${styles.icon} ${styles.toneNavy}`}>
					<LuClock aria-hidden />
				</span>
				<span className={styles.body}>
					<span className={styles.label}>Logged</span>
					<span className={styles.value}>
						{loggedHours.toFixed(2)}
						<small className={styles.unit}>/ {targetHours} h</small>
					</span>
				</span>
			</div>

			<div className={styles.card}>
				<span className={`${styles.icon} ${varianceCard.tone}`}>
					{varianceCard.icon}
				</span>
				<span className={styles.body}>
					<span className={styles.label}>{varianceCard.label}</span>
					<span
						className={`${styles.value} ${varianceCard.unit ? "" : styles.valueText}`}
					>
						{varianceCard.value}
						{varianceCard.unit && (
							<small className={styles.unit}>{varianceCard.unit}</small>
						)}
					</span>
				</span>
			</div>

			<div className={styles.card}>
				<span className={`${styles.icon} ${styles.toneTeal}`}>
					<LuFolderKanban aria-hidden />
				</span>
				<span className={styles.body}>
					<span className={styles.label}>Projects</span>
					<span className={styles.value}>{projectCount}</span>
				</span>
			</div>

			<div className={styles.card}>
				<span className={`${styles.icon} ${styles.toneViolet}`}>
					<LuPencil aria-hidden />
				</span>
				<span className={styles.body}>
					<span className={styles.label}>Notes added</span>
					<span className={styles.value}>{noteCount}</span>
				</span>
			</div>
		</div>
	);
}
