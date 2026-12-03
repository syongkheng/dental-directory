// WhatsApp links (M02, CTAs). Every WhatsApp link is built here.
export const WHATSAPP_NUMBER = "6568423371";

export const WHATSAPP_MESSAGES = {
  prices: "Hi PDCA, I'd like your price list. My clinic is",
  pickup: "Hi PDCA, I'd like to arrange a pickup for a case.",
  visit: "Hi PDCA, I'd like to arrange a visit to the lab.",
  students: "Hi PDCA, I'd like to arrange a lab visit for our students.",
  general: "Hi PDCA! I would like to find out more about your services.",
} as const;

export type WhatsAppKey = keyof typeof WHATSAPP_MESSAGES;

export function whatsappHref(key: WhatsAppKey): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGES[key])}`;
}
