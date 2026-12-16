// For Dentists page copy.
import { images } from "../images";
import { site } from "../site";
import { labels } from "./shared";
import { tbc, type Copy } from "~/lib/tbc";
import type { WhatsAppKey } from "~/lib/whatsapp";

export interface CardCopy {
  title: string;
  text: Copy[];
  whatsapp?: { key: WhatsAppKey; label: string; ariaLabel?: string };
}

export const dentists = {
  hero: {
    eyebrow: "For Dentists",
    title: "Working with PDCA",
    lead: "For dentists, specialists, institutions and clinic groups.",
    image: images.labMilling,
    call: `Call ${site.phone.display}`,
    photo: "case box with prescription form",
  },
  reasons: {
    title: "Why dentists work with us",
    items: [
      { title: "Authentic materials", text: "Materials from reputable brands, so you can trust what goes into your patient's mouth." },
      { title: "We keep talking", text: "We stay in touch until the restoration is issued smoothly." },
      { title: "An open lab", text: "You and your team can visit to work on a case with us, or to see how we fabricate." },
    ],
  },
  sendCase: {
    title: "Send us a case",
    cards: [
      {
        title: "Physical impressions",
        text: [
          "WhatsApp or call us to arrange a pickup. We aim to collect the same day if it fits our courier's route, otherwise usually the next working day.",
        ],
        whatsapp: { key: "pickup", label: "WhatsApp for a pickup" },
      },
      {
        title: "Digital scans",
        text: [
          "Digital files from your preferred intraoral scanner.",
          tbc(
            "How to send digital files: email, transfer link or scanner portal",
            "WhatsApp us and we'll tell you how to send your files.",
          ),
        ],
      },
      { title: "Prescriptions", text: ["Please write prescriptions in English."] },
    ] satisfies CardCopy[],
  },
  rx: {
    title: "Prescription form",
    text: "Print it, fill it in and send it with the case.",
    tbcLabel: "Rx form PDF (public/files/pdca-rx-form.pdf)",
  },
  terms: {
    title: "Prices, remakes and payment",
    cards: [
      {
        title: "Prices on request",
        text: ["WhatsApp us with your clinic's name and we'll send our price list."],
        whatsapp: { key: "prices", label: "Ask for prices" },
      },
      {
        title: "Remakes and warranty",
        text: [tbc("PDCA's remake and warranty wording", "Ask us about our remake and warranty terms on WhatsApp.")],
      },
      {
        title: "Payment",
        text: ["We send a Statement of Account by WhatsApp or email. Pay by PayNow or bank transfer."],
      },
    ] satisfies CardCopy[],
  },
  inPerson: {
    title: "Work with us in person",
    cards: [
      {
        title: "Dentists and their teams",
        text: ["Visit the lab to work on a case together, or to see how we fabricate."],
        whatsapp: { key: "visit", label: "Arrange a visit", ariaLabel: labels.whatsappVisit },
      },
      {
        title: "Students and educators",
        text: [
          "NUS postgraduate students visit to learn how a lab works. Educators can arrange a visit for a cohort.",
          tbc("What PDCA offers students"),
        ],
        whatsapp: { key: "students", label: "Arrange a student visit" },
      },
      {
        title: "Institutions, groups and labs",
        text: [
          "We work with dentists from private clinics and government institutions.",
          tbc("Anything specific for institutions, clinic groups or partner labs"),
        ],
      },
    ] satisfies CardCopy[],
  },
  faq: {
    title: "Questions dentists ask",
  },
};
