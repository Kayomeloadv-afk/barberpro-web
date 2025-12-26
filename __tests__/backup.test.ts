import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock modules before imports
vi.mock('@react-native-async-storage/async-storage', () => {
  const mockStorage: Record<string, string> = {};
  return {
    default: {
      getItem: vi.fn((key: string) => Promise.resolve(mockStorage[key] || null)),
      setItem: vi.fn((key: string, value: string) => {
        mockStorage[key] = value;
        return Promise.resolve();
      }),
      removeItem: vi.fn((key: string) => {
        delete mockStorage[key];
        return Promise.resolve();
      }),
    },
  };
});

vi.mock('expo-file-system/legacy', () => {
  return {
    documentDirectory: '/mock/documents/',
    writeAsStringAsync: vi.fn(() => Promise.resolve()),
    readAsStringAsync: vi.fn(() => Promise.resolve('')),
    deleteAsync: vi.fn(() => Promise.resolve()),
    getInfoAsync: vi.fn(() => Promise.resolve({ exists: false })),
  };
});

vi.mock('expo-sharing', () => {
  return {
    isAvailableAsync: vi.fn(() => Promise.resolve(true)),
    shareAsync: vi.fn(() => Promise.resolve()),
  };
});

vi.mock('expo-document-picker', () => {
  return {
    getDocumentAsync: vi.fn(() => Promise.resolve({ canceled: true })),
  };
});

vi.mock('react-native', () => {
  return {
    Platform: {
      OS: 'web',
    },
  };
});

// Import after mocks
import {
  formatFileSize,
  formatBackupDate,
  getTimeSinceLastBackup,
} from '../lib/backup';

describe('Backup Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('formatFileSize', () => {
    it('should format bytes correctly', () => {
      expect(formatFileSize(500)).toBe('500 B');
    });

    it('should format kilobytes correctly', () => {
      expect(formatFileSize(1024)).toBe('1.0 KB');
      expect(formatFileSize(2048)).toBe('2.0 KB');
    });

    it('should format megabytes correctly', () => {
      expect(formatFileSize(1048576)).toBe('1.0 MB');
      expect(formatFileSize(5242880)).toBe('5.0 MB');
    });
  });

  describe('formatBackupDate', () => {
    it('should format date in Brazilian format', () => {
      const date = '2024-12-25T10:30:00.000Z';
      const formatted = formatBackupDate(date);
      
      // Should contain day/month/year and time
      expect(formatted).toMatch(/\d{2}\/\d{2}\/\d{4}/);
      expect(formatted).toMatch(/\d{2}:\d{2}/);
    });
  });

  describe('getTimeSinceLastBackup', () => {
    it('should return "Agora mesmo" for recent backup', () => {
      const now = new Date().toISOString();
      const result = getTimeSinceLastBackup(now);
      expect(result).toBe('Agora mesmo');
    });

    it('should return minutes for backup less than 1 hour ago', () => {
      const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000).toISOString();
      const result = getTimeSinceLastBackup(thirtyMinutesAgo);
      expect(result).toMatch(/\d+ minutos? atrás/);
    });

    it('should return hours for backup less than 1 day ago', () => {
      const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
      const result = getTimeSinceLastBackup(threeHoursAgo);
      expect(result).toMatch(/\d+ horas? atrás/);
    });

    it('should return days for backup less than 1 week ago', () => {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
      const result = getTimeSinceLastBackup(threeDaysAgo);
      expect(result).toMatch(/\d+ dias? atrás/);
    });
  });
});
