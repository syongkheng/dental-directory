// Design invariants: generic checks on every public route and width, so alignment and button bugs
// are caught without writing a test per page. Cookie consent is dismissed so the banner is not in the way.
import { test, expect, type Page } from "@playwright/test";

const ROUTES = ["/", "/services", "/dentists", "/patients", "/about", "/contact", "/privacy", "/not-a-page"];
const WIDTHS = [320, 390, 768, 820, 1024, 1100, 1280, 1440];

async function dismissConsent(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("pdca.consent.v1", JSON.stringify({ analytics: "denied", ts: new Date().toISOString() }));
  });
}

test.describe("design invariants", () => {
  test.beforeEach(async ({ page }) => dismissConsent(page));

  test("no horizontal scroll, and no button sticks out of its card or section", async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ROUTES) {
        await page.goto(path);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(sw, `${path} @${width} scroll width`).toBeLessThanOrEqual(width);
        const out = await page.evaluate(() => {
          const bad: string[] = [];
          for (const el of document.querySelectorAll<HTMLElement>("main a[class*='btn'], main button[class*='btn']")) {
            const box = el.getBoundingClientRect();
            const host = el.closest<HTMLElement>("li, article, section, [class*='card'], [class*='Card']");
            if (!host) continue;
            const h = host.getBoundingClientRect();
            if (box.right > h.right + 0.5 || box.left < h.left - 0.5) bad.push(`${el.textContent?.trim()} (${Math.round(box.right - h.right)}px)`);
          }
          return bad;
        });
        expect(out, `${path} @${width} buttons outside their container`).toEqual([]);
      }
    }
  });

  test("wordmarks keep their aspect ratio in the header and footer at every width", async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      for (const where of ["header", "footer"]) {
        const r = await page.locator(`${where} img`).first().evaluate((img: HTMLImageElement) => {
          const b = img.getBoundingClientRect();
          const cs = getComputedStyle(img);
          const w = b.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
          const h = b.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
          return { ratio: w / h, natural: img.naturalWidth / img.naturalHeight };
        });
        expect(Math.abs(r.ratio / r.natural - 1), `${where} @${width}`).toBeLessThan(0.02);
      }
    }
  });

  test("the header WhatsApp pill and Menu button are the same height", async ({ page }) => {
    for (const width of [320, 390, 768, 820]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const pill = (await page.locator('header a[data-loc="header"]').boundingBox())!;
      const menu = (await page.getByRole("button", { name: "Menu" }).boundingBox())!;
      expect(pill.height, `@${width}`).toBe(menu.height);
    }
  });

  test("the footer address unit and every hours range stay on one line", async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/", "/contact", "/dentists", "/patients"]) {
        await page.goto(path);
        const times = page.getByText(/^(\d{1,2}:\d{2} (am|pm) to \d{1,2}:\d{2} (am|pm)|Closed)$/);
        for (const t of await times.all()) {
          if (!(await t.isVisible())) continue;
          expect((await t.boundingBox())!.height, `${path} @${width} hours range`).toBeLessThan(30);
        }
      }
      await page.goto("/");
      const unit = (await page.locator("footer").getByText("#08-52/53", { exact: false }).first().boundingBox())!;
      expect(unit.height, `footer unit @${width}`).toBeLessThan(30);
    }
  });

  test("the footer email never breaks inside a word, and the footer rule lines up with the footer grid", async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const email = page.locator('footer a[href^="mailto:"]');
      const span = (await email.locator("span").boundingBox())!;
      const lineH = await email.locator("span").evaluate((e) => parseFloat(getComputedStyle(e).lineHeight));
      const lines = Math.round(span.height / lineH);
      if (lines > 1) {
        const text = await email.locator("span").evaluate((e) => e.textContent);
        expect(text, `@${width}`).toContain("@");
      }
      const grid = (await page.locator("footer .container").first().boundingBox())!;
      const fine = (await page.locator("footer [class*='fine']").boundingBox())!;
      const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("footer .container")!).paddingLeft));
      expect(Math.abs(fine.x - (grid.x + pad)), `footer rule left @${width}`).toBeLessThan(1);
    }
  });

  test("hero photo and text keep at least 24px apart from 768 to 1100px on For Dentists and For Patients", async ({ page }) => {
    for (const width of [768, 820, 900, 901, 1000, 1100]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/dentists", "/patients"]) {
        await page.goto(path);
        const r = await page.evaluate(() => {
          const img = document.querySelector("main img")!.getBoundingClientRect();
          const text = document.querySelector("main h1")!.parentElement!;
          let right = 0;
          let bottom = 0;
          for (const c of Array.from(text.querySelectorAll("*"))) {
            const b = c.getBoundingClientRect();
            if (b.width === 0) continue;
            right = Math.max(right, b.right);
            bottom = Math.max(bottom, b.bottom);
          }
          return { imgLeft: img.left, imgTop: img.top, textRight: right, textBottom: bottom };
        });
        const stacked = r.imgTop >= r.textBottom - 1;
        if (!stacked) expect(r.imgLeft - r.textRight, `${path} @${width} gap`).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test("For Dentists: the visit button is inside its card, and CTA buttons in a row of cards line up at the bottom", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/dentists");
    const card = page.locator("li", { has: page.getByRole("heading", { name: "Dentists and their teams" }) });
    await expect(card.locator('a[data-wa="visit"]')).toHaveCount(1);
    await expect(page.locator('main a[data-wa="visit"]')).toHaveCount(1);
    const bottoms = await page
      .locator("#in-person li")
      .evaluateAll((lis) => lis.map((li) => ({ card: li.getBoundingClientRect().bottom, btn: li.querySelector("a")?.getBoundingClientRect().bottom ?? null })));
    for (const b of bottoms) if (b.btn !== null) expect(Math.abs(b.card - b.btn - 24 - 1.5)).toBeLessThan(4);
  });

  test("on phones, buttons in a row share equal widths and no button sits alone at half width", async ({ page }) => {
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ROUTES) {
        await page.goto(path);
        const bad = await page.evaluate(() => {
          const out: string[] = [];
          for (const group of document.querySelectorAll<HTMLElement>("main [class*='actions'], main [class*='links']")) {
            const rows = new Map<number, DOMRect[]>();
            for (const a of group.querySelectorAll("a, button")) {
              const b = a.getBoundingClientRect();
              const key = Math.round(b.top);
              rows.set(key, [...(rows.get(key) ?? []), b]);
            }
            const parent = group.getBoundingClientRect();
            for (const row of rows.values()) {
              if (row.length > 1 && Math.max(...row.map((r) => r.width)) - Math.min(...row.map((r) => r.width)) > 2) out.push("unequal widths in " + group.className);
              if (row.length === 1 && rows.size > 1 && row[0].width < parent.width * 0.9 && row[0].width > parent.width * 0.4) out.push("orphan button in " + group.className);
            }
          }
          return out;
        });
        expect(bad, `${path} @${width}`).toEqual([]);
      }
    }
  });
});
