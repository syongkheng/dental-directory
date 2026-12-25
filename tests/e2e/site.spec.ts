import { expect, test, type Locator, type Page } from "@playwright/test";
import { ANALYTICS_HOST, ENQUIRY_URL } from "../../playwright.config";

const ROUTES = ["/", "/services", "/dentists", "/patients", "/about", "/contact", "/privacy"];

async function dismissConsent(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("pdca.consent.v1", JSON.stringify({ analytics: "denied", ts: new Date().toISOString() }));
  });
}

test.describe("public routes", () => {
  test("every route returns 200 directly with a unique title, description, canonical and one h1", async ({ page, request }) => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();
    for (const path of ROUTES) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      const html = await res.text();
      // Pre-rendered: the real title and h1 are in the HTML before any JS runs.
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
      const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
      expect(title, path).not.toBe("");
      expect(html).toContain(`<link rel="canonical" href="https://pdcadental.com${path === "/" ? "/" : path}"/>`);
      titles.add(title);
      descriptions.add(desc);

      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(title);
    }
    expect(titles.size).toBe(ROUTES.length);
    expect(descriptions.size).toBe(ROUTES.length);
  });

  for (const width of [360, 1440]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }) => {
      await dismissConsent(page);
      await page.setViewportSize({ width, height: 900 });
      for (const path of ROUTES) {
        await page.goto(path);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        expect(sw, path).toBeLessThanOrEqual(width);
      }
    });
  }

  test("unknown path shows the Not found page", async ({ page }) => {
    await page.goto("/no-such-page");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    const main = page.locator("main");
    await expect(main.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    await expect(main.getByRole("link", { name: "Services" })).toHaveAttribute("href", "/services");
    await expect(main.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/contact");
  });

  test("sitemap and robots", async ({ request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const p of ROUTES) expect(sitemap).toContain(`<loc>https://pdcadental.com${p === "/" ? "/" : p}</loc>`);
    expect(sitemap).not.toContain("insights");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Sitemap: https://pdcadental.com/sitemap.xml");
    expect(robots).not.toContain("insights");
  });

  test("no price appears anywhere", async ({ request }) => {
    for (const path of ROUTES) {
      const html = await (await request.get(path)).text();
      expect(html, path).not.toMatch(/S?\$\s?\d/);
    }
  });
});

