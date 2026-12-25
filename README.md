# PDCA website

The production website for **Patrick Dental Ceramic Arts Pte Ltd (PDCA)**, a dental laboratory in Singapore. It's built from the approved wireframe in `reference/pdca-wireframes.html`, which is a reference only and is not shipped.

- **Stack:** Vite 8, React 19, TypeScript (strict), React Router 8 in framework mode, CSS Modules with global tokens, self-hosted Inter Variable, Vitest and Playwright.
- **Output:** fully static. Every public route is pre-rendered to its own HTML file with its own title, description and canonical URL. There is no runtime server.
- **Backend:** the site has no server code of its own. The analytics events, the `/insights` data (optional) and the enquiry form (optional) all use **qindom**, the shared backend. See "qindom integration" below.

## Setup

```bash
nvm use 22            # Node 22 or 24 LTS
npm install
npx playwright install chromium   # once, for end-to-end tests
cp env.example .env   # then edit
npm run dev           # http://localhost:5173
```

| Script | What it does |
|---|---|
| `npm run dev` | Dev server. TBC chips and photo placeholders are visible, and `track()` only logs to the console. |
| `npm run build` | `react-router build`, then `scripts/postbuild.ts`. The postbuild step writes `sitemap.xml` and `robots.txt`, checks that every route has its own HTML file, and warns with the TBC count. |
| `npm run preview` | Serves `build/client` on port 4173, with `__spa-fallback.html` as the fallback. |
| `npm run typecheck` | Runs `react-router typegen` and `tsc`. |
| `npm test` | Vitest unit tests. |
| `npm run test:e2e` | Playwright. It builds with test env values, serves the preview, and runs `tests/e2e`. |
| `npm run tbc` | Lists every open TBC item with its file and line. |
| `npm run lint` | ESLint. |

## Environment variables

The template is `env.example` (copy it to `.env`).

| Variable | Default | Purpose |
|---|---|---|
| `VITE_SITE_URL` | `https://pdcadental.com` | Canonical URLs, sitemap and JSON-LD. The domain is still to be confirmed. |
| `VITE_ANALYTICS_ENDPOINT` | empty | qindom base URL. Events go to `<url>/analytics/collect` after consent, and the qindom Insights adapter reads `<url>/analytics/report`. Empty turns tracking off. |
| `VITE_ENQUIRY_ENDPOINT` | empty | Full URL of qindom's `POST /pdca/enquiry`. Empty hides the form. |
| `VITE_FEATURE_OUR_WORK` | `false` | Our Work page (v1.1). |
| `VITE_FEATURE_CAREERS` | `false` | Careers page and the About teaser (v1.1). |
| `VITE_FEATURE_TESTIMONIALS` | `false` | Home testimonials. These also need real quotes in `app/content/pages/home.ts`. |
| `VITE_ANALYTICS_SOURCE` | `mock` | Insights data: `mock` (random sample data) or `qindom` (real). |

Config files run in Node, so they read env values with Vite's `loadEnv` (`app/config/node-env.ts`). Code inside the app reads `import.meta.env` (`app/config/flags.ts`).

## Editing content

All copy and facts live in `app/content/`. **CONTENT.md** explains, for a non-developer, which file holds which text.

## Deployment

