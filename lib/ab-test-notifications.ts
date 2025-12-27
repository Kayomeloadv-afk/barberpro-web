/**
 * Serviço de Notificações para Testes A/B
 * Monitora testes e envia alertas quando resultados significativos são atingidos
 */

import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ABTest,
  ABTestNotification,
  ABTestNotificationSettings,
  ABTestNotificationType,
} from "@/types";
import {
  getABTests,
  getABTest,
  calculateABTestResults,
  calculateConversionRate,
} from "./ab-testing";

// Chaves de armazenamento
const STORAGE_KEYS = {
  NOTIFICATION_SETTINGS: "@barberpro_ab_notification_settings",
  NOTIFICATIONS: "@barberpro_ab_notifications",
  NOTIFIED_TESTS: "@barberpro_ab_notified_tests", // Testes já notificados
};

// Configurações padrão
const DEFAULT_SETTINGS: ABTestNotificationSettings = {
  enabled: true,
  notifyOnSignificance: true,
  notifyOnMilestone: true,
  notifyOnCompletion: true,
  significanceThreshold: 0.05,
  minimumSampleSize: 100,
};

// Marcos de impressões para notificação
const IMPRESSION_MILESTONES = [100, 500, 1000, 5000, 10000];

// ==================== CONFIGURAÇÕES ====================

/**
 * Obtém as configurações de notificações de testes A/B
 */
export async function getABTestNotificationSettings(): Promise<ABTestNotificationSettings> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATION_SETTINGS);
    if (data) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
    }
  } catch (error) {
    console.error("Erro ao carregar configurações de notificações A/B:", error);
  }
  return DEFAULT_SETTINGS;
}

/**
 * Salva as configurações de notificações de testes A/B
 */
export async function saveABTestNotificationSettings(
  settings: Partial<ABTestNotificationSettings>
): Promise<void> {
  try {
    const current = await getABTestNotificationSettings();
    const updated = { ...current, ...settings };
    await AsyncStorage.setItem(
      STORAGE_KEYS.NOTIFICATION_SETTINGS,
      JSON.stringify(updated)
    );
  } catch (error) {
    console.error("Erro ao salvar configurações de notificações A/B:", error);
  }
}

// ==================== NOTIFICAÇÕES ====================

/**
 * Obtém todas as notificações de testes A/B
 */
export async function getABTestNotifications(): Promise<ABTestNotification[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFICATIONS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error("Erro ao carregar notificações A/B:", error);
    return [];
  }
}

/**
 * Salva uma nova notificação
 */
async function saveNotification(
  notification: ABTestNotification
): Promise<void> {
  try {
    const notifications = await getABTestNotifications();
    notifications.unshift(notification); // Adiciona no início
    // Manter apenas as últimas 50 notificações
    const trimmed = notifications.slice(0, 50);
    await AsyncStorage.setItem(
      STORAGE_KEYS.NOTIFICATIONS,
      JSON.stringify(trimmed)
    );
  } catch (error) {
    console.error("Erro ao salvar notificação A/B:", error);
  }
}

/**
 * Marca uma notificação como lida
 */
export async function markNotificationAsRead(
  notificationId: string
): Promise<void> {
  try {
    const notifications = await getABTestNotifications();
    const updated = notifications.map((n) =>
      n.id === notificationId
        ? { ...n, read: true, readAt: new Date().toISOString() }
        : n
    );
    await AsyncStorage.setItem(
      STORAGE_KEYS.NOTIFICATIONS,
      JSON.stringify(updated)
    );
  } catch (error) {
    console.error("Erro ao marcar notificação como lida:", error);
  }
}

/**
 * Marca todas as notificações como lidas
 */
export async function markAllNotificationsAsRead(): Promise<void> {
  try {
    const notifications = await getABTestNotifications();
    const now = new Date().toISOString();
    const updated = notifications.map((n) => ({
      ...n,
      read: true,
      readAt: n.readAt || now,
    }));
    await AsyncStorage.setItem(
      STORAGE_KEYS.NOTIFICATIONS,
      JSON.stringify(updated)
    );
  } catch (error) {
    console.error("Erro ao marcar todas notificações como lidas:", error);
  }
}

/**
 * Obtém contagem de notificações não lidas
 */
export async function getUnreadNotificationCount(): Promise<number> {
  const notifications = await getABTestNotifications();
  return notifications.filter((n) => !n.read).length;
}

/**
 * Limpa todas as notificações
 */
export async function clearAllNotifications(): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify([]));
  } catch (error) {
    console.error("Erro ao limpar notificações:", error);
  }
}

// ==================== RASTREAMENTO DE NOTIFICAÇÕES ENVIADAS ====================

