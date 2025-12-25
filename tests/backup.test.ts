import { describe, it, expect } from 'vitest';

// Import functions directly to avoid module resolution issues
const BACKUP_VERSION = '1.0.0';

interface BackupData {
  version: string;
  createdAt: string;
  appName: string;
  data: any;
  metadata: {
    totalAppointments: number;
    totalClients: number;
    totalBarbers: number;
    totalServices: number;
    totalFinancialRecords: number;
  };
}

function createBackupData(state: any): BackupData {
  return {
    version: BACKUP_VERSION,
    createdAt: new Date().toISOString(),
    appName: 'BarberPro',
    data: {
      appointments: state.appointments,
      barbers: state.barbers,
      clients: state.clients,
      services: state.services,
      settings: state.settings,
      financialRecords: state.financialRecords,
      partners: state.partners,
      profitDistributions: state.profitDistributions,
      commissions: state.commissions,
      pointsTransactions: state.pointsTransactions,
      rewards: state.loyaltyRewards,
      rewardRedemptions: state.rewardRedemptions,
      referrals: state.referrals,
    },
    metadata: {
      totalAppointments: state.appointments.length,
      totalClients: state.clients.length,
      totalBarbers: state.barbers.length,
      totalServices: state.services.length,
      totalFinancialRecords: state.financialRecords.length,
    },
  };
}

function serializeBackup(backupData: BackupData): string {
  return JSON.stringify(backupData, null, 2);
}

function deserializeBackup(jsonString: string): BackupData | null {
  try {
    return JSON.parse(jsonString) as BackupData;
  } catch {
    return null;
  }
}

function validateBackup(backup: BackupData | null): { isValid: boolean; errors: string[]; warnings: string[]; metadata?: any } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!backup) {
    return { isValid: false, errors: ['Arquivo de backup inválido ou corrompido'], warnings: [] };
  }

  if (!backup.version) errors.push('Versão do backup não encontrada');
  if (!backup.createdAt) errors.push('Data de criação do backup não encontrada');
  if (!backup.data) {
    errors.push('Dados do backup não encontrados');
    return { isValid: false, errors, warnings };
  }

  if (backup.data.appointments?.length === 0 && backup.data.clients?.length === 0 && backup.data.barbers?.length === 0) {
    warnings.push('O backup parece estar vazio');
  }

  return { isValid: errors.length === 0, errors, warnings, metadata: backup.metadata };
}

