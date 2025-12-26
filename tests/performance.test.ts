import { describe, it, expect } from 'vitest';
import {
  calculateBarberMetrics,
  calculateShopMetrics,
  getRatingColor,
  getNPSColor,
  getNPSLabel,
  formatStars,
} from '../lib/performance';
import { ServiceReview, Barber, Appointment } from '../types';

describe('Performance Metrics System', () => {
  const mockBarbers: Barber[] = [
    {
      id: 'barber1',
      name: 'João Silva',
      phone: '11999999999',
      email: 'joao@test.com',
      commissionRate: 50,
      isActive: true,
      createdAt: '2025-01-01T00:00:00.000Z',
    },
    {
      id: 'barber2',
      name: 'Pedro Santos',
      phone: '11888888888',
      email: 'pedro@test.com',
      commissionRate: 50,
      isActive: true,
      createdAt: '2025-01-01T00:00:00.000Z',
    },
  ];

  const mockReviews: ServiceReview[] = [
    {
      id: 'review1',
      appointmentId: 'apt1',
      clientId: 'client1',
      barberId: 'barber1',
      rating: 5,
      comment: 'Excelente atendimento!',
      serviceQuality: 5,
      punctuality: 5,
      cleanliness: 5,
      wouldRecommend: true,
      createdAt: '2025-12-20T10:00:00.000Z',
    },
    {
      id: 'review2',
      appointmentId: 'apt2',
      clientId: 'client2',
      barberId: 'barber1',
      rating: 4,
      comment: 'Muito bom',
      serviceQuality: 4,
      punctuality: 4,
      cleanliness: 5,
      wouldRecommend: true,
      createdAt: '2025-12-21T10:00:00.000Z',
    },
    {
      id: 'review3',
      appointmentId: 'apt3',
      clientId: 'client3',
      barberId: 'barber2',
      rating: 3,
      comment: 'Regular',
      serviceQuality: 3,
      punctuality: 3,
      cleanliness: 3,
      wouldRecommend: false,
      createdAt: '2025-12-22T10:00:00.000Z',
    },
    {
      id: 'review4',
      appointmentId: 'apt4',
      clientId: 'client4',
      barberId: 'barber1',
      rating: 5,
      serviceQuality: 5,
      punctuality: 4,
      cleanliness: 5,
      wouldRecommend: true,
      createdAt: '2025-12-23T10:00:00.000Z',
    },
  ];

  const mockAppointments: Appointment[] = [
    {
      id: 'apt1',
      clientId: 'client1',
      barberId: 'barber1',
      serviceIds: ['service1'],
      date: '2025-12-20',
      time: '10:00',
      status: 'completed',
      totalPrice: 50,
      createdAt: '2025-12-19T10:00:00.000Z',
    },
    {
      id: 'apt2',
      clientId: 'client2',
      barberId: 'barber1',
      serviceIds: ['service1'],
      date: '2025-12-21',
      time: '11:00',
      status: 'completed',
      totalPrice: 50,
      createdAt: '2025-12-20T10:00:00.000Z',
    },
    {
      id: 'apt3',
      clientId: 'client3',
      barberId: 'barber2',
      serviceIds: ['service1'],
      date: '2025-12-22',
      time: '14:00',
      status: 'completed',
      totalPrice: 50,
      createdAt: '2025-12-21T10:00:00.000Z',
    },
    {
      id: 'apt4',
      clientId: 'client4',
      barberId: 'barber1',
      serviceIds: ['service1'],
      date: '2025-12-23',
      time: '15:00',
      status: 'completed',
      totalPrice: 60,
      createdAt: '2025-12-22T10:00:00.000Z',
    },
    {
      id: 'apt5',
      clientId: 'client5',
      barberId: 'barber1',
      serviceIds: ['service1'],
      date: '2025-12-24',
      time: '16:00',
      status: 'cancelled',
      totalPrice: 50,
      createdAt: '2025-12-23T10:00:00.000Z',
    },
  ];

  describe('calculateBarberMetrics', () => {
    it('should calculate correct average rating for a barber', () => {
      const metrics = calculateBarberMetrics(
        'barber1',
        'João Silva',
        mockReviews,
        mockAppointments
      );

      // Barber1 has reviews with ratings 5, 4, 5 = average 4.67
      expect(metrics.averageRating).toBeCloseTo(4.7, 1);
    });

    it('should calculate correct total reviews', () => {
      const metrics = calculateBarberMetrics(
        'barber1',
        'João Silva',
        mockReviews,
        mockAppointments
      );

      expect(metrics.totalReviews).toBe(3);
    });

    it('should calculate correct recommendation rate', () => {
      const metrics = calculateBarberMetrics(
        'barber1',
        'João Silva',
        mockReviews,
        mockAppointments
      );

      // All 3 reviews for barber1 have wouldRecommend: true
      expect(metrics.recommendationRate).toBe(100);
    });

    it('should calculate correct completion rate', () => {
      const metrics = calculateBarberMetrics(
        'barber1',
        'João Silva',
        mockReviews,
        mockAppointments
      );

      // Barber1 has 4 appointments: 3 completed, 1 cancelled = 75%
      expect(metrics.completionRate).toBe(75);
    });

    it('should calculate correct revenue generated', () => {
      const metrics = calculateBarberMetrics(
        'barber1',
        'João Silva',
        mockReviews,
        mockAppointments
      );

      // Completed appointments: 50 + 50 + 60 = 160
      expect(metrics.revenueGenerated).toBe(160);
    });

    it('should calculate detailed metrics (quality, punctuality, cleanliness)', () => {
      const metrics = calculateBarberMetrics(
        'barber1',
        'João Silva',
        mockReviews,
        mockAppointments
      );

      // Quality: (5 + 4 + 5) / 3 = 4.67
      expect(metrics.serviceQuality).toBeCloseTo(4.7, 1);
      // Punctuality: (5 + 4 + 4) / 3 = 4.33
      expect(metrics.punctuality).toBeCloseTo(4.3, 1);
      // Cleanliness: (5 + 5 + 5) / 3 = 5
      expect(metrics.cleanliness).toBe(5);
    });
  });

  describe('calculateShopMetrics', () => {
    it('should calculate correct overall average rating', () => {
      const metrics = calculateShopMetrics(mockBarbers, mockReviews, mockAppointments);

      // All reviews: 5, 4, 3, 5 = average 4.25
      expect(metrics.averageRating).toBeCloseTo(4.3, 1);
    });

    it('should calculate correct NPS score', () => {
      const metrics = calculateShopMetrics(mockBarbers, mockReviews, mockAppointments);

      // Promoters (5 stars): 2, Detractors (1-2 stars): 0
      // NPS = ((2 - 0) / 4) * 100 = 50
      expect(metrics.npsScore).toBe(50);
    });

    it('should calculate correct total appointments', () => {
      const metrics = calculateShopMetrics(mockBarbers, mockReviews, mockAppointments);

      expect(metrics.totalAppointments).toBe(5);
      expect(metrics.completedAppointments).toBe(4);
      expect(metrics.cancelledAppointments).toBe(1);
    });

    it('should rank barbers by rating', () => {
      const metrics = calculateShopMetrics(mockBarbers, mockReviews, mockAppointments);

      expect(metrics.topBarbers.length).toBe(2);
      // Barber1 (4.67) should be ranked higher than Barber2 (3.0)
      expect(metrics.topBarbers[0].barberId).toBe('barber1');
      expect(metrics.topBarbers[1].barberId).toBe('barber2');
    });

    it('should calculate rating distribution', () => {
      const metrics = calculateShopMetrics(mockBarbers, mockReviews, mockAppointments);

      // 5 stars: 2, 4 stars: 1, 3 stars: 1
      const fiveStars = metrics.ratingDistribution.find((d) => d.stars === 5);
      const fourStars = metrics.ratingDistribution.find((d) => d.stars === 4);
      const threeStars = metrics.ratingDistribution.find((d) => d.stars === 3);

      expect(fiveStars?.count).toBe(2);
      expect(fourStars?.count).toBe(1);
      expect(threeStars?.count).toBe(1);
    });
  });

  describe('getRatingColor', () => {
    it('should return green for excellent ratings', () => {
      expect(getRatingColor(4.5)).toBe('#22C55E');
      expect(getRatingColor(5)).toBe('#22C55E');
    });

    it('should return light green for good ratings', () => {
      expect(getRatingColor(4.0)).toBe('#84CC16');
      expect(getRatingColor(4.4)).toBe('#84CC16');
    });

    it('should return yellow for average ratings', () => {
      expect(getRatingColor(3.5)).toBe('#EAB308');
      expect(getRatingColor(3.9)).toBe('#EAB308');
    });

    it('should return orange for below average ratings', () => {
      expect(getRatingColor(3.0)).toBe('#F97316');
      expect(getRatingColor(3.4)).toBe('#F97316');
    });

    it('should return red for poor ratings', () => {
      expect(getRatingColor(2.9)).toBe('#EF4444');
      expect(getRatingColor(1)).toBe('#EF4444');
    });
  });

  describe('getNPSColor and getNPSLabel', () => {
    it('should return correct color for excellent NPS', () => {
      expect(getNPSColor(50)).toBe('#22C55E');
      expect(getNPSColor(70)).toBe('#22C55E');
    });

    it('should return correct color for good NPS', () => {
      expect(getNPSColor(0)).toBe('#EAB308');
      expect(getNPSColor(49)).toBe('#EAB308');
    });

    it('should return correct color for poor NPS', () => {
      expect(getNPSColor(-1)).toBe('#EF4444');
      expect(getNPSColor(-50)).toBe('#EF4444');
    });

    it('should return correct labels', () => {
      expect(getNPSLabel(70)).toBe('Excelente');
      expect(getNPSLabel(50)).toBe('Muito Bom');
      expect(getNPSLabel(30)).toBe('Bom');
      expect(getNPSLabel(0)).toBe('Razoável');
      expect(getNPSLabel(-10)).toBe('Precisa Melhorar');
    });
  });

  describe('formatStars', () => {
    it('should format full stars correctly', () => {
      expect(formatStars(5)).toBe('★★★★★');
      expect(formatStars(3)).toBe('★★★☆☆');
    });

    it('should format half stars correctly', () => {
      expect(formatStars(4.5)).toBe('★★★★½');
      expect(formatStars(2.5)).toBe('★★½☆☆');
    });

    it('should handle zero rating', () => {
      expect(formatStars(0)).toBe('☆☆☆☆☆');
    });
  });
});
