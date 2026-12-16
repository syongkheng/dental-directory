import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("vercel.json cache headers", () => {
  const config = JSON.parse(readFileSync("vercel.json", "utf8")) as {
    headers: { source: string; headers: { key: string; value: string }[] }[];
  };
  const cache = (source: string) =>
    config.headers.find((h) => h.source === source)?.headers.find((h) => h.key === "Cache-Control")?.value;

  it("caches hashed assets for a year, immutable", () => {
    expect(cache("/assets/(.*)")).toBe("public, max-age=31536000, immutable");
  });

  it("caches images and the OG image for a day", () => {
    expect(cache("/images/(.*)")).toBe("public, max-age=86400");
    expect(cache("/og-default.png")).toBe("public, max-age=86400");
  });
});