- Deploy `build/client` as a static site. No server adapter is needed.
- **Vercel:** `vercel.json` sets the output directory to `build/client` (Vercel's Vite preset otherwise looks for `dist` and fails with `STATIC_BUILD_NO_OUT_DIR`), runs `npm run build`, and drops trailing slashes so URLs match the canonical tags. In the Vercel project settings, leave Build Command and Output Directory on their defaults so `vercel.json` applies, and add the `VITE_*` variables for Production.
- Unknown paths: `postbuild` copies React Router's `__spa-fallback.html` to `404.html`. Vercel (and most static hosts) serve it with a real 404 status, and the router renders the Not found page. No rewrite is needed. Netlify picks up `404.html` the same way. On a host that needs an explicit rule, serve `/404.html` with status 404 for paths with no matching file.
- After deploying, check that `/services`, `/about` and the other routes are served as their own pre-rendered files (view the source and look at `<title>`), and that `/does-not-exist` returns 404.
- The hosting account, domain and files belong to the company. Vercel's free Hobby plan is for non-commercial use only, so use Vercel Pro or another static host that allows commercial use.
- If the enquiry form or tracking is on, add the production origin (for example `https://pdcadental.com`) to the `dental-directory` row's `allowed_origins` in qindom (fndom `/admin/analytics-access`).

## qindom integration

| What | Endpoint | Auth |
|---|---|---|
| Event tracking (M28) | `POST /analytics/collect`, contract v1 (`system: "dental-directory"`) | Public, origin-checked. Sent only after consent. |
| Insights data (M26/M27) | `POST /analytics/report`, which takes a `pdca.analytics.report/v1` request and returns the response | `x-analytics-key` header. The value comes from `/insights?key=…`. |
| Enquiry form (M21) | `POST /pdca/enquiry` | Public, origin-checked, rate-limited, honeypot |

To give someone access to real Insights, an OWNER rotates the read key with `POST /analytics/admin/systems/dental-directory/read-key` and sends them `https://<site>/insights?key=<key>`. The key is kept for the browser session, so changing the month keeps working.

**What qindom can and cannot measure.** It counts visitors (a random per-browser ID, set only after consent), new vs returning visitors, page views, WhatsApp, call, email and directions taps, Rx downloads, form submissions, sources (from the referrer), pages, and devices (from screen size). It cannot measure country (no IP geolocation), Google search terms (those need Search Console) or the Google Business Profile listing. For those the dashboard shows "Not tracked yet".

### Real data later (from the brief)

The planned production reporting path was GA4 plus Search Console in a Looker Studio report, emailed monthly as a PDF to management. That needs no backend. GA4 has been replaced by qindom (see Decisions). Search Console and Business Profile figures would still need either their own APIs behind qindom's report endpoint or monthly manual entry.

Mapping from real sources to report metrics:
- **qindom events:**
  - `visitors` = distinct `visitorId`
  - `newVisitors` = visitors first seen in the period
  - `pageViews` = `page_view`
  - `whatsappClicks`, `callClicks`, `emailClicks`, `directionsClicks` = `whatsapp_click`, `call_click`, `email_click`, `directions_click`
  - `formSubmits` = `generate_lead`
  - `rxDownloads` = `file_download`
- **Search Console:** `searchTerm` = query, clicks and impressions.
- **Business Profile:** `listing*` = Business Profile Performance API, or monthly manual entry.

## The private `/insights` page

- It is pre-rendered as an empty shell with `noindex,nofollow`. It is never linked, and it is not listed in `sitemap.xml` or `robots.txt`. The data loads in the browser.
- With `VITE_ANALYTICS_SOURCE=mock`, anyone who knows the URL sees **sample data only**. Because this site has no backend, it cannot have a real login. Keep the URL private.
- With `qindom`, real numbers are only returned when the URL carries a valid viewer key.
- Periods: `?period=YYYY-MM` for a month, or `?period=mtd` for month to date. The default is the last full month in Singapore time. `?debug=1` shows the request/response panel for non-mock sources.
- "Download PDF" calls `window.print()`. The print stylesheet is A4 portrait with 12 mm margins.

## Decisions

Places this build departs from the brief, or fills a gap the brief left open:

1. **qindom replaces GA4** (owner's decision).
   - What changed: there is no GA4 script and no `VITE_GA_ID`. `track()` sends qindom's v1 collect payload, and only after Accept.
   - Visitor IDs: a random visitor ID (`pdca.vid`, localStorage) and a session ID (`pdca.sid`, sessionStorage) are created only after consent. Decline clears both.
   - What this replaces: `page_view` is sent manually on each route change (GA4 enhanced measurement no longer exists here), and Rx downloads send `file_download`.
   - Consent: the banner wording is unchanged. The site sets no cookies and loads no third-party scripts. The Privacy wording was updated to say "our own analytics service" instead of Google Analytics.
2. **Insights has a qindom adapter.** `getAdapter()` returns the mock adapter by default, or the qindom adapter when `VITE_ANALYTICS_SOURCE=qindom`. The dashboard code is the same either way.
3. **Contract `source` widened** from `"mock" | "ga4"` to `"mock" | "ga4" | "qindom"` (owner's decision). Metrics qindom cannot measure come back as `0` or `[]`, and the UI shows "Not tracked yet".
4. **Enquiry form posts to qindom** (`/pdca/enquiry`) instead of a hosted form service (owner's decision). qindom sends the notification to admin@pdcadental.com and the auto-reply, and stores nothing.
5. **React Router 8.5.** The config and route APIs match the brief (`ssr:false` plus `prerender`, `clientLoader.hydrate`, `HydrateFallback`). The project was set up by hand rather than with `create-react-router`, so the old Vite SPA could be replaced in place.
6. **Pre-render list.** Flagged pages (Our Work, Careers) are pre-rendered when their flag is on, but are never in the sitemap. `/insights` is always pre-rendered (as an empty shell) and is never in the sitemap. The `*` route is served by `__spa-fallback.html`.
7. **TBC rendering.** `tbc()` returns a value. `CopyText`/`CopyBlock` render it as a chip in development, and as the fallback or nothing in production (a block with no copy is dropped). Photo slots without a real photo are development-only placeholders. In production they are removed, so a hero falls back to a single column. Slots with a photo in `app/content/images.ts` show it (see decision 11).
8. **Rx form.** The download button only appears in production builds when `public/files/pdca-rx-form.pdf` exists at build time (`__RX_FORM_AVAILABLE__`). When it is hidden, the For Dentists "Prescription form" block is dropped.
9. **Extra WhatsApp buttons** where brief §5.1 names a message but the wireframe shows no button: "WhatsApp for a pickup" (Send a case, `pickup`), "Ask for prices" (Prices on request, `prices`) and "Arrange a student visit" (Students and educators, `students`).
10. **Client feedback (Dec 2026) overrides the wireframe.** Turnaround times are not shown anywhere on the site (PDCA's request; do not add them back). Pickup and reply times are worded as aims, never as promises. Home shows only the introduction and main services: workflows live on Services and "Why dentists work with us" on For Dentists. The generic "WhatsApp us" buttons and the floating button use one neutral message, because not everyone who writes is a dentist. The per-intent messages from decision 9 (pickup, prices, students, visit) stay on the For Dentists cards. The Home three-fact trust strip (Established, Trusted by, Materials) was removed at the owner's request (Dec 2026); Home is now the hero and the four service cards.
11. **Palette, logo and favicon.** The brief's suggested earthy tokens were swapped for the PDCA logo palette used on the previous site (owner's request): logo orange `#F06522` on white with warm greys.
    - Because white text on `#F06522` is only 3.2:1, the bright orange is used for the logo, large numerals, rules, icons and chart dots. Buttons and links use a deeper `#C2410C` (5.2:1, AA).
    - The favicon is the previous site's tooth icon.
    - **Brand kit (Dec 2026).** The owner confirmed: keep the logo-orange palette and Inter (the brand kit's `#CC4331` is not used), show the real wordmark (`public/images/patrick-wordmark.webp`) with the text company name beside it, use the lab photos, and publish the social links and opening hours.
    - The header and footer show the wordmark with the company name beside it as text (the image has an empty alt). Below 1360 px (at normal browser text size: the breakpoint is in em) the name is visually hidden and stays as the link's accessible name. The footer puts the wordmark on a white tile.
    - Photos are empty-interior lab shots only, converted to 800 and 1200 px WebP in `public/images/` and listed in `app/content/images.ts`. The shade-taking photo is cropped to remove a CCTV dome. The hero image is eager with high priority; every other image is lazy. Slots with no matching photo (crowns, inlays, veneers, founder, team, case gallery) stay development placeholders. The careers photos and blank banners are not used. The careers personal email is not published.
    - `public/og-default.png` is 1200 x 630: the wordmark and the tagline on white.
    - Opening hours are structured in `site.ts` (Mon to Fri 8:30 am to 5:30 pm, Sat 8:30 am to 12:00 pm, Sun and public holidays closed). The footer and Find us show them, and the JSON-LD has an `openingHoursSpecification` without the closed days. No turnaround or pickup times (decision 10).
    - Social links (Instagram, Facebook, LinkedIn, TikTok, Telegram) are text links in the footer. Google Business Profile is still empty, so its link stays hidden.
12. **Menu button** shows "Close" while the menu is open. Esc or a click outside closes it and returns focus.
13. **Enquiry validation.** Required: name, message, consent, and at least one of phone or email. Formats are checked when given.
14. **Env template** is `env.example` rather than `.env.example`: the tooling used for this build was not allowed to write dotfiles beginning with `.env`. Rename it if you prefer.
15. **JS budget.** Public pages ship about 123 KB of gzipped JS (measured on Home, Dec 2026) (React plus React Router are about 100 KB of that). This is at the edge of the "aim ≤ 120 KB" target. The insights and analytics code is a separate chunk that never loads on public pages.
16. **UX iteration 1 (Dec 2026).** Cookie banner is a slim full-width bar on phones (Accept and Decline stay equal) and pads the footer through `--banner-h` while it is open. The floating WhatsApp button fades out (still focusable, and shown on focus) while the page's own hero WhatsApp button or the footer is on screen, using an IntersectionObserver in `M02`. The For Dentists hero has a lab photo, a "Call 6842 3371" link and the hours on one line; only the hero WhatsApp button is filled there, and the card and visit WhatsApp buttons are outlined (each keeps its own message, see decisions 9 and 10). Contact has two headed blocks, "Send a case" (WhatsApp first) and "Visit us" (full-width directions buttons on phones, Google Maps filled), and the map still loads on click.
17. **UX iteration 2 (Dec 2026).** Patients has a hero photo (milling corner), "Find our lab" is its filled button, and a closing "Visit us" and neutral WhatsApp block follows the FAQ. Photos are not shared between Patients (milling, shade) and Services (open lab). Services sections with no photo put the heading beside the text on wide screens. The About values are chips, since they have no descriptions. The 404 page links to For Dentists and For Patients and offers WhatsApp and a call. On phones the footer is two columns (about 1030 px tall instead of about 1400). Long words wrap, and down to 195 px wide nothing scrolls sideways except Contact (below 234 px). Where the header has no room for its WhatsApp button (under 305 px at normal text size; see decision 21) it is dropped (the floating one remains).
18. **UX iteration 3 (Dec 2026).** The cookie banner is a slim bar on desktop too (as wide as the page content, equal Accept and Decline). "high-quality" in the Home h1 never breaks across lines (a nowrap span; the wording is unchanged). The hero image is about half the width at 4:3 (below 1100 px the Home hero is one column with a 16:9 photo, a smaller h1 and less padding, so its buttons sit above the cookie bar at 390x800, 820x1180, 1000x800, 1280x720 and 1440x900), and the header wordmark is 44 px tall from 1101 px (the company name beside it shows from 1241 px). The wordmark has 280 and 560 px files with a `srcset`. `vercel.json` sets immutable one-year caching for `/assets/` and one day for `/images/` and `/og-default.png`. The footer has one hidden "Site footer" h2 with the column labels as h3, so they do not repeat page headings. Hero photos differ on adjacent pages: Home open lab, Services shade taking, For Dentists milling corner, Patients office, About open lab, Contact shade taking (the About gallery and Patients shade section use the remaining photos).
19. **Strict design pass (Dec 2026).** Design rules enforced by `tests/e2e/design.spec.ts` on every public route at 320 to 1440 px: no horizontal scroll, no button outside its card, logos keep their aspect ratio, the header WhatsApp pill and Menu are the same height, opening-hours times and the address unit never split, heroes keep at least 24 px between text and photo, buttons share equal widths on phones. Header: the wordmark never shrinks (below 401 px the WhatsApp pill is icon only; see decision 21 for large text), the company name shows from 1360 px with at least 24 px before the nav. Opening hours are one component: a day | hours table (hero, Find us) or a stacked variant (footer), no colons. The footer address is three deliberate lines, the footer rule, cookie bar and floating button sit on the same content edges as the header, and the footer is one column below 361 px. Heroes are one column below 900 px (Home 1100 px) with a 21:9 photo; in two columns the photo fills the text block height. Cards: 24 px padding (16 px on small phones), title to text 8 px, CTAs pinned to the bottom, buttons full width on phones; the For Dentists visit button lives inside its card. Sections share one 3 px orange top rule. Tokens added: `--text-xs`, `--radius-sm/md`, `--shadow-float/pop`, `--space-5..7`.
20. **Strict design round 2 (Dec 2026).** At normal text size button labels stay on one line (buttons are 48 px; with larger browser text they may wrap and the button grows), and a pair of buttons stacks full width below 431 px (above that they share a 12 rem minimum width); card CTAs use short visible labels (the visit card says "Arrange a visit" with the full WhatsApp label as its accessible name). The header is fully opaque. The footer is one column below 700 px (link lists in two columns inside it), a brand row above three columns from 700 to 899 px, four columns from 900 px; emails, phones, address lines and day names never split (a long value may break only below 341 px). Opening hours switch from table to stacked by container width (under 26 rem), so they never overflow. The floating WhatsApp button also steps aside while it would sit on a button, card, the directions block, the map or service tags, and on phones while the cookie bar is open. Heroes use a 16:9 photo in one column (the 1200 px file below 1100 px). Three-up card rows share title and body rows (subgrid) so bodies start level; grid gaps are 16 px (24 px from 1000 px). The 404 page links are plain text links beside one filled WhatsApp button. Privacy flows into two columns from 1100 px. Compact bands for chip-only and short sections. The wordmark attributes are 142x36 to match the file's 280x71 ratio. New invariant tests: one-line 48 px buttons, unsplit values, hours overflow, opaque header, footer columns, float never over content.
21. **Large browser text and keyboard use (Dec 2026).** With the browser's own font size at 24 or 32 px, at 320 px wide and up, nothing on the public pages is cut off or runs into other text, apart from the cases under "Not covered" (`tests/e2e/large-text.spec.ts`).
    - Breakpoints that depend on text are in em as well as px. The Menu button shows up to 864 px at normal text size (wider screens with larger text), and card rows and the footer drop to fewer columns sooner.
    - Wordmark heights are in px. The header WhatsApp icon is dropped only where it would push Menu off: under 333 px wide at 20 px text, 362 px at 24 px and 420 px at 32 px (queries in `SiteHeader.module.css`; sizes in between drop it a little early). The pill is that icon alone up to 400 px, or 25em if wider. Headings are capped by screen width so words do not split.
    - The open menu scrolls within the screen, sits above the cookie bar and closes when focus leaves the header. Keyboard focus scrolls clear of the bar (`--banner-h`).
    - A failed enquiry send moves to the first field to fix and shows its message clear of the header and the cookie bar; the server's answer stays put if it already shows in full, and otherwise starts below the header. Form fields have a 3:1 border (`--stone-dark`).
    - Not covered: the private `/insights` page at large text. At 32 px on very short screens the header and cookie bar cover most of the screen until a cookie choice is made: at 568x320 the bar covers the Menu button, at 844x390 there is no room for a form message, and at 320x568 the longer form messages show only in part.

## Live TBC list

Run `npm run tbc` for the current list with files and lines. At the time of writing:

| TBC | Production fallback |
|---|---|
| How dentists send digital files | "WhatsApp us and we'll tell you how to send your files." |
| Remake and warranty wording | "Ask us about our remake and warranty terms on WhatsApp." |
| How patients book shade taking | "Your dentist's clinic will arrange the visit with us." |
| Founder bio, technician bios, About text | hidden |
| Data Protection Officer | "Contact admin@pdcadental.com." **This must be replaced before launch: PDPA requires a named DPO with public contact details.** |
| Google Business Profile URL | link hidden |
| Offers for students, institutions, groups, partner labs | hidden |
| Rx form PDF | download hidden |
| Photos: crowns, inlays, veneers, founder, team, cases (lab photos are in) | slots removed |
| Canonical domain | `VITE_SITE_URL` |
| Careers: openings, workplace, training | page stays off |

## Project layout

```
app/
  root.tsx               <html>, fonts, global CSS, ConsentProvider
  routes.ts              route config (flagged routes included only when on)
  config/                flags.ts (browser), paths.ts + node-env.ts (Node: pre-render, sitemap)
  routes/                _site.tsx layout + one file per page, insights.tsx
  components/Mxx-Name/   one folder per wireframe module (M01–M29); OpeningHours/ is shared by footer and Find us
  content/               all copy and facts (see CONTENT.md); images.ts lists the photos and logo
  analytics/             contract, mock + qindom adapters, request, format, tests
  lib/                   whatsapp, maps, consent, track, tbc, breakpoints
  styles/                tokens.css, base.css, print.css
public/                  favicon, og-default.png, files/ (Rx form, TBC), images/ (logo, lab photos)
scripts/                 postbuild.ts, tbc-report.ts
reference/               the wireframe (not shipped)
tests/e2e/               Playwright
```
