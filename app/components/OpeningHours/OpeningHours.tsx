// Opening hours: one component, one look everywhere. A two-column table (day | hours) where there is room,
// or a stacked variant (day over hours) for narrow columns such as the footer. No colons; a time range never splits.
import { site } from "~/content/site";
import styles from "./OpeningHours.module.css";

export function OpeningHours({ className, variant = "table" }: { className?: string; variant?: "table" | "stacked" }) {
  const { label, rows } = site.openingHours;
  return (
    <div className={[styles.root, variant === "stacked" ? styles.stacked : styles.tabular, className].filter(Boolean).join(" ")}>
      <p className={styles.label}>{label}</p>
      <dl className={styles.list}>
        {rows.map((r) => (
          <div key={r.days} className={styles.row}>
            <dt>{r.days}</dt>
            <dd>{r.hours}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
