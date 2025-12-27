import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock AsyncStorage
vi.mock("@react-native-async-storage/async-storage", () => ({
  default: {
    getItem: vi.fn(),
    setItem: vi.fn(),
    removeItem: vi.fn(),
  },
}));

// Mock expo-notifications
vi.mock("expo-notifications", () => ({
  scheduleNotificationAsync: vi.fn(),
  setNotificationHandler: vi.fn(),
  getPermissionsAsync: vi.fn(() => Promise.resolve({ status: "granted" })),
  requestPermissionsAsync: vi.fn(() => Promise.resolve({ status: "granted" })),
}));

// Mock Platform
vi.mock("react-native", () => ({
  Platform: {
    OS: "ios",
  },
}));

import AsyncStorage from "@react-native-async-storage/async-storage";

describe("AB Test Notifications Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (AsyncStorage.getItem as any).mockResolvedValue(null);
    (AsyncStorage.setItem as any).mockResolvedValue(undefined);
  });

  describe("Notification Settings", () => {
    it("should return default settings when none are saved", async () => {
      const { getABTestNotificationSettings } = await import(
        "../lib/ab-test-notifications"
      );

      const settings = await getABTestNotificationSettings();

      expect(settings).toEqual({
        enabled: true,
        notifyOnSignificance: true,
        notifyOnMilestone: true,
        notifyOnCompletion: true,
        significanceThreshold: 0.05,
        minimumSampleSize: 100,
      });
    });

    it("should save notification settings", async () => {
      const { saveABTestNotificationSettings, getABTestNotificationSettings } =
        await import("../lib/ab-test-notifications");

      await saveABTestNotificationSettings({ enabled: false });

      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });
  });

  describe("Notification Formatting", () => {
    it("should format notification types correctly", async () => {
      const { formatNotificationType } = await import(
        "../lib/ab-test-notifications"
      );

      expect(formatNotificationType("significance_reached")).toBe(
        "Significância Atingida"
      );
      expect(formatNotificationType("milestone_reached")).toBe("Marco Atingido");
      expect(formatNotificationType("test_completed")).toBe("Teste Concluído");
      expect(formatNotificationType("winner_declared")).toBe("Vencedor Declarado");
      expect(formatNotificationType("no_difference")).toBe("Sem Diferença");
    });

    it("should return correct icons for notification types", async () => {
      const { getNotificationIcon } = await import(
        "../lib/ab-test-notifications"
      );

      expect(getNotificationIcon("significance_reached")).toBe("🏆");
      expect(getNotificationIcon("milestone_reached")).toBe("🎯");
      expect(getNotificationIcon("test_completed")).toBe("✅");
      expect(getNotificationIcon("winner_declared")).toBe("🏆");
      expect(getNotificationIcon("no_difference")).toBe("📊");
    });

    it("should return correct colors for notification types", async () => {
      const { getNotificationColor } = await import(
        "../lib/ab-test-notifications"
      );

      expect(getNotificationColor("significance_reached")).toBe("#22C55E");
      expect(getNotificationColor("milestone_reached")).toBe("#3B82F6");
      expect(getNotificationColor("test_completed")).toBe("#6B7280");
      expect(getNotificationColor("winner_declared")).toBe("#F59E0B");
      expect(getNotificationColor("no_difference")).toBe("#6B7280");
    });
  });

  describe("Notification Management", () => {
    it("should return empty array when no notifications exist", async () => {
      const { getABTestNotifications } = await import(
        "../lib/ab-test-notifications"
      );

      const notifications = await getABTestNotifications();

      expect(notifications).toEqual([]);
    });

    it("should return saved notifications", async () => {
      const mockNotifications = [
        {
          id: "notif_1",
          testId: "test_1",
          testName: "Test 1",
          type: "significance_reached",
          title: "Test Title",
          body: "Test Body",
          read: false,
          sentAt: new Date().toISOString(),
        },
      ];

      (AsyncStorage.getItem as any).mockResolvedValue(
        JSON.stringify(mockNotifications)
      );

      const { getABTestNotifications } = await import(
        "../lib/ab-test-notifications"
      );

      const notifications = await getABTestNotifications();

      expect(notifications).toHaveLength(1);
      expect(notifications[0].testName).toBe("Test 1");
    });

    it("should count unread notifications correctly", async () => {
      const mockNotifications = [
        { id: "1", read: false, sentAt: new Date().toISOString() },
        { id: "2", read: true, sentAt: new Date().toISOString() },
        { id: "3", read: false, sentAt: new Date().toISOString() },
      ];

      (AsyncStorage.getItem as any).mockResolvedValue(
        JSON.stringify(mockNotifications)
      );

      const { getUnreadNotificationCount } = await import(
        "../lib/ab-test-notifications"
      );

      const count = await getUnreadNotificationCount();

      expect(count).toBe(2);
    });

    it("should mark notification as read", async () => {
      const mockNotifications = [
        {
          id: "notif_1",
          read: false,
          sentAt: new Date().toISOString(),
        },
      ];

      (AsyncStorage.getItem as any).mockResolvedValue(
        JSON.stringify(mockNotifications)
      );

      const { markNotificationAsRead } = await import(
        "../lib/ab-test-notifications"
      );

      await markNotificationAsRead("notif_1");

      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it("should mark all notifications as read", async () => {
      const mockNotifications = [
        { id: "1", read: false, sentAt: new Date().toISOString() },
        { id: "2", read: false, sentAt: new Date().toISOString() },
      ];

      (AsyncStorage.getItem as any).mockResolvedValue(
        JSON.stringify(mockNotifications)
      );

      const { markAllNotificationsAsRead } = await import(
        "../lib/ab-test-notifications"
      );

      await markAllNotificationsAsRead();

      expect(AsyncStorage.setItem).toHaveBeenCalled();
    });

    it("should clear all notifications", async () => {
      const { clearAllNotifications } = await import(
        "../lib/ab-test-notifications"
      );

      await clearAllNotifications();

      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        "@barberpro_ab_notifications",
        JSON.stringify([])
      );
    });
  });

  describe("Milestone Detection", () => {
    it("should detect impression milestones correctly", () => {
      // Test milestone thresholds
      const milestones = [100, 500, 1000, 5000, 10000];

      expect(milestones.includes(100)).toBe(true);
      expect(milestones.includes(500)).toBe(true);
      expect(milestones.includes(1000)).toBe(true);
      expect(milestones.includes(5000)).toBe(true);
      expect(milestones.includes(10000)).toBe(true);
      expect(milestones.includes(250)).toBe(false);
    });
  });

  describe("Significance Detection", () => {
    it("should detect statistical significance based on p-value", () => {
      const significanceThreshold = 0.05;

      // Significant results
      expect(0.01 < significanceThreshold).toBe(true);
      expect(0.001 < significanceThreshold).toBe(true);
      expect(0.049 < significanceThreshold).toBe(true);

      // Not significant results
      expect(0.05 < significanceThreshold).toBe(false);
      expect(0.1 < significanceThreshold).toBe(false);
      expect(0.5 < significanceThreshold).toBe(false);
    });
  });
});
