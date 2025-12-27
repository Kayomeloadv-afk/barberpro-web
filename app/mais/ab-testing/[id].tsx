import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Platform,
} from "react-native";
import { Stack, useRouter, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import {
  getABTest,
  calculateABTestResults,
  startABTest,
  pauseABTest,
  completeABTest,
  deleteABTest,
} from "@/lib/ab-testing";
import { ABTest, ABTestResult } from "@/types";
import { formatCurrency } from "@/lib/data-context";

export default function ABTestDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [test, setTest] = useState<ABTest | null>(null);
  const [result, setResult] = useState<ABTestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;

    try {
      const testData = await getABTest(id);
      setTest(testData);

      if (testData) {
        const resultData = await calculateABTestResults(id);
        setResult(resultData);
      }
    } catch (error) {
      console.error("Erro ao carregar teste:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleToggleTest = async () => {
    if (!test) return;

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    try {
      if (test.status === "running") {
        await pauseABTest(test.id);
      } else if (test.status === "draft" || test.status === "paused") {
        await startABTest(test.id);
      }
      loadData();
    } catch (error) {
      Alert.alert("Erro", "Não foi possível alterar o status do teste");
    }
  };

  const handleDeclareWinner = (variantId: string) => {
    if (!test) return;

    const variant = test.variants.find((v) => v.id === variantId);
    if (!variant) return;

    Alert.alert(
      "Declarar Vencedor",
      `Deseja declarar "${variant.name}" como vencedor e encerrar o teste?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Confirmar",
          onPress: async () => {
            if (Platform.OS !== "web") {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }
            await completeABTest(test.id, variantId);
            loadData();
          },
        },
      ]
    );
  };

  const handleDeleteTest = () => {
    if (!test) return;

    Alert.alert(
      "Excluir Teste",
      "Deseja excluir este teste? Esta ação não pode ser desfeita.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            if (Platform.OS !== "web") {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            }
            await deleteABTest(test.id);
            router.back();
          },
        },
      ]
    );
  };

  const getStatusColor = (status: ABTest["status"]) => {
    switch (status) {
      case "running":
        return colors.success;
      case "paused":
        return colors.warning;
      case "completed":
        return colors.primary;
      default:
        return colors.muted;
    }
  };

  const getStatusText = (status: ABTest["status"]) => {
    switch (status) {
      case "running":
        return "Em execução";
      case "paused":
        return "Pausado";
      case "completed":
        return "Concluído";
      default:
        return "Rascunho";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <ScreenContainer>
        <Stack.Screen
          options={{
            title: "Detalhes do Teste",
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

  if (!test) {
    return (
      <ScreenContainer>
        <Stack.Screen
          options={{
            title: "Teste não encontrado",
            headerLeft: () => (
              <TouchableOpacity onPress={() => router.back()} className="mr-4">
                <IconSymbol name="chevron.left" size={24} color={colors.primary} />
              </TouchableOpacity>
            ),
          }}
        />
        <View className="flex-1 items-center justify-center p-4">
          <IconSymbol name="exclamationmark.triangle.fill" size={48} color={colors.error} />
          <Text className="text-foreground font-semibold text-lg mt-4">
            Teste não encontrado
          </Text>
          <TouchableOpacity
            className="mt-4 px-6 py-3 rounded-full"
            style={{ backgroundColor: colors.primary }}
            onPress={() => router.back()}
          >
            <Text className="text-background font-semibold">Voltar</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          title: test.name,
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <IconSymbol name="chevron.left" size={24} color={colors.primary} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <TouchableOpacity onPress={handleDeleteTest} className="ml-4">
              <IconSymbol name="trash.fill" size={20} color={colors.error} />
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView
        className="flex-1 px-4"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Status e Controles */}
        <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <View
                className="px-3 py-1 rounded-full self-start"
                style={{ backgroundColor: getStatusColor(test.status) + "20" }}
              >
                <Text
                  className="text-sm font-medium"
                  style={{ color: getStatusColor(test.status) }}
                >
                  {getStatusText(test.status)}
                </Text>
              </View>
              {test.description && (
                <Text className="text-muted text-sm mt-2">{test.description}</Text>
              )}
            </View>

            {test.status !== "completed" && (
              <TouchableOpacity
                className="px-4 py-2 rounded-full flex-row items-center"
                style={{
                  backgroundColor:
                    test.status === "running" ? colors.warning : colors.success,
                }}
                onPress={handleToggleTest}
              >
                <IconSymbol
                  name={test.status === "running" ? "pause.fill" : "play.fill"}
                  size={16}
                  color="#fff"
                />
                <Text className="text-white font-medium ml-1">
                  {test.status === "running" ? "Pausar" : "Iniciar"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View className="flex-row">
            <View className="flex-1">
              <Text className="text-muted text-xs">Criado em</Text>
              <Text className="text-foreground text-sm">
                {formatDate(test.createdAt)}
              </Text>
            </View>
            {test.startedAt && (
              <View className="flex-1">
                <Text className="text-muted text-xs">Iniciado em</Text>
                <Text className="text-foreground text-sm">
                  {formatDate(test.startedAt)}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Métricas Gerais */}
        {result && (
          <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
            <Text className="text-foreground font-semibold mb-4">
              Métricas Gerais
            </Text>
            <View className="flex-row">
              <View className="flex-1 items-center">
                <Text className="text-muted text-xs">Impressões</Text>
                <Text className="text-foreground font-bold text-xl">
                  {result.totalImpressions}
                </Text>
              </View>
              <View className="flex-1 items-center">
                <Text className="text-muted text-xs">Conversões</Text>
                <Text className="text-foreground font-bold text-xl">
                  {result.totalConversions}
                </Text>
              </View>
              <View className="flex-1 items-center">
                <Text className="text-muted text-xs">Taxa Geral</Text>
                <Text className="text-foreground font-bold text-xl">
                  {result.overallConversionRate.toFixed(1)}%
                </Text>
              </View>
            </View>

            {/* Recomendação */}
            {result.recommendedAction !== "continue" && (
              <View
                className="mt-4 p-3 rounded-xl"
                style={{
                  backgroundColor:
                    result.recommendedAction === "declare_winner"
                      ? colors.success + "20"
                      : colors.warning + "20",
                }}
              >
                <View className="flex-row items-center">
                  <IconSymbol
                    name={
                      result.recommendedAction === "declare_winner"
                        ? "checkmark.circle.fill"
                        : "info.circle.fill"
                    }
                    size={20}
                    color={
                      result.recommendedAction === "declare_winner"
                        ? colors.success
                        : colors.warning
                    }
                  />
                  <Text
                    className="font-medium ml-2"
                    style={{
                      color:
                        result.recommendedAction === "declare_winner"
                          ? colors.success
                          : colors.warning,
                    }}
                  >
                    {result.recommendedAction === "declare_winner"
                      ? "Resultado significativo! Declare o vencedor."
                      : "Sem diferença significativa entre variantes."}
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* Resultados por Variante */}
        <View className="mb-4">
          <Text className="text-foreground font-semibold mb-3">
            Resultados por Variante
          </Text>

          {test.variants.map((variant, index) => {
            const variantResult = result?.variantResults.find(
              (r) => r.variantId === variant.id
            );
            const isWinner =
              test.winningVariantId === variant.id || variantResult?.isWinner;

            return (
              <View
                key={variant.id}
                className="bg-surface rounded-2xl p-4 mb-3 border"
                style={{
                  borderColor: isWinner ? colors.success : colors.border,
                  borderWidth: isWinner ? 2 : 1,
                }}
              >
                {/* Header */}
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-row items-center">
                    <View
                      className="w-10 h-10 rounded-full items-center justify-center mr-3"
                      style={{ backgroundColor: variant.buttonColor }}
                    >
                      <Text className="text-white font-bold text-lg">
                        {String.fromCharCode(65 + index)}
                      </Text>
                    </View>
                    <View>
                      <Text className="text-foreground font-semibold">
                        {variant.name}
                      </Text>
                      {index === 0 && (
                        <Text className="text-muted text-xs">Controle</Text>
                      )}
                    </View>
                  </View>
                  {isWinner && (
                    <View
                      className="px-3 py-1 rounded-full flex-row items-center"
                      style={{ backgroundColor: colors.success + "20" }}
                    >
                      <IconSymbol
                        name="trophy.fill"
                        size={14}
                        color={colors.success}
                      />
                      <Text
                        className="text-xs font-medium ml-1"
                        style={{ color: colors.success }}
                      >
                        Vencedor
                      </Text>
                    </View>
                  )}
                </View>

                {/* Métricas */}
                <View className="flex-row mb-3">
                  <View className="flex-1">
                    <Text className="text-muted text-xs">Impressões</Text>
                    <Text className="text-foreground font-semibold">
                      {variant.impressions}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-muted text-xs">Cliques</Text>
                    <Text className="text-foreground font-semibold">
                      {variant.clicks}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-muted text-xs">Conversões</Text>
                    <Text className="text-foreground font-semibold">
                      {variant.conversions}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-muted text-xs">Receita</Text>
                    <Text className="text-foreground font-semibold">
                      {formatCurrency(variant.revenue)}
                    </Text>
                  </View>
                </View>

                {/* Taxa de Conversão */}
                {variantResult && (
                  <View className="bg-background rounded-xl p-3">
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-muted text-sm">Taxa de Conversão</Text>
                      <Text className="text-foreground font-bold text-lg">
                        {variantResult.conversionRate.toFixed(2)}%
                      </Text>
                    </View>

                    {/* Barra de Progresso */}
                    <View className="h-2 bg-border rounded-full overflow-hidden">
                      <View
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(variantResult.conversionRate * 10, 100)}%`,
                          backgroundColor: variant.buttonColor,
                        }}
                      />
                    </View>

                    {/* Intervalo de Confiança */}
                    <Text className="text-muted text-xs mt-2">
                      IC {test.confidenceLevel}%: {variantResult.confidenceInterval[0].toFixed(2)}% -{" "}
                      {variantResult.confidenceInterval[1].toFixed(2)}%
                    </Text>

                    {/* Melhoria */}
                    {variantResult.improvement !== undefined && index > 0 && (
                      <View className="flex-row items-center mt-2">
                        <IconSymbol
                          name={
                            variantResult.improvement >= 0
                              ? "arrow.up"
                              : "arrow.down"
                          }
                          size={14}
                          color={
                            variantResult.improvement >= 0
                              ? colors.success
                              : colors.error
                          }
                        />
                        <Text
                          className="text-sm font-medium ml-1"
                          style={{
                            color:
                              variantResult.improvement >= 0
                                ? colors.success
                                : colors.error,
                          }}
                        >
                          {variantResult.improvement >= 0 ? "+" : ""}
                          {variantResult.improvement.toFixed(1)}% vs controle
                        </Text>
                        {variantResult.isStatisticallySignificant && (
                          <Text className="text-muted text-xs ml-2">
                            (significativo)
                          </Text>
                        )}
                      </View>
                    )}
                  </View>
                )}

                {/* Preview */}
                <View className="mt-3 pt-3 border-t border-border">
                  <Text className="text-muted text-xs mb-2">Preview:</Text>
                  <View className="bg-background rounded-lg p-3 items-center">
                    <Text className="text-foreground font-semibold text-center">
                      {variant.headlineText}
                    </Text>
                    <Text className="text-muted text-xs text-center mt-1">
                      {variant.subheadlineText}
                    </Text>
                    <View
                      className="mt-2 px-4 py-2 rounded-full"
                      style={{ backgroundColor: variant.buttonColor }}
                    >
                      <Text className="text-white text-sm font-medium">
                        {variant.buttonText}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Botão Declarar Vencedor */}
                {test.status === "running" &&
                  !test.winningVariantId &&
                  variantResult?.isStatisticallySignificant && (
                    <TouchableOpacity
                      className="mt-3 py-2 rounded-xl items-center"
                      style={{ backgroundColor: colors.success }}
                      onPress={() => handleDeclareWinner(variant.id)}
                    >
                      <Text className="text-white font-medium">
                        Declarar Vencedor
                      </Text>
                    </TouchableOpacity>
                  )}
              </View>
            );
          })}
        </View>

        {/* Significância Estatística */}
        {result && (
          <View className="bg-surface rounded-2xl p-4 mb-8 border border-border">
            <Text className="text-foreground font-semibold mb-3">
              Análise Estatística
            </Text>
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-muted">Nível de Confiança</Text>
              <Text className="text-foreground font-medium">
                {test.confidenceLevel}%
              </Text>
            </View>
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-muted">P-Value</Text>
              <Text className="text-foreground font-medium">
                {result.pValue?.toFixed(4) || "N/A"}
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-muted">Resultado Significativo</Text>
              <View
                className="px-2 py-1 rounded"
                style={{
                  backgroundColor: result.isSignificant
                    ? colors.success + "20"
                    : colors.warning + "20",
                }}
              >
                <Text
                  className="text-xs font-medium"
                  style={{
                    color: result.isSignificant ? colors.success : colors.warning,
                  }}
                >
                  {result.isSignificant ? "Sim" : "Não"}
                </Text>
              </View>
            </View>

            <View className="mt-4 p-3 bg-background rounded-xl">
              <Text className="text-muted text-xs leading-5">
                Um resultado é considerado estatisticamente significativo quando o
                p-value é menor que {((100 - test.confidenceLevel) / 100).toFixed(2)}.
                Isso indica que a diferença entre as variantes provavelmente não é
                por acaso.
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
