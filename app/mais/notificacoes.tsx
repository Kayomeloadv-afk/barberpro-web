import { ScrollView, Text, View, TouchableOpacity, Switch, Alert } from "react-native";
import { useState, useEffect } from "react";
import { router, Stack } from 'expo-router';
import { Platform } from "react-native";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import {
  NotificationSettings,
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermissions,
  sendTestNotification,
  getScheduledNotifications,
  cancelAllNotifications,
} from "@/lib/notifications";

const REMINDER_OPTIONS = [
  { value: 1440, label: '24 horas antes (1 dia)', description: 'Lembrete no dia anterior', recommended: true },
  { value: 60, label: '1 hora antes', description: 'Lembrete próximo ao horário', recommended: true },
  { value: 30, label: '30 minutos antes', description: 'Lembrete de última hora' },
  { value: 15, label: '15 minutos antes', description: 'Lembrete imediato' },
];

export default function NotificacoesScreen() {
  const colors = useColors();
  const [settings, setSettings] = useState<NotificationSettings>({
    enabled: true,
    reminderTimes: [1440, 60], // 24h e 1h por padrão
    soundEnabled: true,
  });
  const [hasPermission, setHasPermission] = useState(false);
  const [scheduledCount, setScheduledCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setIsLoading(true);
    try {
      const savedSettings = await getNotificationSettings();
      setSettings(savedSettings);

      if (Platform.OS !== 'web') {
        const permission = await requestNotificationPermissions();
        setHasPermission(permission);

        const scheduled = await getScheduledNotifications();
        setScheduledCount(scheduled.length);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleEnabled = async (value: boolean) => {
    const newSettings = { ...settings, enabled: value };
    setSettings(newSettings);
    await saveNotificationSettings(newSettings);

    if (value && Platform.OS !== 'web') {
      const permission = await requestNotificationPermissions();
      setHasPermission(permission);
      if (!permission) {
        Alert.alert(
          'Permissão Necessária',
          'Para receber notificações, você precisa permitir nas configurações do dispositivo.'
        );
      }
    }
  };

  const handleToggleSound = async (value: boolean) => {
    const newSettings = { ...settings, soundEnabled: value };
    setSettings(newSettings);
    await saveNotificationSettings(newSettings);
  };

  const handleToggleReminderTime = async (minutes: number) => {
    let newTimes: number[];
    if (settings.reminderTimes.includes(minutes)) {
      newTimes = settings.reminderTimes.filter((t) => t !== minutes);
    } else {
      newTimes = [...settings.reminderTimes, minutes].sort((a, b) => b - a);
    }

    const newSettings = { ...settings, reminderTimes: newTimes };
    setSettings(newSettings);
    await saveNotificationSettings(newSettings);
  };

  const handleTestNotification = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Aviso', 'Notificações não estão disponíveis na versão web.');
      return;
    }

    if (!hasPermission) {
      const permission = await requestNotificationPermissions();
      if (!permission) {
        Alert.alert(
          'Permissão Necessária',
          'Permita notificações nas configurações do dispositivo.'
        );
        return;
      }
      setHasPermission(true);
    }

    await sendTestNotification();
    Alert.alert('Sucesso', 'Notificação de teste enviada!');
  };

  const handleClearAllNotifications = async () => {
    Alert.alert(
      'Limpar Notificações',
      'Deseja cancelar todas as notificações agendadas?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Limpar',
          style: 'destructive',
          onPress: async () => {
            await cancelAllNotifications();
            setScheduledCount(0);
            Alert.alert('Sucesso', 'Todas as notificações foram canceladas.');
          },
        },
      ]
    );
  };

  if (Platform.OS === 'web') {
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
            title: 'Notificações',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
          }}
        />
        <ScreenContainer className="items-center justify-center px-4">
          <IconSymbol name="bell.fill" size={48} color={colors.muted} />
          <Text className="text-foreground text-lg font-semibold mt-4 text-center">
            Notificações Push
          </Text>
          <Text className="text-muted text-center mt-2">
            As notificações push estão disponíveis apenas no aplicativo móvel.
            Escaneie o QR code para testar no seu dispositivo.
          </Text>
        </ScreenContainer>
      </>
    );
  }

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
          title: 'Notificações',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView 
          className="flex-1 px-4" 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        >
          {/* Permission Status */}
          {!hasPermission && settings.enabled && (
            <View className="bg-warning/10 rounded-2xl p-4 border border-warning/30 my-4">
              <View className="flex-row items-center">
                <IconSymbol name="exclamationmark.triangle.fill" size={24} color={colors.warning} />
                <View className="ml-3 flex-1">
                  <Text className="text-warning font-semibold">Permissão Necessária</Text>
                  <Text className="text-muted text-sm mt-1">
                    Permita notificações nas configurações do dispositivo para receber lembretes.
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Main Toggle */}
          <View className="mt-4 mb-6">
            <View className="flex-row items-center justify-between bg-surface rounded-2xl px-4 py-4 border border-border">
              <View className="flex-row items-center flex-1">
                <View
                  className="w-10 h-10 rounded-full items-center justify-center mr-4"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <IconSymbol name="bell.fill" size={20} color={colors.primary} />
                </View>
                <View className="flex-1">
                  <Text className="text-foreground font-semibold">Notificações</Text>
                  <Text className="text-muted text-sm">
                    Receber lembretes de agendamentos
                  </Text>
                </View>
              </View>
              <Switch
                value={settings.enabled}
                onValueChange={handleToggleEnabled}
                trackColor={{ false: colors.muted, true: colors.primary }}
                thumbColor={colors.background}
              />
            </View>
          </View>

          {settings.enabled && (
            <>
              {/* Reminder Times */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">
                  Horários de Lembrete
                </Text>
                <Text className="text-muted text-sm mb-4">
                  Selecione quando deseja receber os lembretes antes dos agendamentos.
                  Recomendamos manter os lembretes de 24h e 1h ativados.
                </Text>
                <View className="bg-surface rounded-2xl border border-border overflow-hidden">
                  {REMINDER_OPTIONS.map((option, index) => {
                    const isSelected = settings.reminderTimes.includes(option.value);
                    return (
                      <TouchableOpacity
                        key={option.value}
                        className={`flex-row items-center justify-between px-4 py-4 ${
                          index < REMINDER_OPTIONS.length - 1 ? 'border-b border-border' : ''
                        }`}
                        onPress={() => handleToggleReminderTime(option.value)}
                      >
                        <View className="flex-1 mr-4">
                          <View className="flex-row items-center">
                            <Text className="text-foreground font-medium">{option.label}</Text>
                            {option.recommended && (
                              <View className="ml-2 bg-primary/20 px-2 py-0.5 rounded-full">
                                <Text className="text-primary text-xs">Recomendado</Text>
                              </View>
                            )}
                          </View>
                          {option.description && (
                            <Text className="text-muted text-sm mt-1">{option.description}</Text>
                          )}
                        </View>
                        <View
                          className={`w-6 h-6 rounded-full items-center justify-center ${
                            isSelected ? 'bg-primary' : 'bg-muted/20 border border-border'
                          }`}
                        >
                          {isSelected && (
                            <IconSymbol name="checkmark" size={14} color={colors.background} />
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Sound Toggle */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Som</Text>
                <View className="flex-row items-center justify-between bg-surface rounded-2xl px-4 py-4 border border-border">
                  <View className="flex-row items-center flex-1">
                    <IconSymbol name="speaker.wave.2.fill" size={20} color={colors.muted} />
                    <Text className="text-foreground ml-3">Som de notificação</Text>
                  </View>
                  <Switch
                    value={settings.soundEnabled}
                    onValueChange={handleToggleSound}
                    trackColor={{ false: colors.muted, true: colors.primary }}
                    thumbColor={colors.background}
                  />
                </View>
              </View>

              {/* Scheduled Notifications Info */}
              <View className="bg-surface rounded-2xl p-4 border border-border mb-6">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-muted text-sm">Notificações Agendadas</Text>
                    <Text className="text-foreground text-2xl font-bold">{scheduledCount}</Text>
                  </View>
                  {scheduledCount > 0 && (
                    <TouchableOpacity
                      className="bg-error/10 px-3 py-2 rounded-lg active:opacity-80"
                      onPress={handleClearAllNotifications}
                    >
                      <Text className="text-error text-sm font-medium">Limpar</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Test Button */}
              <TouchableOpacity
                className="bg-primary rounded-xl py-4 items-center mb-8 active:opacity-80"
                onPress={handleTestNotification}
              >
                <Text className="text-background font-semibold text-lg">
                  Enviar Notificação de Teste
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Info */}
          <View className="bg-surface/50 rounded-2xl p-4 mb-8">
            <Text className="text-muted text-sm text-center">
              As notificações serão enviadas automaticamente para lembrar sobre os agendamentos
              nos horários configurados acima.
            </Text>
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
