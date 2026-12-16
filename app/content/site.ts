// Business facts. Change these values only when PDCA confirms a change.
// Unknown values use tbc(label, productionFallback?) — see CONTENT.md.
export const site = {
  legalName: "Patrick Dental Ceramic Arts Pte Ltd",
  name: "Patrick Dental Ceramic Arts",
  shortName: "PDCA",
  tagline: "Dental laboratory in Singapore specialised in fixed restoration since 2004",
  founded: "4 May 2004",
  foundedIso: "2004-05-04",
  foundedYear: 2004,

  address: {
    line1: "33 Ubi Avenue 3, #08-52/53",
    line2: "Vertex Tower A, Singapore 408868",
    /** One-line form used for map links (§5.2). */
    query: "Vertex Tower A, 33 Ubi Avenue 3, #08-52/53, Singapore 408868",
    /** Footer / JSON-LD order. */
    full: "33 Ubi Avenue 3, #08-52/53, Vertex Tower A, Singapore 408868",
    /** Footer lines: the unit stays whole and is kept on one line. */
    footerLines: { street: "33 Ubi Avenue 3,", unit: "#08-52/53,", building: "Vertex Tower A,", locality: "Singapore 408868" },
    street: "33 Ubi Avenue 3, #08-52/53, Vertex Tower A",
    locality: "Singapore",
    postalCode: "408868",
    country: "SG",
  },

  phone: {
    display: "6842 3371",
    international: "+65 6842 3371",
    href: "tel:+6568423371",
  },

  whatsapp: {
    display: "+65 6842 3371",
    number: "6568423371",
  },

  email: {
    address: "admin@pdcadental.com",
    href: "mailto:admin@pdcadental.com",
  },

  /**
   * Opening hours. `days`/`hours` are the display text; `dayOfWeek`, `opens` and `closes` feed the JSON-LD
   * (a row without them is closed and left out of the structured data).
   */
  openingHours: {
    label: "Opening hours",
    rows: [
      {
        days: "Monday to Friday",
        hours: "8:30 am to 5:30 pm",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "08:30",
        closes: "17:30",
      },
      { days: "Saturday", hours: "8:30 am to 12:00 pm", dayOfWeek: ["Saturday"], opens: "08:30", closes: "12:00" },
      { days: "Sunday and public holidays", hours: "Closed" },
    ] as {
      days: string;
      hours: string;
      dayOfWeek?: string[];
      opens?: string;
      closes?: string;
    }[],
  },

  /** Social profiles. A profile without a URL is hidden (Google Business Profile is not set up yet). */
  social: [
    { label: "Google", name: "Google Business Profile", url: "" },
    { label: "Instagram", name: "Instagram", url: "https://www.instagram.com/pdcasg/" },
    { label: "Facebook", name: "Facebook", url: "https://www.facebook.com/patrickdentalsg/" },
    { label: "LinkedIn", name: "LinkedIn", url: "https://sg.linkedin.com/company/pdcasg" },
    { label: "TikTok", name: "TikTok", url: "https://www.tiktok.com/@pdcasg" },
    { label: "Telegram", name: "Telegram", url: "https://t.me/pdcasg" },
  ] as { label: string; name: string; url: string }[],

  materials: [
    { material: "Zirconia", brand: "Amann Girrbach" },
    { material: "Lithium disilicate", brand: "Ivoclar IPS e.max" },
    { material: "Porcelain", brand: "VITA" },
  ],
} as const;

export const socialLinks = () => site.social.filter((s) => s.url.length > 0);