interface NotifiedTestRecord {
  testId: string;
  significanceNotified: boolean;
  milestonesNotified: number[]; // Marcos já notificados
  completionNotified: boolean;
}

/**
 * Obtém registro de testes já notificados
 */
async function getNotifiedTests(): Promise<NotifiedTestRecord[]> {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTIFIED_TESTS);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
}

/**
 * Salva registro de testes notificados
 */
async function saveNotifiedTests(records: NotifiedTestRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEYS.NOTIFIED_TESTS,
      JSON.stringify(records)
    );
  } catch (error) {
    console.error("Erro ao salvar registro de testes notificados:", error);
  }
}

/**
 * Obtém ou cria registro de um teste
 */
async function getOrCreateTestRecord(
  testId: string
): Promise<NotifiedTestRecord> {
  const records = await getNotifiedTests();
  let record = records.find((r) => r.testId === testId);
  if (!record) {
    record = {
      testId,
      significanceNotified: false,
      milestonesNotified: [],
      completionNotified: false,
    };
    records.push(record);
    await saveNotifiedTests(records);
  }
  return record;
}

/**
 * Atualiza registro de um teste
 */
async function updateTestRecord(
  testId: string,
  updates: Partial<NotifiedTestRecord>
): Promise<void> {
  const records = await getNotifiedTests();
  const index = records.findIndex((r) => r.testId === testId);
  if (index >= 0) {
    records[index] = { ...records[index], ...updates };
    await saveNotifiedTests(records);
  }
}

// ==================== ENVIO DE NOTIFICAÇÕES ====================

/**
 * Gera um ID único para notificação
 */