test.describe("header menu", () => {
  test("opens, closes with Esc and returns focus at 390px", async ({ page }) => {
    await dismissConsent(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const menu = page.getByRole("button", { name: "Menu" });
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await menu.click();
    const btn = page.locator("header button[aria-controls]");
    await expect(btn).toHaveAttribute("aria-expanded", "true");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Services" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await expect(btn).toBeFocused();
    await expect(nav.getByRole("link", { name: "Services" })).toBeHidden();
  });

  test("closes when focus leaves the header, so nothing is focused behind it or behind the cookie bar", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto("/");
    await expect(page.getByTestId("cookie-banner")).toBeVisible();
    await expect(page.locator("footer")).not.toHaveCSS("padding-bottom", "32px");
    const btn = page.locator("header button[aria-controls]");

    // Forward, out of the header into the page: the first stop is clear of the bar.
    await btn.click();
    await page.keyboard.press("Tab");
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            document.querySelector('[data-testid="cookie-banner"]')!.getBoundingClientRect().top -
            document.activeElement!.getBoundingClientRect().bottom,
        ),
      )
      .toBeGreaterThanOrEqual(0);

    // Back through the header the menu stays open; round to the cookie bar at the end of the page it is closed.
    await page.evaluate(() => window.scrollTo(0, 0));
    await btn.click();
    for (let i = 0; i < 7; i++) await page.keyboard.press("Shift+Tab");
    await expect(btn).toHaveAttribute("aria-expanded", "true");
    const decline = page.getByTestId("cookie-banner").getByRole("button", { name: "Decline" });
    for (let i = 0; i < 4 && !(await decline.evaluate((el) => el === document.activeElement)); i++)
      await page.keyboard.press("Shift+Tab");
    await expect(decline).toBeFocused();
    await expect(btn).toHaveAttribute("aria-expanded", "false");
  });

  test("marks the current page", async ({ page }) => {
    await dismissConsent(page);
    await page.goto("/about");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

test.describe("consent and analytics (qindom collect)", () => {
  async function watchCollect(page: Page) {
    const hits: string[] = [];
    await page.route(`${ANALYTICS_HOST}/**`, async (route) => {
      hits.push(route.request().postData() ?? "");
      await route.fulfill({ status: 200, contentType: "application/json", body: '{"code":200}' });
    });
    const thirdParty: string[] = [];
    page.on("request", (r) => {
      if (/googletagmanager|google-analytics/.test(r.url())) thirdParty.push(r.url());
    });
    return { hits, thirdParty };
  }

  test("nothing is sent before consent; Accept starts sending page views and link events", async ({ page }) => {
    const { hits, thirdParty } = await watchCollect(page);
    await page.goto("/services");
    await expect(page.getByTestId("cookie-banner")).toBeVisible();
    await page.waitForTimeout(400);
    expect(hits).toHaveLength(0);

    await page.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByTestId("cookie-banner")).toBeHidden();
    await expect.poll(() => hits.length).toBeGreaterThan(0);
    const first = JSON.parse(hits[0]);
    expect(first).toMatchObject({ v: 1, system: "dental-directory", event: "page_view", page: "/services" });
    expect(first.properties.visitorId).toBeTruthy();

    await page.context().route("https://wa.me/**", (r) => r.abort());
    await page.locator('a[data-loc="cta"][data-wa="general"]').click();
    await expect
      .poll(() => hits.map((h) => JSON.parse(h)).find((e) => e.event === "whatsapp_click"))
      .toMatchObject({ properties: { location: "cta", message_key: "general" } });
    expect(thirdParty).toHaveLength(0);
  });

  test("Decline never sends; Cookie settings reopens the banner", async ({ page }) => {
    const { hits } = await watchCollect(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Decline" }).click();
    await expect(page.getByTestId("cookie-banner")).toBeHidden();
    await page.goto("/about");
    await page.waitForTimeout(400);
    expect(hits).toHaveLength(0);

    await page.getByRole("contentinfo").getByRole("button", { name: "Cookie settings" }).click();
    await expect(page.getByTestId("cookie-banner")).toBeVisible();
    await expect(page.getByTestId("cookie-banner")).toBeFocused();
    await expect(page.getByTestId("cookie-current")).toHaveText("You currently don't allow visit counting.");
    await expect(page.getByRole("button", { name: "Decline" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("button", { name: "Accept" })).toBeVisible();

    // Choosing closes the banner and returns focus to the Cookie settings button.
    await page.getByRole("button", { name: "Accept" }).click();
    await expect(page.getByTestId("cookie-banner")).toBeHidden();
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "Cookie settings" })).toBeFocused();

    // The Privacy page's own Cookie settings button reopens it too.
    await page.goto("/privacy");
    await page.getByRole("main").getByRole("button", { name: "Cookie settings" }).click();
    await expect(page.getByTestId("cookie-current")).toHaveText("You currently allow visit counting.");
  });
});

test.describe("contact links", () => {
  test("WhatsApp, tel and mailto targets", async ({ page }) => {
    await dismissConsent(page);
    await page.goto("/contact");
    const wa = page.locator('a[data-loc="contact_card"][href^="https://wa.me/"]');
    await expect(wa).toHaveAttribute(
      "href",
      `https://wa.me/6568423371?text=${encodeURIComponent("Hi PDCA! I would like to find out more about your services.")}`,
    );
    await expect(page.locator('a[data-loc="contact_card"][href^="tel:"]')).toHaveAttribute("href", "tel:+6568423371");
    await expect(page.locator('a[data-loc="contact_card"][href^="mailto:"]')).toHaveAttribute(
      "href",
      "mailto:admin@pdcadental.com",
    );
    await expect(page.locator("#visit")).toBeVisible();

    const float = page.locator('a[data-loc="float"]');
    await expect(float).toHaveAttribute("data-wa", "general");
    await page.goto("/patients");
    await expect(float).toHaveAttribute("data-wa", "general");
    await page.goto("/dentists");
    await expect(float).toHaveAttribute("data-wa", "general");
  });

  test("map loads only after Show map", async ({ page }) => {
    await dismissConsent(page);
    const mapRequests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("google.com/maps")) mapRequests.push(r.url());
    });
    await page.route("https://www.google.com/maps**", (r) => r.fulfill({ status: 200, body: "map" }));
    await page.goto("/contact");
    await page.waitForTimeout(300);
    expect(mapRequests).toHaveLength(0);
    await page.getByRole("button", { name: "Show map" }).click();
    await expect(page.locator('iframe[title*="Map"]')).toBeAttached();
  });

  test("enquiry form validates, submits JSON and shows success", async ({ page }) => {
    await dismissConsent(page);
    let body: Record<string, unknown> | null = null;
    await page.route(ENQUIRY_URL, async (route) => {
      body = JSON.parse(route.request().postData() ?? "{}");
      await route.fulfill({ status: 200, contentType: "application/json", body: '{"code":200}' });
    });
    await page.goto("/contact");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Please check the highlighted fields.")).toBeVisible();
    expect(body).toBeNull();

    await page.getByRole("textbox", { name: "Name" }).fill("Dr Tan");
    await page.getByRole("textbox", { name: "Email" }).fill("tan@example.com");
    await page.getByRole("textbox", { name: "Message" }).fill("Hello");
    await page.getByLabel(/I agree to PDCA/).check();
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Thanks. We aim to reply the same working day.")).toBeVisible();
    expect(body).toMatchObject({ name: "Dr Tan", email: "tan@example.com", message: "Hello", consent: true, website: "" });
    expect(page.url()).not.toContain("tan@example.com");
  });

  test("a send with mistakes moves to the first field to fix, on screen with its message", async ({ page }) => {
    await dismissConsent(page);
    await page.setViewportSize({ width: 390, height: 700 });
    let sent = 0;
    await page.route(ENQUIRY_URL, (route) => {
      sent++;
      return route.fulfill({ status: 200, contentType: "application/json", body: '{"code":200}' });
    });
    await page.goto("/contact");
    const send = page.getByRole("button", { name: "Send" });
    // toBeVisible() also passes for something scrolled off screen, so check the viewport.
    const expectOnScreen = async (field: Locator) => {
      await expect(field).toBeFocused();
      await expect(field).toBeInViewport({ ratio: 1 });
      await expect(page.locator(`[id="${await field.getAttribute("aria-describedby")}"]`)).toBeInViewport({ ratio: 1 });
    };

    await send.click();
    await expectOnScreen(page.getByRole("textbox", { name: "Name" }));
    await page.getByRole("textbox", { name: "Name" }).fill("Dr Tan");
    await send.click();
    await expectOnScreen(page.getByRole("textbox", { name: "Phone" }));
    await page.getByRole("textbox", { name: "Email" }).fill("tan@example.com");
    await page.getByRole("textbox", { name: "Message" }).fill("Hello");
    await send.click();
    await expectOnScreen(page.getByLabel(/I agree to PDCA/));
    expect(sent).toBe(0);
  });
});

