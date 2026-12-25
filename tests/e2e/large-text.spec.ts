// Large browser text (the browser's own font size setting, mostly 24 and 32px) and short screens: nothing is cut off,
// runs into other text or is out of reach, and the header keeps its WhatsApp icon where it fits. The size is set over
// CDP because `html { font-size }` does not move the em media queries.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { ENQUIRY_URL } from "../../playwright.config";

const ROUTES = ["/", "/services", "/dentists", "/patients", "/about", "/contact", "/privacy", "/not-a-page"];
// 1000px: where card rows are narrowest for their column count.
const WIDTHS = [320, 360, 390, 834, 1000, 1280, 1440];

async function setConsent(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("pdca.consent.v1", JSON.stringify({ analytics: "denied", ts: new Date().toISOString() }));
  });
}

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
  test.beforeEach(({ page }) => setConsent(page));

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

/** Runs in the page: footer text that leaves its column or lies on other footer text. */
function footerCollisions(): string[] {
  const found: string[] = [];
  const texts: { text: string; box: DOMRect }[] = [];
  const walker = document.createTreeWalker(document.querySelector("footer")!, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const el = node.parentElement!;
    const text = node.textContent!.trim().slice(0, 30);
    if (!text || el.closest(".visually-hidden")) continue;
    // The grid's children are the columns.
    const column = el.closest("footer .container > *")!.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const box of range.getClientRects()) {
      if (box.left < column.left - 1 || box.right > column.right + 1) found.push(`leaves its column: ${text}`);
      for (const other of texts) {
        const x = Math.min(box.right, other.box.right) - Math.max(box.left, other.box.left);
        const y = Math.min(box.bottom, other.box.bottom) - Math.max(box.top, other.box.top);
        if (x > 1 && y > 1) found.push(`${text} lies on ${other.text}`);
      }
      texts.push({ text, box });
    }
  }
  return found;
}

for (const px of [20, 24, 28, 32]) {
  test(`${px}px text: the footer columns never run into each other`, async ({ page }) => {
    await setTextSize(page, px);
    await page.goto("/");
    await expect(page.locator("html")).toHaveCSS("font-size", `${px}px`);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [700, 768, 834, 900, 1000, 1180, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      // vw lengths (the page gutter) catch up a frame or two after a resize.
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      expect(await page.evaluate(footerCollisions), `${width}px`).toEqual([]);
    }
  });
}

/** The space left around `el`: under the header, and above the cookie bar or the bottom of the screen. */
const room = (el: Locator) =>
  el.evaluate((e) => {
    const box = e.getBoundingClientRect();
    const header = document.querySelector("header")!.getBoundingClientRect().bottom;
    const bar = document.querySelector("[data-testid='cookie-banner']")?.getBoundingClientRect().top ?? innerHeight;
    return { above: box.top - header, below: bar - box.bottom };
  });

/** The contact page, with reduced motion so scrolling is instant and the cookie bar does not slide in. */
async function openForm(page: Page, px: number, width: number, height: number, bar: boolean) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await setTextSize(page, px);
  await page.setViewportSize({ width, height });
  if (!bar) await setConsent(page);
  await page.goto("/contact");
  if (bar) await expect(page.getByTestId("cookie-banner")).toBeVisible();
}

// A failed send shows the first field to fix with its message, clear of the header and the cookie bar.
// [text size, width, height, cookie bar open, what is typed, consent ticked, field to fix, sent with]
for (const [px, width, height, bar, typed, consent, fix, how] of [
  // Only the message is empty: it sat behind the cookie bar.
  [16, 844, 390, true, { name: "Dr Tan", phone: "91234567" }, true, "message", "Send"],
  [16, 667, 375, true, { name: "Dr Tan", phone: "91234567" }, true, "message", "Send"],
  // Only consent is missing: it was below the screen.
  [16, 390, 844, false, { name: "Dr Tan", phone: "91234567", message: "Hi" }, false, "consent", "Send"],
  [16, 430, 932, false, { name: "Dr Tan", phone: "91234567", message: "Hi" }, false, "consent", "Send"],
  // Enter in the field to fix: the summary that appears above pushed it down, and it was already focused.
  [16, 390, 844, false, { name: "Dr Tan", message: "Hi", email: "tan@" }, true, "email", "Enter"],
  // Phone or email: the message sits below the email field.
  [20, 320, 568, true, { name: "Dr Tan" }, false, "phone", "Send"],
  [32, 390, 844, true, { name: "Dr Tan" }, false, "phone", "Send"],
] as const) {
  test(`${px}px text at ${width}x${height}: ${how} with the ${fix} to fix shows its message`, async ({ page }) => {
    await openForm(page, px, width, height, bar);
    for (const [name, value] of Object.entries(typed)) await page.locator(`form [name="${name}"]`).fill(value);
    if (consent) await page.getByLabel(/I agree to PDCA/).check();
    const field = page.locator(fix === "consent" ? "form input[type='checkbox']" : `form [name="${fix}"]`);
    const from = how === "Send" ? page.getByRole("button", { name: "Send" }) : field;
    // Start from the bottom edge of the free space, where a message below had nowhere to show.
    await from.evaluate((el) => {
      (document.activeElement as HTMLElement).blur();
      const edge = document.querySelector("[data-testid='cookie-banner']")?.getBoundingClientRect().top ?? innerHeight;
      window.scrollBy(0, el.getBoundingClientRect().bottom - edge + 2);
    });
    // Not click(), which first scrolls the button clear of anything over it.
    if (how === "Send") await from.dispatchEvent("click");
    else await from.press("Enter");
    await expect(field).toBeFocused();
    const id = (await field.getAttribute("aria-describedby"))!.split(" ")[0];
    const message = await room(page.locator(`[id="${id}"]`));
    expect(message.above, "message under the header").toBeGreaterThanOrEqual(0);
    expect(message.below, "message under the bar or off screen").toBeGreaterThanOrEqual(0);
  });
}

