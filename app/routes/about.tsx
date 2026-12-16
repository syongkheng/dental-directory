import { images } from "~/content/images";
import { about } from "~/content/pages/about";
import { seo } from "~/content/seo";
import { Seo } from "~/components/M29-Seo/Seo";
import { Hero } from "~/components/M07-Hero/Hero";
import { VisitTheLab } from "~/components/M17-VisitTheLab/VisitTheLab";
import { Team } from "~/components/M19-Team/Team";
import { hasLabPhotos, LabPhotos } from "~/components/M20-LabPhotos/LabPhotos";
import { CareersTeaser } from "~/components/M23-Careers/Careers";
import { CopyBlock } from "~/components/Tbc/Tbc";
import { Section } from "~/components/ui/Section";
import styles from "./pages.module.css";

export default function About() {
  const a = about;
  return (
    <>
      <Seo page={seo.about} path="/about" />
      <Hero slim title={a.hero.title} lead={a.hero.lead} photo={a.hero.photo} image={a.hero.image} after={<CopyBlock value={a.hero.more} />} />

      <Section id="values" tone="sand" compact title={a.values.title}>
        <ul className={styles.values} role="list">
          {a.values.items.map((v) => (
            <li key={v}>{v}</li>
          ))}
        </ul>
      </Section>

      <Section id="team" compact title={a.team.title}>
        <Team />
      </Section>

      {hasLabPhotos() ? (
        <Section id="lab-photos" tone="sand" title={a.photos.title}>
          <LabPhotos />
        </Section>
      ) : null}

      <VisitTheLab
        id="come-and-see-us"
        title={a.visit.title}
        lead={a.visit.lead}
        photo={a.visit.photo}
        image={images.shadeTaking}
        tone={hasLabPhotos() ? "paper" : "sand"}
      />
      <CareersTeaser />
    </>
  );
}
