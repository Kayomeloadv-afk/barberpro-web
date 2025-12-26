import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { Platform } from 'react-native';
import {
  Appointment,
  Barber,
  Client,
  Service,
  ShopSettings,
  FinancialRecord,
  Partner,
  ProfitDistribution,
  Commission,
  PointsTransaction,
  LoyaltyReward,
  RewardRedemption,
  Referral,
} from '@/types';

/**
 * Estrutura do arquivo de backup
 */
export interface BackupData {
  version: string;
  createdAt: string;
  appName: string;
  data: {
    appointments: Appointment[];
    barbers: Barber[];
    clients: Client[];
    services: Service[];
    settings: ShopSettings;
    financialRecords: FinancialRecord[];
    partners: Partner[];
    profitDistributions: ProfitDistribution[];
    commissions: Commission[];
    pointsTransactions: PointsTransaction[];
    rewards: LoyaltyReward[];
    rewardRedemptions: RewardRedemption[];
    referrals: Referral[];
  };
  metadata: {
    totalAppointments: number;
    totalClients: number;
    totalBarbers: number;
    totalServices: number;
    totalFinancialRecords: number;
  };
}

/**
 * Resultado da validação do backup
 */
export interface BackupValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  metadata?: BackupData['metadata'];
}

/**
 * Informações do último backup
 */
export interface LastBackupInfo {
  date: string;
  size: number;
  itemCount: number;
}

const BACKUP_VERSION = '1.0.0';
const LAST_BACKUP_KEY = '@barberpro_last_backup';
const AUTO_BACKUP_KEY = '@barberpro_auto_backup_enabled';

/**
 * Cria um objeto de backup com todos os dados do aplicativo
 */
export function createBackupData(state: {
  appointments: Appointment[];
  barbers: Barber[];
  clients: Client[];
  services: Service[];
  settings: ShopSettings;
  financialRecords: FinancialRecord[];
  partners: Partner[];
  profitDistributions: ProfitDistribution[];
  commissions: Commission[];
  pointsTransactions: PointsTransaction[];
  loyaltyRewards: LoyaltyReward[];
  rewardRedemptions: RewardRedemption[];
  referrals: Referral[];
}): BackupData {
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

/**
 * Serializa os dados de backup para JSON
 */
export function serializeBackup(backupData: BackupData): string {
  return JSON.stringify(backupData, null, 2);
}

/**
 * Deserializa JSON para dados de backup
 */
export function deserializeBackup(jsonString: string): BackupData | null {
  try {
    const data = JSON.parse(jsonString);
    return data as BackupData;
  } catch (error) {
    console.error('Erro ao deserializar backup:', error);
    return null;
  }
}

/**
 * Valida a integridade dos dados de backup
 */
export function validateBackup(backup: BackupData | null): BackupValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!backup) {
    return {
      isValid: false,
      errors: ['Arquivo de backup inválido ou corrompido'],
      warnings: [],
    };
  }

  // Verifica campos obrigatórios
  if (!backup.version) {
    errors.push('Versão do backup não encontrada');
  }

  if (!backup.createdAt) {
    errors.push('Data de criação do backup não encontrada');
  }

  if (!backup.data) {
    errors.push('Dados do backup não encontrados');
    return { isValid: false, errors, warnings };
  }

  // Verifica estrutura dos dados
  const requiredFields = [
    'appointments',
    'barbers',
    'clients',
    'services',
    'settings',
    'financialRecords',
  ];

  for (const field of requiredFields) {
    if (!(field in backup.data)) {
      errors.push(`Campo obrigatório ausente: ${field}`);
    }
  }

  // Verifica arrays
  if (backup.data.appointments && !Array.isArray(backup.data.appointments)) {
    errors.push('Agendamentos devem ser um array');
  }

  if (backup.data.barbers && !Array.isArray(backup.data.barbers)) {
    errors.push('Barbeiros devem ser um array');
  }

  if (backup.data.clients && !Array.isArray(backup.data.clients)) {
    errors.push('Clientes devem ser um array');
  }

  if (backup.data.services && !Array.isArray(backup.data.services)) {
    errors.push('Serviços devem ser um array');
  }

  // Verifica versão do backup
  if (backup.version && backup.version !== BACKUP_VERSION) {
    warnings.push(`Versão do backup (${backup.version}) diferente da versão atual (${BACKUP_VERSION})`);
  }

  // Verifica se há dados
  if (
    backup.data.appointments?.length === 0 &&
    backup.data.clients?.length === 0 &&
    backup.data.barbers?.length === 0
  ) {
    warnings.push('O backup parece estar vazio');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    metadata: backup.metadata,
  };
}

/**
 * Gera nome do arquivo de backup
 */
export function generateBackupFileName(): string {
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0];
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
  return `barberpro_backup_${dateStr}_${timeStr}.json`;
}

/**
 * Exporta backup para arquivo e compartilha
 */
