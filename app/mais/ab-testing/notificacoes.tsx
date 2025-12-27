import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  RefreshControl,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import {
  ABTestNotification,
  ABTestNotificationSettings,
} from "@/types";
import {
  getABTestNotifications,
  getABTestNotificationSettings,
  saveABTestNotificationSettings,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  clearAllNotifications,
  formatNotificationType,
  getNotificationIcon,
  getNotificationColor,
} from "@/lib/ab-test-notifications";

export default function ABTestNotificationsScreen() {
  const router = useRouter();
  const colors = useColors();
  const [notifications, setNotifications] = useState<ABTestNotification[]>([]);
  const [settings, setSettings] = useState<ABTestNotificationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [notifs, setts] = await Promise.all([
        getABTestNotifications(),
        getABTestNotificationSettings(),
      ]);
      setNotifications(notifs);
      setSettings(setts);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleNotificationPress = async (notification: ABTestNotification) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    
    if (!notification.read) {
      await markNotificationAsRead(notification.id);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notification.id ? { ...n, read: true } : n
        )
      );
    }

    // Navegar para o teste
    router.push(`/mais/ab-testing/${notification.testId}` as any);
  };

  const handleMarkAllRead = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await markAllNotificationsAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleClearAll = () => {
    Alert.alert(
      "Limpar Notificações",
      "Tem certeza que deseja limpar todas as notificações?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Limpar",
          style: "destructive",
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await clearAllNotifications();
            setNotifications([]);
          },
        },
      ]
    );
  };

  const handleSettingChange = async (
    key: keyof ABTestNotificationSettings,
    value: boolean | number
  ) => {
    if (!settings) return;
    
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    await saveABTestNotificationSettings(updated);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Agora";
    if (diffMins < 60) return `${diffMins}min atrás`;
    if (diffHours < 24) return `${diffHours}h atrás`;
    if (diffDays < 7) return `${diffDays}d atrás`;

    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
    });
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (loading) {
    return (
      <ScreenContainer>
        <Stack.Screen
          options={{
            title: "Notificações A/B",
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} className="mr-4">
                <IconSymbol name="chevron.left" size={24} color={colors.primary} />
              </TouchableOpacity>
            ),
          }}
        />
        <View className="flex-1 items-center justify-center">
          <Text className="text-muted">Carregando...</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: "Notificações A/B",
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <IconSymbol name="chevron.left" size={24} color={colors.primary} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity
              onPress={() => setShowSettings(!showSettings)}
              className="ml-4"
            >
              <IconSymbol
                name="gearshape.fill"
                size={24}
                color={showSettings ? colors.primary : colors.muted}
              />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        className="flex-1"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Configurações */}
        {showSettings && settings && (
          <View className="p-4 bg-surface border-b border-border">
            <Text className="text-lg font-bold text-foreground mb-4">
              Configurações de Notificações
            </Text>

            <View className="space-y-4">
              {/* Ativar/Desativar */}
              <View className="flex-row items-center justify-between py-2">
                <View className="flex-1 mr-4">
                  <Text className="text-foreground font-medium">
                    Notificações Ativadas
                  </Text>
                  <Text className="text-muted text-sm">
                    Receber alertas sobre testes A/B
                  </Text>
                </View>
                <Switch
                  value={settings.enabled}
                  onValueChange={(v) => handleSettingChange("enabled", v)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>

              {/* Notificar Significância */}
              <View className="flex-row items-center justify-between py-2">
                <View className="flex-1 mr-4">
                  <Text className="text-foreground font-medium">
                    Significância Estatística
                  </Text>
                  <Text className="text-muted text-sm">
                    Alertar quando p-value menor que 0.05
                  </Text>
                </View>
                <Switch
                  value={settings.notifyOnSignificance}
                  onValueChange={(v) => handleSettingChange("notifyOnSignificance", v)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  disabled={!settings.enabled}
                />
              </View>

              {/* Notificar Marcos */}
              <View className="flex-row items-center justify-between py-2">
                <View className="flex-1 mr-4">
                  <Text className="text-foreground font-medium">
                    Marcos de Impressões
                  </Text>
                  <Text className="text-muted text-sm">
                    Alertar em 100, 500, 1000 impressões
                  </Text>
                </View>
                <Switch
                  value={settings.notifyOnMilestone}
                  onValueChange={(v) => handleSettingChange("notifyOnMilestone", v)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  disabled={!settings.enabled}
                />
              </View>

              {/* Notificar Conclusão */}
              <View className="flex-row items-center justify-between py-2">
                <View className="flex-1 mr-4">
                  <Text className="text-foreground font-medium">
                    Conclusão de Testes
                  </Text>
                  <Text className="text-muted text-sm">
                    Alertar quando teste for encerrado
                  </Text>
                </View>
                <Switch
                  value={settings.notifyOnCompletion}
                  onValueChange={(v) => handleSettingChange("notifyOnCompletion", v)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  disabled={!settings.enabled}
                />
              </View>
            </View>
          </View>
        )}

        {/* Ações */}
        {notifications.length > 0 && (
          <View className="flex-row justify-between p-4 border-b border-border">
            <TouchableOpacity
              onPress={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="flex-row items-center"
            >
              <IconSymbol
                name="checkmark.circle.fill"
                size={18}
                color={unreadCount > 0 ? colors.primary : colors.muted}
              />
              <Text
                className={`ml-2 ${
                  unreadCount > 0 ? "text-primary" : "text-muted"
                }`}
              >
                Marcar todas como lidas
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleClearAll}
              className="flex-row items-center"
            >
              <IconSymbol name="trash.fill" size={18} color={colors.error} />
              <Text className="ml-2 text-error">Limpar</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Lista de Notificações */}
        {notifications.length === 0 ? (
          <View className="flex-1 items-center justify-center py-20">
            <IconSymbol name="bell.fill" size={48} color={colors.muted} />
            <Text className="text-muted text-lg mt-4">
              Nenhuma notificação
            </Text>
            <Text className="text-muted text-center mt-2 px-8">
              Você receberá alertas quando seus testes A/B atingirem resultados significativos
            </Text>
          </View>
        ) : (
          <View className="p-4">
            {notifications.map((notification) => (
              <TouchableOpacity
                key={notification.id}
                onPress={() => handleNotificationPress(notification)}
                className={`mb-3 p-4 rounded-xl border ${
                  notification.read
                    ? "bg-surface border-border"
                    : "bg-primary/5 border-primary/20"
                }`}
                style={{
                  borderLeftWidth: 4,
                  borderLeftColor: getNotificationColor(notification.type),
                }}
              >
                <View className="flex-row items-start">
                  <Text className="text-2xl mr-3">
                    {getNotificationIcon(notification.type)}
                  </Text>
                  <View className="flex-1">
                    <View className="flex-row items-center justify-between mb-1">
                      <Text
                        className={`font-bold ${
                          notification.read ? "text-foreground" : "text-primary"
                        }`}
                        numberOfLines={1}
                      >
                        {notification.title}
                      </Text>
                      {!notification.read && (
                        <View
                          className="w-2 h-2 rounded-full ml-2"
                          style={{ backgroundColor: colors.primary }}
                        />
                      )}
                    </View>
                    <Text className="text-muted text-sm mb-2" numberOfLines={2}>
                      {notification.body}
                    </Text>
                    <View className="flex-row items-center justify-between">
                      <Text className="text-muted text-xs">
                        {notification.testName}
                      </Text>
                      <Text className="text-muted text-xs">
                        {formatDate(notification.sentAt)}
                      </Text>
                    </View>
                    {notification.pValue !== undefined && (
                      <View className="flex-row items-center mt-2">
                        <View
                          className="px-2 py-1 rounded-full mr-2"
                          style={{ backgroundColor: colors.success + "20" }}
                        >
                          <Text
                            className="text-xs font-medium"
                            style={{ color: colors.success }}
                          >
                            p-value: {notification.pValue.toFixed(3)}
                          </Text>
                        </View>
                        {notification.conversionRateImprovement !== undefined && (
                          <View
                            className="px-2 py-1 rounded-full"
                            style={{
                              backgroundColor:
                                notification.conversionRateImprovement > 0
                                  ? colors.success + "20"
                                  : colors.error + "20",
                            }}
                          >
                            <Text
                              className="text-xs font-medium"
                              style={{
                                color:
                                  notification.conversionRateImprovement > 0
                                    ? colors.success
                                    : colors.error,
                              }}
                            >
                              {notification.conversionRateImprovement > 0 ? "+" : ""}
                              {notification.conversionRateImprovement.toFixed(1)}%
                            </Text>
                          </View>
                        )}
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
