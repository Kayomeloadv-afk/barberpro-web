import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Switch, RefreshControl } from "react-native";
import { useState, useEffect, useCallback } from "react";
import { router, Stack } from 'expo-router';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData } from "@/lib/data-context";
import {
  createBackupData,
  exportBackup,
  importBackup,
  validateBackup,
  getLastBackupInfo,
  isAutoBackupEnabled,
  setAutoBackupEnabled,
  formatFileSize,
  formatBackupDate,
  getTimeSinceLastBackup,
  getBackupHistory,
  saveBackupToHistory,
  loadBackupFromHistory,
  deleteBackupFromHistory,
  getAutoBackupSettings,
  saveAutoBackupSettings,
  cleanupOldAutoBackups,
  serializeBackup,
  deserializeBackup,
  LastBackupInfo,
  BackupMetadata,
  AutoBackupSettings,
} from "@/lib/backup";
import {
  signInWithGoogle,
  clearGoogleAuth,
  isConnectedToGoogleDrive,
  getStoredUser,
  getDriveSettings,
  saveDriveSettings,
  uploadBackupToDrive,
  listDriveBackups,
  downloadBackupFromDrive,
  deleteBackupFromDrive,
  formatDriveDate,
  formatDriveFileSize,
  GoogleUser,
  GoogleDriveSettings,
  DriveFile,
} from "@/lib/google-drive";

