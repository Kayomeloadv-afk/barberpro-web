import { ScrollView, Text, View, TouchableOpacity, Dimensions, FlatList, Alert } from "react-native";
import { useMemo, useState } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import {
  calculateShopMetrics,
  getRatingColor,
  getNPSColor,
  getNPSLabel,
  BarberPerformanceMetrics,
} from "@/lib/performance";
import { formatDateBR } from "@/lib/date-utils";
import { exportPerformanceReport } from "@/lib/export";
import { calculateBarberMetrics } from "@/lib/performance";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function DesempenhoScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state } = useData();

  const [isExporting, setIsExporting] = useState(false);

  // Calcular métricas
  const metrics = useMemo(() => {
    return calculateShopMetrics(state.barbers, state.serviceReviews, state.appointments);
  }, [state.barbers, state.serviceReviews, state.appointments]);

  // Calcular métricas individuais de cada barbeiro para exportação
  const barberMetricsForExport = useMemo(() => {
    return state.barbers
      .filter(b => b.isActive)
      .map(barber => calculateBarberMetrics(
        barber.id,
        barber.name,
        state.serviceReviews,
        state.appointments
      ));
  }, [state.barbers, state.serviceReviews, state.appointments]);

  // Função de exportar relatório
  const handleExportReport = async () => {
    setIsExporting(true);
    try {
      const success = await exportPerformanceReport(
        metrics,
        barberMetricsForExport,
        state.settings.barbershopName
      );
      if (success) {
        Alert.alert('Sucesso', 'Relatório exportado com sucesso!');
      } else {
        Alert.alert('Erro', 'Não foi possível exportar o relatório.');
      }
    } catch (error) {
      Alert.alert('Erro', 'Ocorreu um erro ao exportar o relatório.');
    } finally {
      setIsExporting(false);
    }
  };

  // Renderizar estrelas
  const renderStars = (rating: number, size: number = 16) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating - fullStars >= 0.5;

    for (let i = 0; i < 5; i++) {
      if (i < fullStars) {
        stars.push(
          <IconSymbol key={i} name="star.fill" size={size} color="#FBBF24" />
        );
      } else if (i === fullStars && hasHalfStar) {
        stars.push(
          <IconSymbol key={i} name="star.leadinghalf.filled" size={size} color="#FBBF24" />
        );
      } else {
        stars.push(
          <IconSymbol key={i} name="star" size={size} color={colors.border} />
        );
      }
    }
    return <View className="flex-row">{stars}</View>;
  };

  // Renderizar barra de progresso
  const renderProgressBar = (value: number, maxValue: number, color: string) => {
    const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;
    return (
      <View className="h-2 bg-border rounded-full overflow-hidden flex-1">
        <View
          className="h-full rounded-full"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </View>
    );
  };

  // Renderizar card de barbeiro
  const renderBarberCard = (barber: BarberPerformanceMetrics, index: number) => {
    const ratingColor = getRatingColor(barber.averageRating);
    const isTop3 = index < 3;

    return (
      <TouchableOpacity
        key={barber.barberId}
        className="bg-surface rounded-xl p-4 border border-border mb-3"
        onPress={() => router.push(`/mais/desempenho/${barber.barberId}` as any)}
      >
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center flex-1">
            {isTop3 && (
              <View className={`w-8 h-8 rounded-full items-center justify-center mr-3 ${
                index === 0 ? 'bg-yellow-100' : index === 1 ? 'bg-gray-100' : 'bg-orange-100'
              }`}>
                <Text className={`font-bold ${
                  index === 0 ? 'text-yellow-600' : index === 1 ? 'text-gray-500' : 'text-orange-600'
                }`}>
                  {index + 1}º
                </Text>
              </View>
            )}
            {!isTop3 && (
              <View className="w-8 h-8 rounded-full bg-muted/20 items-center justify-center mr-3">
                <Text className="text-muted font-medium">{index + 1}º</Text>
              </View>
            )}
            <View className="flex-1">
              <Text className="text-foreground font-semibold">{barber.barberName}</Text>
              <Text className="text-muted text-sm">
                {barber.totalReviews} avaliações • {barber.completedAppointments} atendimentos
              </Text>
            </View>
          </View>
          <View className="items-end">
            <View className="flex-row items-center">
              <Text className="text-2xl font-bold mr-1" style={{ color: ratingColor }}>
                {barber.averageRating.toFixed(1)}
              </Text>
              <IconSymbol name="star.fill" size={20} color="#FBBF24" />
            </View>
            {barber.ratingTrend !== 'stable' && (
              <View className="flex-row items-center mt-1">
                <IconSymbol
                  name={barber.ratingTrend === 'up' ? 'arrow.up' : 'arrow.down'}
                  size={12}
                  color={barber.ratingTrend === 'up' ? colors.success : colors.error}
                />
                <Text className={`text-xs ml-1 ${
                  barber.ratingTrend === 'up' ? 'text-success' : 'text-error'
                }`}>
                  {barber.ratingTrend === 'up' ? 'Subindo' : 'Caindo'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Métricas detalhadas */}
        <View className="flex-row gap-4">
          <View className="flex-1">
            <Text className="text-muted text-xs mb-1">Qualidade</Text>
            <View className="flex-row items-center gap-2">
              {renderProgressBar(barber.serviceQuality, 5, '#22C55E')}
              <Text className="text-foreground text-sm font-medium w-8">
                {barber.serviceQuality.toFixed(1)}
              </Text>
            </View>
          </View>
          <View className="flex-1">
            <Text className="text-muted text-xs mb-1">Pontualidade</Text>
            <View className="flex-row items-center gap-2">
              {renderProgressBar(barber.punctuality, 5, '#3B82F6')}
              <Text className="text-foreground text-sm font-medium w-8">
                {barber.punctuality.toFixed(1)}
              </Text>
            </View>
          </View>
          <View className="flex-1">
            <Text className="text-muted text-xs mb-1">Limpeza</Text>
            <View className="flex-row items-center gap-2">
              {renderProgressBar(barber.cleanliness, 5, '#8B5CF6')}
              <Text className="text-foreground text-sm font-medium w-8">
                {barber.cleanliness.toFixed(1)}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Renderizar comentário recente
  const renderRecentReview = (review: typeof metrics.recentReviews[0]) => {
    const client = state.clients.find((c) => c.id === review.clientId);
    const barber = state.barbers.find((b) => b.id === review.barberId);

    return (
      <View key={review.id} className="bg-surface rounded-xl p-4 border border-border mb-3">
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1">
            <Text className="text-foreground font-medium">{client?.name || 'Cliente'}</Text>
            <Text className="text-muted text-xs">
              {barber?.name} • {formatDateBR(review.createdAt.split('T')[0])}
            </Text>
          </View>
          {renderStars(review.rating, 14)}
        </View>
        {review.comment && (
          <Text className="text-foreground text-sm mt-2">&quot;{review.comment}&quot;</Text>
        )}
        {review.wouldRecommend && (
          <View className="flex-row items-center mt-2">
            <IconSymbol name="checkmark.circle.fill" size={14} color={colors.success} />
            <Text className="text-success text-xs ml-1">Recomendaria</Text>
          </View>
        )}
      </View>
    );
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
          title: 'Desempenho',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerRight: () => (
            <TouchableOpacity
              onPress={handleExportReport}
              disabled={isExporting}
              className="mr-4 active:opacity-70"
            >
              <IconSymbol
                name="square.and.arrow.up"
                size={22}
                color={isExporting ? colors.muted : colors.primary}
              />
            </TouchableOpacity>
          ),
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Header com nota geral */}
          <View className="bg-primary/10 rounded-2xl p-6 mb-6 items-center">
            <Text className="text-muted text-sm mb-2">Avaliação Geral</Text>
            <View className="flex-row items-center mb-2">
              <Text
                className="text-5xl font-bold mr-2"
                style={{ color: getRatingColor(metrics.averageRating) }}
              >
                {metrics.averageRating.toFixed(1)}
              </Text>
              <View>
                {renderStars(metrics.averageRating, 20)}
                <Text className="text-muted text-xs mt-1">
                  {metrics.totalReviews} avaliações
                </Text>
              </View>
            </View>
            <View className="flex-row items-center">
              <View className={`px-3 py-1 rounded-full`} style={{ backgroundColor: getNPSColor(metrics.npsScore) + '20' }}>
                <Text style={{ color: getNPSColor(metrics.npsScore) }} className="font-medium text-sm">
                  NPS: {metrics.npsScore} • {getNPSLabel(metrics.npsScore)}
                </Text>
              </View>
            </View>
          </View>

          {/* Estatísticas rápidas */}
          <View className="flex-row flex-wrap gap-3 mb-6">
            <View className="bg-surface rounded-xl p-4 flex-1 min-w-[45%] border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="checkmark.circle.fill" size={20} color={colors.success} />
                <Text className="text-muted text-sm ml-2">Taxa de Conclusão</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {metrics.completionRate}%
              </Text>
              <Text className="text-muted text-xs">
                {metrics.completedAppointments} de {metrics.totalAppointments}
              </Text>
            </View>
            <View className="bg-surface rounded-xl p-4 flex-1 min-w-[45%] border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="heart.fill" size={20} color={colors.error} />
                <Text className="text-muted text-sm ml-2">Recomendação</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {metrics.recommendationRate}%
              </Text>
              <Text className="text-muted text-xs">
                dos clientes recomendariam
              </Text>
            </View>
            <View className="bg-surface rounded-xl p-4 flex-1 min-w-[45%] border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="dollarsign.circle.fill" size={20} color={colors.success} />
                <Text className="text-muted text-sm ml-2">Receita Total</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {formatCurrency(metrics.totalRevenue)}
              </Text>
              <Text className="text-muted text-xs">
                em atendimentos concluídos
              </Text>
            </View>
            <View className="bg-surface rounded-xl p-4 flex-1 min-w-[45%] border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="calendar" size={20} color={colors.primary} />
                <Text className="text-muted text-sm ml-2">Agendamentos</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {metrics.totalAppointments}
              </Text>
              <Text className="text-muted text-xs">
                {metrics.cancelledAppointments} cancelados
              </Text>
            </View>
          </View>

          {/* Métricas detalhadas */}
          <View className="bg-surface rounded-xl p-4 border border-border mb-6">
            <Text className="text-foreground font-semibold mb-4">Métricas Detalhadas</Text>
            
            <View className="mb-4">
              <View className="flex-row justify-between mb-1">
                <Text className="text-muted text-sm">Qualidade do Serviço</Text>
                <Text className="text-foreground font-medium">{metrics.serviceQuality.toFixed(1)}/5</Text>
              </View>
              {renderProgressBar(metrics.serviceQuality, 5, '#22C55E')}
            </View>

            <View className="mb-4">
              <View className="flex-row justify-between mb-1">
                <Text className="text-muted text-sm">Pontualidade</Text>
                <Text className="text-foreground font-medium">{metrics.punctuality.toFixed(1)}/5</Text>
              </View>
              {renderProgressBar(metrics.punctuality, 5, '#3B82F6')}
            </View>

            <View>
              <View className="flex-row justify-between mb-1">
                <Text className="text-muted text-sm">Limpeza e Ambiente</Text>
                <Text className="text-foreground font-medium">{metrics.cleanliness.toFixed(1)}/5</Text>
              </View>
              {renderProgressBar(metrics.cleanliness, 5, '#8B5CF6')}
            </View>
          </View>

          {/* Distribuição de avaliações */}
          <View className="bg-surface rounded-xl p-4 border border-border mb-6">
            <Text className="text-foreground font-semibold mb-4">Distribuição de Avaliações</Text>
            {metrics.ratingDistribution.map((item) => (
              <View key={item.stars} className="flex-row items-center mb-2">
                <Text className="text-foreground w-4 text-sm">{item.stars}</Text>
                <IconSymbol name="star.fill" size={14} color="#FBBF24" />
                <View className="flex-1 mx-3">
                  {renderProgressBar(item.count, metrics.totalReviews, '#FBBF24')}
                </View>
                <Text className="text-muted text-sm w-12 text-right">
                  {item.percentage}%
                </Text>
              </View>
            ))}
          </View>

          {/* Ranking de Barbeiros */}
          <View className="mb-6">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-foreground font-semibold text-lg">Ranking de Barbeiros</Text>
              <TouchableOpacity>
                <Text className="text-primary text-sm">Ver todos</Text>
              </TouchableOpacity>
            </View>
            {metrics.topBarbers.length > 0 ? (
              metrics.topBarbers.map((barber, index) => renderBarberCard(barber, index))
            ) : (
              <View className="bg-surface rounded-xl p-6 border border-border items-center">
                <IconSymbol name="person.3.fill" size={48} color={colors.muted} />
                <Text className="text-muted mt-3">Nenhum barbeiro com avaliações</Text>
              </View>
            )}
          </View>

          {/* Avaliações Recentes */}
          <View className="mb-8">
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-foreground font-semibold text-lg">Avaliações Recentes</Text>
            </View>
            {metrics.recentReviews.length > 0 ? (
              metrics.recentReviews.slice(0, 5).map(renderRecentReview)
            ) : (
              <View className="bg-surface rounded-xl p-6 border border-border items-center">
                <IconSymbol name="star" size={48} color={colors.muted} />
                <Text className="text-muted mt-3">Nenhuma avaliação ainda</Text>
                <Text className="text-muted text-sm text-center mt-1">
                  As avaliações aparecerão aqui após os clientes avaliarem os atendimentos
                </Text>
              </View>
            )}
          </View>

          <View className="h-8" />
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
