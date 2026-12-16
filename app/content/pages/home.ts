// Home page copy: introduction and main services only. Details live on the other pages.
import { images } from "../images";

export const home = {
  hero: {
    title: "Dental restorations made with authentic high-quality materials",
    lead: "Patrick Dental Ceramic Arts has worked with dentists from private clinics and government institutions since 2004. We fabricate crowns, bridges, inlays, onlays, overlays and veneers from conventional impressions or digital scans.",
    asidePrefix: "A patient?",
    asideLink: "See what a dental lab does",
    image: images.labOpen,
    photo: "technician finishing a crown at the bench",
  },
  // Trust strip (M08): a short label above each confirmed fact. `icon` picks the strip's icon.
  trust: [
    { icon: "since", label: "Established", value: "Since 4 May 2004" },
    { icon: "clients", label: "Trusted by", value: "Private clinics and government institutions" },
    { icon: "materials", label: "Materials", value: "Amann Girrbach\u00a0· Ivoclar IPS\u00a0e.max\u00a0· VITA" },
  ] as const,
  services: {
    title: "Our Services",
    lead: "Implant and tooth-supported restorations.",
    cards: [
      { title: "Crowns and bridges", text: "Single crowns and bridges, on natural teeth or implants." },
      { title: "Inlays, onlays and overlays", text: "Partial coverage that keeps more of the natural tooth." },
      { title: "Veneers", text: "Thin restorations for the front surface of teeth." },
      { title: "Shade taking", text: "Colour matched at our lab when a dentist advises it." },
    ],
  },
  testimonials: {
    title: "What dentists say",
    /** Real quotes only, added once PDCA collects them. Empty = section renders nothing. */
    quotes: [] as { quote: string; name: string; clinic: string }[],
  },
};
