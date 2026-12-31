import { describe, expect, it } from "vitest";
import { normalizeShopCategoryParam } from "@/lib/shop-search";

describe("shop category search parameter", () => {
  it("preserves numeric category IDs parsed from direct URLs", () => {
    expect(normalizeShopCategoryParam(1)).toBe("1");
    expect(normalizeShopCategoryParam(6)).toBe("6");
  });

  it("preserves string category IDs and slugs from shared links", () => {
    expect(normalizeShopCategoryParam("1")).toBe("1");
    expect(normalizeShopCategoryParam("women")).toBe("women");
    expect(normalizeShopCategoryParam(" 6 ")).toBe("6");
  });

  it("ignores empty or invalid category values", () => {
    expect(normalizeShopCategoryParam("  ")).toBeUndefined();
    expect(normalizeShopCategoryParam(Number.NaN)).toBeUndefined();
    expect(normalizeShopCategoryParam(null)).toBeUndefined();
  });
});
