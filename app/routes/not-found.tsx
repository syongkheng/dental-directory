import { Link } from "react-router";
import { notFound } from "~/content/pages/misc";
import { seo } from "~/content/seo";
import { Seo } from "~/components/M29-Seo/Seo";
import { labels } from "~/content/pages/shared";
import { site } from "~/content/site";
import { Phone } from "~/components/icons";
import { Actions, ButtonAnchor, buttonClass, WhatsAppButton } from "~/components/ui/Button";
import styles from "./pages.module.css";

export default function NotFound() {
  return (
    <>
      <Seo page={seo.notFound} noindex />
      <div className={`container ${styles.notFound}`}>
        <h1>{notFound.title}</h1>
        <p className="lead">{notFound.lead}</p>
        <ul role="list">
          {notFound.links.map((l, i) => (
            <li key={l.to}>
              <Link to={l.to} className={buttonClass(i === 0 ? "primary" : "secondary")}>
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <p className={styles.notFoundHelp}>{notFound.help}</p>
        <Actions className={styles.notFoundActions}>
          <WhatsAppButton waKey="general" loc="not_found" variant="secondary">
            {labels.whatsappUs}
          </WhatsAppButton>
          <ButtonAnchor href={site.phone.href} variant="secondary" loc="not_found" icon={<Phone width={20} height={20} />}>
            {labels.callNumber}
          </ButtonAnchor>
        </Actions>
      </div>
    </>
  );
}
