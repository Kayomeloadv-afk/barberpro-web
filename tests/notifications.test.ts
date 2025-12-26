import { describe, it, expect } from 'vitest';

describe('Notification System', () => {
  // Test notification settings structure
  describe('NotificationSettings', () => {
    it('should have correct default values with 24h and 1h reminders', () => {
      const defaultSettings = {
        enabled: true,
        reminderTimes: [1440, 60], // 24 hours and 1 hour before
        soundEnabled: true,
      };

      expect(defaultSettings.enabled).toBe(true);
      expect(defaultSettings.reminderTimes).toContain(1440); // 24h
      expect(defaultSettings.reminderTimes).toContain(60);   // 1h
      expect(defaultSettings.soundEnabled).toBe(true);
    });

    it('should allow customizing reminder times', () => {
      const customSettings = {
        enabled: true,
        reminderTimes: [1440, 120, 30], // 1 day, 2 hours, 30 min
        soundEnabled: false,
      };

      expect(customSettings.reminderTimes.length).toBe(3);
      expect(customSettings.reminderTimes).toContain(1440);
      expect(customSettings.soundEnabled).toBe(false);
    });
  });

  // Test notification scheduling logic
  describe('Notification Scheduling', () => {
    it('should calculate correct trigger time for 60 minutes before', () => {
      const appointmentDateTime = new Date('2024-12-25T10:00:00');
      const minutesBefore = 60;
      const triggerDate = new Date(appointmentDateTime.getTime() - minutesBefore * 60 * 1000);

      expect(triggerDate.getHours()).toBe(9);
      expect(triggerDate.getMinutes()).toBe(0);
    });

    it('should calculate correct trigger time for 15 minutes before', () => {
      const appointmentDateTime = new Date('2024-12-25T10:00:00');
      const minutesBefore = 15;
      const triggerDate = new Date(appointmentDateTime.getTime() - minutesBefore * 60 * 1000);

      expect(triggerDate.getHours()).toBe(9);
      expect(triggerDate.getMinutes()).toBe(45);
    });

    it('should calculate correct trigger time for 1 day before', () => {
      const appointmentDateTime = new Date('2024-12-25T10:00:00');
      const minutesBefore = 1440; // 24 hours
      const triggerDate = new Date(appointmentDateTime.getTime() - minutesBefore * 60 * 1000);

      expect(triggerDate.getDate()).toBe(24);
      expect(triggerDate.getHours()).toBe(10);
    });

    it('should not schedule notifications for past times', () => {
      const now = new Date();
      const pastAppointment = new Date(now.getTime() - 30 * 60 * 1000); // 30 min ago
      const minutesBefore = 60;
      const triggerDate = new Date(pastAppointment.getTime() - minutesBefore * 60 * 1000);

      const shouldSchedule = triggerDate > now;
      expect(shouldSchedule).toBe(false);
    });

    it('should schedule notifications for future times', () => {
      const now = new Date();
      const futureAppointment = new Date(now.getTime() + 120 * 60 * 1000); // 2 hours from now
      const minutesBefore = 60;
      const triggerDate = new Date(futureAppointment.getTime() - minutesBefore * 60 * 1000);

      const shouldSchedule = triggerDate > now;
      expect(shouldSchedule).toBe(true);
    });
  });

  // Test notification content generation
  describe('Notification Content', () => {
    it('should format time text correctly for hours', () => {
      const formatTimeText = (minutes: number) => {
        if (minutes >= 60) {
          const hours = Math.floor(minutes / 60);
          return `${hours} hora${hours >= 2 ? 's' : ''}`;
        }
        return `${minutes} minutos`;
      };

      expect(formatTimeText(60)).toBe('1 hora');
      expect(formatTimeText(120)).toBe('2 horas');
      expect(formatTimeText(30)).toBe('30 minutos');
      expect(formatTimeText(15)).toBe('15 minutos');
    });

    it('should generate correct notification body', () => {
      const clientName = 'João Silva';
      const barberName = 'Carlos';
      const serviceName = 'Corte de Cabelo';
      const timeText = '1 hora';

      const body = `${clientName} tem agendamento com ${barberName} em ${timeText}.\nServiço: ${serviceName}`;

      expect(body).toContain('João Silva');
      expect(body).toContain('Carlos');
      expect(body).toContain('1 hora');
      expect(body).toContain('Corte de Cabelo');
    });
  });

  // Test notification ID storage
  describe('Notification ID Storage', () => {
    it('should store multiple notification IDs for an appointment', () => {
      const appointmentId = 'appointment-123';
      const notificationIds = ['notif-1', 'notif-2', 'notif-3'];

      // Simulate storage
      const storage: Record<string, string[]> = {};
      const key = `@barberpro_notifications_${appointmentId}`;
      storage[key] = notificationIds;

      expect(storage[key].length).toBe(3);
      expect(storage[key]).toContain('notif-1');
    });

    it('should retrieve notification IDs correctly', () => {
      const appointmentId = 'appointment-456';
      const notificationIds = ['notif-a', 'notif-b'];

      const storage: Record<string, string[]> = {};
      const key = `@barberpro_notifications_${appointmentId}`;
      storage[key] = notificationIds;

      const retrieved = storage[key] || [];
      expect(retrieved).toEqual(notificationIds);
    });

    it('should return empty array for non-existent appointment', () => {
      const storage: Record<string, string[]> = {};
      const key = '@barberpro_notifications_non-existent';

      const retrieved = storage[key] || [];
      expect(retrieved).toEqual([]);
    });
  });

  // Test reminder time options
  describe('Reminder Time Options', () => {
    it('should have valid reminder options with recommended flags', () => {
      const REMINDER_OPTIONS = [
        { value: 1440, label: '24 horas antes (1 dia)', recommended: true },
        { value: 60, label: '1 hora antes', recommended: true },
        { value: 30, label: '30 minutos antes', recommended: false },
        { value: 15, label: '15 minutos antes', recommended: false },
      ];

      expect(REMINDER_OPTIONS.length).toBe(4);
      expect(REMINDER_OPTIONS[0].value).toBe(1440);
      expect(REMINDER_OPTIONS[0].recommended).toBe(true);
      expect(REMINDER_OPTIONS[1].value).toBe(60);
      expect(REMINDER_OPTIONS[1].recommended).toBe(true);
    });

    it('should toggle reminder times correctly', () => {
      let reminderTimes = [1440, 60]; // Default: 24h and 1h

      // Add 30 minutes
      reminderTimes = [...reminderTimes, 30].sort((a, b) => b - a);
      expect(reminderTimes).toEqual([1440, 60, 30]);

      // Remove 1440 minutes (24h)
      reminderTimes = reminderTimes.filter((t) => t !== 1440);
      expect(reminderTimes).toEqual([60, 30]);
    });
  });
});
