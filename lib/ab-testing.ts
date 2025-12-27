/**
 * Serviço de Testes A/B para Links de Agendamento
 * Permite criar e gerenciar testes com diferentes variantes de texto e aparência
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { ABTest, ABVariant, ABTestResult, ABSession, ABTestStatus } from "@/types";
import { checkTestForNotifications } from "./ab-test-notifications";

// Chaves de armazenamento
const STORAGE_KEYS = {
  TESTS: "@barberpro_ab_tests",
  SESSIONS: "@barberpro_ab_sessions",
  DEVICE_ID: "@barberpro_device_id",
};

// ==================== UTILITÁRIOS ====================

/**
 * Gera um ID único
 */
function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Obtém ou cria um ID de dispositivo único
 */
export async function getDeviceId(): Promise<string> {
  let deviceId = await AsyncStorage.getItem(STORAGE_KEYS.DEVICE_ID);
  if (!deviceId) {
    deviceId = generateId();
    await AsyncStorage.setItem(STORAGE_KEYS.DEVICE_ID, deviceId);
  }
  return deviceId;
}

/**
 * Cria uma variante padrão
 */
export function createDefaultVariant(name: string, isControl: boolean = false): ABVariant {
  return {
    id: generateId(),
    name,
    buttonText: isControl ? "Agendar Agora" : "Agendar Horário",
    buttonColor: isControl ? "#0a7ea4" : "#22C55E",
    headlineText: isControl ? "Agende seu horário" : "Reserve seu horário",
    subheadlineText: isControl 
      ? "Escolha o melhor horário para você" 
      : "Garanta seu atendimento",
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenue: 0,
    weight: 50,
  };
}

// ==================== GESTÃO DE TESTES ====================

/**
 * Obtém todos os testes A/B
 */
export async function getABTests(): Promise<ABTest[]> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.TESTS);
  return data ? JSON.parse(data) : [];
}

/**
 * Obtém um teste específico por ID
 */
export async function getABTest(testId: string): Promise<ABTest | null> {
  const tests = await getABTests();
  return tests.find((t) => t.id === testId) || null;
}

/**
 * Obtém o teste ativo (em execução)
 */
export async function getActiveTest(): Promise<ABTest | null> {
  const tests = await getABTests();
  return tests.find((t) => t.status === "running") || null;
}

/**
 * Cria um novo teste A/B
 */
export async function createABTest(
  name: string,
  description?: string,
  variants?: Partial<ABVariant>[]
): Promise<ABTest> {
  const now = new Date().toISOString();

  // Criar variantes padrão se não fornecidas
  const defaultVariants: ABVariant[] = variants
    ? variants.map((v, i) => ({
        ...createDefaultVariant(v.name || `Variante ${String.fromCharCode(65 + i)}`, i === 0),
        ...v,
        id: generateId(),
        impressions: 0,
        clicks: 0,
        conversions: 0,
        revenue: 0,
      }))
    : [
        createDefaultVariant("Controle (A)", true),
        createDefaultVariant("Variante B", false),
      ];

  const test: ABTest = {
    id: generateId(),
    name,
    description,
    status: "draft",
    variants: defaultVariants,
    confidenceLevel: 95,
    createdAt: now,
    updatedAt: now,
  };

  const tests = await getABTests();
  tests.push(test);
  await AsyncStorage.setItem(STORAGE_KEYS.TESTS, JSON.stringify(tests));

  return test;
}

/**
 * Atualiza um teste A/B
 */
