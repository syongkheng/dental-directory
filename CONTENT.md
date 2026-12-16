# Changing the website's text

All the words on the website live in plain files in the `app/content/` folder. You don't need to touch the design or the code to change them. A developer makes the change, checks it with `npm run dev`, and publishes a new build.

## Which file holds which text

| What you want to change | File |
|---|---|
| Business facts used everywhere: name, address, phone, WhatsApp, email, founding date, materials and brands, opening hours, social media links | `app/content/site.ts` |
| Page titles and Google descriptions (what shows in search results) | `app/content/seo.ts` |
| Menu labels, footer headings, cookie banner text | `app/content/nav.ts` |
| Home page | `app/content/pages/home.ts` |
| Services page | `app/content/pages/services.ts` |
| For Dentists page | `app/content/pages/dentists.ts` |
| For Patients page | `app/content/pages/patients.ts` |
| About page (including lab photos) | `app/content/pages/about.ts` |
| Contact page and enquiry form labels and messages | `app/content/pages/contact.ts` |
| Privacy and cookies page | `app/content/pages/privacy.ts` |
| Questions and answers (dentists and patients) | `app/content/faq.ts` |
| Text used on several pages (button labels, visit invitation, workflows, map buttons) | `app/content/pages/shared.ts` |
| Our Work, Careers and "Page not found" | `app/content/pages/misc.ts` |
| Private insights page | `app/content/pages/insights.ts` |
| Pre-filled WhatsApp messages | `app/lib/whatsapp.ts` |

## How to edit

Text sits between quotation marks. Change the words, but keep the quotation marks and the comma at the end of the line:

```ts
lead: "Everything we fabricate, on one page. Prices on request.",
```

If your text contains a double quotation mark, ask the developer to add it.

## Things we're still waiting for (TBC)

Unknown facts are written like this:

```ts
text: tbc("PDCA's remake and warranty wording", "Ask us about our remake and warranty terms on WhatsApp."),
```

- While developing, these show as yellow "TBC" labels so nobody forgets them.
- On the live site, the second text (if there is one) is shown instead. If there isn't one, the line is hidden.

When PDCA confirms the real text, replace the whole `tbc(…)` with the text in quotation marks, for example:

```ts
text: "Ask us about our remake and warranty terms on WhatsApp.",
```

Opening hours are already filled in (`openingHours.rows` in `site.ts`). To change them, edit the `days`/`hours` text and the `dayOfWeek`/`opens`/`closes` values that feed Google's structured data (a closed row has neither).

`npm run tbc` lists everything that is still TBC.

## Photos

Use real photos only. Don't use stock photos of people presented as the team, or AI-generated teeth or people.

1. Put the image files in `public/images/` as `.webp`, at 800 and 1200 px wide (aim for 100 KB or less each).
2. Add them to `app/content/images.ts` with a short description for people who can't see them and the height of the 1200 px file, for example:

```ts
labBench: photo("lab-bench", 800, "Technicians at work at the lab benches"),
```

3. Use them in the page's content file (`about.ts` → `photos.images`, a page's `hero.image`, and so on). The lab, office and shade-taking photos are already in place; the logo is `public/images/patrick-wordmark.webp`.

Case photos (Our Work) need both the dentist's and the patient's permission.

## Files to download

Save the prescription form as `public/files/pdca-rx-form.pdf`. The "Download Rx form" button appears automatically in the next build.

## Social media links

In `app/content/site.ts`, `social` holds the profile links. Instagram, Facebook, LinkedIn, TikTok and Telegram are filled in. A profile without a URL (Google Business Profile for now) is hidden.