test.describe("cookie bar", () => {
  test("Tab and Shift+Tab never leave the focused element under the bar", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [width, height, path] of [
      [390, 800, "/"],
      [390, 800, "/contact"],
      [1280, 720, "/contact"],
    ] as const) {
      await page.setViewportSize({ width, height });
      for (const key of ["Tab", "Shift+Tab"]) {
        await page.goto(path);
        await expect(page.getByTestId("cookie-banner")).toBeVisible();
        // The page gets its room under the bar a frame or two after the bar appears.
        await expect(page.locator("footer")).not.toHaveCSS("padding-bottom", "32px");
        if (key === "Shift+Tab") await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight }));
        const covered = new Set<string>();
        // More presses than either page has stops.
        for (let i = 0; i < 70; i++) {
          await page.keyboard.press(key);
          const hidden = await page.evaluate(() => {
            const el = document.activeElement!;
            const bar = document.querySelector('[data-testid="cookie-banner"]')!;
            if (el === document.body || bar.contains(el)) return null;
            const under = el.getBoundingClientRect().bottom > bar.getBoundingClientRect().top + 0.5;
            return under ? `${el.tagName} ${el.textContent?.trim() || el.getAttribute("name")}` : null;
          });
          if (hidden) covered.add(hidden);
        }
        expect([...covered], `${key} on ${path} @${width}`).toEqual([]);
      }
    }
  });

  test("its height is kept for the page while it is open, and dropped after a choice", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/privacy");
    const banner = page.getByTestId("cookie-banner");
    const kept = () => page.evaluate(() => document.documentElement.style.getPropertyValue("--banner-h"));
    const height = async () => `${await banner.evaluate((b: HTMLElement) => b.offsetHeight)}px`;
    await expect.poll(kept).toBe(await height());

    // "Cookie settings" while the bar is already open draws it afresh; wait for the new one to be measured.
    await page.getByRole("contentinfo").getByRole("button", { name: "Cookie settings" }).click();
    await expect(banner).toBeFocused();
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
    expect(await kept()).toBe(await height());

    await banner.getByRole("button", { name: "Decline" }).click();
    await expect(banner).toBeHidden();
    await expect.poll(kept).toBe("");
  });
});

