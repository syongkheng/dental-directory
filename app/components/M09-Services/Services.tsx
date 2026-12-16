// M09 Services catalogue: summary cards on Home; full sections on Services.
import type { ServiceItem } from "~/content/pages/services";
import { CopyBlock, PhotoImage, PhotoSlot } from "~/components/Tbc/Tbc";
import styles from "./Services.module.css";

export function ServicesSummary({
  cards,
}: {
  cards: readonly { title: string; text: string }[];
}) {
  return (
    <ul className={styles.summary} role="list">
      {cards.map((c) => (
        <li key={c.title} className={styles.summaryCard}>
          <h3>{c.title}</h3>
          <p>{c.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function ServiceSection({ item, tone }: { item: ServiceItem; tone: "paper" | "sand" }) {
  const showPhoto = Boolean(item.image) || import.meta.env.DEV;
  const body = (
    <>
      {item.text.map((t) => (
        <p key={t} className={styles.text}>
          {t}
        </p>
      ))}
      {item.tags?.length ? (
        <ul className={styles.tags} role="list" data-float-avoid>
          {item.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : null}
      <CopyBlock value={item.extra} className={styles.text} />
    </>
  );
  const heading = <h2 id={`${item.id}-title`}>{item.title}</h2>;
  return (
    <section
      id={item.id}
      className={[styles.section, tone === "sand" ? styles.sand : "", showPhoto ? "" : styles.compact].join(" ")}
      aria-labelledby={`${item.id}-title`}
    >
      {showPhoto ? (
        <div className={["container", styles.row, styles.withPhoto].join(" ")}>
          {item.image ? (
            <PhotoImage photo={item.image} sizes="(max-width: 760px) 100vw, 45vw" />
          ) : (
            <PhotoSlot label={item.photo} className={styles.photo} />
          )}
          <div className={styles.body}>
            {heading}
            {body}
          </div>
        </div>
      ) : (
        // No photo: heading on the left, text on the right, so wide screens are not half empty.
        <div className={["container", styles.row, styles.noPhoto].join(" ")}>
          {heading}
          <div className={styles.body}>{body}</div>
        </div>
      )}
    </section>
  );
}
