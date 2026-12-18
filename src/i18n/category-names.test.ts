import { describe, expect, it } from "vitest";

import { categoryAliases, localizeCategoryName, translateCategoryName } from "./category-names";

describe("category names", () => {
  it("translates built-in and common custom names to Arabic", () => {
    expect(localizeCategoryName("Groceries", "ar")).toBe("البقالة");
    expect(localizeCategoryName("pets", "ar")).toBe("الحيوانات الأليفة");
    expect(localizeCategoryName("Electricity and Water", "ar")).toBe("الكهرباء والماء");
  });

  it("prefers the Arabic name saved on the category", () => {
    expect(localizeCategoryName("Pets", "ar", "قطتي")).toBe("قطتي");
  });

  it("keeps unknown names as typed", () => {
    expect(localizeCategoryName("Lego Club", "ar")).toBe("Lego Club");
    expect(localizeCategoryName("Lego Club", "en")).toBe("Lego Club");
  });

  it("translates Arabic names back to English when known", () => {
    expect(localizeCategoryName("القهوة", "en")).toBe("Coffee");
    expect(localizeCategoryName("قهوتي", "en")).toBe("قهوتي");
    expect(translateCategoryName("الكهرباء والماء", "en")).toBe("Electricity & Water");
  });

  it("lists every spelling for import matching", () => {
    expect(categoryAliases("Coffee", "قهوة")).toEqual(["coffee", "قهوه", "القهوه"]);
  });
});