// Client feedback, Dec 2026 (see README.md, decision 10).
test.describe("client feedback", () => {
  const GENERAL = "Hi PDCA! I would like to find out more about your services.";
  const waText = (href: string | null) => new URL(href ?? "").searchParams.get("text");

  test.beforeEach(async ({ page }) => {
    await dismissConsent(page);
  });

  test("Home shows only the hero and static service cards", async ({ page }) => {
    await page.goto("/");
    const main = page.locator("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(
      "Dental restorations made with authentic high-quality materials",
    );
    await expect(main.getByRole("heading", { level: 2 })).toHaveText(["Our Services"]);

    await expect(main).not.toContainText(/Established|Trusted by/);
    await expect(main).not.toContainText(/founder|\bteam\b/i);

    const services = page.locator("#our-services");
    await expect(services.getByRole("heading", { level: 3 })).toHaveText([
      "Crowns and bridges",
      "Inlays, onlays and overlays",
      "Veneers",
      "Shade taking",
    ]);
    await expect(services.locator("a, button, svg")).toHaveCount(0);
    await expect(services).not.toContainText(/[→›»]/);
  });

  test("no turnaround time appears on any public route", async ({ page, request }) => {
    for (const path of ROUTES) {
      const html = await (await request.get(path)).text();
      expect(html, path).not.toMatch(/turn-?\s?around/i);
      await page.goto(path);
      const text = (await page.locator("body").textContent()) ?? "";
      expect(text, path).not.toMatch(/turn-?\s?around|\b(\d+|seven|ten)\s+(working |business |calendar )?(days?|weeks?)\b/i);
    }
  });

  test("footer shows the new tagline on every route", async ({ page }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      await expect(page.getByRole("contentinfo"), path).toContainText(
        "Dental laboratory in Singapore specialised in fixed restoration since 2004.",
      );
    }
  });

  test("workflows are only on Services, and reasons only on For Dentists", async ({ page }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      const main = page.locator("main");
      await expect(main.getByRole("heading", { name: "Conventional or digital, your choice" }), path).toHaveCount(
        path === "/services" ? 1 : 0,
      );
      await expect(main.getByRole("heading", { name: "Why dentists work with us" }), path).toHaveCount(
        path === "/dentists" ? 1 : 0,
      );
    }
    await page.goto("/services");
    const cards = page.locator("#workflows").getByRole("listitem");
    await expect(cards).toHaveCount(3);
    await expect(cards.nth(1)).toContainText("Digital files from your preferred intraoral scanner.");
    await expect(cards.nth(2)).toContainText(
      "Not sure which is better? You can take both and we can discuss which to use.",
    );
    await page.goto("/dentists");
    await expect(page.locator("#why-dentists").getByRole("heading", { level: 3 })).toHaveCount(3);
  });

  test("every in-page link on Services points to a section that exists", async ({ page }) => {
    await page.goto("/services");
    const hrefs = await page
      .getByRole("navigation", { name: "On this page" })
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    expect(hrefs).toContain("#workflows");
    for (const href of hrefs) await expect(page.locator(href), href).toHaveCount(1);
  });

  test("the floating button and every WhatsApp us button send the neutral message", async ({ page }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      const general = page.locator('a[data-loc="float"], a[data-loc="header"][data-wa]');
      await expect(general, path).toHaveCount(2);
      const labelled = page.locator("a[data-wa]").filter({ hasText: "WhatsApp us" });
      for (const link of [...(await general.all()), ...(await labelled.all())]) {
        expect(waText(await link.getAttribute("href")), path).toBe(GENERAL);
        await expect(link).toHaveAttribute("data-wa", "general");
      }
    }
    for (const path of ["/", "/dentists"]) {
      await page.goto(path);
      await expect(page.locator('a[data-loc="hero"][data-wa]'), path).toHaveAttribute("data-wa", "general");
    }
  });

  test("prices, pickup, visit and students buttons keep their own messages", async ({ page }) => {
    await page.goto("/dentists");
    const expected = {
      "Ask for prices": "Hi PDCA, I'd like your price list. My clinic is",
      "WhatsApp for a pickup": "Hi PDCA, I'd like to arrange a pickup for a case.",
      "WhatsApp to arrange a visit": "Hi PDCA, I'd like to arrange a visit to the lab.",
      "Arrange a student visit": "Hi PDCA, I'd like to arrange a lab visit for our students.",
    };
    for (const [name, message] of Object.entries(expected)) {
      const link = page.locator("main").getByRole("link", { name });
      expect(waText(await link.getAttribute("href")), name).toBe(message);
    }
  });

  test("audience pages name themselves above the h1", async ({ page }) => {
    for (const [path, label] of [
      ["/dentists", "For Dentists"],
      ["/patients", "For Patients"],
    ]) {
      await page.goto(path);
      const eyebrow = page.locator("main p").filter({ hasText: new RegExp(`^${label}$`) });
      await expect(eyebrow).toBeVisible();
      await expect(eyebrow.locator("xpath=following-sibling::*[1]")).toHaveJSProperty("tagName", "H1");
    }
  });

  test("only the current nav item is highlighted", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Main" });
    const background = (name: string) =>
      nav.getByRole("link", { name, exact: true }).evaluate((a) => getComputedStyle(a).backgroundColor);
    await page.goto("/");
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(0);
    for (const [path, label, other] of [
      ["/services", "Services", "About"],
      ["/dentists", "For Dentists", "About"],
      ["/patients", "For Patients", "About"],
      ["/about", "About", "Services"],
      ["/contact", "Contact", "Services"],
    ]) {
      await page.goto(path);
      await expect(nav.locator('[aria-current="page"]')).toHaveText([label]);
      expect(await background(label), path).not.toBe(await background(other));
    }
  });

  test("pickup is worded as an aim, not a promise", async ({ page }) => {
    await page.goto("/dentists");
    await expect(page.locator("#send-a-case")).toContainText(
      "We aim to collect the same day if it fits our courier's route, otherwise usually the next working day.",
    );
    await expect(page.locator("#faq")).toContainText(
      "We aim for a same-day pickup if it fits our courier's route, otherwise usually the next working day.",
    );
  });
});

