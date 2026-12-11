// src/pages/CandidateTimesheet.tsx
import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";

import Timesheet from "./Timesheet";
import WeekRail, { type WeekRow } from "./Timesheets/WeekRail";
import { MainSkeleton } from "./Timesheets/WeekSkeleton";
import Apiservice from "../services/apiService";
import { API_ENDPOINTS } from "../constants/apiUrls";
import "../shared/ui/theme.css";
import styles from "./Timesheets/Shell.module.css";

/** Weeks fetched per request. The rail scrolls and appends rather than paging. */
const PER_PAGE = 20;

export default function CandidateTimesheet() {
	const [rows, setRows] = useState<WeekRow[]>([]);
	const [total, setTotal] = useState(0);
	const [pagesLoaded, setPagesLoaded] = useState(1);
	const [loading, setLoading] = useState(true);
	const [loadingMore, setLoadingMore] = useState(false);
	const [selectedCode, setSelectedCode] = useState<string | null>(null);

	const fetchWeeks = useCallback(
		async (page: number, perPage: number, append: boolean) => {
			if (append) setLoadingMore(true);
			else setLoading(true);

			try {
				const response = await Apiservice.postMethod(
					API_ENDPOINTS.CANDIDATE_TIMESHEET_SEARCH,
					{ page, per_page: perPage }
				);

				const data = response?.data?.data ?? {};
				const list: WeekRow[] = data.timesheet ?? [];

				// meta.total, not rows.length. The previous version passed
				// totalRows={rows.length} to the table, so its pager always
				// reported the page size as the grand total.
				setTotal(Number(data.meta?.total ?? 0));
				setRows((prev) => (append ? [...prev, ...list] : list));
			} catch (error: any) {
				const message =
					error?.response?.data?.message ||
					error?.message ||
					"Could not load timesheets";
				console.error("Timesheet fetch failed:", message);
				toast.error(message);
			} finally {
				setLoading(false);
				setLoadingMore(false);
			}
		},
		[]
	);

	useEffect(() => {
		fetchWeeks(1, PER_PAGE, false);
	}, [fetchWeeks]);

	// Keep the selection valid whenever the list changes: hold the current week
	// if it survived the refresh, otherwise fall back to the newest one.
	useEffect(() => {
		setSelectedCode((prev) =>
			prev && rows.some((row) => row.timesheet_code === prev)
				? prev
				: rows[0]?.timesheet_code ?? null
		);
	}, [rows]);

	const handleLoadMore = () => {
		const next = pagesLoaded + 1;
		setPagesLoaded(next);
		fetchWeeks(next, PER_PAGE, true);
	};

	/**
	 * Re-fetch every week currently on screen in one request.
	 *
	 * The detail panel calls this after a save or submit, since hours and status
	 * change in the rail too. Refetching only page one would collapse the list
	 * back and lose whatever the user had scrolled to.
	 */
	const handleReload = useCallback(() => {
		fetchWeeks(1, PER_PAGE * pagesLoaded, false);
	}, [fetchWeeks, pagesLoaded]);

	return (
		<div className={styles.page}>
			<div className={styles.shell}>
				<WeekRail
					rows={rows}
					loading={loading}
					loadingMore={loadingMore}
					hasMore={rows.length < total}
					selectedCode={selectedCode}
					onSelect={setSelectedCode}
					onLoadMore={handleLoadMore}
				/>

				<section className={styles.main}>
					{selectedCode ? (
						<Timesheet
							timesheetCode={selectedCode}
							onReloadPeriods={handleReload}
							// Week arrows move the rail selection instead of navigating
							// away to the standalone review route.
							onSelectWeek={setSelectedCode}
						/>
					) : loading ? (
						// Nothing is selected yet because the rail has not answered, so
						// the detail component is not mounted to show its own
						// placeholders. A line of text here was replaced by a whole
						// screen of content a moment later.
						<MainSkeleton />
					) : (
						<p className={styles.placeholder}>No timesheets to show.</p>
					)}
				</section>
			</div>
		</div>
	);
}