// The answer to a send starts below the header, however tall it is.
// [text size, width, height, cookie bar open, status, React slow to draw, as on a busy phone]
for (const [px, width, height, bar, status, slow] of [
  [24, 360, 640, true, 500, false],
  [32, 390, 844, true, 500, false],
  [32, 390, 844, false, 500, false],
  [32, 430, 932, true, 500, false],
  [32, 390, 844, true, 200, false],
  [32, 390, 844, true, 500, true],
] as const) {
  const when = `bar ${bar ? "open" : "closed"}${slow ? ", drawn late" : ""}`;
  test(`${px}px text at ${width}x${height}, ${when}: the ${status} answer starts below the header`, async ({ page }) => {
    // React schedules its drawing by message: hold those back, so scrolling to the answer before it is drawn shows.
    if (slow)
      await page.addInitScript(() => {
        const post = MessagePort.prototype.postMessage;
        MessagePort.prototype.postMessage = function (this: MessagePort, message: unknown) {
          setTimeout(() => post.call(this, message), 100);
        } as typeof post;
      });
    await page.route(ENQUIRY_URL, (route) => route.fulfill({ status, contentType: "application/json", body: "{}" }));
    await openForm(page, px, width, height, bar);
    for (const [name, value] of Object.entries({ name: "Dr Tan", phone: "91234567", message: "Hi" }))
      await page.locator(`form [name="${name}"]`).fill(value);
    await page.getByLabel(/I agree to PDCA/).check();
    await page.getByRole("button", { name: "Send" }).click();
    const answer = page.locator("main [aria-live]");
    await expect(answer).toBeFocused();
    await expect(answer.locator("p").first()).toBeVisible();
    await expect.poll(async () => (await room(answer)).above).toBeGreaterThanOrEqual(0);
  });
}

// An answer that already shows in full leaves the page where it is.
for (const status of [500, 200]) {
  test(`16px text at 768x1024: a ${status} answer that is already in view does not move the page`, async ({ page }) => {
    await page.route(ENQUIRY_URL, (route) => route.fulfill({ status, contentType: "application/json", body: "{}" }));
    await openForm(page, 16, 768, 1024, false);
    for (const [name, value] of Object.entries({ name: "Dr Tan", phone: "91234567", message: "Hi" }))
      await page.locator(`form [name="${name}"]`).fill(value);
    await page.getByLabel(/I agree to PDCA/).check();
    const send = page.getByRole("button", { name: "Send" });
    // With Send low on screen, the answer has room above it.
    await send.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - innerHeight + 2));
    const before = await page.evaluate(() => scrollY);
    await send.dispatchEvent("click");
    const answer = page.locator("main [aria-live]");
    await expect(answer).toBeFocused();
    expect(await page.evaluate(() => scrollY), "the page stays put").toBe(before);
    const space = await room(answer);
    expect(Math.min(space.above, space.below), "the answer is in view").toBeGreaterThanOrEqual(0);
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
    // No room kept for the bar, which the menu is above; with it, bringing a link into view scrolled the page.
    await expect(page.locator("html")).toHaveCSS("scroll-padding-bottom", "0px");
    const links = page.locator("header nav a");
    await expect(links).toHaveCount(5);
    // No limit shorter than the test's: with many workers the browser can be starved of CPU for several seconds.
    for (const link of await links.all()) await link.click({ trial: true });
  });
}
