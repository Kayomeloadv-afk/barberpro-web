import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock modules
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
      multiRemove: vi.fn(() => Promise.resolve()),
    },
  };
});

vi.mock('expo-auth-session', () => {
  return {
    makeRedirectUri: vi.fn(() => 'https://redirect.test'),
    AuthRequest: vi.fn().mockImplementation(() => ({
      promptAsync: vi.fn(() => Promise.resolve({ type: 'cancel' })),
      codeVerifier: 'test-verifier',
    })),
    ResponseType: {
      Code: 'code',
    },
  };
});

vi.mock('expo-web-browser', () => {
  return {
    maybeCompleteAuthSession: vi.fn(),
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
  formatDriveDate,
  formatDriveFileSize,
} from '../lib/google-drive';

describe('Google Drive Service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('formatDriveDate', () => {
    it('should format ISO date to Brazilian format', () => {
      const isoDate = '2024-12-25T10:30:00.000Z';
      const formatted = formatDriveDate(isoDate);
      
      // Should contain day/month/year
      expect(formatted).toMatch(/\d{2}\/\d{2}\/\d{4}/);
      // Should contain time
      expect(formatted).toMatch(/\d{2}:\d{2}/);
    });

    it('should handle different dates correctly', () => {
      const date1 = '2024-01-01T00:00:00.000Z';
      const date2 = '2024-06-15T14:30:00.000Z';
      
      const formatted1 = formatDriveDate(date1);
      const formatted2 = formatDriveDate(date2);
      
      expect(formatted1).toBeTruthy();
      expect(formatted2).toBeTruthy();
      expect(formatted1).not.toBe(formatted2);
    });
  });

  describe('formatDriveFileSize', () => {
    it('should return N/A for undefined size', () => {
      expect(formatDriveFileSize(undefined)).toBe('N/A');
    });

    it('should format bytes correctly', () => {
      expect(formatDriveFileSize('500')).toBe('500 B');
      expect(formatDriveFileSize('1023')).toBe('1023 B');
    });

    it('should format kilobytes correctly', () => {
      expect(formatDriveFileSize('1024')).toBe('1.0 KB');
      expect(formatDriveFileSize('2048')).toBe('2.0 KB');
      expect(formatDriveFileSize('10240')).toBe('10.0 KB');
    });

    it('should format megabytes correctly', () => {
      expect(formatDriveFileSize('1048576')).toBe('1.0 MB');
      expect(formatDriveFileSize('5242880')).toBe('5.0 MB');
      expect(formatDriveFileSize('10485760')).toBe('10.0 MB');
    });

    it('should handle edge cases', () => {
      expect(formatDriveFileSize('0')).toBe('0 B');
      expect(formatDriveFileSize('1')).toBe('1 B');
    });
  });
});
