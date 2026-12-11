import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
	LuBriefcaseBusiness,
	LuChartArea,
	LuChevronsRight,
	LuFileSpreadsheet,
	LuLogOut,
	LuUsers,
} from "react-icons/lu";

import { normalize, readRole } from "../../utils/userUtils";
import "../ui/theme.css";
import styles from "./Sidebar.module.css";

interface NavItem {
	id: string;
	label: string;
	icon: ReactNode;
	path: string;
	roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
	{
		id: "timesheets",
		label: "Timesheets",
		icon: <LuFileSpreadsheet />,
		path: "/timesheets",
		roles: ["all"],
	},
	{
		id: "reports",
		label: "Reports",
		icon: <LuChartArea />,
		path: "/reports",
		roles: ["super admin", "manager", "hr"],
	},
	{
		id: "users",
		label: "Users",
		icon: <LuUsers />,
		path: "/users",
		roles: ["super admin", "manager", "hr"],
	},
	{
		id: "projects",
		label: "Projects",
		icon: <LuBriefcaseBusiness />,
		path: "/projects",
		roles: ["super admin", "manager", "hr"],
	},
];

const PIN_KEY = "sidebar_pinned";

/**
 * Primary navigation as a 56px icon rail that widens on hover, focus, or when
 * pinned.
 *
 * The rail owns its own width now. It used to be declared twice, once on a
 * wrapper in the layout and again on a fixed-position Paper inside, which made
 * the two easy to drift apart. Collapse state lives here too, rather than in
 * the layout where it was wired to a button that logged the user out instead.
 */
export default function Sidebar() {
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const role = normalize(readRole());

	const [pinned, setPinned] = useState(
		() => localStorage.getItem(PIN_KEY) === "1"
	);

	useEffect(() => {
		localStorage.setItem(PIN_KEY, pinned ? "1" : "0");
	}, [pinned]);

	const items = NAV_ITEMS.filter(
		(item) =>
			!item.roles || item.roles.includes("all") || item.roles.includes(role)
	);

	// Child routes keep the parent lit: /projects/create and /users/42 should
	// not drop the highlight the way an equality check did.
	const isActive = (path: string) =>
		pathname === path || pathname.startsWith(`${path}/`);

	const handleLogout = () => {
		localStorage.clear();
		sessionStorage.clear();
		navigate("/login");
	};

	return (
		<aside className={`${styles.rail} ${pinned ? styles.pinned : ""}`}>
			<div className={styles.shell}>
				<nav className={styles.nav} aria-label="Main">
					{items.map((item) => {
						const active = isActive(item.path);
						return (
							<button
								key={item.id}
								type="button"
								className={styles.item}
								onClick={() => navigate(item.path)}
								aria-current={active ? "page" : undefined}
								data-active={active || undefined}
							>
								<span className={styles.icon} aria-hidden>
									{item.icon}
								</span>
								<span className={styles.label}>{item.label}</span>
							</button>
						);
					})}
				</nav>

				<div className={styles.footer}>
					<button
						type="button"
						className={styles.item}
						onClick={() => setPinned((value) => !value)}
						aria-pressed={pinned}
					>
						<span className={`${styles.icon} ${styles.pinIcon}`} aria-hidden>
							<LuChevronsRight />
						</span>
						<span className={styles.label}>
							{pinned ? "Collapse menu" : "Keep menu open"}
						</span>
					</button>

					<button
						type="button"
						className={`${styles.item} ${styles.logout}`}
						onClick={handleLogout}
					>
						<span className={styles.icon} aria-hidden>
							<LuLogOut />
						</span>
						<span className={styles.label}>Log out</span>
					</button>
				</div>
			</div>
		</aside>
	);
}