export async function updateABTest(
  testId: string,
  updates: Partial<ABTest>
): Promise<ABTest | null> {
  const tests = await getABTests();
  const index = tests.findIndex((t) => t.id === testId);

  if (index === -1) return null;

  tests[index] = {
    ...tests[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  await AsyncStorage.setItem(STORAGE_KEYS.TESTS, JSON.stringify(tests));
  return tests[index];
}

/**
 * Inicia um teste A/B
 */
export async function startABTest(testId: string): Promise<ABTest | null> {
  // Pausar qualquer teste em execução
  const tests = await getABTests();
  for (const test of tests) {
    if (test.status === "running" && test.id !== testId) {
      await updateABTest(test.id, { status: "paused" });
    }
  }

  return updateABTest(testId, {
    status: "running",
    startedAt: new Date().toISOString(),
  });
}

/**
 * Pausa um teste A/B
 */
export async function pauseABTest(testId: string): Promise<ABTest | null> {
  return updateABTest(testId, { status: "paused" });
}

/**
 * Encerra um teste A/B e declara vencedor
 */
export async function completeABTest(
  testId: string,
  winningVariantId?: string
): Promise<ABTest | null> {
  return updateABTest(testId, {
    status: "completed",
    winningVariantId,
    endedAt: new Date().toISOString(),
  });
}

/**
 * Exclui um teste A/B
 */
export async function deleteABTest(testId: string): Promise<boolean> {
  const tests = await getABTests();
  const filtered = tests.filter((t) => t.id !== testId);

  if (filtered.length === tests.length) return false;

  await AsyncStorage.setItem(STORAGE_KEYS.TESTS, JSON.stringify(filtered));

  // Limpar sessões do teste
  const sessions = await getABSessions();
  const filteredSessions = sessions.filter((s) => s.testId !== testId);
  await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(filteredSessions));

  return true;
}

// ==================== VARIANTES ====================

/**
 * Adiciona uma variante a um teste
 */
export async function addVariant(
  testId: string,
  variant: Partial<ABVariant>
): Promise<ABTest | null> {
  const test = await getABTest(testId);
  if (!test || test.status === "running") return null;

  const newVariant: ABVariant = {
    ...createDefaultVariant(variant.name || `Variante ${String.fromCharCode(65 + test.variants.length)}`),
    ...variant,
    id: generateId(),
    impressions: 0,
    clicks: 0,
    conversions: 0,
    revenue: 0,
  };

  return updateABTest(testId, {
    variants: [...test.variants, newVariant],
  });
}

/**
 * Atualiza uma variante
 */
export async function updateVariant(
  testId: string,
  variantId: string,
  updates: Partial<ABVariant>
): Promise<ABTest | null> {
  const test = await getABTest(testId);
  if (!test) return null;

  const variants = test.variants.map((v) =>
    v.id === variantId ? { ...v, ...updates } : v
  );

  return updateABTest(testId, { variants });
}

/**
 * Remove uma variante
 */
export async function removeVariant(
  testId: string,
  variantId: string
): Promise<ABTest | null> {
  const test = await getABTest(testId);
  if (!test || test.status === "running" || test.variants.length <= 2) return null;

  const variants = test.variants.filter((v) => v.id !== variantId);
  return updateABTest(testId, { variants });
}

// ==================== DISTRIBUIÇÃO ====================

/**
 * Seleciona uma variante aleatoriamente baseado nos pesos
 */
export function selectVariant(variants: ABVariant[]): ABVariant {
  const totalWeight = variants.reduce((sum, v) => sum + v.weight, 0);
  let random = Math.random() * totalWeight;

  for (const variant of variants) {
    random -= variant.weight;
    if (random <= 0) return variant;
  }

  return variants[0];
}

/**
 * Obtém a variante para um dispositivo (mantém consistência)
 */
export async function getVariantForDevice(testId: string): Promise<ABVariant | null> {
  const test = await getABTest(testId);
  if (!test || test.status !== "running") return null;

  const deviceId = await getDeviceId();
  const sessions = await getABSessions();

  // Verificar se já tem uma sessão para este dispositivo/teste
  const existingSession = sessions.find(
    (s) => s.testId === testId && s.deviceId === deviceId
  );

  if (existingSession) {
    return test.variants.find((v) => v.id === existingSession.variantId) || null;
  }

  // Selecionar nova variante
  const variant = selectVariant(test.variants);

  // Criar sessão
  const session: ABSession = {
    id: generateId(),
    testId,
    variantId: variant.id,
    deviceId,
    impressionAt: new Date().toISOString(),
  };

  sessions.push(session);
  await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));

  // Incrementar impressões
  await incrementVariantMetric(testId, variant.id, "impressions");

  return variant;
}

