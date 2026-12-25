// M02 Floating WhatsApp button. It steps aside (fades out, stays in the tab order and reappears on focus) while the
// page's own WhatsApp button is on screen and while the footer is on screen, so two prompts never compete.
import { useEffect, useRef, useState } from "react";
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
  const [covering, setCovering] = useState(false);
  const ref = useRef<HTMLAnchorElement>(null);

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

  // It also steps aside while it would sit on top of the header, a button, a contact card, the directions block or
  // the map (on short screens with large text the cookie bar pushes it up into the header), and on phones while the
  // cookie bar is open.
  useEffect(() => {
    const self = ref.current;
    if (!self) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const r = self.getBoundingClientRect();
      const phone = window.matchMedia("(max-width: 520px)").matches;
      let hit = phone && bannerOpen;
      if (!hit) {
        const margin = 8;
        for (const el of document.querySelectorAll('header, main [class*="btn"], main [data-float-avoid]')) {
          const b = el.getBoundingClientRect();
          if (b.width === 0) continue;
          if (b.left < r.right + margin && b.right > r.left - margin && b.top < r.bottom + margin && b.bottom > r.top - margin) {
            hit = true;
            break;
          }
        }
      }
      setCovering(hit);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const timer = window.setInterval(schedule, 500);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.clearInterval(timer);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pathname, bannerOpen, bannerHeight]);

  return (
    <a
      ref={ref}
      href={whatsappHref("general")}
      className={[styles.float, away || covering ? styles.away : "", "no-print"].filter(Boolean).join(" ")}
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
