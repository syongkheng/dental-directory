import { describe, expect, it } from "vitest";
import { site } from "~/content/site";
import { localBusiness } from "../JsonLd";

describe("LocalBusiness JSON-LD", () => {
  const ld = localBusiness();
  const specs = ld.openingHoursSpecification;

  it("lists Monday to Friday and Saturday as schema.org OpeningHoursSpecification, and omits closed days", () => {
    expect(specs).toEqual([
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "08:30",
        closes: "17:30",
      },
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday"], opens: "08:30", closes: "12:00" },
    ]);
    expect(JSON.stringify(specs)).not.toContain("Sunday");
  });

  it("uses valid times and no leftover TBC value", () => {
    for (const s of specs) {
      expect(s.opens).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(s.closes).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
      expect(s.opens < s.closes).toBe(true);
    }
    expect(JSON.stringify(ld)).not.toContain("__tbc");
  });

  it("lists every published social profile in sameAs", () => {
    expect(ld.sameAs).toEqual(site.social.filter((s) => s.url).map((s) => s.url));
    expect(ld.sameAs).toHaveLength(5);
  });
});