// ==================== SESSÕES ====================

/**
 * Obtém todas as sessões
 */
export async function getABSessions(): Promise<ABSession[]> {
  const data = await AsyncStorage.getItem(STORAGE_KEYS.SESSIONS);
  return data ? JSON.parse(data) : [];
}

/**
 * Registra um clique
 */
export async function recordClick(testId: string, variantId: string): Promise<void> {
  const deviceId = await getDeviceId();
  const sessions = await getABSessions();

  const session = sessions.find(
    (s) => s.testId === testId && s.variantId === variantId && s.deviceId === deviceId
  );

  if (session && !session.clickedAt) {
    session.clickedAt = new Date().toISOString();
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    await incrementVariantMetric(testId, variantId, "clicks");
  }
}

/**
 * Registra uma conversão
 */
export async function recordConversion(
  testId: string,
  variantId: string,
  appointmentId: string,
  revenue: number
): Promise<void> {
  const deviceId = await getDeviceId();
  const sessions = await getABSessions();

  const session = sessions.find(
    (s) => s.testId === testId && s.variantId === variantId && s.deviceId === deviceId
  );

  if (session && !session.convertedAt) {
    session.convertedAt = new Date().toISOString();
    session.appointmentId = appointmentId;
    session.revenue = revenue;
    await AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    await incrementVariantMetric(testId, variantId, "conversions", 1, revenue);
    
    // Verificar se deve enviar notificação de significância
    await checkTestForNotifications(testId);
  }
}

/**
 * Incrementa uma métrica de variante
 */
async function incrementVariantMetric(
  testId: string,
  variantId: string,
  metric: "impressions" | "clicks" | "conversions",
  amount: number = 1,
  revenue: number = 0
): Promise<void> {
  const test = await getABTest(testId);
  if (!test) return;

  const variants = test.variants.map((v) => {
    if (v.id === variantId) {
      return {
        ...v,
        [metric]: v[metric] + amount,
        revenue: v.revenue + revenue,
      };
    }
    return v;
  });

  await updateABTest(testId, { variants });
}

// ==================== ANÁLISE ESTATÍSTICA ====================

/**
 * Calcula a taxa de conversão
 */
export function calculateConversionRate(conversions: number, impressions: number): number {
  if (impressions === 0) return 0;
  return (conversions / impressions) * 100;
}

/**
 * Calcula o intervalo de confiança (Wilson Score)
 */
export function calculateConfidenceInterval(
  conversions: number,
  impressions: number,
  confidenceLevel: number = 95
): [number, number] {
  if (impressions === 0) return [0, 0];

  const z = confidenceLevel === 99 ? 2.576 : confidenceLevel === 90 ? 1.645 : 1.96;
  const p = conversions / impressions;
  const n = impressions;

  const denominator = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denominator;
  const margin =
    (z * Math.sqrt((p * (1 - p) + (z * z) / (4 * n)) / n)) / denominator;

  return [
    Math.max(0, (center - margin) * 100),
    Math.min(100, (center + margin) * 100),
  ];
}

/**
 * Calcula o p-value usando teste qui-quadrado simplificado
 */
export function calculatePValue(
  conversionsA: number,
  impressionsA: number,
  conversionsB: number,
  impressionsB: number
): number {
  const totalConversions = conversionsA + conversionsB;
  const totalImpressions = impressionsA + impressionsB;

  if (totalImpressions === 0 || totalConversions === 0) return 1;

  const expectedRate = totalConversions / totalImpressions;
  const expectedA = expectedRate * impressionsA;
  const expectedB = expectedRate * impressionsB;

  if (expectedA === 0 || expectedB === 0) return 1;

  const chiSquare =
    Math.pow(conversionsA - expectedA, 2) / expectedA +
    Math.pow(conversionsB - expectedB, 2) / expectedB;

  // Aproximação do p-value para 1 grau de liberdade
  if (chiSquare < 0.455) return 0.5;
  if (chiSquare < 1.642) return 0.2;
  if (chiSquare < 2.706) return 0.1;
  if (chiSquare < 3.841) return 0.05;
  if (chiSquare < 6.635) return 0.01;
  return 0.001;
}