test.describe("footer Back to top", () => {
  const backToTop = (page: Page) => page.getByRole("contentinfo").getByRole("link", { name: "Back to top" });
  const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

  // Opens the page with the banner dismissed and waits at the very bottom.
  async function openAtBottom(page: Page, path: string) {
    await dismissConsent(page);
    await page.goto(path);
    // The Cookie settings button only works once the app has hydrated.
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight - window.scrollY))
      .toBeLessThan(1);
    expect(await scrollY(page)).toBeGreaterThan(0);
  }

  test("AC-1: every public page has one link, last in the footer", async ({ page }) => {
    await dismissConsent(page);
    for (const path of [...ROUTES, "/no-such-page"]) {
      await page.goto(path);
      await expect(backToTop(page), path).toHaveCount(1);
      await expect(page.getByRole("contentinfo").locator("a[href], button").last(), path).toHaveAccessibleName("Back to top");
    }
  });

  test("AC-2: clicking scrolls to the top without a reload or path change", async ({ page }) => {
    await openAtBottom(page, "/about");
    const url = page.url();
    await page.evaluate(() => Object.assign(window, { sameDocument: true }));
    await backToTop(page).click();
    await expect.poll(() => scrollY(page)).toBe(0);
    expect(page.url()).toBe(url);
    expect(await page.evaluate(() => "sameDocument" in window)).toBe(true);
  });

  test("AC-3: Tab from Cookie settings focuses the link with a visible outline", async ({ page }) => {
    await openAtBottom(page, "/");
    await page.getByRole("contentinfo").getByRole("button", { name: "Cookie settings" }).focus();
    await page.keyboard.press("Tab");
    const link = backToTop(page);
    await expect(link).toBeFocused();
    const outline = await link.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth), color: s.outlineColor };
    });
    expect(outline.style).not.toBe("none");
    expect(outline.width).toBeGreaterThan(0);
    expect(outline.color).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("AC-4: Enter goes to the top and the next Tab focuses Skip to content", async ({ page }) => {
    await openAtBottom(page, "/services");
    await backToTop(page).focus();
    await page.keyboard.press("Enter");
    await expect.poll(() => scrollY(page)).toBe(0);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });

  for (const width of [360, 1440]) {
    test(`AC-5: the floating WhatsApp button steps aside at the footer, so it cannot cover the link at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [...ROUTES, "/no-such-page"]) {
        await openAtBottom(page, path);
        await expect(page.getByTestId("cookie-banner")).toBeHidden();
        await expect(page.locator('a[data-loc="float"]'), path).toHaveCSS("opacity", "0");
        await backToTop(page).click({ trial: true });
      }
    });
  }

  const ALL_PAGES = [...ROUTES, "/no-such-page"];
  const shot = (name: string) => `test-results/DEN-1/${name}.png`;
  const cookieSettings = (page: Page) => page.getByRole("contentinfo").getByRole("button", { name: "Cookie settings" });

  test("AC-1: the one link sits in the copyright strip, last in the footer's real tab order", async ({ page }) => {
    for (const path of ALL_PAGES) {
      await openAtBottom(page, path);
      await expect(page.getByRole("link", { name: "Back to top", exact: true }), path).toHaveCount(1);
      await expect(backToTop(page), path).toBeVisible();
      await expect(backToTop(page).locator(".."), path).toContainText(`© ${new Date().getFullYear()}`);
      // Tab through the footer from its first control until focus leaves it.
      await page.getByRole("contentinfo").locator("a[href], button").first().focus();
      const visited: string[] = [];
      for (let i = 0; i < 60; i++) {
        const name = await page.evaluate(() => {
          const el = document.activeElement;
          return el?.closest("footer") ? (el.textContent ?? "").trim() : null;
        });
        if (name === null) break;
        visited.push(name);
        await page.keyboard.press("Tab");
      }
      expect(visited.at(-1), path).toBe("Back to top");
      expect(visited.filter((n) => n === "Back to top"), path).toHaveLength(1);
    }
    await page.screenshot({ path: shot("AC-1-not-found-footer") });
  });

  test("AC-2: a real click on every public page ends at position 0 in the same document", async ({ page }) => {
    for (const path of ALL_PAGES) {
      await openAtBottom(page, path);
      const url = page.url();
      await page.evaluate(() => Object.assign(window, { sameDocument: true }));
      await backToTop(page).click();
      await expect.poll(() => scrollY(page), { message: path }).toBe(0);
      expect(page.url(), path).toBe(url);
      expect(await page.evaluate(() => "sameDocument" in window), path).toBe(true);
    }
    await page.screenshot({ path: shot("AC-2-after-click-at-top") });
  });

  for (const width of [360, 1440]) {
    test(`AC-3: Tab from Cookie settings draws a solid 3px outline at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openAtBottom(page, "/contact");
      await cookieSettings(page).focus();
      await page.keyboard.press("Tab");
      await expect(backToTop(page)).toBeFocused();
      await expect(backToTop(page)).toBeInViewport();
      await expect(backToTop(page)).toHaveCSS("outline-style", "solid");
      await expect(backToTop(page)).toHaveCSS("outline-width", "3px");
      await page.screenshot({ path: shot(`AC-3-focus-outline-${width}`) });
    });
  }

  test("AC-4: keyboard only on every public page: Enter, reach the top, Tab to Skip to content", async ({ page }) => {
    for (const path of ALL_PAGES) {
      await openAtBottom(page, path);
      await cookieSettings(page).focus();
      await page.keyboard.press("Tab");
      await expect(backToTop(page), path).toBeFocused();
      await page.keyboard.press("Enter");
      await expect.poll(() => scrollY(page), { message: path }).toBe(0);
      await page.keyboard.press("Tab");
      await expect(page.getByRole("link", { name: "Skip to content" }), path).toBeFocused();
      expect(await scrollY(page), path).toBe(0);
    }
    await page.screenshot({ path: shot("AC-4-skip-link-focused") });
  });

  for (const width of [360, 1440]) {
    test(`AC-5: after declining the banner by hand, the link is clear of WhatsApp at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/");
      await page.getByRole("button", { name: "Decline" }).click();
      await expect(page.getByTestId("cookie-banner")).toBeHidden();
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight - window.scrollY))
        .toBeLessThan(1);
      const float = page.locator('a[data-loc="float"]');
      await expect(backToTop(page)).toBeInViewport();
      // At the footer the floating button has stepped aside.
      await expect(float).toHaveCSS("opacity", "0");
      await page.screenshot({ path: shot(`AC-5-no-overlap-${width}`) });
      // Nothing covers the link: it can actually be clicked.
      await backToTop(page).click({ trial: true });
    });
  }
});

test.describe("brand kit", () => {
  test("header logo is the wordmark beside the company name, one home link on every route", async ({ page }) => {
    for (const path of ROUTES) {
      await page.goto(path);
      const logo = page.locator("header").getByRole("link", { name: "Patrick Dental Ceramic Arts" });
      await expect(logo, path).toHaveAttribute("href", "/");
      const img = logo.locator("img");
      await expect(img, path).toHaveAttribute("alt", "");
      await expect(img, path).toHaveAttribute("width", "142");
      await expect(img, path).toHaveAttribute("height", "36");
      expect((await logo.boundingBox())!.height, path).toBeGreaterThanOrEqual(44);
    }
  });

  test("footer shows the published social links (new tab, noopener noreferrer) and the opening hours", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    for (const name of ["Instagram", "Facebook", "LinkedIn", "TikTok", "Telegram"]) {
      const link = footer.getByRole("link", { name: new RegExp(`^${name}`) });
      await expect(link, name).toHaveAttribute("target", "_blank");
      await expect(link, name).toHaveAttribute("rel", "noopener noreferrer");
    }
    await expect(footer.getByRole("link", { name: /^Google/ })).toHaveCount(0);
    for (const t of ["Monday to Friday", "8:30 am to 5:30 pm", "Saturday", "8:30 am to 12:00 pm", "Sunday and public holidays", "Closed"]) {
      await expect(footer.getByText(t, { exact: true })).toBeVisible();
    }
    await expect(footer).not.toContainText("Monday to Friday:");
    await page.goto("/contact");
    await expect(page.locator("main").getByText("Monday to Friday", { exact: true })).toBeVisible();
    await expect(page.locator("main").getByText("8:30 am to 5:30 pm", { exact: true })).toBeVisible();
  });

  test("JSON-LD has a valid openingHoursSpecification without Sunday", async ({ request }) => {
    const html = await (await request.get("/")).text();
    const raw = html.match(/<script type="application\/ld\+json">([^<]*)<\/script>/)?.[1] ?? "";
    const ld = JSON.parse(raw);
    expect(ld["@type"]).toBe("LocalBusiness");
    expect(ld.openingHoursSpecification).toHaveLength(2);
    expect(JSON.stringify(ld.openingHoursSpecification)).not.toContain("Sunday");
    expect(ld.openingHours).toBeUndefined();
    expect(ld.sameAs).toHaveLength(5);
  });

  test("content images have width and height; only the hero is eager", async ({ page }) => {
    for (const path of ["/", "/about", "/patients", "/services", "/contact"]) {
      await page.goto(path);
      const imgs = page.locator("main img");
      const count = await imgs.count();
      expect(count, path).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        const img = imgs.nth(i);
        await expect(img, path).toHaveAttribute("width", /^\d+$/);
        await expect(img, path).toHaveAttribute("height", /^\d+$/);
        expect((await img.getAttribute("alt")) ?? "", path).not.toBe("");
        const inHero = (await img.locator("xpath=ancestor::*[contains(@class,'hero')]").count()) > 0;
        if (inHero) await expect(img, path).toHaveAttribute("fetchpriority", "high");
        else await expect(img, path).toHaveAttribute("loading", "lazy");
      }
    }
  });

  test("og-default.png is 1200 by 630", async ({ request }) => {
    const buf = await (await request.get("/og-default.png")).body();
    expect(buf.readUInt32BE(16)).toBe(1200);
    expect(buf.readUInt32BE(20)).toBe(630);
  });
});

test.describe("UX iteration 1", () => {
  test("floating WhatsApp hides while the hero button is on screen, shows mid-page, and stays keyboard reachable", async ({ page }) => {
    await dismissConsent(page);
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.goto("/");
    const float = page.locator('a[data-loc="float"]');
    await expect(float).toHaveCSS("opacity", "0");
    // Mid-page: past the hero button and still above the footer (a short viewport makes that window exist).
    await page.setViewportSize({ width: 1280, height: 500 });
    await page.evaluate(() => {
      const hero = document.querySelector<HTMLElement>('main a[data-loc="hero"][data-wa]')!;
      window.scrollTo({ top: hero.getBoundingClientRect().bottom + window.scrollY + 8, behavior: "instant" });
    });
    await expect(float).toHaveCSS("opacity", "1");
    await page.setViewportSize({ width: 1280, height: 700 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(float).toHaveCSS("opacity", "0");
    await float.focus();
    await expect(float).toHaveCSS("opacity", "1");
    await expect(float).toHaveAttribute("rel", "noopener noreferrer");
  });

  test("cookie banner is slim on a phone, keeps equal buttons, and pads the footer while open", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await page.goto("/");
    const banner = page.getByTestId("cookie-banner");
    await expect(banner).toBeVisible();
    expect((await banner.boundingBox())!.height).toBeLessThan(150);
    const accept = (await page.getByRole("button", { name: "Accept" }).boundingBox())!;
    const decline = (await page.getByRole("button", { name: "Decline" }).boundingBox())!;
    expect(Math.abs(accept.width - decline.width)).toBeLessThan(2);
    // The hero WhatsApp button is clear of the banner on first paint.
    const cta = (await page.locator('main a[data-loc="hero"][data-wa]').boundingBox())!;
    expect(cta.y + cta.height).toBeLessThan((await banner.boundingBox())!.y);
    await expect(page.locator("footer")).toHaveCSS("padding-bottom", /^(?!32px$)\d+(\.\d+)?px$/);
    await page.getByRole("button", { name: "Decline" }).click();
    await expect(page.locator("footer")).toHaveCSS("padding-bottom", "32px");
  });

  test("/dentists hero has a lab photo, a Call link, the hours, and only one filled WhatsApp button above the FAQ", async ({ page }) => {
    await dismissConsent(page);
    await page.goto("/dentists");
    const hero = page.locator("main").first();
    await expect(hero.locator("img").first()).toHaveAttribute("fetchpriority", "high");
    const call = hero.getByRole("link", { name: "Call 6842 3371" });
    await expect(call).toHaveAttribute("href", "tel:+6568423371");
    await expect(call).toHaveAttribute("data-loc", "hero");
    // The hero shows exactly two buttons (WhatsApp, Call), side by side on one row at 1440 and 390.
    // Side by side on one row at 1440; stacked full width (never wrapped labels) on a 390 phone.
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      const buttons = hero.locator('a[data-loc="hero"]');
      await expect(buttons).toHaveCount(2);
      const [a, b] = await Promise.all([buttons.nth(0).boundingBox(), buttons.nth(1).boundingBox()]);
      if (width === 1440) expect(Math.abs(a!.y - b!.y), `${width}px`).toBeLessThan(2);
      else expect(b!.y, `${width}px`).toBeGreaterThan(a!.y + a!.height - 1);
      expect(a!.height).toBe(b!.height);
    }
    await expect(hero.getByText("Monday to Friday")).toBeVisible();
    await expect(hero.getByText("8:30 am to 5:30 pm")).toBeVisible();
    await expect(hero.getByText("8:30 am to 12:00 pm")).toBeVisible();
    // Each time range stays on one line (no "12:00 / pm" split).
    for (const t of ["8:30 am to 5:30 pm", "8:30 am to 12:00 pm"]) {
      const box = (await hero.getByText(t).boundingBox())!;
      expect(box.height, t).toBeLessThan(30);
    }
    const wa = hero.locator("a[data-wa]");
    const backgrounds = await wa.evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor));
    expect(backgrounds.filter((b) => b !== "rgba(0, 0, 0, 0)")).toHaveLength(1);
  });

  test("/contact has Send a case and Visit us blocks, WhatsApp first, with a click-to-load map", async ({ page }) => {
    await dismissConsent(page);
    await page.goto("/contact");
    const main = page.locator("main");
    const h2s = await main.locator("h2").allTextContents();
    expect(h2s.slice(0, 2)).toEqual(["Send a case", "Visit us"]);
    await expect(main.locator("section").first().locator("a").first()).toHaveAttribute("data-wa", "general");
    await expect(main.getByRole("link", { name: "Google Maps" })).toBeVisible();
    await expect(main.locator("iframe")).toHaveCount(0);
  });
});

test.describe("UX iteration 2", () => {
  test("/patients hero has a photo and 'Find our lab' is the filled button; a closing block follows the FAQ", async ({ page }) => {
    await dismissConsent(page);
    await page.goto("/patients");
    const main = page.locator("main");
    await expect(main.locator("img").first()).toHaveAttribute("fetchpriority", "high");
    const find = main.getByRole("link", { name: "Find our lab" });
    const how = main.getByRole("link", { name: "How it works" });
    expect(await find.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
    expect(await how.evaluate((e) => getComputedStyle(e).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
    const closing = main.locator("#visit-us");
    await expect(closing.locator("a[data-wa='general']")).toHaveCount(1);
    await expect(closing.getByRole("link", { name: "Visit us" })).toHaveAttribute("href", "/contact");
    const order = await main.locator("section").evaluateAll((els) => els.map((e) => e.id));
    expect(order.indexOf("visit-us")).toBeGreaterThan(order.indexOf("faq"));
  });

  test("no photo is shared between /patients and /services", async ({ page }) => {
    const srcs = async (path: string) => {
      await page.goto(path);
      return page.locator("main img").evaluateAll((els) => els.map((e) => (e as HTMLImageElement).getAttribute("src")));
    };
    const a = await srcs("/patients");
    const b = await srcs("/services");
    expect(a.length).toBeGreaterThan(0);
    expect(b.length).toBeGreaterThan(0);
    expect(a.filter((s) => b.includes(s))).toEqual([]);
  });

  test("/about values are a compact list; 404 offers audience links and a WhatsApp and call line", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("#values li")).toHaveText(["Teamwork", "Commitment", "Professionalism", "Growing our technicians"]);
    await page.goto("/no-such-page");
    const main = page.locator("main");
    for (const name of ["For Dentists", "For Patients"]) await expect(main.getByRole("link", { name })).toBeVisible();
    await expect(main.locator("a[data-wa='general']")).toHaveCount(1);
    await expect(main.getByRole("link", { name: "Call 6842 3371" })).toHaveAttribute("href", "tel:+6568423371");
  });

  test("mobile footer is compact with 44px targets, and nothing overflows sideways at 320px", async ({ page }) => {
    await dismissConsent(page);
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto("/");
    const footer = page.getByRole("contentinfo");
    expect((await footer.boundingBox())!.height).toBeLessThan(1500);
    const heights = await footer
      .locator("a[href], button")
      .evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
    await page.setViewportSize({ width: 320, height: 700 });
    for (const path of [...ROUTES, "/no-such-page"]) {
      await page.goto(path);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw, path).toBeLessThanOrEqual(cw);
    }
    await page.setViewportSize({ width: 195, height: 700 });
    for (const path of ["/", "/about", "/privacy"]) {
      await page.goto(path);
      const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(sw, `195px ${path}`).toBeLessThanOrEqual(cw);
    }
  });

  test("/services sections without a photo put heading and text side by side on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/services");
    const h = (await page.locator("#veneers h2").boundingBox())!;
    const t = (await page.locator("#veneers p").first().boundingBox())!;
    expect(t.x).toBeGreaterThan(h.x + h.width - 1);
  });
});

test.describe("UX iteration 3", () => {
  test("desktop cookie banner is a slim one-line bar with equal buttons", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const banner = page.getByTestId("cookie-banner");
    await expect(banner).toBeVisible();
    const box = (await banner.boundingBox())!;
    expect(box.height).toBeLessThan(80);
    const accept = (await page.getByRole("button", { name: "Accept" }).boundingBox())!;
    const decline = (await page.getByRole("button", { name: "Decline" }).boundingBox())!;
    expect(Math.abs(accept.width - decline.width)).toBeLessThan(2);
  });

  test("Home h1 keeps 'high-quality' on one line and its text is unchanged", async ({ page }) => {
    await dismissConsent(page);
    for (const width of [390, 1000, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const h1 = page.locator("h1");
      await expect(h1).toHaveText("Dental restorations made with authentic high-quality materials");
      const span = h1.locator("span");
      const lines = await span.evaluate((e) => e.getClientRects().length);
      expect(lines, `${width}px`).toBe(1);
    }
  });

  test("header does not wrap from 390 to 1440px, and the wordmark is 44px tall from 1101px, the name shows from 1360px with clear space before the nav", async ({ page }) => {
    await dismissConsent(page);
    for (const width of [390, 820, 834, 865, 1000, 1100, 1101, 1180, 1280, 1360, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const header = (await page.locator("header").boundingBox())!;
      expect(header.height, `${width}px`).toBeLessThanOrEqual(73);
      const img = (await page.locator("header img").boundingBox())!;
      expect(Math.round(img.height), `${width}px`).toBe(width >= 1101 ? 44 : 36);
      const navFirst = await page.locator("header nav a").first().boundingBox();
      if (navFirst) {
        const link = (await page.locator("header a").first().boundingBox())!;
        expect(navFirst.x - (link.x + link.width), `${width}px gap to the nav`).toBeGreaterThanOrEqual(24);
      }
    }
  });

  test("hero image is about half the width, fills the text column height, eager", async ({ page }) => {
    await dismissConsent(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const img = page.locator("main img").first();
    await expect(img).toHaveAttribute("fetchpriority", "high");
    const box = (await img.boundingBox())!;
    expect(box.width / box.height).toBeGreaterThan(1.1);
    expect(box.width / box.height).toBeLessThan(1.8);
    expect(box.width / 1440).toBeGreaterThan(0.36);
    // Top and bottom line up with the text block (within a line of text).
    const text = (await page.locator("main h1").evaluate((h) => {
      const r = h.parentElement!.getBoundingClientRect();
      return { top: r.top, bottom: r.bottom };
    }));
    expect(Math.abs(box.y - text.top)).toBeLessThan(40);
    expect(Math.abs(box.y + box.height - text.bottom)).toBeLessThan(40);
  });

  test("footer headings are not top-level outline entries: one hidden h2, then h3 labels", async ({ page }) => {
    await page.goto("/contact");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("heading", { level: 2 })).toHaveText(["Site footer"]);
    await expect(footer.getByRole("heading", { level: 3 })).toHaveText(["Pages", "Contact", "Follow", "Legal"]);
    await expect(page.getByRole("heading", { name: "Contact", exact: true, level: 2 })).toHaveCount(0);
  });

  test("hero photos differ on adjacent pages", async ({ page }) => {
    const hero = async (path: string) => {
      await page.goto(path);
      return page.locator("main img").first().getAttribute("src");
    };
    const order = ["/", "/services", "/dentists", "/patients", "/about", "/contact"];
    const srcs: (string | null)[] = [];
    for (const p of order) srcs.push(await hero(p));
    for (let i = 1; i < order.length; i++) expect(srcs[i], `${order[i - 1]} vs ${order[i]}`).not.toBe(srcs[i - 1]);
  });
});

test("Home hero buttons are above the cookie bar on first paint at common sizes", async ({ page }) => {
  for (const [width, height] of [
    [390, 800],
    [820, 1180],
    [1000, 800],
    [1280, 720],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const banner = (await page.getByTestId("cookie-banner").boundingBox())!;
    for (const link of await page.locator('main a[data-loc="hero"]').all()) {
      const box = (await link.boundingBox())!;
      expect(box.y + box.height, `${width}x${height}`).toBeLessThanOrEqual(banner.y);
    }
  }
});

test.describe("layout polish", () => {
  test("footer hours never split a time range across lines, at 1440 and 390", async ({ page }) => {
    await dismissConsent(page);
    for (const width of [1440, 1000, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");
      const footer = page.getByRole("contentinfo");
      for (const t of ["8:30 am to 5:30 pm", "8:30 am to 12:00 pm"]) {
        const box = (await footer.getByText(t).boundingBox())!;
        expect(box.height, `${width}px ${t}`).toBeLessThan(30);
      }
    }
  });

  test("About lab photos fill the row instead of leaving an empty third", async ({ page }) => {
    await dismissConsent(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/about");
    const imgs = page.locator("main ul[data-cols] img");
    const count = await imgs.count();
    expect(count).toBeGreaterThan(0);
    const container = (await page.locator("main ul[data-cols]").boundingBox())!;
    const last = (await imgs.nth(count - 1).boundingBox())!;
    expect(container.x + container.width - (last.x + last.width)).toBeLessThan(4);
  });
});
