import { ScrollView, Text, View, TouchableOpacity, Dimensions } from "react-native";
import { useMemo } from "react";
import { router, useLocalSearchParams, Stack } from 'expo-router';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import {
  calculateBarberMetrics,
  getRatingColor,
  BarberPerformanceMetrics,
} from "@/lib/performance";
import { ServiceReview } from "@/types";
import { formatDateBR } from "@/lib/date-utils";

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function BarberPerformanceScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useData();

  // Encontrar barbeiro
  const barber = state.barbers.find((b) => b.id === id);

  // Calcular métricas do barbeiro
  const metrics = useMemo(() => {
    if (!barber) return null;
    return calculateBarberMetrics(barber.id, barber.name, state.serviceReviews, state.appointments);
  }, [barber, state.serviceReviews, state.appointments]);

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
      <View className="h-3 bg-border rounded-full overflow-hidden flex-1">
        <View
          className="h-full rounded-full"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </View>
    );
  };

  // Renderizar gráfico de barras simples para evolução mensal
  const renderMonthlyChart = () => {
    if (!metrics || metrics.monthlyRatings.length === 0) return null;

    const maxRating = 5;
    const barWidth = (SCREEN_WIDTH - 80) / metrics.monthlyRatings.length;

    return (
      <View className="bg-surface rounded-xl p-4 border border-border mb-6">
        <Text className="text-foreground font-semibold mb-4">Evolução Mensal</Text>
        <View className="flex-row items-end justify-between h-32">
          {metrics.monthlyRatings.map((item, index) => {
            const height = item.rating > 0 ? (item.rating / maxRating) * 100 : 5;
            const color = getRatingColor(item.rating);
            
            return (
              <View key={index} className="items-center" style={{ width: barWidth - 8 }}>
                <Text className="text-xs text-foreground font-medium mb-1">
                  {item.rating > 0 ? item.rating.toFixed(1) : '-'}
                </Text>
                <View
                  className="rounded-t-md"
                  style={{
                    width: barWidth - 16,
                    height: `${height}%`,
                    backgroundColor: item.rating > 0 ? color : colors.border,
                  }}
                />
                <Text className="text-xs text-muted mt-2">{item.month}</Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  // Renderizar comentário
  const renderReview = (review: ServiceReview) => {
    const client = state.clients.find((c) => c.id === review.clientId);

    return (
      <View key={review.id} className="bg-surface rounded-xl p-4 border border-border mb-3">
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1">
            <Text className="text-foreground font-medium">{client?.name || 'Cliente'}</Text>
            <Text className="text-muted text-xs">
              {formatDateBR(review.createdAt.split('T')[0])}
            </Text>
          </View>
          <View className="items-end">
            {renderStars(review.rating, 14)}
          </View>
        </View>
        
        {/* Métricas detalhadas */}
        <View className="flex-row gap-4 mt-3 mb-2">
          <View className="flex-1">
            <Text className="text-muted text-xs">Qualidade</Text>
            <View className="flex-row items-center mt-1">
              {renderStars(review.serviceQuality, 10)}
            </View>
          </View>
          <View className="flex-1">
            <Text className="text-muted text-xs">Pontualidade</Text>
            <View className="flex-row items-center mt-1">
              {renderStars(review.punctuality, 10)}
            </View>
          </View>
          <View className="flex-1">
            <Text className="text-muted text-xs">Limpeza</Text>
            <View className="flex-row items-center mt-1">
              {renderStars(review.cleanliness, 10)}
            </View>
          </View>
        </View>

        {review.comment && (
          <Text className="text-foreground text-sm mt-2 italic">&quot;{review.comment}&quot;</Text>
        )}
        
        <View className="flex-row items-center mt-3 pt-3 border-t border-border">
          {review.wouldRecommend ? (
            <>
              <IconSymbol name="checkmark.circle.fill" size={16} color={colors.success} />
              <Text className="text-success text-sm ml-2">Recomendaria este barbeiro</Text>
            </>
          ) : (
            <>
              <IconSymbol name="xmark.circle.fill" size={16} color={colors.error} />
              <Text className="text-error text-sm ml-2">Não recomendaria</Text>
            </>
          )}
        </View>
      </View>
    );
  };

  if (!barber || !metrics) {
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
          }}
        />
        <ScreenContainer className="items-center justify-center">
          <IconSymbol name="person.fill" size={64} color={colors.muted} />
          <Text className="text-muted mt-4">Barbeiro não encontrado</Text>
        </ScreenContainer>
      </>
    );
  }

  const ratingColor = getRatingColor(metrics.averageRating);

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
          title: barber.name,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Header com foto e nota */}
          <View className="bg-primary/10 rounded-2xl p-6 mb-6 items-center">
            <View className="w-24 h-24 rounded-full bg-primary/20 items-center justify-center mb-4">
              <Text className="text-primary text-3xl font-bold">
                {barber.name.charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text className="text-foreground text-xl font-bold mb-1">{barber.name}</Text>
            <Text className="text-muted text-sm mb-4">Barbeiro</Text>
            
            <View className="flex-row items-center mb-2">
              <Text className="text-5xl font-bold mr-3" style={{ color: ratingColor }}>
                {metrics.averageRating.toFixed(1)}
              </Text>
              <View>
                {renderStars(metrics.averageRating, 20)}
                <Text className="text-muted text-xs mt-1">
                  {metrics.totalReviews} avaliações
                </Text>
              </View>
            </View>

            {/* Tendência */}
            {metrics.ratingTrend !== 'stable' && (
              <View className="flex-row items-center mt-2">
                <IconSymbol
                  name={metrics.ratingTrend === 'up' ? 'arrow.up' : 'arrow.down'}
                  size={16}
                  color={metrics.ratingTrend === 'up' ? colors.success : colors.error}
                />
                <Text className={`ml-1 ${
                  metrics.ratingTrend === 'up' ? 'text-success' : 'text-error'
                }`}>
                  {metrics.ratingTrend === 'up' ? 'Avaliação subindo' : 'Avaliação caindo'}
                </Text>
              </View>
            )}
          </View>

          {/* Estatísticas rápidas */}
          <View className="flex-row flex-wrap gap-3 mb-6">
            <View className="bg-surface rounded-xl p-4 flex-1 min-w-[45%] border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="calendar" size={20} color={colors.primary} />
                <Text className="text-muted text-sm ml-2">Atendimentos</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {metrics.completedAppointments}
              </Text>
              <Text className="text-muted text-xs">
                {metrics.completionRate}% taxa de conclusão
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
                <Text className="text-muted text-sm ml-2">Receita Gerada</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {formatCurrency(metrics.revenueGenerated)}
              </Text>
              <Text className="text-muted text-xs">
                em atendimentos
              </Text>
            </View>
            <View className="bg-surface rounded-xl p-4 flex-1 min-w-[45%] border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="xmark.circle.fill" size={20} color={colors.warning} />
                <Text className="text-muted text-sm ml-2">Cancelamentos</Text>
              </View>
              <Text className="text-foreground text-2xl font-bold">
                {metrics.cancelledAppointments}
              </Text>
              <Text className="text-muted text-xs">
                de {metrics.totalAppointments} agendamentos
              </Text>
            </View>
          </View>

          {/* Métricas detalhadas */}
          <View className="bg-surface rounded-xl p-4 border border-border mb-6">
            <Text className="text-foreground font-semibold mb-4">Métricas Detalhadas</Text>
            
            <View className="mb-4">
              <View className="flex-row justify-between mb-2">
                <View className="flex-row items-center">
                  <IconSymbol name="star.fill" size={16} color="#22C55E" />
                  <Text className="text-foreground ml-2">Qualidade do Serviço</Text>
                </View>
                <Text className="text-foreground font-bold">{metrics.serviceQuality.toFixed(1)}/5</Text>
              </View>
              {renderProgressBar(metrics.serviceQuality, 5, '#22C55E')}
            </View>

            <View className="mb-4">
              <View className="flex-row justify-between mb-2">
                <View className="flex-row items-center">
                  <IconSymbol name="clock.fill" size={16} color="#3B82F6" />
                  <Text className="text-foreground ml-2">Pontualidade</Text>
                </View>
                <Text className="text-foreground font-bold">{metrics.punctuality.toFixed(1)}/5</Text>
              </View>
              {renderProgressBar(metrics.punctuality, 5, '#3B82F6')}
            </View>

            <View>
              <View className="flex-row justify-between mb-2">
                <View className="flex-row items-center">
                  <IconSymbol name="checkmark.circle.fill" size={16} color="#8B5CF6" />
                  <Text className="text-foreground ml-2">Limpeza e Organização</Text>
                </View>
                <Text className="text-foreground font-bold">{metrics.cleanliness.toFixed(1)}/5</Text>
              </View>
              {renderProgressBar(metrics.cleanliness, 5, '#8B5CF6')}
            </View>
          </View>

          {/* Gráfico de evolução mensal */}
          {renderMonthlyChart()}

          {/* Avaliações */}
          <View className="mb-8">
            <Text className="text-foreground font-semibold text-lg mb-4">
              Avaliações ({metrics.totalReviews})
            </Text>
            {metrics.recentReviews.length > 0 ? (
              metrics.recentReviews.map(renderReview)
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
