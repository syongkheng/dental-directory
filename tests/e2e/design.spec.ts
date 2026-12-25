// Design invariants: generic checks on every public route and width, so alignment and button bugs
// are caught without writing a test per page. Cookie consent is dismissed so the banner is not in the way.
import { test, expect, type Page } from "@playwright/test";

const ROUTES = ["/", "/services", "/dentists", "/patients", "/about", "/contact", "/privacy", "/not-a-page"];
const WIDTHS = [320, 360, 390, 430, 768, 820, 834, 900, 1024, 1100, 1280, 1440];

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

  test("the Menu button shows up to 864px, the company name from 1360px, and the header keeps its gutter", async ({ page }) => {
    const menu = page.locator("header button[aria-controls]");
    const nav = page.locator("header nav");
    const name = page.locator("header").getByText("Patrick Dental Ceramic Arts");
    for (const width of [821, 834, 864, 865, 1359, 1360]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      await expect(menu).toBeVisible({ visible: width <= 864 });
      await expect(nav).toBeVisible({ visible: width > 864 });
      expect((await name.boundingBox())!.width > 1, `name @${width}`).toBe(width >= 1360);
      const room = await page.locator("header .container").evaluate((c) => {
        const rights = Array.from(c.querySelectorAll("a, button"), (e) => e.getBoundingClientRect().right);
        return document.documentElement.clientWidth - Math.max(...rights) - parseFloat(getComputedStyle(c).paddingRight);
      });
      expect(room, `right gutter @${width}`).toBeGreaterThan(-0.5);
    }
  });

  test("form fields have a border that can be seen (3:1)", async ({ page }) => {
    const border = "rgb(148, 139, 134)";
    await page.goto("/contact");
    const fields = page.locator("form [class*='field'] input, form textarea");
    await expect(fields).toHaveCount(5);
    for (const field of await fields.all()) await expect(field).toHaveCSS("border-top-color", border);
    await page.goto("/insights");
    await expect(page.getByLabel("Month")).toHaveCSS("border-top-color", border);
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

  test("the footer rule lines up with the footer grid", async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const grid = (await page.locator("footer .container").first().boundingBox())!;
      const fine = (await page.locator("footer [class*='fine']").boundingBox())!;
      const pad = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("footer .container")!).paddingLeft));
      expect(Math.abs(fine.x - (grid.x + pad)), `footer rule left @${width}`).toBeLessThan(1);
    }
  });

  test("every button is one line (48px) and buttons in a row have the same height", async ({ page }) => {
    // 901 to 1000px: three cards in a row and the map column are at their narrowest.
    for (const width of [...WIDTHS, 901, 950, 1000]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ROUTES) {
        await page.goto(path);
        const bad = await page.evaluate(() => {
          const out: string[] = [];
          const rows = new Map<string, number[]>();
          for (const el of document.querySelectorAll<HTMLElement>("main [class*='btn'], header [class*='btn']")) {
            const b = el.getBoundingClientRect();
            if (b.width === 0) continue;
            if (b.height > 56) out.push(`${el.textContent?.trim()} is ${Math.round(b.height)}px tall`);
            const key = `${el.parentElement?.className}|${Math.round(b.top)}`;
            rows.set(key, [...(rows.get(key) ?? []), Math.round(b.height)]);
          }
          for (const [k, hs] of rows) if (Math.max(...hs) - Math.min(...hs) > 1) out.push(`unequal heights ${k}: ${hs}`);
          return out;
        });
        expect(bad, `${path} @${width}`).toEqual([]);
      }
    }
  });

  test("emails, phone numbers, the address and the hours day names are never split across lines", async ({ page }) => {
    for (const width of WIDTHS.filter((w) => w >= 340)) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ROUTES) {
        await page.goto(path);
        const bad = await page.evaluate(() => {
          const out: string[] = [];
          const re = /^(\+?\d[\d ]{7,}|[\w.]+@[\w.]+|#08-52\/53,?|Sunday and public holidays|Monday to Friday|Singapore 408868)$/;
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          for (let n = walker.nextNode(); n; n = walker.nextNode()) {
            const text = (n.textContent ?? "").trim();
            if (!re.test(text) || !n.parentElement?.closest("main, footer")) continue;
            const range = document.createRange();
            range.selectNodeContents(n);
            const rects = Array.from(range.getClientRects()).filter((r) => r.width > 1 && r.height > 1);
            if (rects.length > 1) out.push(`${text} (${rects.length} lines)`);
          }
          return out;
        });
        expect(bad, `${path} @${width}`).toEqual([]);
      }
    }
  });

  test("opening-hours tables never overflow their column", async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/contact", "/patients", "/dentists"]) {
        await page.goto(path);
        const bad = await page.evaluate(() => {
          const out: string[] = [];
          for (const dl of document.querySelectorAll<HTMLElement>("main dl, footer dl")) {
            const box = dl.getBoundingClientRect();
            const host = dl.parentElement!.getBoundingClientRect();
            if (dl.scrollWidth > dl.clientWidth + 1) out.push("dl scrolls");
            for (const dd of dl.querySelectorAll("dd")) if (dd.getBoundingClientRect().right > Math.max(box.right, host.right) + 0.5) out.push("dd outside: " + dd.textContent);
          }
          return out;
        });
        expect(bad, `${path} @${width}`).toEqual([]);
      }
    }
  });

  test("the header is fully opaque", async ({ page }) => {
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const bg = await page.locator("header").first().evaluate((h) => getComputedStyle(h).backgroundColor);
      expect(bg, `@${width}`).toMatch(/^rgb\(/);
      expect(await page.locator("header").first().evaluate((h) => getComputedStyle(h).backdropFilter)).toBe("none");
    }
  });

  test("footer columns line up from 900px and the footer is one column on phones", async ({ page }) => {
    for (const width of [320, 390, 430, 900, 1100, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const grid = page.locator("footer .container").first();
      const cols = await grid.evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(" ").length);
      if (width <= 430) expect(cols, `@${width}`).toBe(1);
      if (width >= 900) {
        expect(cols, `@${width}`).toBe(4);
        const tops = await grid.evaluate((g) =>
          Array.from(g.children)
            .filter((c) => !c.classList.contains("visually-hidden"))
            .map((c) => c.getBoundingClientRect().top),
        );
        expect(Math.max(...tops) - Math.min(...tops), `@${width}`).toBeLessThanOrEqual(8);
      }
    }
  });

  test("the floating WhatsApp button never sits on a button, card CTA, map or the cookie bar while it is visible", async ({ page }) => {
    test.setTimeout(180_000);
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const path of ["/contact", "/dentists", "/patients", "/services"]) {
        await page.goto(path);
        const total = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < total; y += 250) {
          await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
          await page.waitForTimeout(320);
          const hits = await page.evaluate(() => {
            const f = document.querySelector<HTMLElement>('a[data-loc="float"]')!;
            if (Number(getComputedStyle(f).opacity) < 0.05) return [];
            const r = f.getBoundingClientRect();
            const out: string[] = [];
            for (const el of document.querySelectorAll("main [class*='btn'], main [data-float-avoid], [data-testid='cookie-banner']")) {
              const b = el.getBoundingClientRect();
              if (b.width === 0 || b.height === 0) continue;
              if (b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top) out.push(el.textContent?.trim().slice(0, 30) ?? "");
            }
            return out;
          });
          expect(hits, `${path} @${width} y=${y}`).toEqual([]);
        }
      }
    }
  });
});
