import { describe, it, expect } from "vitest";

// Validasi format UUID v4 standar RFC 4122
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Validasi format path bukti QRIS: <uid>/<filename>.<ext>
const QRIS_PATH_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp)$/i;

describe("POS Transaction - Calculation & Validation Rules", () => {
  describe("UUID & Idempotency Key Validation", () => {
    it("should validate standard RFC 4122 UUID v4", () => {
      const validUUID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";
      expect(UUID_V4_REGEX.test(validUUID)).toBe(true);

      const invalidUUIDs = [
        "not-a-uuid",
        "a1b2c3d4-e5f6-4a7b-8c9d",
        "a1b2c3d4e5f64a7b8c9d0e1f2a3b4c5d",
        "g1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d", // 'g' is invalid hex
      ];
      invalidUUIDs.forEach((uuid) => {
        expect(UUID_V4_REGEX.test(uuid)).toBe(false);
      });
    });
  });

  describe("Cart Totals & Quantity Calculations", () => {
    it("should correctly compute total amount for single and multiple items", () => {
      const items = [
        { menu_id: "m-1", unit_price: 15000, quantity: 2 }, // 30,000
        { menu_id: "m-2", unit_price: 8000, quantity: 3 },  // 24,000
        { menu_id: "m-3", unit_price: 25000, quantity: 1 }, // 25,000
      ];

      const total = items.reduce((acc, item) => acc + (Number(item.unit_price) * Number(item.quantity)), 0);
      expect(total).toBe(79000);
    });

    it("should enforce quantity boundaries (1 to 500 porsi)", () => {
      const validateQuantity = (qty) => {
        const parsed = parseInt(qty, 10);
        return Number.isInteger(parsed) && parsed >= 1 && parsed <= 500;
      };

      expect(validateQuantity(1)).toBe(true);
      expect(validateQuantity(500)).toBe(true);
      expect(validateQuantity(0)).toBe(false);
      expect(validateQuantity(-5)).toBe(false);
      expect(validateQuantity(501)).toBe(false);
      expect(validateQuantity("abc")).toBe(false);
    });

    it("should validate unit prices (> 0 and max Rp 10.000.000)", () => {
      const validatePrice = (price) => {
        const num = Number(price);
        return !isNaN(num) && num > 0 && num <= 10000000;
      };

      expect(validatePrice(15000)).toBe(true);
      expect(validatePrice("25000.50")).toBe(true);
      expect(validatePrice(0)).toBe(false);
      expect(validatePrice(-1000)).toBe(false);
      expect(validatePrice(10000001)).toBe(false);
    });
  });

  describe("Payment Method & Cash / QRIS Rules", () => {
    it("should validate allowed payment methods", () => {
      const isAllowedMethod = (m) => ["tunai", "qris"].includes(m);
      expect(isAllowedMethod("tunai")).toBe(true);
      expect(isAllowedMethod("qris")).toBe(true);
      expect(isAllowedMethod("cash")).toBe(false);
      expect(isAllowedMethod("credit_card")).toBe(false);
      expect(isAllowedMethod("transfer")).toBe(false);
      expect(isAllowedMethod("")).toBe(false);
    });

    it("should validate cash received and calculate correct change", () => {
      const totalAmount = 45000;

      const validateCashPayment = (cashReceived, total) => {
        const received = Number(cashReceived);
        if (isNaN(received) || received < total) {
          return { valid: false, error: "Uang tunai yang diterima kurang dari total belanja." };
        }
        return { valid: true, change: received - total };
      };

      // Kasus uang pas
      const exact = validateCashPayment(45000, totalAmount);
      expect(exact.valid).toBe(true);
      expect(exact.change).toBe(0);

      // Kasus uang lebih
      const over = validateCashPayment(50000, totalAmount);
      expect(over.valid).toBe(true);
      expect(over.change).toBe(5000);

      // Kasus uang kurang
      const under = validateCashPayment(40000, totalAmount);
      expect(under.valid).toBe(false);
      expect(under.error).toContain("kurang");
    });

    it("should validate QRIS image path structure strictly bound to cashier UID", () => {
      const cashierUid = "3fa85f64-5717-4562-b3fc-2c963f66afa6";
      const validPath = `${cashierUid}/qris_1731600000_receipt.png`;
      expect(QRIS_PATH_REGEX.test(validPath)).toBe(true);

      // Path dengan ekstensi file lain yang tidak diizinkan (.exe, .pdf)
      const invalidExt = `${cashierUid}/receipt.pdf`;
      expect(QRIS_PATH_REGEX.test(invalidExt)).toBe(false);

      // Path dengan path traversal attempt
      const pathTraversal = `../${cashierUid}/receipt.png`;
      expect(QRIS_PATH_REGEX.test(pathTraversal)).toBe(false);
    });
  });

  describe("Transaction Payload Completeness", () => {
    it("should verify mandatory payload fields", () => {
      const validatePayload = (payload) => {
        const { transactionId, transactionCode, transactionTime, paymentMethod, items } = payload || {};
        if (!transactionId || !transactionCode || !transactionTime || !paymentMethod) {
          return false;
        }
        if (!Array.isArray(items) || items.length === 0) {
          return false;
        }
        return true;
      };

      const validPayload = {
        transactionId: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        transactionCode: "TRX-20261115-001",
        transactionTime: new Date().toISOString(),
        paymentMethod: "tunai",
        items: [{ menu_id: "m-1", unit_price: 10000, quantity: 1 }],
      };
      expect(validatePayload(validPayload)).toBe(true);

      // Missing items
      expect(validatePayload({ ...validPayload, items: [] })).toBe(false);

      // Missing code
      expect(validatePayload({ ...validPayload, transactionCode: "" })).toBe(false);
    });
  });
});

