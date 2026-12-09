import { useState } from "react";
import { LuChartColumn, LuChartPie, LuSparkles } from "react-icons/lu";
import type { IconType } from "react-icons";
import "../../shared/ui/theme.css";
import styles from "./ReportsTab.module.css";
import WeeklyReports from "./WeeklyReports";
import TimesheetList from "./TimesheetList";

type TabKey = "timesheet" | "weekly";

const TABS: {
  key: TabKey;
  label: string;
  icon: IconType;
  blurb: string;
}[] = [
  {
    key: "timesheet",
    label: "Timesheet Report",
    icon: LuChartColumn,
    blurb:
      "Review submitted timesheets, approve or reject in bulk, and export the filtered set to Excel.",
  },
  {
    key: "weekly",
    label: "Weekly Report",
    icon: LuChartPie,
    blurb:
      "See how hours break down across employees, projects and tasks for any date range.",
  },
];

const ReportTab = () => {
  const [active, setActive] = useState<TabKey>("timesheet");
  const current = TABS.find((tab) => tab.key === active) ?? TABS[0];

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <p className={styles.eyebrow}>
            <LuSparkles size={12} />
            Analytics
          </p>
          <h1 className={styles.title}>Reports</h1>
          <p className={styles.subtitle}>{current.blurb}</p>
        </div>
      </header>

      <nav className={styles.tabs} role="tablist" aria-label="Report type">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={`report-tab-${tab.key}`}
              aria-selected={active === tab.key}
              aria-controls={`report-panel-${tab.key}`}
              className={`${styles.tab} ${active === tab.key ? styles.active : ""}`}
              onClick={() => setActive(tab.key)}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div
        className={styles.content}
        role="tabpanel"
        id={`report-panel-${active}`}
        aria-labelledby={`report-tab-${active}`}
      >
        {/* Mounted separately so each tab keeps its own filter state. */}
        {active === "timesheet" && <TimesheetList />}
        {active === "weekly" && <WeeklyReports />}
      </div>
    </div>
  );
};

export default ReportTab;
