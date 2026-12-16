import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { site } from "~/content/site";
import { SiteFooter } from "../SiteFooter";

const renderFooter = (path = "/") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <a href="#main">Skip to content</a>
      <SiteFooter />
    </MemoryRouter>,
  );

const backToTop = () => screen.getByRole("link", { name: "Back to top" });

describe("SiteFooter: Back to top", () => {
  const scrollTo = vi.fn();
  beforeEach(() => {
    vi.stubGlobal("scrollTo", scrollTo);
  });
  afterEach(() => {
    cleanup();
    scrollTo.mockReset();
    vi.unstubAllGlobals();
  });

  it("AC-1: has exactly one link, in the copyright strip, after every other footer link and button", () => {
    renderFooter("/no-such-page");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getAllByRole("link", { name: "Back to top" })).toHaveLength(1);
    expect(backToTop().parentElement).toHaveTextContent(site.legalName);
    const controls = footer.querySelectorAll("a[href], button");
    expect(controls[controls.length - 1]).toBe(backToTop());
    expect(footer.querySelector("[tabindex]")).toBeNull();
  });

  it("AC-2: scrolls the same page to the top without following the link", () => {
    renderFooter("/about");
    const notPrevented = fireEvent.click(backToTop());
    expect(notPrevented).toBe(false);
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0 });
  });

  it("AC-2: leaves modified clicks to the browser", () => {
    renderFooter();
    // Stop jsdom acting on the click after React has handled it.
    let preventedByFooter: boolean | undefined;
    const check = (e: Event) => {
      preventedByFooter = e.defaultPrevented;
      e.preventDefault();
    };
    window.addEventListener("click", check);
    fireEvent.click(backToTop(), { ctrlKey: true });
    window.removeEventListener("click", check);
    expect(preventedByFooter).toBe(false);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it("AC-3: is a native link in the tab order, right after Cookie settings", () => {
    renderFooter();
    const controls = [...screen.getByRole("contentinfo").querySelectorAll("a[href], button")];
    const cookie = screen.getByRole("button", { name: "Cookie settings" });
    expect(controls[controls.indexOf(cookie) + 1]).toBe(backToTop());
    expect(backToTop()).toHaveAttribute("href", "#top");
  });

  it("AC-4: moves focus to the start of the page, leaving body out of the tab order", () => {
    renderFooter();
    const focus = vi.spyOn(document.body, "focus");
    backToTop().focus();
    fireEvent.click(backToTop());
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
    expect(backToTop()).not.toHaveFocus();
    expect(document.body).not.toHaveAttribute("tabindex");
    focus.mockRestore();
  });

  it("sits at the end of the copyright strip", () => {
    renderFooter();
    const strip = backToTop().parentElement!;
    expect(strip).toHaveTextContent(`© ${new Date().getFullYear()} ${site.legalName}`);
    expect(strip.lastElementChild).toBe(backToTop());
  });
});

describe("SiteFooter: social links and opening hours", () => {
  afterEach(cleanup);

  it("links every published profile in a new tab with rel noopener noreferrer, and skips unset ones", () => {
    renderFooter();
    const footer = screen.getByRole("contentinfo");
    const published = site.social.filter((s) => s.url);
    expect(published.map((s) => s.label)).toEqual(["Instagram", "Facebook", "LinkedIn", "TikTok", "Telegram"]);
    for (const s of published) {
      const link = within(footer).getByRole("link", { name: new RegExp(`^${s.label}`) });
      expect(link).toHaveAttribute("href", s.url);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    expect(within(footer).queryByRole("link", { name: /^Google/ })).toBeNull();
  });

  it("shows the opening hours", () => {
    renderFooter();
    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveTextContent("Opening hours");
    // Day and hours are separate cells (no colon), paired by row.
    for (const [days, hours] of [
      ["Monday to Friday", "8:30 am to 5:30 pm"],
      ["Saturday", "8:30 am to 12:00 pm"],
      ["Sunday and public holidays", "Closed"],
    ]) {
      expect(screen.getByText(days).nextElementSibling).toHaveTextContent(hours);
    }
    expect(footer).not.toHaveTextContent("Monday to Friday:");
  });
});
