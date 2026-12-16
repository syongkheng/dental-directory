import { dentistFaq } from "~/content/faq";
import { dentists } from "~/content/pages/dentists";
import { labels } from "~/content/pages/shared";
import { site } from "~/content/site";
import { seo } from "~/content/seo";
import { Seo } from "~/components/M29-Seo/Seo";
import { Hero } from "~/components/M07-Hero/Hero";
import { Reasons } from "~/components/M08-TrustStrip/TrustStrip";
import { SendACase } from "~/components/M13-SendACase/SendACase";
import { RxDownloadButton, rxFormAvailable } from "~/components/M14-RxDownload/RxDownload";
import { Terms } from "~/components/M15-Terms/Terms";
import { Faq } from "~/components/M16-Faq/Faq";
import { OpeningHoursLine } from "~/components/OpeningHours/OpeningHours";
import { Phone } from "~/components/icons";
import { Actions, ButtonAnchor, WhatsAppButton } from "~/components/ui/Button";
import { CopyCards } from "~/components/ui/Card";
import { Section } from "~/components/ui/Section";
import styles from "./pages.module.css";

export default function Dentists() {
  const d = dentists;
  const showRx = rxFormAvailable();
  // Keep the paper / sand bands alternating whether or not the Rx section is shown.
  const bandA = showRx ? "sand" : "paper";
  const bandB = showRx ? "paper" : "sand";
  return (
    <>
      <Seo page={seo.dentists} path="/dentists" />
      <Hero
        slim
        eyebrow={d.hero.eyebrow}
        title={d.hero.title}
        lead={d.hero.lead}
        photo={d.hero.photo}
        image={d.hero.image}
        actions={
          <Actions>
            <WhatsAppButton waKey="general" loc="hero">
              {labels.whatsappUs}
            </WhatsAppButton>
            <ButtonAnchor href={site.phone.href} variant="secondary" loc="hero" icon={<Phone width={20} height={20} />}>
              {d.hero.call}
            </ButtonAnchor>
            <RxDownloadButton loc="hero" />
          </Actions>
        }
        after={<OpeningHoursLine className={styles.hoursLine} />}
      />

      <Section id="why-dentists" title={d.reasons.title}>
        <Reasons items={d.reasons.items} />
      </Section>

      <Section id="send-a-case" tone="sand" title={d.sendCase.title}>
        <SendACase />
      </Section>

      {showRx ? (
        <Section id="rx" title={d.rx.title}>
          <p className={styles.muted}>{d.rx.text}</p>
          <Actions>
            <RxDownloadButton loc="rx_section" />
          </Actions>
        </Section>
      ) : null}

      <Section id="terms" tone={bandA} title={d.terms.title}>
        <Terms />
      </Section>

      <Section id="in-person" tone={bandB} title={d.inPerson.title}>
        <CopyCards cards={d.inPerson.cards} loc="in_person" />
        <Actions>
          <WhatsAppButton waKey="visit" loc="visit" variant="secondary">
            {labels.whatsappVisit}
          </WhatsAppButton>
        </Actions>
      </Section>

      <Section id="faq" tone={bandA} title={d.faq.title}>
        <Faq items={dentistFaq} />
      </Section>
    </>
  );
}
