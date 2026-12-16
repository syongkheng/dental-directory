import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { images, logo } from "../images";

describe("images", () => {
  const photos = Object.entries(images);

  it.each(photos)("%s has alt text, a size and real files in public/images", (_name, p) => {
    expect(p.alt.length).toBeGreaterThan(10);
    expect(p.width).toBeGreaterThan(0);
    expect(p.height).toBeGreaterThan(0);
    const files = [p.src, ...p.srcSet.split(",").map((s) => s.trim().split(" ")[0])];
    for (const f of files) expect(existsSync(resolve("public", f.slice(1))), f).toBe(true);
  });

  it("has the logo files", () => {
    const files = [logo.src, ...logo.srcSet.split(",").map((s) => s.trim().split(" ")[0])];
    for (const f of files) expect(existsSync(resolve("public", f.slice(1))), f).toBe(true);
  });
});
