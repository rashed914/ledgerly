import { describe, expect, it } from "vitest";

import { toArabicName } from "./arabic-name";

describe("toArabicName", () => {
  it("uses the dictionary for common names", () => {
    expect(toArabicName("Alex Morgan")).toBe("أليكس مورغان");
    expect(toArabicName("Rashed Ahmed")).toBe("راشد أحمد");
    expect(toArabicName("MOHAMMED ali")).toBe("محمد علي");
  });

  it("spells unknown names phonetically", () => {
    expect(toArabicName("Brandon")).toBe("براندون");
    expect(toArabicName("Shelby")).toBe("شيلبي");
  });

  it("writes Al- family prefixes as ال", () => {
    expect(toArabicName("Fatima Al-Mansoori")).toMatch(/^فاطمة ال[\u0600-\u06FF]+$/);
    expect(toArabicName("Hassan Al Hashimi")).toBe("حسن الهاشيمي");
  });

  it("returns names already in Arabic unchanged", () => {
    expect(toArabicName("  راشد  ")).toBe("راشد");
  });

  it("only produces Arabic letters and spaces", () => {
    for (const name of ["Christopher Nolan", "Quinn Xavier", "Zoe Kim", "Matthew O'Neill"]) {
      expect(toArabicName(name)).toMatch(/^[\u0600-\u06FF ]+$/);
    }
  });
});
