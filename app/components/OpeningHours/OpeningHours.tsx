// Opening hours list (footer and Find us). Text only, so it is readable without styles.
import { site } from "~/content/site";
import styles from "./OpeningHours.module.css";

export function OpeningHours({ className }: { className?: string }) {
  const { label, rows } = site.openingHours;
  return (
    <div className={className}>
      <p className={styles.label}>{label}</p>
      <ul role="list" className={styles.list}>
        {rows.map((r) => (
          <li key={r.days}>
            {r.days}: <span className={styles.hours}>{r.hours}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Compact hours table for tight spots such as a hero: days on the left, hours on the right, times never split. */
export function OpeningHoursLine({ className }: { className?: string }) {
  const { label, rows } = site.openingHours;
  return (
    <div className={className}>
      <p className={styles.label}>{label}</p>
      <dl className={styles.table}>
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