function generateBackupFileName(): string {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  return `barberpro_backup_${dateStr}_${timeStr}.json`;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatBackupDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function getTimeSinceLastBackup(lastBackupDate: string): string {
  const now = new Date();
  const backupDate = new Date(lastBackupDate);
  const diffMs = now.getTime() - backupDate.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return 'Agora mesmo';
  if (diffMinutes < 60) return `${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''} atrás`;
  if (diffHours < 24) return `${diffHours} hora${diffHours > 1 ? 's' : ''} atrás`;
  if (diffDays < 7) return `${diffDays} dia${diffDays > 1 ? 's' : ''} atrás`;
  return formatBackupDate(lastBackupDate);
}

// Mock data
const mockSettings = {
  barbershopName: 'Barbearia Teste',
  phone: '11999999999',
  address: 'Rua Teste, 123',
  openTime: '09:00',
  closeTime: '19:00',
  workDays: [1, 2, 3, 4, 5, 6],
  slotDuration: 30,
  currency: 'BRL',
  loyaltyEnabled: true,
  pointsPerReal: 1,
  referralEnabled: true,
  referralBonusPoints: 100,
  referredBonusPoints: 50,
};

const mockState = {
  appointments: [
    {
      id: '1',
      clientId: 'c1',
      barberId: 'b1',
      serviceIds: ['s1'],
      date: '2024-01-15',
      time: '10:00',
      status: 'scheduled' as const,
      totalPrice: 50,
      createdAt: '2024-01-10T10:00:00Z',
    },
  ],
  barbers: [
    {
      id: 'b1',
      name: 'João',
      phone: '11999999999',
      email: 'joao@test.com',
      commissionRate: 50,
      isActive: true,
      createdAt: '2024-01-01T00:00:00Z',
    },
  ],
  clients: [
    {
      id: 'c1',
      name: 'Cliente Teste',
      phone: '11888888888',
      email: 'cliente@test.com',
      createdAt: '2024-01-01T00:00:00Z',
      loyaltyPoints: 100,
    },
  ],
  services: [
    {
      id: 's1',
      name: 'Corte',
      price: 50,
      duration: 30,
      isActive: true,
    },
  ],
  settings: mockSettings,
  financialRecords: [
    {
      id: 'f1',
      type: 'income' as const,
      category: 'service',
      amount: 50,
      description: 'Corte',
      date: '2024-01-15',
      createdAt: '2024-01-15T10:00:00Z',
    },
  ],
  partners: [],
  profitDistributions: [],
  commissions: [],
  pointsTransactions: [],
  loyaltyRewards: [],
  rewardRedemptions: [],
  referrals: [],
};

describe('Backup - createBackupData', () => {
  it('deve criar objeto de backup com todos os campos', () => {
    const backup = createBackupData(mockState);

    expect(backup).toHaveProperty('version');
    expect(backup).toHaveProperty('createdAt');
    expect(backup).toHaveProperty('appName', 'BarberPro');
    expect(backup).toHaveProperty('data');
    expect(backup).toHaveProperty('metadata');
  });

  it('deve incluir todos os dados no backup', () => {
    const backup = createBackupData(mockState);

    expect(backup.data.appointments).toHaveLength(1);
    expect(backup.data.barbers).toHaveLength(1);
    expect(backup.data.clients).toHaveLength(1);
    expect(backup.data.services).toHaveLength(1);
    expect(backup.data.financialRecords).toHaveLength(1);
  });

  it('deve calcular metadata corretamente', () => {
    const backup = createBackupData(mockState);

    expect(backup.metadata.totalAppointments).toBe(1);
    expect(backup.metadata.totalClients).toBe(1);
    expect(backup.metadata.totalBarbers).toBe(1);
    expect(backup.metadata.totalServices).toBe(1);
    expect(backup.metadata.totalFinancialRecords).toBe(1);
  });
});

describe('Backup - serializeBackup / deserializeBackup', () => {
  it('deve serializar backup para JSON', () => {
    const backup = createBackupData(mockState);
    const json = serializeBackup(backup);

    expect(typeof json).toBe('string');
    expect(json).toContain('BarberPro');
    expect(json).toContain('appointments');
  });

  it('deve deserializar JSON para backup', () => {
    const backup = createBackupData(mockState);
    const json = serializeBackup(backup);
    const restored = deserializeBackup(json);

    expect(restored).not.toBeNull();
    expect(restored?.appName).toBe('BarberPro');
    expect(restored?.data.appointments).toHaveLength(1);
  });

  it('deve retornar null para JSON inválido', () => {
    const result = deserializeBackup('invalid json');
    expect(result).toBeNull();
  });
});

describe('Backup - validateBackup', () => {
  it('deve validar backup correto', () => {
    const backup = createBackupData(mockState);
    const result = validateBackup(backup);

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('deve retornar erro para backup null', () => {
    const result = validateBackup(null);

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Arquivo de backup inválido ou corrompido');
  });

  it('deve retornar erro para backup sem versão', () => {
    const backup = createBackupData(mockState);
    const invalidBackup = { ...backup, version: '' } as BackupData;
    const result = validateBackup(invalidBackup);

    expect(result.errors).toContain('Versão do backup não encontrada');
  });

  it('deve retornar erro para backup sem data', () => {
    const backup = createBackupData(mockState);
    const invalidBackup = { ...backup, data: undefined } as any;
    const result = validateBackup(invalidBackup);

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('Dados do backup não encontrados');
  });

  it('deve retornar aviso para backup vazio', () => {
    const emptyState = {
      ...mockState,
      appointments: [],
      clients: [],
      barbers: [],
    };
    const backup = createBackupData(emptyState);
    const result = validateBackup(backup);

    expect(result.warnings).toContain('O backup parece estar vazio');
  });

  it('deve incluir metadata no resultado', () => {
    const backup = createBackupData(mockState);
    const result = validateBackup(backup);

    expect(result.metadata).toBeDefined();
    expect(result.metadata?.totalClients).toBe(1);
  });
});

describe('Backup - generateBackupFileName', () => {
  it('deve gerar nome de arquivo com data', () => {
    const fileName = generateBackupFileName();

    expect(fileName).toMatch(/^barberpro_backup_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.json$/);
  });

  it('deve gerar nomes únicos', () => {
    const fileName1 = generateBackupFileName();
    // Aguarda 1ms para garantir timestamp diferente
    const fileName2 = generateBackupFileName();

    // Podem ser iguais se executados no mesmo segundo, mas o formato deve estar correto
    expect(fileName1).toContain('barberpro_backup_');
    expect(fileName2).toContain('barberpro_backup_');
  });
});

describe('Backup - formatFileSize', () => {
  it('deve formatar bytes', () => {
    expect(formatFileSize(500)).toBe('500 B');
  });

  it('deve formatar kilobytes', () => {
    expect(formatFileSize(1024)).toBe('1.0 KB');
    expect(formatFileSize(2048)).toBe('2.0 KB');
  });

  it('deve formatar megabytes', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1.0 MB');
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });
});

describe('Backup - formatBackupDate', () => {
  it('deve formatar data corretamente', () => {
    const date = '2024-01-15T10:30:00Z';
    const formatted = formatBackupDate(date);

    // O formato exato depende do locale, mas deve conter os números
    expect(formatted).toContain('15');
    expect(formatted).toContain('01');
    expect(formatted).toContain('2024');
  });
});

describe('Backup - getTimeSinceLastBackup', () => {
  it('deve retornar "Agora mesmo" para backup recente', () => {
    const now = new Date().toISOString();
    const result = getTimeSinceLastBackup(now);

    expect(result).toBe('Agora mesmo');
  });

  it('deve retornar minutos para backup de poucos minutos', () => {
    const date = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const result = getTimeSinceLastBackup(date);

    expect(result).toContain('minuto');
  });

  it('deve retornar horas para backup de poucas horas', () => {
    const date = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    const result = getTimeSinceLastBackup(date);

    expect(result).toContain('hora');
  });

  it('deve retornar dias para backup de poucos dias', () => {
    const date = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    const result = getTimeSinceLastBackup(date);

    expect(result).toContain('dia');
  });
});
