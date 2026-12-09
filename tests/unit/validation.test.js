import { describe, it, expect } from "vitest";
import { validateLoginInput, normalizeEmail } from "@/lib/validation/auth.js";

describe("Auth Validation - normalizeEmail & validateLoginInput", () => {
  describe("normalizeEmail", () => {
    it("should trim surrounding whitespace and lowercase uppercase email", () => {
      expect(normalizeEmail("  Admin@WarkopNR.COM  ")).toBe("admin@warkopnr.com");
      expect(normalizeEmail("Kasir.Warkop@GMAIL.com")).toBe("kasir.warkop@gmail.com");
    });

    it("should return empty string for non-string inputs", () => {
      expect(normalizeEmail(null)).toBe("");
      expect(normalizeEmail(undefined)).toBe("");
      expect(normalizeEmail(12345)).toBe("");
    });
  });

  describe("validateLoginInput", () => {
    it("should return error if email or password is empty", () => {
      expect(validateLoginInput({ email: "", password: "" })).toEqual({
        error: "Email dan password wajib diisi.",
      });
      expect(validateLoginInput({ email: "kasir@warkopnr.com", password: "" })).toEqual({
        error: "Email dan password wajib diisi.",
      });
      expect(validateLoginInput({ email: "", password: "secret" })).toEqual({
        error: "Email dan password wajib diisi.",
      });
      expect(validateLoginInput(null)).toEqual({
        error: "Email dan password wajib diisi.",
      });
    });

    it("should normalize email with trim and lowercase, but NEVER trim password", () => {
      const validPaddedEmail = validateLoginInput({
        email: "  Kasir@WarkopNR.COM  ",
        password: "  password with intentional spaces  ",
      });
      expect(validPaddedEmail).toBeNull();
    });

    it("should return error if email format is invalid", () => {
      expect(validateLoginInput({ email: "invalid-email", password: "password123" })).toEqual({
        error: "Format email tidak valid.",
      });
      expect(validateLoginInput({ email: "kasir@domain", password: "password123" })).toEqual({
        error: "Format email tidak valid.",
      });
      expect(validateLoginInput({ email: "@domain.com", password: "password123" })).toEqual({
        error: "Format email tidak valid.",
      });
    });

    it("should return error if email exceeds 255 characters", () => {
      const longEmail = `${"a".repeat(250)}@warkopnr.com`;
      expect(validateLoginInput({ email: longEmail, password: "password123" })).toEqual({
        error: "Email tidak boleh melebihi 255 karakter.",
      });
    });

    it("should return error if password exceeds 128 characters", () => {
      const longPassword = "a".repeat(129);
      expect(validateLoginInput({ email: "kasir@warkopnr.com", password: longPassword })).toEqual({
        error: "Password tidak boleh melebihi 128 karakter.",
      });
    });

    it("should support FormData input alongside plain objects", () => {
      const formData = new Map();
      formData.set("email", "  Kasir@WarkopNR.com  ");
      formData.set("password", "rahasia123");
      const mockFormData = {
        get: (key) => formData.get(key),
      };
      expect(validateLoginInput(mockFormData)).toBeNull();
    });
  });
});
