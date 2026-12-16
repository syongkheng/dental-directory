import { Link } from "react-router";
import { home } from "~/content/pages/home";
import { labels } from "~/content/pages/shared";
import { seo } from "~/content/seo";
import { Seo } from "~/components/M29-Seo/Seo";
import { Hero } from "~/components/M07-Hero/Hero";
import { TrustStrip } from "~/components/M08-TrustStrip/TrustStrip";
import { ServicesSummary } from "~/components/M09-Services/Services";
import { Testimonials } from "~/components/M24-Testimonials/Testimonials";
import { Actions, ButtonLink, WhatsAppButton } from "~/components/ui/Button";
import { Section } from "~/components/ui/Section";
import styles from "./pages.module.css";

export default function Home() {
  const h = home;
  return (
    <>
      <Seo page={seo.home} path="/" />
      <Hero
        title={h.hero.title}
        lead={h.hero.lead}
        photo={h.hero.photo}
        image={h.hero.image}
        actions={
          <Actions>
            <WhatsAppButton waKey="general" loc="hero">
              {labels.whatsappUs}
            </WhatsAppButton>
            <ButtonLink to="/contact#visit" variant="secondary">
              {labels.visitTheLab}
            </ButtonLink>
          </Actions>
        }
        after={
          <p className={styles.aside}>
            {h.hero.asidePrefix} <Link to="/patients">{h.hero.asideLink}</Link>
          </p>
        }
      />
      <TrustStrip items={h.trust} />

      <Section id="our-services" title={h.services.title} lead={h.services.lead}>
        <ServicesSummary cards={h.services.cards} />
      </Section>

      <Testimonials />
    </>
  );
}
