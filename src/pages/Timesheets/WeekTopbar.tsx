import { useLayoutEffect, useRef, type ReactNode } from "react";
import { LuChevronLeft, LuChevronRight, LuCopy, LuPlus } from "react-icons/lu";

import "../../shared/ui/theme.css";
import Skeleton from "./Skeleton";
import WeekStatusPill from "./WeekStatusPill";
import { formatRangeLong, parseDmy } from "./weekFormat";
import styles from "./WeekTopbar.module.css";

interface Props {
	/** Raw "%d/%m/%Y" strings from the API. */
	weekStart?: string | null;
	weekEnd?: string | null;
	status?: string | null;

	onPrev: () => void;
	onNext: () => void;
	canGoPrev: boolean;
	canGoNext: boolean;

	/**
	 * Whether the viewer may change this week's hours. Drives the action
	 * cluster on its own: the old header keyed Copy and Add entry off the
	 * absence of a route param, which hid them from anyone arriving at
	 * /timesheets/:id even when they could edit.
	 */
	canEdit: boolean;
	onCopyLastWeek?: () => void;
	onAddEntry?: () => void;
	addEntryLabel?: string;
	busy?: boolean;
	/**
	 * While the week is being fetched the range and status are unknown. Showing
	 * the placeholders beats rendering "Undated week" beside an "Unknown" pill,
	 * which reads as real data that happens to be wrong.
	 */
	loading?: boolean;

	/**
	 * Reports this bar's rendered height.
	 *
	 * The grid's own header is sticky in the same scroll container, so it has
	 * to offset itself by however tall this bar is or it pins underneath and
	 * the column names disappear. Measured rather than hardcoded because the
	 * bar wraps to a second line on a narrow viewport.
	 */
	onHeightChange?: (height: number) => void;

	/** Agency name for vendor and msp roles, review actions, and so on. */
	trailing?: ReactNode;
}

export default function WeekTopbar({
	weekStart,
	weekEnd,
	status,
	onPrev,
	onNext,
	canGoPrev,
	canGoNext,
	canEdit,
	onCopyLastWeek,
	onAddEntry,
	addEntryLabel = "Add entry",
	busy = false,
	loading = false,
	onHeightChange,
	trailing,
}: Props) {
	const barRef = useRef<HTMLElement | null>(null);

	useLayoutEffect(() => {
		const element = barRef.current;
		if (!element || !onHeightChange) return;

		const report = () => onHeightChange(element.offsetHeight);
		report();

		const observer = new ResizeObserver(report);
		observer.observe(element);
		return () => observer.disconnect();
	}, [onHeightChange]);

	return (
		<header ref={barRef} className={styles.topbar}>
			<div className={styles.weekNav}>
				<button
					type="button"
					className={styles.navBtn}
					onClick={onPrev}
					disabled={!canGoPrev}
					aria-label="Previous week"
				>
					<LuChevronLeft aria-hidden />
				</button>

				<span className={styles.rangeLabel}>
					{loading ? (
						<Skeleton width={132} height={14} />
					) : (
						formatRangeLong(parseDmy(weekStart), parseDmy(weekEnd))
					)}
				</span>

				<button
					type="button"
					className={styles.navBtn}
					onClick={onNext}
					disabled={!canGoNext}
					aria-label="Next week"
				>
					<LuChevronRight aria-hidden />
				</button>
			</div>

			{loading ? (
				<Skeleton width={62} height={18} radius={999} />
			) : (
				<WeekStatusPill status={status} />
			)}

			{trailing}

			<span className={styles.spacer} />

			{canEdit && onCopyLastWeek && (
				<button
					type="button"
					className={`${styles.btn} ${styles.ghost}`}
					onClick={onCopyLastWeek}
					disabled={busy}
				>
					<LuCopy aria-hidden />
					Copy from last week
				</button>
			)}

			{canEdit && onAddEntry && (
				<button
					type="button"
					className={`${styles.btn} ${styles.primary}`}
					onClick={onAddEntry}
					disabled={busy}
				>
					<LuPlus aria-hidden />
					{addEntryLabel}
				</button>
			)}
		</header>
	);
}
