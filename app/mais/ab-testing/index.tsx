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
import { Stack, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import {
  getABTests,
  startABTest,
  pauseABTest,
  deleteABTest,
  calculateABTestResults,
} from "@/lib/ab-testing";
import { getUnreadNotificationCount } from "@/lib/ab-test-notifications";
import { ABTest, ABTestResult } from "@/types";

export default function ABTestingScreen() {
  const colors = useColors();
  const router = useRouter();
  const [tests, setTests] = useState<ABTest[]>([]);
  const [results, setResults] = useState<Record<string, ABTestResult>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadData = useCallback(async () => {
    try {
      const testsData = await getABTests();
      setTests(testsData);

      // Carregar resultados para cada teste
      const resultsMap: Record<string, ABTestResult> = {};
      for (const test of testsData) {
        const result = await calculateABTestResults(test.id);
        if (result) {
          resultsMap[test.id] = result;
        }
      }
      setResults(resultsMap);

      // Carregar contagem de notificações não lidas
      const count = await getUnreadNotificationCount();
      setUnreadCount(count);
    } catch (error) {
      console.error("Erro ao carregar testes:", error);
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

  const handleToggleTest = async (test: ABTest) => {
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

  const handleDeleteTest = (test: ABTest) => {
    Alert.alert(
      "Excluir Teste",
      `Deseja excluir o teste "${test.name}"? Esta ação não pode ser desfeita.`,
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
            loadData();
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
    });
  };

  if (loading) {
    return (
      <ScreenContainer>
        <Stack.Screen
          options={{
            title: "Testes A/B",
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
          title: "Testes A/B",
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} className="mr-4">
              <IconSymbol name="chevron.left" size={24} color={colors.primary} />
            </TouchableOpacity>
          ),
          headerRight: () => (
            <View className="flex-row items-center">
              <TouchableOpacity
                onPress={() => router.push("/mais/ab-testing/notificacoes" as any)}
                className="mr-4 relative"
              >
                <IconSymbol name="bell.fill" size={22} color={colors.muted} />
                {unreadCount > 0 && (
                  <View
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full items-center justify-center"
                    style={{ backgroundColor: colors.error }}
                  >
                    <Text className="text-white text-xs font-bold">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.push("/mais/ab-testing/novo" as any)}
              >
                <IconSymbol name="plus" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      <ScrollView
        className="flex-1 px-4"
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header Info */}
        <View className="bg-surface rounded-2xl p-4 mb-4 border border-border">
          <View className="flex-row items-center mb-2">
            <IconSymbol name="chart.bar.fill" size={20} color={colors.primary} />
            <Text className="text-foreground font-semibold ml-2">
              O que são Testes A/B?
            </Text>
          </View>
          <Text className="text-muted text-sm leading-5">
            Testes A/B permitem comparar diferentes versões da sua página de agendamento
            para descobrir qual converte mais clientes. Crie variantes com textos e
            cores diferentes e deixe os dados mostrarem qual funciona melhor.
          </Text>
        </View>

        {/* Lista de Testes */}
        {tests.length === 0 ? (
          <View className="bg-surface rounded-2xl p-8 items-center border border-border">
            <IconSymbol
              name="chart.bar.fill"
              size={48}
              color={colors.muted}
            />
            <Text className="text-foreground font-semibold text-lg mt-4">
              Nenhum teste criado
            </Text>
            <Text className="text-muted text-center mt-2">
              Crie seu primeiro teste A/B para otimizar suas conversões
            </Text>
            <TouchableOpacity
              className="mt-4 px-6 py-3 rounded-full"
              style={{ backgroundColor: colors.primary }}
              onPress={() => router.push("/mais/ab-testing/novo" as any)}
            >
              <Text className="text-background font-semibold">Criar Teste</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View className="gap-3 pb-8">
            {tests.map((test) => {
              const result = results[test.id];
              return (
                <TouchableOpacity
                  key={test.id}
                  className="bg-surface rounded-2xl p-4 border border-border"
                  onPress={() =>
                    router.push(`/mais/ab-testing/${test.id}` as any)
                  }
                >
                  {/* Header */}
                  <View className="flex-row items-center justify-between mb-3">
                    <View className="flex-1">
                      <Text className="text-foreground font-semibold text-base">
                        {test.name}
                      </Text>
                      {test.description && (
                        <Text className="text-muted text-sm mt-1" numberOfLines={1}>
                          {test.description}
                        </Text>
                      )}
                    </View>
                    <View
                      className="px-3 py-1 rounded-full"
                      style={{ backgroundColor: getStatusColor(test.status) + "20" }}
                    >
                      <Text
                        className="text-xs font-medium"
                        style={{ color: getStatusColor(test.status) }}
                      >
                        {getStatusText(test.status)}
                      </Text>
                    </View>
                  </View>

                  {/* Métricas */}
                  {result && (
                    <View className="flex-row mb-3">
                      <View className="flex-1 items-center">
                        <Text className="text-muted text-xs">Impressões</Text>
                        <Text className="text-foreground font-semibold">
                          {result.totalImpressions}
                        </Text>
                      </View>
                      <View className="flex-1 items-center">
                        <Text className="text-muted text-xs">Conversões</Text>
                        <Text className="text-foreground font-semibold">
                          {result.totalConversions}
                        </Text>
                      </View>
                      <View className="flex-1 items-center">
                        <Text className="text-muted text-xs">Taxa</Text>
                        <Text className="text-foreground font-semibold">
                          {result.overallConversionRate.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Variantes */}
                  <View className="flex-row flex-wrap gap-2 mb-3">
                    {test.variants.map((variant) => (
                      <View
                        key={variant.id}
                        className="px-2 py-1 rounded"
                        style={{ backgroundColor: variant.buttonColor + "20" }}
                      >
                        <Text
                          className="text-xs font-medium"
                          style={{ color: variant.buttonColor }}
                        >
                          {variant.name}
                        </Text>
                      </View>
                    ))}
                  </View>

                  {/* Footer */}
                  <View className="flex-row items-center justify-between pt-3 border-t border-border">
                    <Text className="text-muted text-xs">
                      Criado em {formatDate(test.createdAt)}
                    </Text>
                    <View className="flex-row gap-2">
                      {test.status !== "completed" && (
                        <TouchableOpacity
                          className="p-2 rounded-full"
                          style={{ backgroundColor: colors.primary + "20" }}
                          onPress={() => handleToggleTest(test)}
                        >
                          <IconSymbol
                            name={test.status === "running" ? "pause.fill" : "play.fill"}
                            size={16}
                            color={colors.primary}
                          />
                        </TouchableOpacity>
                      )}
                      <TouchableOpacity
                        className="p-2 rounded-full"
                        style={{ backgroundColor: colors.error + "20" }}
                        onPress={() => handleDeleteTest(test)}
                      >
                        <IconSymbol
                          name="trash.fill"
                          size={16}
                          color={colors.error}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}
