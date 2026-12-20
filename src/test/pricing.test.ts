import { describe, expect, it } from "vitest";
import { getEffectivePrice, getDiscountPercent, formatDA } from "@/utils/format";

describe("product pricing", () => {
  it("charges the sale price only when the product is on sale and the sale price is lower", () => {
    expect(getEffectivePrice({ price: 12900, salePrice: 10900, isOnSale: true })).toBe(10900);
    expect(getEffectivePrice({ price: 12900, salePrice: 10900, isOnSale: false })).toBe(12900);
    expect(getEffectivePrice({ price: 12900, salePrice: 13000, isOnSale: true })).toBe(12900);
    expect(getEffectivePrice({ price: 9800, salePrice: null, isOnSale: true })).toBe(9800);
  });

  it("shows the discount and formats amounts in DA", () => {
    expect(getDiscountPercent({ price: 12900, salePrice: 10900, isOnSale: true })).toBe(16);
    expect(formatDA(16700)).toBe("16 700 DA");
  });
});
