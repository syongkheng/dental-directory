import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { site } from "~/content/site";
import { SiteHeader } from "../SiteHeader";

afterEach(cleanup);

describe("header logo", () => {
  it("is a home link named by the company name, with the wordmark as a decorative image beside it", () => {
    render(
      <MemoryRouter>
        <SiteHeader />
      </MemoryRouter>,
    );
    const link = screen.getByRole("link", { name: site.name });
    expect(link).toHaveAttribute("href", "/");
    const img = link.querySelector("img")!;
    expect(img).toHaveAttribute("src", "/images/patrick-wordmark.webp");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("width", "141");
    expect(img).toHaveAttribute("height", "36");
    expect(img.getAttribute("srcset")).toContain("patrick-wordmark-560.webp 560w");
    expect(link).toHaveTextContent(site.name);
  });
});
