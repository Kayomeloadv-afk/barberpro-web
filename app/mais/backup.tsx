import { ScrollView, Text, View, TouchableOpacity, Alert, Switch, ActivityIndicator } from "react-native";
import { useState, useEffect, useCallback } from "react";
import { Stack } from "expo-router";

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
  LastBackupInfo,
} from "@/lib/backup";

export default function BackupScreen() {
  const colors = useColors();
  const { state, dispatch } = useData();
  
  const [lastBackup, setLastBackup] = useState<LastBackupInfo | null>(null);
  const [autoBackup, setAutoBackup] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Carrega informações do último backup
  useEffect(() => {
    loadBackupInfo();
  }, []);

  const loadBackupInfo = async () => {
    const info = await getLastBackupInfo();
    setLastBackup(info);
    
    const autoEnabled = await isAutoBackupEnabled();
    setAutoBackup(autoEnabled);
  };

  const handleExport = useCallback(async () => {
    setIsExporting(true);
    
    try {
      const backupData = createBackupData(state);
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
                Alert.alert(
                  'Confirmar Restauração',
                  `O backup contém:\n• ${validation.metadata?.totalClients || 0} clientes\n• ${validation.metadata?.totalBarbers || 0} barbeiros\n• ${validation.metadata?.totalAppointments || 0} agendamentos\n• ${validation.metadata?.totalServices || 0} serviços\n\nDeseja restaurar estes dados?`,
                  [
                    { text: 'Cancelar', style: 'cancel', onPress: () => setIsImporting(false) },
                    {
                      text: 'Restaurar',
                      onPress: () => restoreBackup(backup.data),
                    },
                  ]
                );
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

  const restoreBackup = useCallback(async (data: any) => {
    try {
      // Restaura todos os dados
      dispatch({ type: 'RESTORE_BACKUP', payload: data });
      
      Alert.alert(
        'Backup Restaurado!',
        'Seus dados foram restaurados com sucesso.',
        [{ text: 'OK' }]
      );
    } catch (error) {
      console.error('Erro ao restaurar:', error);
      Alert.alert('Erro', 'Ocorreu um erro ao restaurar o backup.');
    } finally {
      setIsImporting(false);
    }
  }, [dispatch]);

  const handleAutoBackupToggle = useCallback(async (value: boolean) => {
    setAutoBackup(value);
    await setAutoBackupEnabled(value);
    
    if (value) {
      Alert.alert(
        'Backup Automático Ativado',
        'Um backup será criado automaticamente a cada 7 dias quando você abrir o aplicativo.',
        [{ text: 'OK' }]
      );
    }
  }, []);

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
        >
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
                    Exportar Backup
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
                    Restaurar Backup
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Backup Automático */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 rounded-full bg-warning/10 items-center justify-center mr-3">
                  <IconSymbol name="clock.arrow.circlepath" size={20} color={colors.warning} />
                </View>
                <View className="flex-1">
                  <Text className="text-foreground font-semibold">Backup Automático</Text>
                  <Text className="text-muted text-sm">Cria backup a cada 7 dias</Text>
                </View>
              </View>
              <Switch
                value={autoBackup}
                onValueChange={handleAutoBackupToggle}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.background}
              />
            </View>
          </View>

          {/* Informações */}
          <View className="bg-primary/5 rounded-2xl p-4 border border-primary/20 mb-8">
            <Text className="text-foreground font-semibold mb-2">Dicas de Segurança</Text>
            <Text className="text-muted text-sm leading-5">
              • Faça backups regularmente para evitar perda de dados{'\n'}
              • Guarde o arquivo de backup em um local seguro (nuvem, email, etc.){'\n'}
              • Ao trocar de dispositivo, use o backup para transferir seus dados{'\n'}
              • O backup inclui todos os dados: clientes, barbeiros, agendamentos, financeiro e configurações
            </Text>
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
