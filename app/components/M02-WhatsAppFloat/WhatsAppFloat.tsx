// M02 Floating WhatsApp button. It steps aside (fades out, stays in the tab order and reappears on focus) while the
// page's own WhatsApp button is on screen and while the footer is on screen, so two prompts never compete.
import { useEffect, useState } from "react";
import { useLocation } from "react-router";
import { ui } from "~/content/nav";
import { WhatsAppIcon } from "~/components/icons";
import { whatsappHref } from "~/lib/whatsapp";
import { useConsent } from "~/components/M06-CookieBanner/ConsentProvider";
import styles from "./WhatsAppFloat.module.css";

export function WhatsAppFloat() {
  const { bannerOpen, bannerHeight } = useConsent();
  const { pathname } = useLocation();
  const [away, setAway] = useState(false);

  useEffect(() => {
    const targets = [document.querySelector('main a[data-loc="hero"][data-wa]'), document.querySelector("footer")].filter(
      (el): el is Element => el !== null,
    );
    if (!("IntersectionObserver" in window) || targets.length === 0) return;
    const onScreen = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) onScreen.add(e.target);
        else onScreen.delete(e.target);
      }
      setAway(onScreen.size > 0);
    });
    targets.forEach((t) => io.observe(t));
    return () => {
      io.disconnect();
      setAway(false);
    };
  }, [pathname]);

  return (
    <a
      href={whatsappHref("general")}
      className={[styles.float, away ? styles.away : "", "no-print"].filter(Boolean).join(" ")}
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
