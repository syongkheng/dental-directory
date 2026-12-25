// M04 Map and directions: address, hours, Google / Apple / Waze links, click-to-load map.
// The Google embed loads only after "Show map" (performance, and no third-party cookies before the visitor asks).
import { useState } from "react";
import { mapCopy } from "~/content/pages/shared";
import { site } from "~/content/site";
import { mapLinks } from "~/lib/maps";
import { track } from "~/lib/track";
import { Pin } from "~/components/icons";
import { OpeningHours } from "~/components/OpeningHours/OpeningHours";
import { ButtonAnchor, buttonClass } from "~/components/ui/Button";
import { Split } from "~/components/ui/Section";
import styles from "./MapAndDirections.module.css";

export function MapAndDirections({ title, titleId, loc }: { title: string; titleId: string; loc: string }) {
  const [showMap, setShowMap] = useState(false);

  return (
    <Split>
      <div className={styles.info}>
        <h2 id={titleId} className={styles.title}>
          {title}
        </h2>
        <address className={styles.address}>
          {site.address.line1}
          <br />
          {site.address.line2}
        </address>
        <OpeningHours className={styles.hours} />
        <div className={styles.links} data-float-avoid role="group" aria-label={mapCopy.directionsLabel}>
          <ButtonAnchor href={mapLinks.google} variant="primary" app="google" loc={loc} newTab>
            {mapCopy.google}
          </ButtonAnchor>
          <ButtonAnchor href={mapLinks.apple} variant="secondary" app="apple" loc={loc} newTab>
            {mapCopy.apple}
          </ButtonAnchor>
          <ButtonAnchor href={mapLinks.waze} variant="secondary" app="waze" loc={loc} newTab>
            {mapCopy.waze}
          </ButtonAnchor>
        </div>
      </div>
      <div className={styles.map} data-float-avoid>
        {showMap ? (
          <iframe
            className={styles.frame}
            src={mapLinks.embed}
            title={mapCopy.mapTitle}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        ) : (
          <div className={styles.placeholder}>
            <Pin width={32} height={32} className={styles.pin} />
            <p>{mapCopy.mapPlaceholder}</p>
            <button
              type="button"
              className={buttonClass("secondary")}
              onClick={() => {
                setShowMap(true);
                track("directions_click", { app: "embed", location: loc });
              }}
            >
              {mapCopy.showMap}
            </button>
          </div>
        )}
      </div>
    </Split>
  );
}
