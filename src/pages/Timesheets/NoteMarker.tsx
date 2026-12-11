import { useState } from "react";
import { createPortal } from "react-dom";
import { LuPencil, LuStickyNote } from "react-icons/lu";

import "../../shared/ui/theme.css";
import styles from "./NoteMarker.module.css";

interface Props {
	/** The note on this cell, empty when there is none. */
	note: string;
	/** Shown as the preview heading, e.g. "Mon 07 Dec". */
	dayLabel: string;
	/**
	 * Whether this cell's editor is open. The hover preview is suppressed while
	 * it is, or a dark tooltip stacks up behind the popover showing the same
	 * text the editor already contains.
	 */
	open?: boolean;
	disabled?: boolean;
	onOpen: (anchor: HTMLElement) => void;
}

const WIDTH = 210;
const GAP = 7;
const EDGE = 8;

interface Spot {
	top: number;
	left: number;
	above: boolean;
}

/**
 * The note affordance for one hour cell.
 *
 * Renders nothing at all on a cell that cannot be edited and has no note,
 * rather than offering an affordance that leads nowhere.
 */
export default function NoteMarker({
	note,
	dayLabel,
	open = false,
	disabled = false,
	onOpen,
}: Props) {
	const [spot, setSpot] = useState<Spot | null>(null);
	const hasNote = Boolean(note);

	if (disabled && !hasNote) return null;

	/**
	 * Measures the marker so the preview can be portalled out.
	 *
	 * The grid wrapper carries overflow-x: auto for horizontal scroll, which
	 * makes it a clipping context on both axes, so a preview positioned inside
	 * the cell was being cut off at the card's edge. Positioned like the editor:
	 * right edge just past the marker, clamped into the viewport, flipped above
	 * when there is no room below.
	 */
	const measure = (element: HTMLElement) => {
		const rect = element.getBoundingClientRect();
		const estimated = 96;
		const above = window.innerHeight - rect.bottom < estimated + GAP + EDGE;

		setSpot({
			top: above ? rect.top - GAP : rect.bottom + GAP,
			left: Math.min(
				Math.max(EDGE, rect.right + 4 - WIDTH),
				window.innerWidth - WIDTH - EDGE
			),
			above,
		});
	};

	const showPreview = hasNote && !open && spot;

	return (
		<span
			className={styles.wrap}
			onMouseEnter={(event) => measure(event.currentTarget)}
			onMouseLeave={() => setSpot(null)}
		>
			<button
				type="button"
				data-note-trigger
				className={[
					styles.trigger,
					hasNote ? styles.hasNote : "",
					disabled ? styles.readOnly : "",
				].join(" ")}
				onClick={(event) => onOpen(event.currentTarget)}
				onFocus={(event) => measure(event.currentTarget)}
				onBlur={() => setSpot(null)}
				disabled={disabled}
				aria-label={
					disabled
						? `Note on ${dayLabel}`
						: hasNote
							? `Edit note for ${dayLabel}`
							: `Add note for ${dayLabel}`
				}
			>
				{/* A pencil where the note can be edited, a note glyph where it
				    cannot. Showing a reviewer a pencil they are not allowed to
				    use invites a click that does nothing. Otherwise only the
				    treatment changes: outlined and grey with no note, navy with
				    one. */}
				{disabled ? <LuStickyNote aria-hidden /> : <LuPencil aria-hidden />}
			</button>

			{showPreview &&
				createPortal(
					<span
						className={styles.preview}
						role="tooltip"
						style={{
							top: spot.top,
							left: spot.left,
							transform: spot.above ? "translateY(-100%)" : undefined,
						}}
					>
						<span className={styles.previewLabel}>{dayLabel}</span>
						{note}
						<span className={styles.previewHint}>Click the pencil to edit</span>
					</span>,
					document.body
				)}
		</span>
	);
}
