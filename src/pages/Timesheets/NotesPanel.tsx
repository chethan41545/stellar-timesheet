import "../../shared/ui/theme.css";
import Panel from "./Panel";
import { formatDayLabel } from "./weekFormat";
import styles from "./NotesPanel.module.css";

export interface WeekNote {
	key: string;
	date: Date;
	project: string;
	task: string;
	note: string;
	hours: number;
}

interface Props {
	notes: WeekNote[];
}

/** The cells on this week that carry a note, and nothing else. */
export default function NotesPanel({ notes }: Props) {
	return (
		<Panel
			title="Notes this week"
			count={notes.length}
			emptyNote="No notes on this week"
			emptyBody="Notes you add to a cell in the grid will be listed here."
		>
			{notes.map((note) => (
				<div key={note.key} className={styles.row}>
					<span className={styles.date}>{formatDayLabel(note.date)}</span>
					<span className={styles.work}>
						{note.project}
						<em className={styles.task}>{note.task}</em>
					</span>
					<span className={styles.text}>{note.note}</span>
					<span className={styles.hours}>{note.hours.toFixed(2)}</span>
				</div>
			))}
		</Panel>
	);
}
