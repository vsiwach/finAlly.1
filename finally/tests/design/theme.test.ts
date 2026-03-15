import { describe, it, expect } from "vitest";
import { brand, trust, spacing, typography } from "@/features/design-system/theme/tokens";

describe("theme tokens", () => {
  describe("brand colors", () => {
    it("exports brand color palette with 50-950 range", () => {
      expect(brand).toBeDefined();
      expect(brand[50]).toBeDefined();
      expect(brand[100]).toBeDefined();
      expect(brand[500]).toBeDefined();
      expect(brand[700]).toBeDefined();
      expect(brand[900]).toBeDefined();
      expect(brand[950]).toBeDefined();
    });

    it("brand colors are hex values", () => {
      const hexRegex = /^#[0-9a-fA-F]{6}$/;
      expect(brand[50]).toMatch(hexRegex);
      expect(brand[500]).toMatch(hexRegex);
      expect(brand[950]).toMatch(hexRegex);
    });

    it("brand.950 is deep blue (#082f49)", () => {
      expect(brand[950]).toBe("#082f49");
    });

    it("brand.50 is light blue (#f0f9ff)", () => {
      expect(brand[50]).toBe("#f0f9ff");
    });
  });

  describe("trust colors", () => {
    it("exports trust signal colors", () => {
      expect(trust).toBeDefined();
      expect(trust.green).toBe("#10b981");
      expect(trust.amber).toBe("#f59e0b");
      expect(trust.red).toBe("#ef4444");
    });
  });

  describe("spacing", () => {
    it("exports spacing scale", () => {
      expect(spacing).toBeDefined();
      expect(typeof spacing).toBe("object");
    });
  });

  describe("typography", () => {
    it("exports typography scale", () => {
      expect(typography).toBeDefined();
      expect(typeof typography).toBe("object");
    });
  });
});