export async function exportBackup(backupData: BackupData): Promise<boolean> {
  try {
    const jsonString = serializeBackup(backupData);
    const fileName = generateBackupFileName();
    
    if (Platform.OS === 'web') {
      // Na web, cria um blob e faz download
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      // Salva informações do último backup
      await saveLastBackupInfo({
        date: backupData.createdAt,
        size: jsonString.length,
        itemCount: 
          backupData.metadata.totalAppointments +
          backupData.metadata.totalClients +
          backupData.metadata.totalBarbers +
          backupData.metadata.totalServices,
      });
      
      return true;
    }
    
    // Em dispositivos móveis, salva arquivo e compartilha
    const fileUri = `${FileSystem.documentDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, jsonString, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    
    // Verifica se pode compartilhar
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'application/json',
        dialogTitle: 'Exportar Backup',
        UTI: 'public.json',
      });
    }
    
    // Salva informações do último backup
    await saveLastBackupInfo({
      date: backupData.createdAt,
      size: jsonString.length,
      itemCount: 
        backupData.metadata.totalAppointments +
        backupData.metadata.totalClients +
        backupData.metadata.totalBarbers +
        backupData.metadata.totalServices,
    });
    
    return true;
  } catch (error) {
    console.error('Erro ao exportar backup:', error);
    return false;
  }
}

/**
 * Importa backup de arquivo
 */
export async function importBackup(): Promise<BackupData | null> {
  try {
    if (Platform.OS === 'web') {
      // Na web, usa input file
      return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        
        input.onchange = async (e) => {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) {
            resolve(null);
            return;
          }
          
          const reader = new FileReader();
          reader.onload = (event) => {
            const content = event.target?.result as string;
            const backup = deserializeBackup(content);
            resolve(backup);
          };
          reader.onerror = () => resolve(null);
          reader.readAsText(file);
        };
        
        input.click();
      });
    }
    
    // Em dispositivos móveis, usa DocumentPicker
    const result = await DocumentPicker.getDocumentAsync({
      type: 'application/json',
      copyToCacheDirectory: true,
    });
    
    if (result.canceled || !result.assets?.[0]) {
      return null;
    }
    
    const fileUri = result.assets[0].uri;
    const content = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.UTF8,
    });
    
    return deserializeBackup(content);
  } catch (error) {
    console.error('Erro ao importar backup:', error);
    return null;
  }
}

/**
 * Salva informações do último backup
 */
export async function saveLastBackupInfo(info: LastBackupInfo): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_BACKUP_KEY, JSON.stringify(info));
  } catch (error) {
    console.error('Erro ao salvar informações do backup:', error);
  }
}

/**
 * Obtém informações do último backup
 */
export async function getLastBackupInfo(): Promise<LastBackupInfo | null> {
  try {
    const data = await AsyncStorage.getItem(LAST_BACKUP_KEY);
    if (data) {
      return JSON.parse(data);
    }
    return null;
  } catch (error) {
    console.error('Erro ao obter informações do backup:', error);
    return null;
  }
}

/**
 * Verifica se o backup automático está habilitado
 */
export async function isAutoBackupEnabled(): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(AUTO_BACKUP_KEY);
    return value === 'true';
  } catch (error) {
    return false;
  }
}

/**
 * Define se o backup automático está habilitado
 */
export async function setAutoBackupEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(AUTO_BACKUP_KEY, enabled ? 'true' : 'false');
  } catch (error) {
    console.error('Erro ao salvar configuração de backup automático:', error);
  }
}

/**
 * Formata tamanho do arquivo para exibição
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  } else if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  } else {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}

/**
 * Formata data do backup para exibição
 */
export function formatBackupDate(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Calcula tempo desde o último backup
 */
export function getTimeSinceLastBackup(lastBackupDate: string): string {
  const now = new Date();
  const backupDate = new Date(lastBackupDate);
  const diffMs = now.getTime() - backupDate.getTime();
  
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 1) {
    return 'Agora mesmo';
  } else if (diffMinutes < 60) {
    return `${diffMinutes} minuto${diffMinutes > 1 ? 's' : ''} atrás`;
  } else if (diffHours < 24) {
    return `${diffHours} hora${diffHours > 1 ? 's' : ''} atrás`;
  } else if (diffDays < 7) {
    return `${diffDays} dia${diffDays > 1 ? 's' : ''} atrás`;
  } else {
    return formatBackupDate(lastBackupDate);
  }
}

// Chaves para histórico de backups
const BACKUP_HISTORY_KEY = '@barberpro_backup_history';
const AUTO_BACKUP_SETTINGS_KEY = '@barberpro_auto_backup_settings';

/**
 * Metadados do backup para histórico
 */
export interface BackupMetadata {
  id: string;
  name: string;
  createdAt: string;
  size: number;
  isAutoBackup: boolean;
  dataCount: {
    clients: number;
    barbers: number;
    appointments: number;
    services: number;
  };
}

/**
 * Configurações de backup automático
 */
export interface AutoBackupSettings {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
  lastBackupAt?: string;
  keepBackups: number;
}

/**
 * Gera ID único para backup
 */
const generateBackupId = (): string => {
  return `backup_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
};

/**
 * Salva backup no histórico
 */
export async function saveBackupToHistory(
  backupData: BackupData,
  name?: string,
  isAutoBackup: boolean = false
): Promise<BackupMetadata> {
  const backupId = generateBackupId();
  const jsonString = serializeBackup(backupData);
  
  // Salvar dados do backup
  await AsyncStorage.setItem(`@backup_data_${backupId}`, jsonString);
  
  // Criar metadados
  const metadata: BackupMetadata = {
    id: backupId,
    name: name || `Backup ${formatBackupDate(backupData.createdAt)}`,
    createdAt: backupData.createdAt,
    size: jsonString.length,
    isAutoBackup,
    dataCount: {
      clients: backupData.metadata.totalClients,
      barbers: backupData.metadata.totalBarbers,
      appointments: backupData.metadata.totalAppointments,
      services: backupData.metadata.totalServices,
    },
  };
  
  // Adicionar ao histórico
  const history = await getBackupHistory();
  history.unshift(metadata);
  
  // Manter apenas os últimos 20 backups
  const trimmedHistory = history.slice(0, 20);
  await AsyncStorage.setItem(BACKUP_HISTORY_KEY, JSON.stringify(trimmedHistory));
  
  return metadata;
}

/**
 * Obtém histórico de backups
 */
export async function getBackupHistory(): Promise<BackupMetadata[]> {
  try {
    const historyJson = await AsyncStorage.getItem(BACKUP_HISTORY_KEY);
    return historyJson ? JSON.parse(historyJson) : [];
  } catch {
    return [];
  }
}

/**
 * Carrega dados de um backup do histórico
 */
export async function loadBackupFromHistory(backupId: string): Promise<BackupData | null> {
  try {
    const backupJson = await AsyncStorage.getItem(`@backup_data_${backupId}`);
    if (!backupJson) return null;
    return deserializeBackup(backupJson);
  } catch {
    return null;
  }
}

/**
 * Exclui backup do histórico
 */
export async function deleteBackupFromHistory(backupId: string): Promise<void> {
  // Remover dados do backup
  await AsyncStorage.removeItem(`@backup_data_${backupId}`);
  
  // Atualizar histórico
  const history = await getBackupHistory();
  const updatedHistory = history.filter(b => b.id !== backupId);
  await AsyncStorage.setItem(BACKUP_HISTORY_KEY, JSON.stringify(updatedHistory));
}

/**
 * Obtém configurações de backup automático
 */
export async function getAutoBackupSettings(): Promise<AutoBackupSettings> {
  try {
    const settingsJson = await AsyncStorage.getItem(AUTO_BACKUP_SETTINGS_KEY);
    if (settingsJson) {
      return JSON.parse(settingsJson);
    }
  } catch {
    // Ignorar erro
  }
  
  // Configurações padrão
  return {
    enabled: false,
    frequency: 'weekly',
    keepBackups: 5,
  };
}

/**
 * Salva configurações de backup automático
 */
export async function saveAutoBackupSettings(settings: AutoBackupSettings): Promise<void> {
  await AsyncStorage.setItem(AUTO_BACKUP_SETTINGS_KEY, JSON.stringify(settings));
}

/**
 * Verifica se é hora de fazer backup automático
 */
export async function shouldRunAutoBackup(): Promise<boolean> {
  const settings = await getAutoBackupSettings();
  
  if (!settings.enabled) return false;
  if (!settings.lastBackupAt) return true;

  const lastBackup = new Date(settings.lastBackupAt);
  const now = new Date();
  const diffMs = now.getTime() - lastBackup.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  switch (settings.frequency) {
    case 'daily':
      return diffDays >= 1;
    case 'weekly':
      return diffDays >= 7;
    case 'monthly':
      return diffDays >= 30;
    default:
      return false;
  }
}

/**
 * Limpa backups automáticos antigos
 */
export async function cleanupOldAutoBackups(keepCount: number): Promise<void> {
  const history = await getBackupHistory();
  const autoBackups = history.filter(b => b.isAutoBackup);
  
  // Remover backups automáticos excedentes
  const toDelete = autoBackups.slice(keepCount);
  
  for (const backup of toDelete) {
    await deleteBackupFromHistory(backup.id);
  }
}

/**
 * Obtém estatísticas de backup
 */
export async function getBackupStats(): Promise<{
  totalBackups: number;
  autoBackups: number;
  manualBackups: number;
  lastBackupDate?: string;
  totalSize: number;
}> {
  const history = await getBackupHistory();
  
  const autoBackups = history.filter(b => b.isAutoBackup).length;
  const manualBackups = history.filter(b => !b.isAutoBackup).length;
  const totalSize = history.reduce((sum, b) => sum + b.size, 0);
  const lastBackupDate = history.length > 0 ? history[0].createdAt : undefined;

  return {
    totalBackups: history.length,
    autoBackups,
    manualBackups,
    lastBackupDate,
    totalSize,
  };
}
