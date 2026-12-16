// M05 Footer
import type { MouseEvent } from "react";
import { Link } from "react-router";
import { mainNav, ui } from "~/content/nav";
import { site, socialLinks } from "~/content/site";
import { OpeningHours } from "~/components/OpeningHours/OpeningHours";
import { Logo } from "~/components/M01-SiteHeader/Logo";
import { CookieSettingsButton } from "~/components/M06-CookieBanner/CookieBanner";
import styles from "./SiteFooter.module.css";

// Without JS, href="#top" already goes to the top. With JS we scroll ourselves (no hash, no history
// entry; smooth or instant follows base.css) and move focus to <body>, so the next Tab starts at the top.
function backToTop(e: MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  window.scrollTo({ top: 0 });
  document.body.tabIndex = -1;
  document.body.focus({ preventScroll: true });
  document.body.removeAttribute("tabindex");
}

export function SiteFooter() {
  const social = socialLinks();
  return (
    <footer className={`${styles.footer} no-print`}>
      <div className={`container ${styles.grid}`}>
        <h2 className="visually-hidden">{ui.footer.label}</h2>
        <div className={styles.brand}>
          <Link to="/" className={styles.logo}>
            <Logo className={styles.mark} />
            <span>{site.name}</span>
          </Link>
          <p className={styles.muted}>{site.tagline}.</p>
        </div>

        <nav aria-label={ui.footer.pages}>
          <h3 className={styles.heading}>{ui.footer.pages}</h3>
          <ul role="list" className={styles.list}>
            {mainNav.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className={styles.heading}>{ui.footer.contact}</h3>
          <address className={styles.address}>
            <p className={styles.lines}>
              <span>{site.address.footerLines.street}</span>
              <span>
                <span className={styles.unit}>{site.address.footerLines.unit}</span> {site.address.footerLines.building}
              </span>
              <span>{site.address.footerLines.locality}</span>
            </p>
            <p>
              <a href={site.phone.href} data-loc="footer">
                {site.phone.display}
              </a>
              <br />
              <a href={site.email.href} data-loc="footer">
                <span>
                  {site.email.address.split("@")[0]}
                  <wbr />@{site.email.address.split("@")[1]}
                </span>
              </a>
            </p>
            <OpeningHours variant="stacked" />
          </address>
        </div>

        <div className={styles.more}>
          {social.length > 0 ? (
            <div>
              <h3 className={styles.heading}>{ui.footer.follow}</h3>
              <ul role="list" className={styles.list}>
                {social.map((s) => (
                  <li key={s.name}>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.label}
                      <span className="visually-hidden"> {ui.opensInNewTab}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div>
            <h3 className={`${styles.heading} ${social.length > 0 ? styles.spaced : ""}`}>{ui.footer.legal}</h3>
            <ul role="list" className={styles.list}>
              <li>
                <Link to="/privacy">{ui.footer.privacy}</Link>
              </li>
              <li>
                <CookieSettingsButton className={styles.linkButton} />
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="container">
        <div className={styles.fine}>
          <span>
            © {new Date().getFullYear()} {site.legalName}
          </span>
          <a href="#top" className={styles.toTop} onClick={backToTop}>
            {ui.footer.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
