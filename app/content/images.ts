// Real photos and the logo (files in public/images). Every image has its width and height so the page never jumps.
// Lab photos are empty interiors only: no people. Slots with no matching photo stay as development placeholders.

export interface Photo {
  src: string;
  srcSet: string;
  alt: string;
  /** Intrinsic size of `src` (the 1200 px file). */
  width: number;
  height: number;
}

const photo = (name: string, height: number, alt: string): Photo => ({
  src: `/images/${name}-1200.webp`,
  srcSet: `/images/${name}-800.webp 800w, /images/${name}-1200.webp 1200w`,
  alt,
  width: 1200,
  height,
});

export const images = {
  labOpen: photo("lab-open", 800, "The open-plan dental lab, with rows of white technician benches and microscopes"),
  labMilling: photo("lab-milling", 832, "The milling corner of the lab, with milling and scanning equipment and a window over Ubi"),
  labOffice: photo("lab-office", 1112, "The PDCA office, with glass-walled rooms behind the desks"),
  shadeTaking: photo("shade-taking", 619, "The room where shade taking is done, with daylight from a large window"),
};

/** The PDCA wordmark: 280 and 560 px wide files, for display heights of 36 to 44 px. */
export const logo = {
  src: "/images/patrick-wordmark.webp",
  srcSet: "/images/patrick-wordmark.webp 280w, /images/patrick-wordmark-560.webp 560w",
  width: 141,
  height: 36,
};
