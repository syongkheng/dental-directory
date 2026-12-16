// npm run tbc — prints every TBC label with its file and line.
import { scanTbc } from "./tbc-lib";

const hits = scanTbc();
for (const h of hits) {
  const fb = h.fallback ? `  → production: "${h.fallback}"` : "  → production: hidden";
  console.log(`${h.file}:${h.line}  TBC: ${h.label}${fb}`);
}
// Non-text TBC items that are not tbc() calls:
const extra = [
  "public/files/pdca-rx-form.pdf (Rx form PDF; download button hidden until it exists)",
  "Google Business Profile URL (app/content/site.ts → social; link hidden until set)",
  "Photos for crowns, inlays, veneers, founder, team and case gallery (slots removed until set; lab photos are in app/content/images.ts)",
  "Canonical domain (VITE_SITE_URL; pdcadental.com assumed)",
];
for (const e of extra) console.log(`(other)  TBC: ${e}`);
console.log(`\n${hits.length} tbc() items, ${extra.length} other TBC items.`);
