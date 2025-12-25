import { describe, it, expect } from 'vitest';
import { HaircutPhoto, HaircutCategory } from '../types';

describe('Haircut Gallery', () => {
  describe('HaircutPhoto type', () => {
    it('should have all required fields', () => {
      const photo: HaircutPhoto = {
        id: 'photo-1',
        photoUrl: 'file:///path/to/photo.jpg',
        barberId: 'barber-1',
        category: 'degradê',
        tags: ['moderno', 'fade'],
        isFeatured: false,
        createdAt: new Date().toISOString(),
      };

      expect(photo.id).toBeDefined();
      expect(photo.photoUrl).toBeDefined();
      expect(photo.barberId).toBeDefined();
      expect(photo.category).toBeDefined();
      expect(photo.tags).toBeInstanceOf(Array);
      expect(photo.isFeatured).toBe(false);
      expect(photo.createdAt).toBeDefined();
    });

    it('should support optional client and appointment association', () => {
      const photo: HaircutPhoto = {
        id: 'photo-2',
        photoUrl: 'file:///path/to/photo.jpg',
        barberId: 'barber-1',
        clientId: 'client-1',
        appointmentId: 'appointment-1',
        category: 'fade',
        tags: [],
        description: 'Corte degradê com barba',
        isFeatured: true,
        createdAt: new Date().toISOString(),
      };

      expect(photo.clientId).toBe('client-1');
      expect(photo.appointmentId).toBe('appointment-1');
      expect(photo.description).toBe('Corte degradê com barba');
      expect(photo.isFeatured).toBe(true);
    });
  });

  describe('HaircutCategory', () => {
    it('should include all expected categories', () => {
      const categories: HaircutCategory[] = [
        'degradê',
        'undercut',
        'pompadour',
        'fade',
        'clássico',
        'moderno',
        'barba',
        'outro',
      ];

      categories.forEach((category) => {
        expect(typeof category).toBe('string');
      });
    });
  });

  describe('Photo filtering', () => {
    const mockPhotos: HaircutPhoto[] = [
      {
        id: 'photo-1',
        photoUrl: 'file:///photo1.jpg',
        barberId: 'barber-1',
        clientId: 'client-1',
        category: 'degradê',
        tags: ['moderno'],
        isFeatured: true,
        createdAt: '2024-01-15T10:00:00Z',
      },
      {
        id: 'photo-2',
        photoUrl: 'file:///photo2.jpg',
        barberId: 'barber-1',
        clientId: 'client-2',
        category: 'fade',
        tags: ['clássico'],
        isFeatured: false,
        createdAt: '2024-01-14T10:00:00Z',
      },
      {
        id: 'photo-3',
        photoUrl: 'file:///photo3.jpg',
        barberId: 'barber-2',
        clientId: 'client-1',
        category: 'barba',
        tags: [],
        isFeatured: false,
        createdAt: '2024-01-13T10:00:00Z',
      },
    ];

    it('should filter photos by barber', () => {
      const barberPhotos = mockPhotos.filter((p) => p.barberId === 'barber-1');
      expect(barberPhotos).toHaveLength(2);
    });

    it('should filter photos by client', () => {
      const clientPhotos = mockPhotos.filter((p) => p.clientId === 'client-1');
      expect(clientPhotos).toHaveLength(2);
    });

    it('should filter photos by category', () => {
      const fadePhotos = mockPhotos.filter((p) => p.category === 'fade');
      expect(fadePhotos).toHaveLength(1);
    });

    it('should filter featured photos', () => {
      const featuredPhotos = mockPhotos.filter((p) => p.isFeatured);
      expect(featuredPhotos).toHaveLength(1);
      expect(featuredPhotos[0].id).toBe('photo-1');
    });

    it('should sort photos by date (newest first)', () => {
      const sortedPhotos = [...mockPhotos].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      expect(sortedPhotos[0].id).toBe('photo-1');
      expect(sortedPhotos[2].id).toBe('photo-3');
    });

    it('should sort with featured photos first', () => {
      const sortedPhotos = [...mockPhotos].sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      expect(sortedPhotos[0].id).toBe('photo-1');
      expect(sortedPhotos[0].isFeatured).toBe(true);
    });
  });

  describe('Tags processing', () => {
    it('should parse comma-separated tags correctly', () => {
      const tagsInput = 'degradê alto, barba desenhada, moderno';
      const tagsArray = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0);

      expect(tagsArray).toEqual(['degradê alto', 'barba desenhada', 'moderno']);
    });

    it('should handle empty tags input', () => {
      const tagsInput = '';
      const tagsArray = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0);

      expect(tagsArray).toEqual([]);
    });

    it('should handle tags with extra spaces', () => {
      const tagsInput = '  fade  ,   undercut   ,  ';
      const tagsArray = tagsInput
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length > 0);

      expect(tagsArray).toEqual(['fade', 'undercut']);
    });
  });
});
