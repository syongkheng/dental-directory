// M20 Lab photos: responsive grid of real photos.
// Development: placeholders. Production: real photos, or the whole section is removed.
import { about } from "~/content/pages/about";
import { PhotoSlot } from "~/components/Tbc/Tbc";
import styles from "./LabPhotos.module.css";

export function hasLabPhotos(): boolean {
  return about.photos.images.length > 0 || import.meta.env.DEV;
}

export function LabPhotos() {
  const { images, placeholders } = about.photos;
  if (images.length > 0) {
    // Two photos share the full width instead of leaving a third of the row empty.
    const cols = Math.min(images.length, 3);
    return (
      <ul className={styles.grid} role="list" data-cols={cols}>
        {images.map((img) => (
          <li key={img.src}>
            <img
              src={img.src}
              srcSet={img.srcSet}
              sizes={cols === 3 ? "(max-width: 440px) 100vw, (max-width: 760px) 50vw, 33vw" : "(max-width: 440px) 100vw, 50vw"}
              alt={img.alt}
              width={img.width}
              height={img.height}
              loading="lazy"
              decoding="async"
            />
          </li>
        ))}
      </ul>
    );
  }
  if (!import.meta.env.DEV) return null;
  return (
    <ul className={styles.grid} role="list">
      {placeholders.map((p) => (
        <li key={p}>
          <PhotoSlot label={p} className={styles.slot} />
        </li>
      ))}
    </ul>
  );
}
