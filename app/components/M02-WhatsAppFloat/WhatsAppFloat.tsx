// M02 Floating WhatsApp button
import { ui } from "~/content/nav";
import { WhatsAppIcon } from "~/components/icons";
import { whatsappHref } from "~/lib/whatsapp";
import { useConsent } from "~/components/M06-CookieBanner/ConsentProvider";
import styles from "./WhatsAppFloat.module.css";

export function WhatsAppFloat() {
  const { bannerOpen, bannerHeight } = useConsent();
  return (
    <a
      href={whatsappHref("general")}
      className={`${styles.float} no-print`}
      style={{ bottom: bannerOpen ? `calc(${bannerHeight}px + 1.5rem)` : undefined }}
      data-loc="float"
      data-wa="general"
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ui.whatsappFloatLabel}
    >
      <WhatsAppIcon width={22} height={22} />
      <span className={styles.label}>{ui.whatsappFloat}</span>
    </a>
  );
}
