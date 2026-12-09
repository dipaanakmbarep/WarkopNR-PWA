import { describe, it, expect } from "vitest";
import { getMenuCategory, POS_CATEGORIES } from "@/lib/constants/categories.js";

describe("Admin Menu Management - Unit & Domain Tests", () => {
  describe("Category Mapping (No DB Column Architecture)", () => {
    it("should provide exactly 6 official POS categories", () => {
      expect(POS_CATEGORIES).toHaveLength(6);
      const catIds = POS_CATEGORIES.map((c) => c.id);
      expect(catIds).toEqual([
        "minuman_es",
        "kopi",
        "minuman_panas",
        "nasi",
        "mie",
        "snack",
      ]);
    });

    it("should resolve deterministic category by menu UUID", () => {
      // Dancow Es
      expect(getMenuCategory({ id: "b7a87d2a-250e-58c7-9e6f-9e0aedc4fbcb", name: "Dancow" })).toBe("minuman_es");
      // Dancow Panas
      expect(getMenuCategory({ id: "e11a4d2f-e2da-57b0-8613-b384b9ba398c", name: "Dancow" })).toBe("minuman_panas");
      // Robusta NR
      expect(getMenuCategory({ id: "e93cb040-03d8-51af-977d-fa741c621623", name: "Robusta NR" })).toBe("kopi");
      // Nasi Telor
      expect(getMenuCategory({ id: "67f5bb20-bbe9-50b0-b74b-f5e5bdd6500d", name: "Nasi Telor" })).toBe("nasi");
      // Mie Nyemek
      expect(getMenuCategory({ id: "77cf6a2a-51b0-5558-a6d1-fc0bc2f5b78f", name: "Mie Nyemek" })).toBe("mie");
      // Kentang Goreng
      expect(getMenuCategory({ id: "291b9fc2-0955-5675-8923-c20d497e3256", name: "Kentang Goreng" })).toBe("snack");
    });

    it("should resolve categories heuristically for new menus", () => {
      expect(getMenuCategory({ name: "Kopi Gula Aren Tubruk" })).toBe("kopi");
      expect(getMenuCategory({ name: "Es Kelapa Muda Jeruk" })).toBe("minuman_es");
      expect(getMenuCategory({ name: "Wedang Jahe Merah Panas" })).toBe("minuman_panas");
      expect(getMenuCategory({ name: "Nasi Goreng Teri Medan" })).toBe("nasi");
      expect(getMenuCategory({ name: "Mie Dok-Dok Kuah Gurih" })).toBe("mie");
      expect(getMenuCategory({ name: "Pisang Coklat Keju Platter" })).toBe("snack");
    });

    it("should handle null or empty inputs gracefully", () => {
      expect(getMenuCategory(null)).toBe("minuman_es");
      expect(getMenuCategory({})).toBe("snack");
    });
  });

  describe("Menu Form Validation Rules", () => {
    function validateMenuInput({ name, price, trackStock, stock }) {
      const trimmedName = name?.trim();
      if (!trimmedName) {
        return { valid: false, error: "Nama menu wajib diisi" };
      }

      const numPrice = Number(price);
      if (price === undefined || price === "" || isNaN(numPrice) || numPrice < 0) {
        return { valid: false, error: "Harga harus berupa angka valid dan minimal 0" };
      }

      if (trackStock) {
        const numStock = Number(stock);
        if (stock === undefined || stock === "" || isNaN(numStock) || numStock < 0) {
          return { valid: false, error: "Stok harus berupa angka >= 0 jika pelacakan stok aktif" };
        }
      }

      return { valid: true };
    }

    it("should validate valid menu inputs", () => {
      const res = validateMenuInput({
        name: "Kopi Tubruk",
        price: 8000,
        trackStock: false,
        stock: 0,
      });
      expect(res.valid).toBe(true);
    });

    it("should reject empty or whitespace-only menu names", () => {
      expect(validateMenuInput({ name: "", price: 5000 }).valid).toBe(false);
      expect(validateMenuInput({ name: "   ", price: 5000 }).valid).toBe(false);
      expect(validateMenuInput({ name: null, price: 5000 }).valid).toBe(false);
    });

    it("should reject invalid prices", () => {
      expect(validateMenuInput({ name: "Kopi", price: -100 }).valid).toBe(false);
      expect(validateMenuInput({ name: "Kopi", price: "abc" }).valid).toBe(false);
      expect(validateMenuInput({ name: "Kopi", price: "" }).valid).toBe(false);
    });

    it("should validate stock when trackStock is enabled", () => {
      expect(validateMenuInput({ name: "Kopi", price: 5000, trackStock: true, stock: 10 }).valid).toBe(true);
      expect(validateMenuInput({ name: "Kopi", price: 5000, trackStock: true, stock: -1 }).valid).toBe(false);
      expect(validateMenuInput({ name: "Kopi", price: 5000, trackStock: true, stock: "invalid" }).valid).toBe(false);
    });
  });

  describe("Variant Management Validation Rules", () => {
    function validateVariantInput({ action, name, price, variantId }) {
      const validActions = ["create", "update", "toggle_active", "delete"];
      if (!validActions.includes(action)) {
        return { valid: false, error: "Aksi varian tidak valid" };
      }

      if (action === "create" || action === "update") {
        const trimmedName = name?.trim();
        if (!trimmedName) {
          return { valid: false, error: "Nama varian wajib diisi" };
        }

        const numPrice = Number(price);
        if (price === undefined || price === "" || isNaN(numPrice) || numPrice < 0) {
          return { valid: false, error: "Harga varian harus berupa angka valid dan minimal 0" };
        }
      }

      if ((action === "update" || action === "toggle_active" || action === "delete") && !variantId) {
        return { valid: false, error: "Variant ID diperlukan untuk aksi ini" };
      }

      return { valid: true };
    }

    it("should validate create variant input", () => {
      const res = validateVariantInput({
        action: "create",
        name: "Panas",
        price: 0,
      });
      expect(res.valid).toBe(true);
    });

    it("should reject create with empty name or negative price", () => {
      expect(validateVariantInput({ action: "create", name: "  ", price: 1000 }).valid).toBe(false);
      expect(validateVariantInput({ action: "create", name: "Dingin", price: -500 }).valid).toBe(false);
    });

    it("should require variantId for update, toggle_active, or delete", () => {
      expect(validateVariantInput({ action: "update", name: "Dingin", price: 1000 }).valid).toBe(false);
      expect(validateVariantInput({ action: "toggle_active" }).valid).toBe(false);
      expect(validateVariantInput({ action: "delete" }).valid).toBe(false);
      expect(validateVariantInput({ action: "delete", variantId: "var-123" }).valid).toBe(true);
    });
  });

  describe("RBAC Authorization Enforcement", () => {
    function verifyOwnerRole(profile) {
      if (!profile || profile.role !== "owner") {
        return { allowed: false, error: "Hanya Owner yang memiliki izin untuk mengelola menu" };
      }
      return { allowed: true };
    }

    it("should permit owner role", () => {
      const owner = { id: "user-1", email: "owner@warkopnr.com", role: "owner" };
      expect(verifyOwnerRole(owner).allowed).toBe(true);
    });

    it("should reject kasir role", () => {
      const cashier = { id: "user-2", email: "kasir@warkopnr.com", role: "kasir" };
      const res = verifyOwnerRole(cashier);
      expect(res.allowed).toBe(false);
      expect(res.error).toContain("Hanya Owner");
    });

    it("should reject unauthenticated or undefined profile", () => {
      expect(verifyOwnerRole(null).allowed).toBe(false);
      expect(verifyOwnerRole({}).allowed).toBe(false);
    });
  });
});