function generateNotificationId(): string {
  return `abn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Envia uma notificação push
 */
async function sendPushNotification(
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  if (Platform.OS === "web") {
    console.log("Notificação A/B (web):", title, body);
    return;
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
        data: data || {},
      },
      trigger: null, // Enviar imediatamente
    });
  } catch (error) {
    console.error("Erro ao enviar notificação push:", error);
  }
}

/**
 * Cria e envia uma notificação de teste A/B
 */
async function createAndSendNotification(
  test: ABTest,
  type: ABTestNotificationType,
  title: string,
  body: string,
  extraData?: {
    winningVariantName?: string;
    conversionRateImprovement?: number;
    pValue?: number;
  }
): Promise<void> {
  const notification: ABTestNotification = {
    id: generateNotificationId(),
    testId: test.id,
    testName: test.name,
    type,
    title,
    body,
    winningVariantName: extraData?.winningVariantName,
    conversionRateImprovement: extraData?.conversionRateImprovement,
    pValue: extraData?.pValue,
    confidenceLevel: test.confidenceLevel,
    read: false,
    sentAt: new Date().toISOString(),
  };

  // Salvar notificação no histórico
  await saveNotification(notification);

  // Enviar push notification
  await sendPushNotification(title, body, {
    type: "ab_test",
    testId: test.id,
    notificationType: type,
  });
}

// ==================== VERIFICAÇÃO DE TESTES ====================

/**
 * Verifica um teste específico e envia notificações se necessário
 */
export async function checkTestForNotifications(testId: string): Promise<void> {
  const settings = await getABTestNotificationSettings();
  if (!settings.enabled) return;

  const test = await getABTest(testId);
  if (!test || test.status !== "running") return;

  const record = await getOrCreateTestRecord(testId);
  const results = await calculateABTestResults(testId);
  if (!results) return;

  const totalImpressions = results.totalImpressions;

  // 1. Verificar marcos de impressões
  if (settings.notifyOnMilestone) {
    for (const milestone of IMPRESSION_MILESTONES) {
      if (
        totalImpressions >= milestone &&
        !record.milestonesNotified.includes(milestone)
      ) {
        await createAndSendNotification(
          test,
          "milestone_reached",
          `🎯 Marco atingido: ${milestone.toLocaleString()} impressões`,
          `O teste "${test.name}" alcançou ${milestone.toLocaleString()} impressões. Taxa de conversão atual: ${results.overallConversionRate.toFixed(1)}%`
        );

        record.milestonesNotified.push(milestone);
        await updateTestRecord(testId, {
          milestonesNotified: record.milestonesNotified,
        });
      }
    }
  }

  // 2. Verificar significância estatística
  if (
    settings.notifyOnSignificance &&
    !record.significanceNotified &&
    totalImpressions >= settings.minimumSampleSize
  ) {
    if (results.isSignificant && results.pValue !== undefined) {
      const winningVariant = results.variantResults.find((v) => v.isWinner);
      const winningVariantData = test.variants.find(
        (v) => v.id === winningVariant?.variantId
      );

      if (winningVariant && winningVariantData) {
        const improvement = winningVariant.improvement || 0;
        const improvementText =
          improvement > 0
            ? `+${improvement.toFixed(1)}%`
            : `${improvement.toFixed(1)}%`;

        await createAndSendNotification(
          test,
          "significance_reached",
          `🏆 Resultado significativo encontrado!`,
          `O teste "${test.name}" atingiu significância estatística. A variante "${winningVariantData.name}" está ${improvementText} melhor que o controle (p-value: ${results.pValue.toFixed(3)}).`,
          {
            winningVariantName: winningVariantData.name,
            conversionRateImprovement: improvement,
            pValue: results.pValue,
          }
        );

        await updateTestRecord(testId, { significanceNotified: true });
      }
    }
  }

  // 3. Verificar se atingiu tamanho de amostra alvo sem diferença significativa
  if (
    settings.notifyOnSignificance &&
    !record.significanceNotified &&
    test.targetSampleSize &&
    totalImpressions >= test.targetSampleSize &&
    !results.isSignificant
  ) {
    await createAndSendNotification(
      test,
      "no_difference",
      `📊 Teste concluído sem diferença significativa`,
      `O teste "${test.name}" atingiu ${totalImpressions.toLocaleString()} impressões sem encontrar diferença estatisticamente significativa entre as variantes.`
    );

    await updateTestRecord(testId, { significanceNotified: true });
  }
}

/**
 * Verifica todos os testes ativos e envia notificações se necessário
 */
export async function checkAllTestsForNotifications(): Promise<void> {
  const settings = await getABTestNotificationSettings();
  if (!settings.enabled) return;

  const tests = await getABTests();
  const runningTests = tests.filter((t) => t.status === "running");

  for (const test of runningTests) {
    await checkTestForNotifications(test.id);
  }
}

/**
 * Notifica quando um teste é concluído
 */
export async function notifyTestCompletion(
  testId: string,
  winningVariantId?: string
): Promise<void> {
  const settings = await getABTestNotificationSettings();
  if (!settings.enabled || !settings.notifyOnCompletion) return;

  const test = await getABTest(testId);
  if (!test) return;

  const record = await getOrCreateTestRecord(testId);
  if (record.completionNotified) return;

  const results = await calculateABTestResults(testId);
  if (!results) return;

  if (winningVariantId) {
    const winningVariant = test.variants.find((v) => v.id === winningVariantId);
    const winningResult = results.variantResults.find(
      (v) => v.variantId === winningVariantId
    );

    if (winningVariant && winningResult) {
      await createAndSendNotification(
        test,
        "winner_declared",
        `🏆 Vencedor declarado: ${winningVariant.name}`,
        `O teste "${test.name}" foi concluído. A variante "${winningVariant.name}" foi declarada vencedora com taxa de conversão de ${winningResult.conversionRate.toFixed(1)}%.`,
        {
          winningVariantName: winningVariant.name,
          conversionRateImprovement: winningResult.improvement,
        }
      );
    }
  } else {
    await createAndSendNotification(
      test,
      "test_completed",
      `✅ Teste concluído`,
      `O teste "${test.name}" foi encerrado. Taxa de conversão geral: ${results.overallConversionRate.toFixed(1)}%.`
    );
  }

  await updateTestRecord(testId, { completionNotified: true });
}

// ==================== FORMATAÇÃO ====================

/**
 * Formata o tipo de notificação para exibição
 */
export function formatNotificationType(type: ABTestNotificationType): string {
  const types: Record<ABTestNotificationType, string> = {
    significance_reached: "Significância Atingida",
    milestone_reached: "Marco Atingido",
    test_completed: "Teste Concluído",
    winner_declared: "Vencedor Declarado",
    no_difference: "Sem Diferença",
  };
  return types[type] || type;
}

/**
 * Obtém o ícone para o tipo de notificação
 */
export function getNotificationIcon(type: ABTestNotificationType): string {
  const icons: Record<ABTestNotificationType, string> = {
    significance_reached: "🏆",
    milestone_reached: "🎯",
    test_completed: "✅",
    winner_declared: "🏆",
    no_difference: "📊",
  };
  return icons[type] || "📊";
}

/**
 * Obtém a cor para o tipo de notificação
 */
export function getNotificationColor(type: ABTestNotificationType): string {
  const colors: Record<ABTestNotificationType, string> = {
    significance_reached: "#22C55E", // Verde
    milestone_reached: "#3B82F6", // Azul
    test_completed: "#6B7280", // Cinza
    winner_declared: "#F59E0B", // Amarelo/Dourado
    no_difference: "#6B7280", // Cinza
  };
  return colors[type] || "#6B7280";
}
