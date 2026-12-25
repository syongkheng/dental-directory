// Large browser text (the browser's own font size setting at 24 and 32px) and short screens: nothing is cut off
// or out of reach, and the header keeps its WhatsApp icon where it fits. The size is set over CDP because
// `html { font-size }` does not move the em media queries.
import { expect, test, type Page } from "@playwright/test";

const ROUTES = ["/", "/services", "/dentists", "/patients", "/about", "/contact", "/privacy", "/not-a-page"];
// 1000px: where card rows are narrowest for their column count.
const WIDTHS = [320, 360, 390, 834, 1000, 1280, 1440];

async function setTextSize(page: Page, px: number) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Page.enable");
  await cdp.send("Page.setFontSizes", { fontSizes: { standard: px, fixed: Math.round((px * 13) / 16) } });
}

/** Runs in the page: everything cut off or broken at this size, as short strings. */
function findProblems(): string[] {
  const found: string[] = [];
  const edge = document.documentElement.clientWidth;
  const label = (el: Element) => `${el.tagName.toLowerCase()} "${el.textContent?.trim().slice(0, 30)}"`;
  // Seen by sighted people: not hidden, not clipped away (visually hidden), not decoration or the honeypot.
  const shown = (el: Element) => {
    if (!el.checkVisibility({ checkVisibilityCSS: true })) return false;
    for (let n: Element | null = el; n; n = n.parentElement) {
      if (getComputedStyle(n).clip !== "auto" || n.matches("[aria-hidden='true'], .skip-link")) return false;
    }
    return true;
  };
  const rects = (node: Node, from = 0, to = node.textContent!.length) => {
    const range = document.createRange();
    range.setStart(node, from);
    range.setEnd(node, to);
    return Array.from(range.getClientRects()).filter((r) => r.width > 0.5);
  };

  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!;
    const text = node.textContent!;
    if (!text.trim() || el.closest("script, style, noscript, select") || !shown(el)) continue;
    const boxes = rects(node);
    if (boxes.some((r) => r.right > edge + 1 || r.left < -1)) found.push(`past the screen edge: ${label(el)}`);
    const button = el.closest("button, a[class*='btn']");
    if (button) {
      const b = button.getBoundingClientRect();
      if (boxes.some((r) => r.left < b.left - 1 || r.right > b.right + 1 || r.top < b.top - 2 || r.bottom > b.bottom + 2))
        found.push(`text outside its button: ${label(button)}`);
    }
    const card = el.closest("[class*='_card_']");
    if (card) {
      const c = card.getBoundingClientRect();
      if (boxes.some((r) => r.left < c.left || r.right > c.right)) found.push(`text outside its card: ${label(el)}`);
    }
    if (el.closest("h1, h2, h3")) {
      for (const word of text.matchAll(/[^\s-]+-?/g)) {
        const lines = new Set(rects(node, word.index, word.index + word[0].length).map((r) => Math.round(r.top)));
        if (lines.size > 1) found.push(`word split in a heading: ${word[0]}`);
      }
    }
  }

  const size = (el: Element) => parseFloat(getComputedStyle(el).fontSize);
  const h1 = size(document.querySelector("h1")!);
  for (const h2 of document.querySelectorAll("h2")) {
    if (!shown(h2)) continue;
    if (size(h2) > h1 + 0.1) found.push(`h2 bigger than h1: ${label(h2)}`);
    if (size(h2) < size(document.body) - 0.1) found.push(`h2 smaller than body text: ${label(h2)}`);
  }

  for (const el of document.querySelectorAll("header a, header button")) {
    if (!shown(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.left < -0.5 || r.right > edge + 0.5) found.push(`header control off screen: ${label(el)}`);
  }

  for (const img of document.querySelectorAll<HTMLImageElement>("header img, footer img")) {
    const box = img.getBoundingClientRect();
    const cs = getComputedStyle(img);
    const w = box.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = box.height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    if (!(Math.abs(w / h / (img.naturalWidth / img.naturalHeight) - 1) <= 0.02))
      found.push(`wordmark squashed: ${img.closest("header") ? "header" : "footer"}`);
  }

  const skip = document.querySelector(".skip-link")!.getBoundingClientRect();
  if (skip.bottom + scrollY > 0.5) found.push("skip link shows before it is focused");

  if (document.documentElement.scrollWidth > edge) found.push("page scrolls sideways");
  return found;
}

