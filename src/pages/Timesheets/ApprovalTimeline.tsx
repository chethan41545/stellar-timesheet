import { useMemo, type ReactNode } from "react";
import {
	LuArrowUpRight,
	LuCheck,
	LuMinus,
	LuRotateCcw,
	LuUndo2,
} from "react-icons/lu";

import "../../shared/ui/theme.css";
import Panel from "./Panel";
import styles from "./ApprovalTimeline.module.css";

export interface HistoryEvent {
	id: string;
	/** Status before the change, used to tell a resubmit from a first submit. */
	prevStatus?: string | null;
	newStatus?: string | null;
	/** Project this event concerned. Approval is per entry, not per week. */
	project?: string | null;
	by?: string | null;
	/** Pre-formatted by the API as "%d/%m/%Y %I:%M %p". */
	at?: string | null;
	comment?: string | null;
}

interface Props {
	events: HistoryEvent[];
}

/** Avatar tints, picked deterministically so one person keeps one colour. */
const AVATAR_TINTS = [
	"var(--ui-navy-800)",
	"var(--ui-teal)",
	"var(--ui-violet)",
	"var(--ui-green)",
	"var(--ui-amber)",
	"var(--ui-sky)",
];

const tintFor = (name: string) => {
	let hash = 0;
	for (let i = 0; i < name.length; i += 1) {
		hash = (hash * 31 + name.charCodeAt(i)) % 997;
	}
	return AVATAR_TINTS[hash % AVATAR_TINTS.length];
};

/** "Vikram K M" becomes VM: first and last initial, as in the mockup. */
const initialsFor = (name: string) => {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "??";
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

type Tone = "submit" | "changes" | "approve" | "neutral";

interface Decorated {
	tone: Tone;
	action: string;
}

/**
 * Turns a status transition into a readable action.
 *
 * "Resubmitted" is derived rather than stored: the API records only the status
 * pair, so a move back to Pending Approval from a rejected state is what makes
 * it a resubmit rather than a first submission.
 */
const decorate = (event: HistoryEvent): Decorated => {
	const next = (event.newStatus ?? "").toLowerCase().trim();
	const prev = (event.prevStatus ?? "").toLowerCase().trim();

	if (next.includes("pending")) {
		return {
			tone: "submit",
			action: prev.includes("reject") ? "Resubmitted" : "Submitted for approval",
		};
	}
	if (next.includes("reject")) {
		return { tone: "changes", action: "Changes requested" };
	}
	if (next.includes("approved")) {
		return {
			tone: "approve",
			action: next.startsWith("partially") ? "Partially approved" : "Approved",
		};
	}
	if (next.includes("draft") && prev.includes("pending")) {
		return { tone: "neutral", action: "Recalled" };
	}
	return { tone: "neutral", action: event.newStatus || "Updated" };
};

const DOT_CLASS: Record<Tone, string> = {
	submit: styles.submit,
	changes: styles.changes,
	approve: styles.approve,
	neutral: styles.neutralDot,
};

const DOT_ICON: Record<Tone, ReactNode> = {
	submit: <LuArrowUpRight aria-hidden />,
	changes: <LuRotateCcw aria-hidden />,
	approve: <LuCheck aria-hidden />,
	neutral: <LuMinus aria-hidden />,
};

export default function ApprovalTimeline({ events }: Props) {
	const items = useMemo(
		() => events.map((event) => ({ event, ...decorate(event) })),
		[events]
	);

	return (
		<Panel
			title="Approval history"
			count={items.length}
			countLabel={`${items.length} ${items.length === 1 ? "event" : "events"}`}
			emptyNote="No activity yet"
			emptyBody="Submitting this week for approval will start its history."
		>
			<ul className={styles.timeline}>
				{items.map(({ event, tone, action }) => {
					const who = (event.by || "").trim();
					const isAlert = tone === "changes";

					return (
						<li key={event.id} className={styles.item}>
							<span className={`${styles.dot} ${DOT_CLASS[tone]}`}>
								{tone === "neutral" && action === "Recalled" ? (
									<LuUndo2 aria-hidden />
								) : (
									DOT_ICON[tone]
								)}
							</span>

							<div className={styles.body}>
								<div className={styles.head}>
									<span className={styles.action}>{action}</span>
									<span className={styles.project}>
										{event.project || "all projects"}
									</span>
									{event.at && <span className={styles.when}>{event.at}</span>}
								</div>

								{who && (
									<div className={styles.who}>
										<span
											className={styles.avatar}
											style={{ background: tintFor(who) }}
											aria-hidden
										>
											{initialsFor(who)}
										</span>
										{who}
									</div>
								)}

								{event.comment && (
									<p
										className={`${styles.comment} ${isAlert ? styles.commentAlert : ""}`}
									>
										{event.comment}
									</p>
								)}
							</div>
						</li>
					);
				})}
			</ul>
		</Panel>
	);
}
