import { describe, it, expect, vi } from "vitest";

// Define __DEV__ para evitar erro de referência
(globalThis as any).__DEV__ = false;

// Mock expo-notifications antes de qualquer import
vi.mock("expo-notifications", () => ({
  scheduleNotificationAsync: vi.fn(),
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn(() => Promise.resolve({ status: "granted" })),
  requestPermissionsAsync: vi.fn(() => Promise.resolve({ status: "granted" })),
}));

// Mock react-native Platform
vi.mock("react-native", () => ({
  Platform: { OS: "ios" },
}));

// Mock AsyncStorage
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
  },
}));

// Mock ab-test-notifications
vi.mock("../lib/ab-test-notifications", () => ({
  checkTestForNotifications: vi.fn(),
}));

import {
  createDefaultVariant,
  selectVariant,
  calculateConversionRate,
  calculateConfidenceInterval,
  calculatePValue,
  VARIANT_TEMPLATES,
} from "../lib/ab-testing";

describe("AB Testing Service", () => {
  describe("createDefaultVariant", () => {
    it("should create a control variant", () => {
      const variant = createDefaultVariant("Controle", true);

      expect(variant.name).toBe("Controle");
      expect(variant.buttonText).toBe("Agendar Agora");
      expect(variant.buttonColor).toBe("#0a7ea4");
      expect(variant.impressions).toBe(0);
      expect(variant.clicks).toBe(0);
      expect(variant.conversions).toBe(0);
      expect(variant.revenue).toBe(0);
    });

    it("should create a non-control variant", () => {
      const variant = createDefaultVariant("Variante B", false);

      expect(variant.name).toBe("Variante B");
      expect(variant.buttonText).toBe("Agendar Horário");
      expect(variant.buttonColor).toBe("#22C55E");
    });
  });

  describe("selectVariant", () => {
    it("should select a variant based on weights", () => {
      const variants = [
        { ...createDefaultVariant("A", true), weight: 50 },
        { ...createDefaultVariant("B", false), weight: 50 },
      ];

      // Run multiple times to ensure distribution
      const selections: Record<string, number> = { A: 0, B: 0 };
      for (let i = 0; i < 1000; i++) {
        const selected = selectVariant(variants);
        selections[selected.name]++;
      }

      // Both should be selected roughly equally (within 20% margin)
      expect(selections.A).toBeGreaterThan(300);
      expect(selections.B).toBeGreaterThan(300);
    });

    it("should respect different weights", () => {
      const variants = [
        { ...createDefaultVariant("A", true), weight: 90 },
        { ...createDefaultVariant("B", false), weight: 10 },
      ];

      const selections: Record<string, number> = { A: 0, B: 0 };
      for (let i = 0; i < 1000; i++) {
        const selected = selectVariant(variants);
        selections[selected.name]++;
      }

      // A should be selected much more often
      expect(selections.A).toBeGreaterThan(selections.B * 3);
    });
  });

  describe("calculateConversionRate", () => {
    it("should calculate conversion rate correctly", () => {
      expect(calculateConversionRate(10, 100)).toBe(10);
      expect(calculateConversionRate(25, 100)).toBe(25);
      expect(calculateConversionRate(0, 100)).toBe(0);
    });

    it("should return 0 for zero impressions", () => {
      expect(calculateConversionRate(10, 0)).toBe(0);
    });
  });

  describe("calculateConfidenceInterval", () => {
    it("should calculate confidence interval for 95% confidence", () => {
      const [lower, upper] = calculateConfidenceInterval(50, 1000, 95);

      expect(lower).toBeGreaterThan(0);
      expect(upper).toBeLessThan(100);
      expect(lower).toBeLessThan(upper);
      // For 5% conversion rate with 1000 samples, CI should be roughly 3.6% - 6.4%
      expect(lower).toBeGreaterThan(2);
      expect(upper).toBeLessThan(8);
    });

    it("should return [0, 0] for zero impressions", () => {
      const [lower, upper] = calculateConfidenceInterval(0, 0, 95);

      expect(lower).toBe(0);
      expect(upper).toBe(0);
    });

    it("should have wider interval for smaller samples", () => {
      const [lower1, upper1] = calculateConfidenceInterval(5, 100, 95);
      const [lower2, upper2] = calculateConfidenceInterval(50, 1000, 95);

      const width1 = upper1 - lower1;
      const width2 = upper2 - lower2;

      expect(width1).toBeGreaterThan(width2);
    });
  });

  describe("calculatePValue", () => {
    it("should return high p-value for similar conversion rates", () => {
      const pValue = calculatePValue(50, 1000, 51, 1000);

      expect(pValue).toBeGreaterThan(0.05);
    });

    it("should return low p-value for very different conversion rates", () => {
      const pValue = calculatePValue(50, 1000, 100, 1000);

      expect(pValue).toBeLessThan(0.05);
    });

    it("should return 1 for zero data", () => {
      expect(calculatePValue(0, 0, 0, 0)).toBe(1);
    });
  });

  describe("VARIANT_TEMPLATES", () => {
    it("should have all required templates", () => {
      expect(VARIANT_TEMPLATES).toHaveProperty("urgency");
      expect(VARIANT_TEMPLATES).toHaveProperty("benefit");
      expect(VARIANT_TEMPLATES).toHaveProperty("social");
      expect(VARIANT_TEMPLATES).toHaveProperty("simple");
      expect(VARIANT_TEMPLATES).toHaveProperty("discount");
    });

    it("should have valid template structure", () => {
      Object.values(VARIANT_TEMPLATES).forEach((template) => {
        expect(template).toHaveProperty("name");
        expect(template).toHaveProperty("buttonText");
        expect(template).toHaveProperty("headlineText");
        expect(template).toHaveProperty("subheadlineText");
        expect(template).toHaveProperty("buttonColor");
      });
    });
  });
});
