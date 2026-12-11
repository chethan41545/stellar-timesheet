import type { ReactNode } from "react";
import { LuChevronDown } from "react-icons/lu";

import "../../shared/ui/theme.css";
import styles from "./Panel.module.css";

interface Props {
	title: string;
	/** Drives the count tag, and whether the panel opens by default. */
	count: number;
	/** "6 events" rather than a bare "6", where the unit helps. */
	countLabel?: string;
	/** Summary-line text when count is 0, e.g. "No activity yet". */
	emptyNote?: string;
	/** Body shown when there is nothing; defaults to emptyNote. */
	emptyBody?: string;
	children: ReactNode;
}

/**
 * A collapsible section below the grid.
 *
 * Empty panels stay shut and say so on the summary line, so the reader does
 * not have to open one to discover there is nothing in it. Panels with content
 * open by default.
 */
export default function Panel({
	title,
	count,
	countLabel,
	emptyNote = "Nothing yet",
	emptyBody,
	children,
}: Props) {
	const hasContent = count > 0;

	return (
		<details className={styles.panel} open={hasContent}>
			<summary className={styles.summary}>
				{title}
				{hasContent ? (
					<span className={styles.countTag}>{countLabel ?? count}</span>
				) : (
					<span className={styles.emptyTag}>{emptyNote}</span>
				)}
				<span className={styles.chev} aria-hidden>
					<LuChevronDown />
				</span>
			</summary>

			<div className={styles.body}>
				{hasContent ? (
					children
				) : (
					<p className={styles.empty}>{emptyBody ?? emptyNote}</p>
				)}
			</div>
		</details>
	);
}

export const panelsClass = styles.panels;
