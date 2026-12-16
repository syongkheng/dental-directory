import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { images } from "~/content/images";
import { Hero } from "../Hero";

afterEach(cleanup);

describe("Hero image", () => {
  it("is eager and high priority, with its size and alt text", () => {
    render(<Hero title="Title" image={images.labOpen} />);
    const img = screen.getByRole("img", { name: images.labOpen.alt });
    expect(img).toHaveAttribute("width", String(images.labOpen.width));
    expect(img).toHaveAttribute("height", String(images.labOpen.height));
    expect(img).toHaveAttribute("fetchpriority", "high");
    expect(img).not.toHaveAttribute("loading");
    expect(img).toHaveAttribute("srcset", images.labOpen.srcSet);
  });
});
