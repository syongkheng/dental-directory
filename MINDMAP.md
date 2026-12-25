# MINDMAP

A quick map of the PDCA website (Patrick Dental Ceramic Arts, Singapore). Use it to find where things live. Details are in **README.md** (setup, env, decisions), **CONTENT.md** (copy editing) and **PLAN.md** (build order, component map).

```
PDCA website (static, pre-rendered, no server)
├── Stack ─ Vite 8 · React 19 · TS strict · React Router 8 (framework mode, ssr:false + prerender)
│           CSS Modules + tokens · Inter Variable (self-hosted) · Vitest · Playwright
│
├── Build & deploy
│   ├── react-router.config.ts ── prerender = config/paths.prerenderPaths()
│   ├── vite.config.ts ────────── "~" → app/, __RX_FORM_AVAILABLE__ (PDF exists?)
│   ├── scripts/postbuild.ts ──── sitemap.xml, robots.txt, 404.html, per-route HTML check, TBC count
│   ├── scripts/tbc-report.ts ─── `npm run tbc` (uses tbc-lib.ts)
│   └── vercel.json ───────────── output build/client, npm ci, no trailing slash
│
├── Config (app/config)
│   ├── flags.ts ──── browser: feature flags, SITE_URL, ANALYTICS_ENDPOINT/SOURCE, ENQUIRY_ENDPOINT
│   ├── node-env.ts ─ Node: loadEnv for VITE_* (config files, scripts)
│   └── paths.ts ──── CORE routes · publicPaths · prerenderPaths (+/insights) · sitemapPaths (CORE only)
│
├── Routes (app/routes.ts)
│   ├── _site.tsx layout ── M01 header · M05 footer · M02 WhatsApp float · M06 cookie banner · JSON-LD
│   │   │                    page_view per route change + global link-click tracking (M28)
│   │   ├── /           home.tsx ───── M07 M08 M09 M24(flag)
│   │   ├── /services   services.tsx ─ M09 M10 M11
│   │   ├── /dentists   dentists.tsx ─ M07 M08(Reasons) M13 M14 M15 M16
│   │   ├── /patients   patients.tsx ─ M04 M07 M16 M18
│   │   ├── /about      about.tsx ──── M07 M17 M19 M20 M23(teaser, flag)
│   │   ├── /contact    contact.tsx ── M03 M04 M17 M21(if endpoint set)
│   │   ├── /privacy    privacy.tsx ── M25
│   │   ├── /our-work   our-work.tsx ─ M22          [VITE_FEATURE_OUR_WORK]
│   │   ├── /careers    careers.tsx ── M23          [VITE_FEATURE_CAREERS]
│   │   └── *           not-found.tsx (served via 404.html)
│   └── /insights       insights.tsx ─ M26, own layout, noindex, never linked/sitemapped
│
├── Components (app/components)
│   ├── Mxx-Name/ ── one folder per wireframe module M01–M29 (M27 = app/analytics, M28 = lib/track)
│   ├── ui/ ──────── Button · Card · Section
│   ├── icons/ ───── Mail · Phone · Pin · WhatsAppIcon · Extra
│   └── Tbc/ ─────── dev-only TBC chip; CopyText/CopyBlock
│
├── Content (app/content) ── all copy & facts, no copy in components
│   ├── site.ts (company facts) · nav.ts (nav + UI strings) · seo.ts · faq.ts
│   └── pages/ home · services · dentists · patients · about · contact · privacy · insights · misc · shared
│
├── Lib (app/lib)
│   ├── tbc.ts ───────── tbc(label, fallback?) → chip in dev, fallback/nothing in prod
│   ├── consent.ts ───── pdca.consent.v1 in localStorage (memory fallback), subscribe/snapshot
│   ├── track.ts ─────── M28: qindom collect contract v1, only after consent + endpoint set
│   │                     visitor ID pdca.vid (localStorage), session pdca.sid (sessionStorage)
│   ├── whatsapp.ts ──── number, prefilled messages per context
│   ├── maps.ts ──────── Google / Apple / Waze / embed links
│   └── breakpoints.ts ─ screen-size buckets sent with events
│
├── Analytics / Insights (app/analytics = M27)
│   ├── contract.ts ───── pdca.analytics.report/v1 types, validator, date helpers (SGT), compare period
│   ├── request.ts ────── buildRequest(period), ?period=YYYY-MM | mtd, month picker options
│   ├── adapter.ts ────── getAdapter(): mock (default) | qindom (VITE_ANALYTICS_SOURCE)
│   ├── mock-adapter.ts ─ seeded sample data (port of the wireframe)
│   ├── qindom-adapter.ts POST /analytics/report with x-analytics-key from ?key= (session-cached)
│   └── format.ts ─────── numbers, % change, headline/subline, page & device names
│
├── qindom backend (shared, external)
│   ├── POST /analytics/collect ── events (public, origin-checked)
│   ├── POST /analytics/report ─── Insights data (viewer key)
│   └── POST /pdca/enquiry ─────── enquiry form (origin-checked, rate-limited, honeypot)
│
├── Styles (app/styles) ── tokens.css (PDCA orange #F06522, AA #C2410C) · base.css · print.css (A4)
│
└── Tests
    ├── Vitest ───── app/analytics/__tests__ (contract, format, mock) · app/lib/__tests__
    └── Playwright ─ tests/e2e/site.spec.ts (routes, menu, consent + collect, contact links, cookie bar, form focus)
                     tests/e2e/design.spec.ts (layout invariants on every public route and width)
                     tests/e2e/large-text.spec.ts (large browser text, header icon, footer, failed send, menu on short screens)
                     tests/e2e/insights.spec.ts
```

## Key flows

- **Consent → tracking:** CookieBanner → `writeConsent()` → ConsentProvider → `setTrackingConsent()` → `_site.tsx` sends `page_view` and link-click events via `track()` → qindom `/analytics/collect`. Decline clears the visitor and session IDs.
- **TBC handling:** unknown facts are `tbc()` values in `app/content`. Dev shows chips; prod shows the fallback or drops the block. Photo slots without a real photo and the Rx download are removed in prod until the real files exist. Real photos and the logo are listed in `app/content/images.ts` (files in `public/images`); opening hours are structured in `site.ts` and rendered by `components/OpeningHours`.
- **Opening hours:** one `OpeningHours` component (table or stacked variant) used by the footer, Find us and the For Dentists hero.
- **Floating WhatsApp:** `M02` hides itself (opacity 0, still focusable) while the hero WhatsApp button or the footer is in view, while it overlaps the header, a button, card, directions block, map, service tags or form error, and on phones while the cookie bar is open; the cookie banner sets `--banner-h` so, while it is open, the footer gets bottom padding and keyboard focus scrolls clear of it (`scroll-padding-bottom`).
- **Failed enquiry send:** `M21` reads where the header and cookie bar are (`data-cookie-bar`) and scrolls the first invalid field's message clear of both.
- **Footer:** `M05` is four columns on desktop and two on phones (`.more` is `display: contents` there); the DOM and tab order do not change.
- **Insights:** `/insights?period=…&key=…` → clientLoader: `resolvePeriod` → `buildRequest` → `getAdapter().runReport()` → `InsightsDashboard` (+ `VisitorsChart`). "Download PDF" = `window.print()`.
- **Feature flags:** Our Work, Careers and Testimonials are off by default. Flagged routes are added in `routes.ts` and pre-rendered, but never put in the sitemap.

## Off-limits / not shipped

- `reference/pdca-wireframes.html` is the approved wireframe and is reference only.
- `.env*` files hold local config. `env.example` is the template.
