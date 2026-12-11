/**
 * One date format for the whole timesheet screen, and one status mapping.
 *
 * The API sends week_start and week_end as "%d/%m/%Y". Date.parse reads a
 * slashed date as month-first, so it turns "07/12/2026" into July and
 * "13/12/2026" into Invalid Date. Everything here goes through parseDmy
 * instead.
 *
 * The screen previously showed "07/12/2026" in its header beside grid columns
 * reading "12/07", the same week in two conventions. These are the only
 * formats now:
 *
 *   formatRangeLong    07 – 13 Dec 2026     page header
 *   formatRangeShort   07 – 13 Dec          rail cards
 *   formatDayLabel     Mon 07 Dec           grid column heads
 *   monthHeading       December 2026        rail group headings
 */

export const WEEK_TARGET_HOURS = 40;

/** Contracted hours per working day, for the per-day bars in the totals row. */
export const DAY_TARGET_HOURS = 8;

const MONTHS_SHORT = [
	"Jan", "Feb", "Mar", "Apr", "May", "Jun",
	"Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const MONTHS_LONG = [
	"January", "February", "March", "April", "May", "June",
	"July", "August", "September", "October", "November", "December",
];

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Writes the API's "%d/%m/%Y". The inverse of parseDmy.
 *
 * Needed because the detail page seeds its week-range state from localStorage
 * before the API answers. That seed used a month-first formatter while the API
 * sends day-first, so one piece of state carried two conventions depending on
 * when you looked at it.
 */
export const formatDmy = (date: Date): string =>
	`${String(date.getDate()).padStart(2, "0")}/${String(date.getMonth() + 1).padStart(2, "0")}/${date.getFullYear()}`;

/** Parses the API's "%d/%m/%Y". Returns null rather than an Invalid Date. */
export const parseDmy = (value?: string | null): Date | null => {
	if (!value) return null;
	const [day, month, year] = String(value).split("/").map(Number);
	if (!day || !month || !year) return null;
	const date = new Date(year, month - 1, day);
	return Number.isNaN(date.getTime()) ? null : date;
};

const twoDigit = (date: Date) => String(date.getDate()).padStart(2, "0");

/** "07 – 13 Dec", or "30 Nov – 06 Dec" when the week spans two months. */
export const formatRangeShort = (
	start: Date | null,
	end: Date | null
): string => {
	if (!start || !end) return "Undated week";
	const sameMonth =
		start.getMonth() === end.getMonth() &&
		start.getFullYear() === end.getFullYear();
	return sameMonth
		? `${twoDigit(start)} – ${twoDigit(end)} ${MONTHS_SHORT[end.getMonth()]}`
		: `${twoDigit(start)} ${MONTHS_SHORT[start.getMonth()]} – ${twoDigit(end)} ${MONTHS_SHORT[end.getMonth()]}`;
};

/**
 * "07 – 13 Dec 2026". Drops to "30 Nov – 06 Dec 2026" across months and
 * "28 Dec 2026 – 03 Jan 2027" across a year boundary, so a week spanning new
 * year never reads as though both ends are in the same one.
 */
export const formatRangeLong = (
	start: Date | null,
	end: Date | null
): string => {
	if (!start || !end) return "Undated week";

	const sameYear = start.getFullYear() === end.getFullYear();
	if (!sameYear) {
		return `${twoDigit(start)} ${MONTHS_SHORT[start.getMonth()]} ${start.getFullYear()} – ${twoDigit(end)} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
	}

	const sameMonth = start.getMonth() === end.getMonth();
	return sameMonth
		? `${twoDigit(start)} – ${twoDigit(end)} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`
		: `${twoDigit(start)} ${MONTHS_SHORT[start.getMonth()]} – ${twoDigit(end)} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
};

/**
 * Hours without padding: 32, 37.5, 7.25.
 *
 * Rounds to two decimals first so floating point noise cannot leak through,
 * then drops trailing zeros. Deliberately not Math.round: a 7.5 hour day has
 * to stay 7.5 rather than becoming 8.
 */
export const formatHoursShort = (hours: number): string =>
	String(Number((Number(hours) || 0).toFixed(2)));

/** "Mon 07 Dec", for a notes list or a tooltip. */
export const formatDayLabel = (date: Date | null): string =>
	date
		? `${DAYS_SHORT[date.getDay()]} ${twoDigit(date)} ${MONTHS_SHORT[date.getMonth()]}`
		: "—";

/** "Mon". The grid head stacks this over the date on its own line. */
export const dayOfWeekShort = (date: Date | null): string =>
	date ? DAYS_SHORT[date.getDay()] : "—";

/** "07 Dec", the second line of a grid column head. */
export const dayDateShort = (date: Date | null): string =>
	date ? `${twoDigit(date)} ${MONTHS_SHORT[date.getMonth()]}` : "";

/** "December 2026" for a rail group heading. */
export const monthHeading = (date: Date | null): string =>
	date ? `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}` : "Undated";

export type PillKey =
	| "draft"
	| "pending"
	| "approved"
	| "rejected"
	| "partial"
	| "neutral";

/**
 * Maps a status name to a pill treatment.
 *
 * The exact "partially" matches come first on purpose. The shared
 * getStatusColor helper in constants.tsx tests key.includes("approved"), which
 * catches "partially approved" and paints it the same green as a fully
 * approved week. That is the distinction this screen most needs to show.
 *
 * An unrecognised status returns "neutral" rather than defaulting to draft, so
 * a status nobody anticipated does not masquerade as a real one.
 */
export const pillKeyFor = (status?: string | null): PillKey => {
	const key = (status ?? "").toLowerCase().trim();
	if (!key) return "neutral";
	if (key === "partially approved") return "partial";
	if (key === "partially rejected") return "rejected";
	if (key.includes("draft")) return "draft";
	if (key.includes("pending")) return "pending";
	if (key.includes("approved")) return "approved";
	if (key.includes("reject")) return "rejected";
	return "neutral";
};
