import { ScrollView, Text, View, TouchableOpacity, Image, Dimensions, Modal } from "react-native";
import { useState, useMemo } from "react";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { BarberSpecialty, HaircutPhoto } from "@/types";

const { width: screenWidth } = Dimensions.get('window');

// Mapeamento de especialidades para exibição
const specialtyLabels: Record<BarberSpecialty, string> = {
  corte_masculino: 'Corte Masculino',
  barba: 'Barba',
  degrade: 'Degradê',
  navalhado: 'Navalhado',
  coloracao: 'Coloração',
  tratamento_capilar: 'Tratamento Capilar',
  design_sobrancelha: 'Design de Sobrancelha',
  infantil: 'Corte Infantil',
};

// Ícones para especialidades
const specialtyIcons: Record<BarberSpecialty, string> = {
  corte_masculino: 'scissors',
  barba: 'face.smiling',
  degrade: 'slider.horizontal.3',
  navalhado: 'line.diagonal',
  coloracao: 'paintpalette',
  tratamento_capilar: 'drop.fill',
  design_sobrancelha: 'eyebrow',
  infantil: 'figure.child',
};

export default function BarberProfileScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state } = useData();
  const [selectedPhoto, setSelectedPhoto] = useState<HaircutPhoto | null>(null);

  const barber = useMemo(() => {
    return state.barbers.find((b) => b.id === id);
  }, [state.barbers, id]);

  // Estatísticas do barbeiro
  const stats = useMemo(() => {
    if (!barber) return { totalAppointments: 0, totalClients: 0, avgRating: 0, totalReviews: 0 };

    const barberAppointments = state.appointments.filter(
      (a) => a.barberId === barber.id && a.status === 'completed'
    );

    const uniqueClients = new Set(barberAppointments.map((a) => a.clientId));

    const barberReviews = state.serviceReviews.filter((r) => r.barberId === barber.id);
    const avgRating = barberReviews.length > 0
      ? barberReviews.reduce((sum, r) => sum + r.rating, 0) / barberReviews.length
      : 0;

    return {
      totalAppointments: barberAppointments.length,
      totalClients: uniqueClients.size,
      avgRating: Math.round(avgRating * 10) / 10,
      totalReviews: barberReviews.length,
    };
  }, [barber, state.appointments, state.serviceReviews]);

  // Avaliações detalhadas
  const detailedRatings = useMemo(() => {
    if (!barber) return { quality: 0, punctuality: 0, cleanliness: 0, recommendation: 0 };

    const barberReviews = state.serviceReviews.filter((r) => r.barberId === barber.id);
    if (barberReviews.length === 0) return { quality: 0, punctuality: 0, cleanliness: 0, recommendation: 0 };

    const quality = barberReviews.reduce((sum, r) => sum + r.serviceQuality, 0) / barberReviews.length;
    const punctuality = barberReviews.reduce((sum, r) => sum + r.punctuality, 0) / barberReviews.length;
    const cleanliness = barberReviews.reduce((sum, r) => sum + r.cleanliness, 0) / barberReviews.length;
    const recommendation = (barberReviews.filter((r) => r.wouldRecommend).length / barberReviews.length) * 100;

    return {
      quality: Math.round(quality * 10) / 10,
      punctuality: Math.round(punctuality * 10) / 10,
      cleanliness: Math.round(cleanliness * 10) / 10,
      recommendation: Math.round(recommendation),
    };
  }, [barber, state.serviceReviews]);

  // Últimas avaliações
  const recentReviews = useMemo(() => {
    if (!barber) return [];

    return state.serviceReviews
      .filter((r) => r.barberId === barber.id && r.comment)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [barber, state.serviceReviews]);

  // Fotos do portfólio
  const portfolioPhotos = useMemo(() => {
    if (!barber) return [];

    return state.haircutPhotos
      .filter((p) => p.barberId === barber.id)
      .sort((a, b) => {
        if (a.isFeatured && !b.isFeatured) return -1;
        if (!a.isFeatured && b.isFeatured) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      })
      .slice(0, 9);
  }, [barber, state.haircutPhotos]);

  // Função para renderizar estrelas
  const renderStars = (rating: number, size: number = 16) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <IconSymbol
          key={i}
          name={i <= rating ? "star.fill" : i - 0.5 <= rating ? "star.leadinghalf.filled" : "star"}
          size={size}
          color={i <= rating ? "#FFD700" : colors.muted}
        />
      );
    }
    return stars;
  };

  // Função para obter nome do cliente
  const getClientName = (clientId: string) => {
    const client = state.clients.find((c) => c.id === clientId);
    return client?.name || 'Cliente';
  };

  if (!barber) {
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
            title: 'Perfil do Barbeiro',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
          }}
        />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted">Barbeiro não encontrado</Text>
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
          title: 'Perfil',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push(`/equipe/barbeiro/${barber.id}`)}
              style={{ marginRight: 8 }}
              activeOpacity={0.7}
            >
              <IconSymbol name="pencil" size={20} color={colors.primary} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Header com Foto */}
          <View className="items-center pt-6 pb-4 px-4">
            {barber.photoUrl ? (
              <Image
                source={{ uri: barber.photoUrl }}
                className="w-32 h-32 rounded-full"
                style={{ borderWidth: 4, borderColor: colors.primary }}
              />
            ) : (
              <View
                className="w-32 h-32 rounded-full items-center justify-center"
                style={{ backgroundColor: colors.primary + '20', borderWidth: 4, borderColor: colors.primary }}
              >
                <Text className="text-primary text-5xl font-bold">
                  {barber.name.charAt(0).toUpperCase()}
                </Text>
              </View>
            )}
            
            <Text className="text-foreground text-2xl font-bold mt-4">{barber.name}</Text>
            
            {barber.yearsExperience && (
              <Text className="text-muted mt-1">
                {barber.yearsExperience} {barber.yearsExperience === 1 ? 'ano' : 'anos'} de experiência
              </Text>
            )}

            {/* Rating Badge */}
            {stats.totalReviews > 0 && (
              <View className="flex-row items-center mt-2 bg-surface px-3 py-1 rounded-full">
                <IconSymbol name="star.fill" size={16} color="#FFD700" />
                <Text className="text-foreground font-bold ml-1">{stats.avgRating}</Text>
                <Text className="text-muted ml-1">({stats.totalReviews} avaliações)</Text>
              </View>
            )}

            {/* Instagram */}
            {barber.instagram && (
              <TouchableOpacity className="flex-row items-center mt-2">
                <IconSymbol name="camera" size={16} color={colors.primary} />
                <Text className="text-primary ml-1">@{barber.instagram}</Text>
              </TouchableOpacity>
            )}

            {/* Status */}
            <View
              className={`mt-3 px-4 py-1 rounded-full ${
                barber.isActive ? 'bg-success/20' : 'bg-muted/20'
              }`}
            >
              <Text className={`font-medium ${barber.isActive ? 'text-success' : 'text-muted'}`}>
                {barber.isActive ? 'Disponível' : 'Indisponível'}
              </Text>
            </View>
          </View>

          {/* Bio */}
          {barber.bio && (
            <View className="px-4 mb-4">
              <View className="bg-surface rounded-2xl p-4 border border-border">
                <Text className="text-muted text-sm mb-2">Sobre</Text>
                <Text className="text-foreground leading-6">{barber.bio}</Text>
              </View>
            </View>
          )}

          {/* Estatísticas */}
          <View className="px-4 mb-4">
            <View className="flex-row gap-3">
              <View className="flex-1 bg-surface rounded-2xl p-4 border border-border items-center">
                <IconSymbol name="calendar" size={24} color={colors.primary} />
                <Text className="text-foreground text-2xl font-bold mt-2">
                  {stats.totalAppointments}
                </Text>
                <Text className="text-muted text-xs text-center">Atendimentos</Text>
              </View>
              <View className="flex-1 bg-surface rounded-2xl p-4 border border-border items-center">
                <IconSymbol name="person.2.fill" size={24} color={colors.primary} />
                <Text className="text-foreground text-2xl font-bold mt-2">
                  {stats.totalClients}
                </Text>
                <Text className="text-muted text-xs text-center">Clientes</Text>
              </View>
              <View className="flex-1 bg-surface rounded-2xl p-4 border border-border items-center">
                <IconSymbol name="hand.thumbsup.fill" size={24} color={colors.primary} />
                <Text className="text-foreground text-2xl font-bold mt-2">
                  {detailedRatings.recommendation}%
                </Text>
                <Text className="text-muted text-xs text-center">Recomendam</Text>
              </View>
            </View>
          </View>

          {/* Especialidades */}
          {barber.specialties && barber.specialties.length > 0 && (
            <View className="px-4 mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Especialidades</Text>
              <View className="flex-row flex-wrap gap-2">
                {barber.specialties.map((specialty) => (
                  <View
                    key={specialty}
                    className="bg-primary/10 px-4 py-2 rounded-full flex-row items-center"
                  >
                    <IconSymbol
                      name={specialtyIcons[specialty] as any}
                      size={16}
                      color={colors.primary}
                    />
                    <Text className="text-primary font-medium ml-2">
                      {specialtyLabels[specialty]}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Avaliações Detalhadas */}
          {stats.totalReviews > 0 && (
            <View className="px-4 mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Avaliações</Text>
              <View className="bg-surface rounded-2xl p-4 border border-border">
                {/* Rating Geral */}
                <View className="items-center mb-4 pb-4 border-b border-border">
                  <Text className="text-4xl font-bold text-foreground">{stats.avgRating}</Text>
                  <View className="flex-row mt-1">{renderStars(stats.avgRating, 20)}</View>
                  <Text className="text-muted text-sm mt-1">
                    Baseado em {stats.totalReviews} avaliações
                  </Text>
                </View>

                {/* Ratings por Categoria */}
                <View className="gap-3">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-foreground">Qualidade do Serviço</Text>
                    <View className="flex-row items-center">
                      <View className="flex-row">{renderStars(detailedRatings.quality, 14)}</View>
                      <Text className="text-muted ml-2 w-8">{detailedRatings.quality}</Text>
                    </View>
                  </View>
                  <View className="flex-row items-center justify-between">
                    <Text className="text-foreground">Pontualidade</Text>
                    <View className="flex-row items-center">
                      <View className="flex-row">{renderStars(detailedRatings.punctuality, 14)}</View>
                      <Text className="text-muted ml-2 w-8">{detailedRatings.punctuality}</Text>
                    </View>
                  </View>
                  <View className="flex-row items-center justify-between">
                    <Text className="text-foreground">Limpeza e Organização</Text>
                    <View className="flex-row items-center">
                      <View className="flex-row">{renderStars(detailedRatings.cleanliness, 14)}</View>
                      <Text className="text-muted ml-2 w-8">{detailedRatings.cleanliness}</Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Comentários Recentes */}
          {recentReviews.length > 0 && (
            <View className="px-4 mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Comentários Recentes</Text>
              <View className="gap-3">
                {recentReviews.map((review) => (
                  <View
                    key={review.id}
                    className="bg-surface rounded-2xl p-4 border border-border"
                  >
                    <View className="flex-row items-center justify-between mb-2">
                      <Text className="text-foreground font-medium">
                        {getClientName(review.clientId)}
                      </Text>
                      <View className="flex-row">{renderStars(review.rating, 12)}</View>
                    </View>
                    <Text className="text-foreground leading-5">{review.comment}</Text>
                    <Text className="text-muted text-xs mt-2">
                      {new Date(review.createdAt).toLocaleDateString('pt-BR')}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Portfólio de Fotos */}
          {portfolioPhotos.length > 0 && (
            <View className="px-4 mb-6">
              <View className="flex-row items-center justify-between mb-3">
                <Text className="text-lg font-semibold text-foreground">Portfólio</Text>
                <TouchableOpacity
                  onPress={() => router.push('/mais/galeria')}
                  activeOpacity={0.7}
                >
                  <Text className="text-primary">Ver todos</Text>
                </TouchableOpacity>
              </View>
              <View className="flex-row flex-wrap gap-2">
                {portfolioPhotos.map((photo) => (
                  <TouchableOpacity
                    key={photo.id}
                    onPress={() => setSelectedPhoto(photo)}
                    activeOpacity={0.8}
                    style={{ width: (screenWidth - 48) / 3 }}
                  >
                    <Image
                      source={{ uri: photo.photoUrl }}
                      className="rounded-xl"
                      style={{
                        width: (screenWidth - 48) / 3,
                        height: (screenWidth - 48) / 3,
                      }}
                    />
                    {photo.isFeatured && (
                      <View className="absolute top-1 right-1 bg-primary rounded-full p-1">
                        <IconSymbol name="star.fill" size={12} color="#fff" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Contato */}
          <View className="px-4 mb-8">
            <Text className="text-lg font-semibold text-foreground mb-3">Contato</Text>
            <View className="bg-surface rounded-2xl p-4 border border-border">
              {barber.phone && (
                <View className="flex-row items-center mb-3">
                  <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center">
                    <IconSymbol name="phone.fill" size={18} color={colors.primary} />
                  </View>
                  <Text className="text-foreground ml-3">{barber.phone}</Text>
                </View>
              )}
              {barber.email && (
                <View className="flex-row items-center">
                  <View className="w-10 h-10 rounded-full bg-primary/10 items-center justify-center">
                    <IconSymbol name="envelope.fill" size={18} color={colors.primary} />
                  </View>
                  <Text className="text-foreground ml-3">{barber.email}</Text>
                </View>
              )}
              {!barber.phone && !barber.email && (
                <Text className="text-muted">Nenhuma informação de contato cadastrada</Text>
              )}
            </View>
          </View>

          {/* Botão de Agendar */}
          <View className="px-4 pb-8">
            <TouchableOpacity
              className="bg-primary py-4 rounded-xl items-center active:opacity-80"
              onPress={() => router.push({ pathname: '/agenda/novo', params: { barberId: barber.id } })}
            >
              <Text className="text-white font-bold text-lg">Agendar com {barber.name}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Modal de Foto em Tela Cheia */}
        <Modal
          visible={!!selectedPhoto}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedPhoto(null)}
        >
          <View className="flex-1 bg-black/90 items-center justify-center">
            <TouchableOpacity
              className="absolute top-12 right-4 z-10 bg-white/20 rounded-full p-2"
              onPress={() => setSelectedPhoto(null)}
            >
              <IconSymbol name="xmark" size={24} color="#fff" />
            </TouchableOpacity>
            {selectedPhoto && (
              <Image
                source={{ uri: selectedPhoto.photoUrl }}
                style={{ width: screenWidth, height: screenWidth }}
                resizeMode="contain"
              />
            )}
            {selectedPhoto?.description && (
              <View className="absolute bottom-20 left-4 right-4 bg-black/60 rounded-xl p-4">
                <Text className="text-white">{selectedPhoto.description}</Text>
              </View>
            )}
          </View>
        </Modal>
      </ScreenContainer>
    </>
  );
}