test.describe("large browser text", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("pdca.consent.v1", JSON.stringify({ analytics: "denied", ts: new Date().toISOString() }));
    });
  });

  for (const px of [24, 32]) {
    for (const width of WIDTHS) {
      test(`${px}px text at ${width}px wide: nothing is cut off and every menu link can be clicked`, async ({ page }) => {
        await setTextSize(page, px);
        await page.setViewportSize({ width, height: 800 });
        for (const path of ROUTES) {
          await page.goto(path);
          // Wait for the page to be drawn (/not-a-page is drawn in the browser), its fonts and its wordmarks.
          await expect(page.locator("h1")).toBeVisible();
          await page.evaluate(async () => {
            await document.fonts.ready;
            await Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>("header img, footer img"), (i) => i.decode()));
          });
          await expect(page.locator("html")).toHaveCSS("font-size", `${px}px`);
          expect(await page.evaluate(findProblems), path).toEqual([]);
        }

        await page.goto("/");
        await page.keyboard.press("Tab");
        const skip = page.getByRole("link", { name: "Skip to content" });
        await expect(skip).toBeInViewport({ ratio: 1 });
        await skip.blur(); // while focused it lies over the header
        const menu = page.locator("header button[aria-controls]");
        if (await menu.isVisible()) {
          await menu.click();
          for (const link of await page.locator("header nav a").all()) await link.click({ trial: true, timeout: 3000 });
        }
      });
    }
  }
});

// The header WhatsApp icon stays wherever it fits beside the wordmark and Menu, and is dropped only where it would
// push Menu off. Small text is here too: on a phone the icon must not turn into the wider pill.
for (const [px, width, shown] of [
  [12, 320, true],
  [14, 360, true],
  [16, 320, true],
  [20, 320, false],
  [20, 360, true],
  [24, 360, false],
  [24, 375, true],
  [24, 390, true],
  [32, 390, false],
  [32, 430, true],
] as const) {
  test(`${px}px text at ${width}px wide: the header WhatsApp icon is ${shown ? "shown" : "dropped"}`, async ({ page }) => {
    await setTextSize(page, px);
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.locator("html")).toHaveCSS("font-size", `${px}px`);
    await page.evaluate(() => document.fonts.ready);
    const icon = page.locator('header a[data-loc="header"]');
    if (shown) {
      await expect(icon).toBeVisible();
      const box = (await icon.boundingBox())!;
      expect([box.width, box.height], "a round 44px icon").toEqual([44, 44]);
    } else await expect(icon).toBeHidden();
    const pastGutter = await page.evaluate(() => {
      const row = document.querySelector("header .container")!;
      const edge = document.documentElement.clientWidth - parseFloat(getComputedStyle(row).paddingRight);
      return document.querySelector("header button[aria-controls]")!.getBoundingClientRect().right - edge;
    });
    expect(pastGutter, "Menu stays inside the gutter").toBeLessThanOrEqual(0.5);
  });
}

// Short screens, with the cookie bar still open: the menu scrolls within the screen and stays above the bar.
for (const [width, height, px] of [
  [844, 390, 16],
  [568, 320, 16],
  [844, 390, 32],
  [320, 568, 32],
]) {
  test(`the open menu is fully usable over the cookie bar at ${width}x${height} with ${px}px text`, async ({ page }) => {
    await setTextSize(page, px);
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByTestId("cookie-banner")).toBeVisible();
    // The floating button moves up once the bar's height is measured; it must not land on the Menu button.
    await page.waitForTimeout(500);
    await page.locator("header button[aria-controls]").click({ timeout: 3000 });
    const links = page.locator("header nav a");
    await expect(links).toHaveCount(5);
    for (const link of await links.all()) await link.click({ trial: true, timeout: 3000 });
  });
}
