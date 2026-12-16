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
            {r.days}: {r.hours}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** All the hours on one line, for places with no room for the list. */
export function OpeningHoursLine({ className }: { className?: string }) {
  return <p className={className}>{site.openingHours.rows.map((r) => `${r.days}: ${r.hours}`).join(" · ")}</p>;
}
