import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import "../../shared/ui/theme.css";
import styles from "./NoteEditor.module.css";

interface Props {
	/** The marker that opened this, used to position and reposition. */
	anchor: HTMLElement;
	dayLabel: string;
	workLabel: string;
	initialValue: string;
	maxLength?: number;
	onSave: (value: string) => void;
	onRemove: () => void;
	onClose: () => void;
}

const WIDTH = 256;
const GAP = 9;
const EDGE = 8;

interface Placement {
	top: number;
	left: number;
	arrowLeft: number;
	below: boolean;
}

/**
 * Note editor for one cell, portalled to document.body.
 *
 * Portalled rather than rendered in the cell because the grid wrapper carries
 * overflow-x: auto for horizontal scroll, which clips absolutely positioned
 * descendants at its edge.
 */
export default function NoteEditor({
	anchor,
	dayLabel,
	workLabel,
	initialValue,
	maxLength = 500,
	onSave,
	onRemove,
	onClose,
}: Props) {
	const [value, setValue] = useState(initialValue);
	const [placement, setPlacement] = useState<Placement | null>(null);
	const popRef = useRef<HTMLDivElement | null>(null);
	const fieldRef = useRef<HTMLTextAreaElement | null>(null);

	/**
	 * Measures the anchor and clamps the popover into the viewport.
	 *
	 * Runs on scroll and resize as well as on mount: the popover is fixed while
	 * the cell it belongs to sits in a scrolling container, so without this it
	 * would detach and float over unrelated rows.
	 */
	useLayoutEffect(() => {
		const place = () => {
			const rect = anchor.getBoundingClientRect();
			const height = popRef.current?.offsetHeight ?? 190;

			const spaceBelow = window.innerHeight - rect.bottom;
			const below = spaceBelow >= height + GAP + EDGE || rect.top < height + GAP;

			// Right edge sits just past the marker, which is exactly where the
			// hover preview appears. Centring on a 16px marker instead threw a
			// 256px popover half its width to the left, so the preview and the
			// editor opened in visibly different places.
			const wanted = rect.right + 4 - WIDTH;
			const left = Math.min(
				Math.max(EDGE, wanted),
				window.innerWidth - WIDTH - EDGE
			);

			setPlacement({
				top: below ? rect.bottom + GAP : rect.top - height - GAP,
				left,
				arrowLeft: rect.left + rect.width / 2 - left - 4.5,
				below,
			});
		};

		place();
		// Capture phase, so scrolling in the grid wrapper is caught too and not
		// just scrolling of the window.
		window.addEventListener("scroll", place, true);
		window.addEventListener("resize", place);
		return () => {
			window.removeEventListener("scroll", place, true);
			window.removeEventListener("resize", place);
		};
	}, [anchor]);

	useEffect(() => {
		fieldRef.current?.focus();
	}, []);

	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.stopPropagation();
				onClose();
			}
		};
		const onPointer = (event: MouseEvent) => {
			const target = event.target as Node;
			if (popRef.current?.contains(target) || anchor.contains(target)) return;
			onClose();
		};

		document.addEventListener("keydown", onKey);
		document.addEventListener("mousedown", onPointer);
		return () => {
			document.removeEventListener("keydown", onKey);
			document.removeEventListener("mousedown", onPointer);
		};
	}, [anchor, onClose]);

	const trimmed = value.trim();

	return createPortal(
		<div
			ref={popRef}
			className={styles.pop}
			role="dialog"
			aria-label={`Note for ${dayLabel}`}
			style={{
				top: placement?.top ?? -9999,
				left: placement?.left ?? -9999,
				visibility: placement ? "visible" : "hidden",
			}}
		>
			<span
				className={`${styles.arrow} ${placement && !placement.below ? styles.arrowBelow : ""}`}
				style={{ left: placement?.arrowLeft ?? 0 }}
				aria-hidden
			/>

			<div className={styles.head}>
				<b className={styles.day}>{dayLabel}</b>
				<span className={styles.work}>{workLabel}</span>
			</div>

			<textarea
				ref={fieldRef}
				className={styles.field}
				value={value}
				maxLength={maxLength}
				placeholder="What did you work on?"
				onChange={(event) => setValue(event.target.value)}
				onKeyDown={(event) => {
					if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
						event.preventDefault();
						onSave(trimmed);
					}
				}}
			/>

			<div className={styles.foot}>
				{initialValue && (
					<button
						type="button"
						className={`${styles.btn} ${styles.danger}`}
						onClick={onRemove}
					>
						Remove
					</button>
				)}
				<span className={styles.count}>
					{value.length}/{maxLength}
				</span>
				<span className={styles.spacer} />
				<button
					type="button"
					className={`${styles.btn} ${styles.ghost}`}
					onClick={onClose}
				>
					Cancel
				</button>
				<button
					type="button"
					className={`${styles.btn} ${styles.primary}`}
					onClick={() => onSave(trimmed)}
				>
					Save
				</button>
			</div>
		</div>,
		document.body
	);
}
