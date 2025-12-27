import { describe, it, expect, beforeEach, vi } from "vitest";

// Mock AsyncStorage
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(() => Promise.resolve(null)),
    setItem: vi.fn(() => Promise.resolve()),
    removeItem: vi.fn(() => Promise.resolve()),
  },
}));

import {
  SOURCE_NAMES,
  SOURCE_COLORS,
} from "../lib/analytics";
import { BookingSource } from "../types";

describe("Analytics Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("SOURCE_NAMES", () => {
    it("should have names for all booking sources", () => {
      const sources: BookingSource[] = [
        "direct",
        "online_link",
        "whatsapp",
        "referral",
        "qr_code",
        "social_media",
        "instagram",
        "facebook",
        "google",
        "other",
      ];

      sources.forEach((source) => {
        expect(SOURCE_NAMES[source]).toBeDefined();
        expect(typeof SOURCE_NAMES[source]).toBe("string");
        expect(SOURCE_NAMES[source].length).toBeGreaterThan(0);
      });
    });

    it("should have correct Portuguese names", () => {
      expect(SOURCE_NAMES.direct).toBe("Agendamento Direto");
      expect(SOURCE_NAMES.whatsapp).toBe("WhatsApp");
      expect(SOURCE_NAMES.instagram).toBe("Instagram");
      expect(SOURCE_NAMES.facebook).toBe("Facebook");
      expect(SOURCE_NAMES.referral).toBe("Indicação");
    });
  });

  describe("SOURCE_COLORS", () => {
    it("should have colors for all booking sources", () => {
      const sources: BookingSource[] = [
        "direct",
        "online_link",
        "whatsapp",
        "referral",
        "qr_code",
        "social_media",
        "instagram",
        "facebook",
        "google",
        "other",
      ];

      sources.forEach((source) => {
        expect(SOURCE_COLORS[source]).toBeDefined();
        expect(SOURCE_COLORS[source]).toMatch(/^#[0-9A-Fa-f]{6}$/);
      });
    });

    it("should have correct brand colors", () => {
      expect(SOURCE_COLORS.whatsapp).toBe("#25D366"); // WhatsApp green
      expect(SOURCE_COLORS.instagram).toBe("#E4405F"); // Instagram pink
      expect(SOURCE_COLORS.facebook).toBe("#1877F2"); // Facebook blue
      expect(SOURCE_COLORS.google).toBe("#4285F4"); // Google blue
    });
  });

  describe("BookingSource type", () => {
    it("should include all expected sources", () => {
      const validSources: BookingSource[] = [
        "direct",
        "online_link",
        "whatsapp",
        "referral",
        "qr_code",
        "social_media",
        "instagram",
        "facebook",
        "google",
        "other",
      ];

      // This test ensures the type is correctly defined
      validSources.forEach((source) => {
        expect(SOURCE_NAMES[source]).toBeDefined();
      });
    });
  });
});
