import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import styles from "./FormSection.module.css";

type Props = {
  title: string;
  description?: string;
  icon: IconType;
  /** Controls in the section. Laid out in a responsive auto-fit grid. */
  children: ReactNode;
  /** Rendered on the right of the section header, e.g. an add button. */
  action?: ReactNode;
  /** Use a single column for sections holding one wide control. */
  single?: boolean;
};

/** Titled card grouping related form controls. */
export default function FormSection({
  title,
  description,
  icon: Icon,
  children,
  action,
  single = false,
}: Props) {
  return (
    <section className={styles.section} aria-label={title}>
      <header className={styles.head}>
        <span className={styles.icon}>
          <Icon size={15} />
        </span>
        <div className={styles.titles}>
          <h2 className={styles.title}>{title}</h2>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {action && <div className={styles.action}>{action}</div>}
      </header>
      <div className={single ? styles.bodySingle : styles.body}>{children}</div>
    </section>
  );
}
