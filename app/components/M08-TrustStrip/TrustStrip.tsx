// M08 Reasons ("Why dentists work with us"). The Home trust strip was removed at the owner's request.
import styles from "./TrustStrip.module.css";

export function Reasons({ items }: { items: readonly { title: string; text: string }[] }) {
  return (
    <ul className={styles.reasons} role="list">
      {items.map((r) => (
        <li key={r.title}>
          <h3>{r.title}</h3>
          <p>{r.text}</p>
        </li>
      ))}
    </ul>
  );
}