/**
 * Calcula os resultados de um teste A/B
 */
export async function calculateABTestResults(testId: string): Promise<ABTestResult | null> {
  const test = await getABTest(testId);
  if (!test) return null;

  const controlVariant = test.variants[0];
  const controlRate = calculateConversionRate(
    controlVariant.conversions,
    controlVariant.impressions
  );

  const variantResults = test.variants.map((variant, index) => {
    const conversionRate = calculateConversionRate(
      variant.conversions,
      variant.impressions
    );
    const confidenceInterval = calculateConfidenceInterval(
      variant.conversions,
      variant.impressions,
      test.confidenceLevel
    );

    let improvement: number | undefined;
    let pValue: number | undefined;
    let isStatisticallySignificant = false;

    if (index > 0 && controlRate > 0) {
      improvement = ((conversionRate - controlRate) / controlRate) * 100;
      pValue = calculatePValue(
        controlVariant.conversions,
        controlVariant.impressions,
        variant.conversions,
        variant.impressions
      );
      isStatisticallySignificant = pValue < (1 - test.confidenceLevel / 100);
    }

    return {
      variantId: variant.id,
      conversionRate,
      confidenceInterval,
      improvement,
      isWinner: false,
      isStatisticallySignificant,
    };
  });

  // Determinar vencedor
  const bestVariant = variantResults.reduce((best, current) =>
    current.conversionRate > best.conversionRate ? current : best
  );
  bestVariant.isWinner = true;

  const totalImpressions = test.variants.reduce((sum, v) => sum + v.impressions, 0);
  const totalConversions = test.variants.reduce((sum, v) => sum + v.conversions, 0);

  // Calcular p-value geral (controle vs melhor variante)
  const bestVariantData = test.variants.find((v) => v.id === bestVariant.variantId);
  const overallPValue = bestVariantData
    ? calculatePValue(
        controlVariant.conversions,
        controlVariant.impressions,
        bestVariantData.conversions,
        bestVariantData.impressions
      )
    : 1;

  const isSignificant = overallPValue < (1 - test.confidenceLevel / 100);

  let recommendedAction: "continue" | "declare_winner" | "no_difference" = "continue";
  if (totalImpressions >= (test.targetSampleSize || 100)) {
    if (isSignificant) {
      recommendedAction = "declare_winner";
    } else {
      recommendedAction = "no_difference";
    }
  }

  return {
    testId,
    variantResults,
    totalImpressions,
    totalConversions,
    overallConversionRate: calculateConversionRate(totalConversions, totalImpressions),
    pValue: overallPValue,
    isSignificant,
    recommendedAction,
  };
}

// ==================== TEMPLATES ====================

/**
 * Templates predefinidos de variantes
 */
export const VARIANT_TEMPLATES = {
  urgency: {
    name: "Urgência",
    buttonText: "Agendar Agora!",
    headlineText: "Últimos horários disponíveis",
    subheadlineText: "Não perca sua vaga",
    buttonColor: "#EF4444",
  },
  benefit: {
    name: "Benefício",
    buttonText: "Garantir Meu Horário",
    headlineText: "Atendimento premium",
    subheadlineText: "Profissionais especializados",
    buttonColor: "#8B5CF6",
  },
  social: {
    name: "Prova Social",
    buttonText: "Agendar Como +500 Clientes",
    headlineText: "A barbearia mais bem avaliada",
    subheadlineText: "Junte-se aos nossos clientes satisfeitos",
    buttonColor: "#F59E0B",
  },
  simple: {
    name: "Simples",
    buttonText: "Agendar",
    headlineText: "Agende seu horário",
    subheadlineText: "Rápido e fácil",
    buttonColor: "#0a7ea4",
  },
  discount: {
    name: "Desconto",
    buttonText: "Agendar com Desconto",
    headlineText: "Promoção especial",
    subheadlineText: "Aproveite condições exclusivas",
    buttonColor: "#22C55E",
  },
};

export type VariantTemplate = keyof typeof VARIANT_TEMPLATES;
