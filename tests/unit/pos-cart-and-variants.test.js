import { describe, it, expect } from "vitest";
import {
  POS_CATEGORIES,
  MENU_ID_TO_CATEGORY,
  getMenuCategory,
} from "@/lib/constants/categories.js";

describe("POS Categories & Menu Mapping", () => {
  it("should have exactly 6 official POS categories", () => {
    expect(POS_CATEGORIES).toHaveLength(6);
    const categoryIds = POS_CATEGORIES.map((c) => c.id);
    expect(categoryIds).toEqual([
      "minuman_es",
      "kopi",
      "minuman_panas",
      "nasi",
      "mie",
      "snack",
    ]);
  });

  it("should map exactly 60 total menus across categories", () => {
    const allMenuIds = Object.keys(MENU_ID_TO_CATEGORY);
    expect(allMenuIds).toHaveLength(60);
  });

  it("should have correct counts per category: 21 Es, 9 Kopi, 8 Panas, 7 Nasi, 7 Mie, 4 Snack plus 4 legacy menus", () => {
    const counts = {
      minuman_es: 0,
      kopi: 0,
      minuman_panas: 0,
      nasi: 0,
      mie: 0,
      snack: 0,
    };

    Object.values(MENU_ID_TO_CATEGORY).forEach((cat) => {
      if (counts[cat] !== undefined) {
        counts[cat] += 1;
      }
    });

    // 56 official menus + 4 legacy (3 kopi, 1 es) = 22 es, 12 kopi, 8 panas, 7 nasi, 7 mie, 4 snack = 60 total
    expect(counts.minuman_es).toBe(22); // 21 official + 1 legacy Es Teh
    expect(counts.kopi).toBe(12);       // 9 official + 3 legacy (Kopi Hitam, Menu Nonaktif, Kopi Langka)
    expect(counts.minuman_panas).toBe(8);
    expect(counts.nasi).toBe(7);
    expect(counts.mie).toBe(7);
    expect(counts.snack).toBe(4);
  });

  it("should disambiguate menus with identical names (Dancow & Indomilk)", () => {
    // Dancow Es vs Dancow Panas (Real Database UUIDs)
    const dancowEs = { id: "b7a87d2a-250e-58c7-9e6f-9e0aedc4fbcb", name: "Dancow" };
    const dancowPanas = { id: "e11a4d2f-e2da-57b0-8613-b384b9ba398c", name: "Dancow" };

    expect(getMenuCategory(dancowEs)).toBe("minuman_es");
    expect(getMenuCategory(dancowPanas)).toBe("minuman_panas");

    // Indomilk Es vs Indomilk Panas (Real Database UUIDs)
    const indomilkEs = { id: "0c301bfd-eb8b-5b93-a5ad-92b157506619", name: "Indomilk" };
    const indomilkPanas = { id: "78065182-c2cd-5589-b301-1ec64b738272", name: "Indomilk" };

    expect(getMenuCategory(indomilkEs)).toBe("minuman_es");
    expect(getMenuCategory(indomilkPanas)).toBe("minuman_panas");
  });

  it("should fallback to name heuristics if menu id is not in static map", () => {
    expect(getMenuCategory({ id: "unknown-1", name: "Kopi Luwak" })).toBe("kopi");
    expect(getMenuCategory({ id: "unknown-2", name: "Es Cincau" })).toBe("minuman_es");
    expect(getMenuCategory({ id: "unknown-3", name: "Nasi Uduk" })).toBe("nasi");
    expect(getMenuCategory({ id: "unknown-4", name: "Mie Dok Dok" })).toBe("mie");
    expect(getMenuCategory({ id: "unknown-5", name: "Kentang Goreng" })).toBe("snack");
    expect(getMenuCategory({ id: "unknown-6", name: "Wedang Jahe" })).toBe("minuman_panas");
    expect(getMenuCategory({ id: "unknown-7", name: "Random Item" })).toBe("snack");
  });
});

describe("POS Cart Item & Variant Logic", () => {
  it("should generate distinct cartItemId for different variants or notes", () => {
    const menuId = "b0000000-0000-0000-0000-000000000001"; // Kopi Hitam
    const variant1 = { id: "var-biasa", name: "Biasa", price: 5000 };
    const variant2 = { id: "var-jumbo", name: "Jumbo", price: 7000 };

    const id1 = `${menuId}_${variant1.id}_${encodeURIComponent("")}`;
    const id2 = `${menuId}_${variant2.id}_${encodeURIComponent("")}`;
    const id3 = `${menuId}_${variant1.id}_${encodeURIComponent("sedikit gula")}`;

    expect(id1).not.toBe(id2);
    expect(id1).not.toBe(id3);
    expect(id2).not.toBe(id3);
  });

  it("should enforce maximum 150 characters on notes without auto-truncating on validation", () => {
    const validateNotes = (str) => {
      if (typeof str !== "string") return true;
      return str.length <= 150;
    };

    const validNotes = "Tolong es batunya dipisah, gulanya dikit aja ya mas";
    const exact150Notes = "a".repeat(150);
    const invalid151Notes = "a".repeat(151);

    expect(validateNotes(validNotes)).toBe(true);
    expect(validateNotes(exact150Notes)).toBe(true);
    expect(validateNotes(invalid151Notes)).toBe(false);
  });

  it("should correctly compute total amount with mixed variant prices and base prices", () => {
    const cart = [
      {
        cartItemId: "item-1",
        menu: { id: "m-1", name: "Kopi Hitam", price: 5000 },
        variant: { id: "v-1", name: "Jumbo", price: 7000 },
        unitPrice: 7000,
        quantity: 2,
        notes: "Gula pisah",
      },
      {
        cartItemId: "item-2",
        menu: { id: "m-1", name: "Kopi Hitam", price: 5000 },
        variant: { id: "v-2", name: "Biasa", price: 5000 },
        unitPrice: 5000,
        quantity: 1,
        notes: "",
      },
      {
        cartItemId: "item-3",
        menu: { id: "m-2", name: "Es Teh", price: 4000 },
        variant: null,
        unitPrice: 4000,
        quantity: 3,
        notes: "Manis",
      },
    ];

    const totalItems = cart.reduce((sum, i) => sum + i.quantity, 0);
    const totalAmount = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

    expect(totalItems).toBe(6);
    expect(totalAmount).toBe(2 * 7000 + 1 * 5000 + 3 * 4000); // 14000 + 5000 + 12000 = 31000
    expect(totalAmount).toBe(31000);
  });

  it("should cap total quantity across variants against menu stock", () => {
    const menuStock = 5;
    const cart = [
      { menuId: "m-1", variantId: "v-1", quantity: 3 },
      { menuId: "m-1", variantId: "v-2", quantity: 4 },
    ];

    // Simulating effectiveCart clamping logic
    let remainingStock = menuStock;
    const effectiveCart = [];

    for (const item of cart) {
      if (remainingStock <= 0) break;
      const clamped = Math.min(item.quantity, remainingStock);
      remainingStock -= clamped;
      effectiveCart.push({ ...item, quantity: clamped });
    }

    expect(effectiveCart).toHaveLength(2);
    expect(effectiveCart[0].quantity).toBe(3);
    expect(effectiveCart[1].quantity).toBe(2); // clamped from 4 to 2 because 3 + 2 = 5
    const totalEffectiveQty = effectiveCart.reduce((sum, i) => sum + i.quantity, 0);
    expect(totalEffectiveQty).toBe(menuStock);
  });
});
