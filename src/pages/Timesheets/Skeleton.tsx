import "../../shared/ui/theme.css";
import styles from "./Skeleton.module.css";

interface Props {
	width?: number | string;
	height?: number | string;
	radius?: number | string;
	className?: string;
}

/** A single shimmering placeholder block. */
export default function Skeleton({
	width = "100%",
	height = 12,
	radius = 6,
	className = "",
}: Props) {
	return (
		<span
			className={`${styles.block} ${className}`}
			style={{ width, height, borderRadius: radius }}
			aria-hidden
		/>
	);
}
