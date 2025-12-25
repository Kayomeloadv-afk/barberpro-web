import { describe, it, expect } from 'vitest';

// Testes para o sistema de acesso multi-perfil
describe('Sistema de Acesso Multi-Perfil', () => {
  // Tipos de perfil
  const USER_ROLES = ['manager', 'assistant', 'barber'] as const;

  it('deve ter 3 tipos de perfil definidos', () => {
    expect(USER_ROLES).toHaveLength(3);
    expect(USER_ROLES).toContain('manager');
    expect(USER_ROLES).toContain('assistant');
    expect(USER_ROLES).toContain('barber');
  });

  it('deve validar PIN de 4 dígitos', () => {
    const validatePin = (pin: string): boolean => {
      return /^\d{4}$/.test(pin);
    };

    expect(validatePin('1234')).toBe(true);
    expect(validatePin('0000')).toBe(true);
    expect(validatePin('123')).toBe(false);
    expect(validatePin('12345')).toBe(false);
    expect(validatePin('abcd')).toBe(false);
  });

  it('deve verificar permissões por perfil', () => {
    const PERMISSIONS = {
      manager: ['all'],
      assistant: ['appointments', 'clients', 'services'],
      barber: ['own_appointments', 'own_commissions', 'own_stats'],
    };

    expect(PERMISSIONS.manager).toContain('all');
    expect(PERMISSIONS.assistant).toContain('appointments');
    expect(PERMISSIONS.assistant).toContain('clients');
    expect(PERMISSIONS.barber).toContain('own_commissions');
    expect(PERMISSIONS.barber).not.toContain('all');
  });
});

// Testes para upload de imagens
describe('Upload de Imagens', () => {
  it('deve validar extensões de imagem permitidas', () => {
    const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

    const isValidExtension = (filename: string): boolean => {
      const ext = filename.split('.').pop()?.toLowerCase() || '';
      return ALLOWED_EXTENSIONS.includes(ext);
    };

    expect(isValidExtension('logo.png')).toBe(true);
    expect(isValidExtension('photo.jpg')).toBe(true);
    expect(isValidExtension('image.jpeg')).toBe(true);
    expect(isValidExtension('document.pdf')).toBe(false);
    expect(isValidExtension('file.txt')).toBe(false);
  });

  it('deve gerar URI base64 válido', () => {
    const isBase64Uri = (uri: string): boolean => {
      return uri.startsWith('data:image/') && uri.includes('base64,');
    };

    expect(isBase64Uri('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isBase64Uri('data:image/jpeg;base64,/9j/4AAQ=')).toBe(true);
    expect(isBase64Uri('https://example.com/image.png')).toBe(false);
    expect(isBase64Uri('file:///path/to/image.png')).toBe(false);
  });
});

// Testes para análise de Instagram
describe('Análise de Instagram', () => {
  it('deve extrair username de diferentes formatos', () => {
    const extractUsername = (input: string): string | null => {
      if (!input) return null;
      input = input.trim();
      
      if (input.startsWith('@')) {
        return input.substring(1).toLowerCase();
      }
      
      const urlMatch = input.match(/instagram\.com\/([a-zA-Z0-9_.]+)/);
      if (urlMatch) {
        return urlMatch[1].toLowerCase();
      }
      
      if (/^[a-zA-Z0-9_.]+$/.test(input)) {
        return input.toLowerCase();
      }
      
      return null;
    };

    expect(extractUsername('@joaosilva')).toBe('joaosilva');
    expect(extractUsername('joaosilva')).toBe('joaosilva');
    expect(extractUsername('https://instagram.com/joaosilva')).toBe('joaosilva');
    expect(extractUsername('https://www.instagram.com/joaosilva/')).toBe('joaosilva');
    expect(extractUsername('JoaoSilva')).toBe('joaosilva');
    expect(extractUsername('')).toBe(null);
  });

  it('deve gerar URL do perfil corretamente', () => {
    const getProfileUrl = (username: string): string => {
      return `https://www.instagram.com/${username}/`;
    };

    expect(getProfileUrl('joaosilva')).toBe('https://www.instagram.com/joaosilva/');
    expect(getProfileUrl('maria_santos')).toBe('https://www.instagram.com/maria_santos/');
  });

  it('deve verificar se análise está desatualizada', () => {
    const isOutdated = (analyzedAt: string, days: number = 30): boolean => {
      const analyzedDate = new Date(analyzedAt);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      return analyzedDate < cutoffDate;
    };

    const today = new Date().toISOString();
    const thirtyOneDaysAgo = new Date();
    thirtyOneDaysAgo.setDate(thirtyOneDaysAgo.getDate() - 31);

    expect(isOutdated(today)).toBe(false);
    expect(isOutdated(thirtyOneDaysAgo.toISOString())).toBe(true);
  });

  it('deve ter estilos e cortes sugeridos válidos', () => {
    const STYLES = ['Clássico', 'Moderno', 'Despojado', 'Elegante', 'Esportivo'];
    const HAIRCUTS = ['Degradê', 'Undercut', 'Pompadour', 'Fade', 'Crew Cut'];

    expect(STYLES.length).toBeGreaterThan(0);
    expect(HAIRCUTS.length).toBeGreaterThan(0);
    
    // Verificar que todos são strings não vazias
    STYLES.forEach(style => {
      expect(typeof style).toBe('string');
      expect(style.length).toBeGreaterThan(0);
    });

    HAIRCUTS.forEach(cut => {
      expect(typeof cut).toBe('string');
      expect(cut.length).toBeGreaterThan(0);
    });
  });
});