export default function BackupScreen() {
  const colors = useColors();
  const { state, dispatch } = useData();
  
  const [lastBackup, setLastBackup] = useState<LastBackupInfo | null>(null);
  const [autoBackup, setAutoBackup] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [backupHistory, setBackupHistory] = useState<BackupMetadata[]>([]);
  const [autoSettings, setAutoSettings] = useState<AutoBackupSettings>({
    enabled: false,
    frequency: 'weekly',
    keepBackups: 5,
  });

  // Google Drive states
  const [isConnectedDrive, setIsConnectedDrive] = useState(false);
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const [driveSettings, setDriveSettings] = useState<GoogleDriveSettings>({
    enabled: false,
    autoSync: false,
  });
  const [driveBackups, setDriveBackups] = useState<DriveFile[]>([]);
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [showDriveBackups, setShowDriveBackups] = useState(false);

  // Carrega informações do último backup
  useEffect(() => {
    loadBackupInfo();
    loadDriveInfo();
  }, []);

  const loadBackupInfo = async () => {
    const info = await getLastBackupInfo();
    setLastBackup(info);
    
    const autoEnabled = await isAutoBackupEnabled();
    setAutoBackup(autoEnabled);
    
    // Carregar histórico e configurações
    const history = await getBackupHistory();
    setBackupHistory(history);
    
    const settings = await getAutoBackupSettings();
    setAutoSettings(settings);
  };

  const loadDriveInfo = async () => {
    const connected = await isConnectedToGoogleDrive();
    setIsConnectedDrive(connected);
    
    if (connected) {
      const user = await getStoredUser();
      setGoogleUser(user);
      
      const settings = await getDriveSettings();
      setDriveSettings(settings);
      
      // Carregar lista de backups do Drive
      setIsLoadingDrive(true);
      const backups = await listDriveBackups();
      setDriveBackups(backups);
      setIsLoadingDrive(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBackupInfo();
    await loadDriveInfo();
    setRefreshing(false);
  };

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    
    try {
      const backupData = createBackupData(state);
      
      // Salvar no histórico
      await saveBackupToHistory(backupData, undefined, false);
      
      const success = await exportBackup(backupData);
      
      if (success) {
        await loadBackupInfo();
        Alert.alert(
          'Backup Exportado!',
          'Seu backup foi criado com sucesso. Guarde o arquivo em um local seguro.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Erro', 'Não foi possível exportar o backup. Tente novamente.');
      }
    } catch (error) {
      console.error('Erro ao exportar:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao exportar o backup.');
    } finally {
      setIsExporting(false);
    }
  }, [state]);

  const handleImport = useCallback(async () => {
    Alert.alert(
      'Restaurar Backup',
      'Atenção: Ao restaurar um backup, todos os dados atuais serão substituídos. Deseja continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar',
          style: 'destructive',
          onPress: async () => {
            setIsImporting(true);
            
            try {
              const backup = await importBackup();
              
              if (!backup) {
                Alert.alert('Cancelado', 'Nenhum arquivo foi selecionado.');
                setIsImporting(false);
                return;
              }
              
              const validation = validateBackup(backup);
              
              if (!validation.isValid) {
                Alert.alert(
                  'Backup Inválido',
                  `O arquivo de backup contém erros:\n\n${validation.errors.join('\n')}`,
                  [{ text: 'OK' }]
                );
                setIsImporting(false);
                return;
              }
              
              // Mostra avisos se houver
              if (validation.warnings.length > 0) {
                Alert.alert(
                  'Avisos',
                  `O backup contém alguns avisos:\n\n${validation.warnings.join('\n')}\n\nDeseja continuar mesmo assim?`,
                  [
                    { text: 'Cancelar', style: 'cancel', onPress: () => setIsImporting(false) },
                    {
                      text: 'Continuar',
                      onPress: () => restoreBackup(backup.data),
                    },
                  ]
                );
              } else {
                // Confirma restauração
                restoreBackup(backup.data);
              }
            } catch (error) {
              console.error('Erro ao importar:', error);
              Alert.alert('Erro', 'Ocorreu um erro ao importar o backup.');
              setIsImporting(false);
            }
          },
        },
      ]
    );
  }, []);

  const restoreBackup = async (data: any) => {
    dispatch({ type: 'RESTORE_BACKUP', payload: data });
    await loadBackupInfo();
    setIsImporting(false);
    Alert.alert(
      'Backup Restaurado!',
      'Seus dados foram restaurados com sucesso.',
      [{ text: 'OK' }]
    );
  };

  const handleAutoBackupToggle = async (value: boolean) => {
    setAutoBackup(value);
    await setAutoBackupEnabled(value);
    
    const newSettings = { ...autoSettings, enabled: value };
    setAutoSettings(newSettings);
    await saveAutoBackupSettings(newSettings);
    
    if (value) {
      Alert.alert(
        'Backup Automático Ativado',
        `Um backup será criado automaticamente ${autoSettings.frequency === 'daily' ? 'diariamente' : autoSettings.frequency === 'weekly' ? 'semanalmente' : 'mensalmente'} quando você abrir o aplicativo.`,
        [{ text: 'OK' }]
      );
    }
  };

  const handleFrequencyChange = async (frequency: 'daily' | 'weekly' | 'monthly') => {
    const newSettings = { ...autoSettings, frequency };
    setAutoSettings(newSettings);
    await saveAutoBackupSettings(newSettings);
  };

  const handleRestoreFromHistory = async (backup: BackupMetadata) => {
    Alert.alert(
      'Restaurar Backup',
      `Deseja restaurar o backup "${backup.name}"?\n\nIsso substituirá todos os dados atuais.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: async () => {
            setIsImporting(true);
            const backupData = await loadBackupFromHistory(backup.id);
            if (backupData) {
              dispatch({ type: 'RESTORE_BACKUP', payload: backupData.data });
              Alert.alert('Sucesso', 'Backup restaurado com sucesso!');
            } else {
              Alert.alert('Erro', 'Não foi possível carregar o backup.');
            }
            setIsImporting(false);
          },
        },
      ]
    );
  };

  const handleDeleteBackup = async (backup: BackupMetadata) => {
    Alert.alert(
      'Excluir Backup',
      `Deseja excluir o backup "${backup.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await deleteBackupFromHistory(backup.id);
            await loadBackupInfo();
          },
        },
      ]
    );
  };

  // ==================== GOOGLE DRIVE HANDLERS ====================

  const handleConnectGoogleDrive = async () => {
    setIsLoadingDrive(true);
    try {
      const result = await signInWithGoogle();
      if (result) {
        setGoogleUser(result.user);
        setIsConnectedDrive(true);
        
        // Carregar backups do Drive
        const backups = await listDriveBackups();
        setDriveBackups(backups);
        
        Alert.alert(
          'Conectado!',
          `Conta Google conectada: ${result.user.email}`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Configuração Necessária',
          'Para usar o Google Drive, é necessário configurar as credenciais OAuth do Google Cloud Console (Client ID). Entre em contato com o suporte para ativar esta funcionalidade.\n\nEnquanto isso, use o backup local para salvar seus dados.',
          [{ text: 'Entendi' }]
        );
      }
    } catch (error) {
      console.error('Erro ao conectar Google Drive:', error);
      Alert.alert(
        'Configuração Necessária',
        'O backup no Google Drive requer configuração de credenciais OAuth (Google Client ID). Esta funcionalidade precisa ser configurada no Google Cloud Console.\n\nUse o backup local como alternativa segura.',
        [{ text: 'Entendi' }]
      );
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const handleDisconnectGoogleDrive = async () => {
    Alert.alert(
      'Desconectar Google Drive',
      'Deseja desconectar sua conta Google? Os backups no Drive não serão excluídos.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Desconectar',
          style: 'destructive',
          onPress: async () => {
            await clearGoogleAuth();
            setIsConnectedDrive(false);
            setGoogleUser(null);
            setDriveBackups([]);
            setDriveSettings({ enabled: false, autoSync: false });
          },
        },
      ]
    );
  };

  const handleUploadToDrive = async () => {
    if (!isConnectedDrive) {
      Alert.alert('Erro', 'Conecte sua conta Google primeiro.');
      return;
    }

    setIsUploadingDrive(true);
    try {
      const backupData = createBackupData(state);
      const backupContent = serializeBackup(backupData);
      const fileName = `barberpro_backup_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      
      const result = await uploadBackupToDrive(backupContent, fileName);
      
      if (result) {
        // Atualizar lista de backups
        const backups = await listDriveBackups();
        setDriveBackups(backups);
        
        Alert.alert(
          'Backup Enviado!',
          'Seu backup foi salvo no Google Drive com sucesso.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Erro', 'Não foi possível enviar o backup para o Google Drive.');
      }
    } catch (error) {
      console.error('Erro ao enviar para Drive:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao enviar o backup.');
    } finally {
      setIsUploadingDrive(false);
    }
  };

  const handleRestoreFromDrive = async (file: DriveFile) => {
    Alert.alert(
      'Restaurar do Google Drive',
      `Deseja restaurar o backup "${file.name}"?\n\nIsso substituirá todos os dados atuais.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Restaurar',
          style: 'destructive',
          onPress: async () => {
            setIsImporting(true);
            try {
              const content = await downloadBackupFromDrive(file.id);
              if (content) {
                const backup = deserializeBackup(content);
                if (backup) {
                  const validation = validateBackup(backup);
                  if (validation.isValid) {
                    dispatch({ type: 'RESTORE_BACKUP', payload: backup.data });
                    Alert.alert('Sucesso', 'Backup restaurado com sucesso!');
                  } else {
                    Alert.alert('Erro', 'O arquivo de backup é inválido.');
                  }
                } else {
                  Alert.alert('Erro', 'Não foi possível ler o arquivo de backup.');
                }
              } else {
                Alert.alert('Erro', 'Não foi possível baixar o backup do Drive.');
              }
            } catch (error) {
              console.error('Erro ao restaurar do Drive:', error);
              Alert.alert('Erro', 'Ocorreu um erro ao restaurar o backup.');
            } finally {
              setIsImporting(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteFromDrive = async (file: DriveFile) => {
    Alert.alert(
      'Excluir do Google Drive',
      `Deseja excluir o backup "${file.name}" do Google Drive?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            const success = await deleteBackupFromDrive(file.id);
            if (success) {
              const backups = await listDriveBackups();
              setDriveBackups(backups);
            } else {
              Alert.alert('Erro', 'Não foi possível excluir o backup.');
            }
          },
        },
      ]
    );
  };

  const handleAutoSyncToggle = async (value: boolean) => {
    const newSettings = { ...driveSettings, autoSync: value };
    setDriveSettings(newSettings);
    await saveDriveSettings(newSettings);
    
    if (value) {
      Alert.alert(
        'Sincronização Automática',
        'Os backups automáticos serão enviados para o Google Drive.',
        [{ text: 'OK' }]
      );
    }
  };

  // Contagem de dados
  const dataCount = {
    appointments: state.appointments.length,
    clients: state.clients.length,
    barbers: state.barbers.length,
    services: state.services.length,
    financialRecords: state.financialRecords.length,
    total: state.appointments.length + state.clients.length + state.barbers.length + 
           state.services.length + state.financialRecords.length,
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          headerBackTitle: 'Voltar',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={{ marginLeft: 8 }}
              activeOpacity={0.7}
            >
              <IconSymbol name="chevron.left" size={24} color={colors.primary} />
            </TouchableOpacity>
          ),
          title: 'Backup e Restauração',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer>
        <ScrollView 
          className="flex-1 px-4 py-4"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {/* Google Drive */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="flex-row items-center mb-3">
              <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center mr-3">
                <IconSymbol name="icloud.fill" size={20} color={colors.primary} />
              </View>
              <View className="flex-1">
                <Text className="text-foreground font-semibold text-lg">Google Drive</Text>
                <Text className="text-muted text-sm">Salve backups na nuvem</Text>
              </View>
            </View>

            {isConnectedDrive && googleUser ? (
              <View className="gap-3">
                <View className="flex-row items-center bg-success/10 rounded-lg p-3">
                  <IconSymbol name="checkmark.circle.fill" size={20} color={colors.success} />
                  <View className="ml-3 flex-1">
                    <Text className="text-foreground font-medium">{googleUser.name}</Text>
                    <Text className="text-muted text-sm">{googleUser.email}</Text>
                  </View>
                </View>

                <View className="flex-row items-center justify-between py-2">
                  <View className="flex-1">
                    <Text className="text-foreground">Sincronização Automática</Text>
                    <Text className="text-muted text-sm">Enviar backups automáticos para o Drive</Text>
                  </View>
                  <Switch
                    value={driveSettings.autoSync}
                    onValueChange={handleAutoSyncToggle}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor={colors.background}
                  />
                </View>

                <TouchableOpacity
                  className="bg-primary rounded-xl py-3 items-center flex-row justify-center active:opacity-80"
                  onPress={handleUploadToDrive}
                  disabled={isUploadingDrive}
                >
                  {isUploadingDrive ? (
                    <ActivityIndicator color={colors.background} />
                  ) : (
                    <>
                      <IconSymbol name="icloud.and.arrow.up.fill" size={18} color={colors.background} />
                      <Text className="text-background font-semibold ml-2">
                        Enviar Backup para o Drive
                      </Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  className="flex-row items-center justify-between py-2"
                  onPress={() => setShowDriveBackups(!showDriveBackups)}
                >
                  <Text className="text-foreground font-medium">
                    Backups no Drive ({driveBackups.length})
                  </Text>
                  <IconSymbol 
                    name={showDriveBackups ? "chevron.up" : "chevron.down"} 
                    size={16} 
                    color={colors.muted} 
                  />
                </TouchableOpacity>

                {showDriveBackups && (
                  <View className="gap-2">
                    {isLoadingDrive ? (
                      <ActivityIndicator color={colors.primary} />
                    ) : driveBackups.length === 0 ? (
                      <Text className="text-muted text-center py-2">
                        Nenhum backup no Google Drive
                      </Text>
                    ) : (
                      driveBackups.slice(0, 5).map((file) => (
                        <View key={file.id} className="bg-background rounded-lg p-3 border border-border">
                          <View className="flex-row items-start justify-between">
                            <View className="flex-1">
                              <Text className="text-foreground font-medium" numberOfLines={1}>
                                {file.name}
                              </Text>
                              <Text className="text-muted text-sm">
                                {formatDriveDate(file.createdTime)} • {formatDriveFileSize(file.size)}
                              </Text>
                            </View>
                            <View className="flex-row gap-2">
                              <TouchableOpacity
                                className="p-2 bg-primary/10 rounded-lg"
                                onPress={() => handleRestoreFromDrive(file)}
                              >
                                <IconSymbol name="arrow.counterclockwise" size={16} color={colors.primary} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                className="p-2 bg-error/10 rounded-lg"
                                onPress={() => handleDeleteFromDrive(file)}
                              >
                                <IconSymbol name="trash.fill" size={16} color={colors.error} />
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                )}

                <TouchableOpacity
                  className="py-2"
                  onPress={handleDisconnectGoogleDrive}
                >
                  <Text className="text-error text-center">Desconectar conta Google</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                className="bg-surface border border-primary rounded-xl py-3 items-center flex-row justify-center active:opacity-80"
                onPress={handleConnectGoogleDrive}
                disabled={isLoadingDrive}
              >
                {isLoadingDrive ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <>
                    <IconSymbol name="person.badge.plus" size={18} color={colors.primary} />
                    <Text style={{ color: colors.primary }} className="font-semibold ml-2">
                      Conectar Google Drive
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Último Backup */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="flex-row items-center mb-3">
              <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center mr-3">
                <IconSymbol name="clock.fill" size={20} color={colors.primary} />
              </View>
              <Text className="text-foreground font-semibold text-lg">Último Backup</Text>
            </View>
            
            {lastBackup ? (
              <View className="gap-2">
                <View className="flex-row justify-between">
                  <Text className="text-muted">Data:</Text>
                  <Text className="text-foreground">{formatBackupDate(lastBackup.date)}</Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-muted">Tamanho:</Text>
                  <Text className="text-foreground">{formatFileSize(lastBackup.size)}</Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-muted">Itens:</Text>
                  <Text className="text-foreground">{lastBackup.itemCount} registros</Text>
                </View>
                <Text className="text-muted text-sm mt-2">
                  {getTimeSinceLastBackup(lastBackup.date)}
                </Text>
              </View>
            ) : (
              <Text className="text-muted">Nenhum backup realizado ainda</Text>
            )}
          </View>

          {/* Dados Atuais */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="flex-row items-center mb-3">
              <View className="w-10 h-10 rounded-full bg-success/10 items-center justify-center mr-3">
                <IconSymbol name="doc.text.fill" size={20} color={colors.success} />
              </View>
              <Text className="text-foreground font-semibold text-lg">Dados Atuais</Text>
            </View>
            
            <View className="gap-2">
              <View className="flex-row justify-between">
                <Text className="text-muted">Clientes:</Text>
                <Text className="text-foreground">{dataCount.clients}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-muted">Barbeiros:</Text>
                <Text className="text-foreground">{dataCount.barbers}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-muted">Serviços:</Text>
                <Text className="text-foreground">{dataCount.services}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-muted">Agendamentos:</Text>
                <Text className="text-foreground">{dataCount.appointments}</Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-muted">Registros Financeiros:</Text>
                <Text className="text-foreground">{dataCount.financialRecords}</Text>
              </View>
              <View className="flex-row justify-between pt-2 border-t border-border mt-2">
                <Text className="text-foreground font-semibold">Total:</Text>
                <Text className="text-foreground font-semibold">{dataCount.total} registros</Text>
              </View>
            </View>
          </View>

          {/* Ações */}
          <View className="gap-3 mb-4">
            <TouchableOpacity
              className="bg-primary rounded-xl py-4 items-center flex-row justify-center active:opacity-80"
              onPress={handleExport}
              disabled={isExporting}
            >
              {isExporting ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <>
                  <IconSymbol name="square.and.arrow.up.fill" size={20} color={colors.background} />
                  <Text className="text-background font-semibold text-lg ml-2">
                    Exportar Backup Local
                  </Text>
                </>
              )}
            </TouchableOpacity>
            
            <TouchableOpacity
              className="bg-surface rounded-xl py-4 items-center flex-row justify-center border border-primary active:opacity-80"
              onPress={handleImport}
              disabled={isImporting}
            >
              {isImporting ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <IconSymbol name="square.and.arrow.down.fill" size={20} color={colors.primary} />
                  <Text style={{ color: colors.primary }} className="font-semibold text-lg ml-2">
                    Restaurar Backup Local
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Backup Automático */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 rounded-full bg-warning/10 items-center justify-center mr-3">
                  <IconSymbol name="clock.arrow.circlepath" size={20} color={colors.warning} />
                </View>
                <View className="flex-1">
                  <Text className="text-foreground font-semibold">Backup Automático</Text>
                  <Text className="text-muted text-sm">Cria backup periodicamente</Text>
                </View>
              </View>
              <Switch
                value={autoBackup}
                onValueChange={handleAutoBackupToggle}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.background}
              />
            </View>
            
            {autoBackup && (
              <View className="mt-2">
                <Text className="text-muted text-sm mb-2">Frequência</Text>
                <View className="flex-row gap-2">
                  {(['daily', 'weekly', 'monthly'] as const).map((freq) => (
                    <TouchableOpacity
                      key={freq}
                      className={`flex-1 py-2 px-3 rounded-lg ${
                        autoSettings.frequency === freq
                          ? 'bg-primary'
                          : 'bg-background border border-border'
                      }`}
                      onPress={() => handleFrequencyChange(freq)}
                    >
                      <Text
                        className={`text-center text-sm font-medium ${
                          autoSettings.frequency === freq
                            ? 'text-white'
                            : 'text-foreground'
                        }`}
                      >
                        {freq === 'daily'
                          ? 'Diário'
                          : freq === 'weekly'
                          ? 'Semanal'
                          : 'Mensal'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}
          </View>

          {/* Histórico de Backups Locais */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="flex-row items-center mb-3">
              <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center mr-3">
                <IconSymbol name="doc.text.fill" size={20} color={colors.primary} />
              </View>
              <Text className="text-foreground font-semibold text-lg">Histórico Local</Text>
            </View>

            {backupHistory.length === 0 ? (
              <View className="py-4 items-center">
                <Text className="text-muted">Nenhum backup no histórico</Text>
                <Text className="text-muted text-sm text-center mt-1">
                  Crie seu primeiro backup para garantir a segurança dos dados
                </Text>
              </View>
            ) : (
              backupHistory.slice(0, 5).map((backup, index) => (
                <View
                  key={backup.id}
                  className={`py-3 ${
                    index < Math.min(backupHistory.length, 5) - 1 ? 'border-b border-border' : ''
                  }`}
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1">
                      <View className="flex-row items-center">
                        <Text className="text-foreground font-medium">
                          {backup.name}
                        </Text>
                        {backup.isAutoBackup && (
                          <View className="ml-2 bg-warning/20 px-2 py-0.5 rounded">
                            <Text className="text-warning text-xs">Auto</Text>
                          </View>
                        )}
                      </View>
                      <Text className="text-muted text-sm mt-1">
                        {formatBackupDate(backup.createdAt)} • {formatFileSize(backup.size)}
                      </Text>
                      <Text className="text-muted text-xs mt-1">
                        {backup.dataCount.clients} clientes • {backup.dataCount.barbers} barbeiros • {backup.dataCount.appointments} agendamentos
                      </Text>
                    </View>

                    <View className="flex-row gap-2">
                      <TouchableOpacity
                        className="p-2 bg-primary/10 rounded-lg active:opacity-80"
                        onPress={() => handleRestoreFromHistory(backup)}
                      >
                        <IconSymbol
                          name="arrow.counterclockwise"
                          size={18}
                          color={colors.primary}
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        className="p-2 bg-error/10 rounded-lg active:opacity-80"
                        onPress={() => handleDeleteBackup(backup)}
                      >
                        <IconSymbol
                          name="trash.fill"
                          size={18}
                          color={colors.error}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))
            )}
            
            {backupHistory.length > 5 && (
              <Text className="text-muted text-sm text-center mt-2">
                +{backupHistory.length - 5} backups anteriores
              </Text>
            )}
          </View>

          {/* Informações */}
          <View className="bg-primary/5 rounded-2xl p-4 border border-primary/20 mb-8">
            <Text className="text-foreground font-semibold mb-2">Dicas de Segurança</Text>
            <Text className="text-muted text-sm leading-5">
              • Conecte o Google Drive para backups automáticos na nuvem{'\n'}
              • Faça backups regularmente para evitar perda de dados{'\n'}
              • Guarde o arquivo de backup em um local seguro{'\n'}
              • Ao trocar de dispositivo, use o backup para transferir seus dados
            </Text>
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
