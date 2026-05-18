import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, Switch, Image, Modal, Dimensions } from "react-native";
import { useState, useMemo } from "react";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { HaircutPhoto } from "@/types";

export default function BarbeiroDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useData();

  const barber = useMemo(() => {
    return state.barbers.find((b) => b.id === id);
  }, [state.barbers, id]);

  const [name, setName] = useState(barber?.name || '');
  const [phone, setPhone] = useState(barber?.phone || '');
  const [email, setEmail] = useState(barber?.email || '');
  const [commissionRate, setCommissionRate] = useState(barber?.commissionRate.toString() || '50');
  const [isActive, setIsActive] = useState(barber?.isActive ?? true);
  const [isEditing, setIsEditing] = useState(false);

  const currentMonth = new Date().toISOString().slice(0, 7);

  const stats = useMemo(() => {
    if (!barber) return { totalAppointments: 0, totalSales: 0, totalCommission: 0 };

    const barberAppointments = state.appointments.filter(
      (a) => a.barberId === barber.id && a.status === 'completed'
    );

    const monthAppointments = barberAppointments.filter((a) =>
      a.date.startsWith(currentMonth)
    );

    const totalSales = monthAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
    const totalCommission = totalSales * (barber.commissionRate / 100);

    return {
      totalAppointments: monthAppointments.length,
      totalSales,
      totalCommission,
    };
  }, [barber, state.appointments, currentMonth]);

  const handleSave = () => {
    if (!name.trim()) {
      Alert.alert('Erro', 'Digite o nome do barbeiro');
      return;
    }

    const rate = parseFloat(commissionRate);
    if (isNaN(rate) || rate < 0 || rate > 100) {
      Alert.alert('Erro', 'A comissão deve ser entre 0 e 100%');
      return;
    }

    dispatch({
      type: 'UPDATE_BARBER',
      payload: {
        ...barber!,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        commissionRate: rate,
        isActive,
      },
    });

    setIsEditing(false);
  };

  const handleDelete = () => {
    Alert.alert(
      'Excluir Barbeiro',
      'Deseja excluir permanentemente este barbeiro? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_BARBER', payload: id! });
            router.back();
          },
        },
      ]
    );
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
            title: 'Barbeiro',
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
          title: isEditing ? 'Editar Barbeiro' : barber.name,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerRight: () =>
            !isEditing ? (
              <TouchableOpacity onPress={() => setIsEditing(true)} className="mr-4">
                <IconSymbol name="pencil" size={20} color={colors.primary} />
              </TouchableOpacity>
            ) : null,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {!isEditing ? (
            <>
              {/* Profile Header */}
              <View className="items-center my-6">
                <View
                  className="w-24 h-24 rounded-full items-center justify-center mb-4"
                  style={{ backgroundColor: colors.primary + '20' }}
                >
                  <Text className="text-primary text-4xl font-bold">
                    {barber.name.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <Text className="text-foreground text-2xl font-bold">{barber.name}</Text>
                <View
                  className={`mt-2 px-3 py-1 rounded-full ${
                    barber.isActive ? 'bg-success/20' : 'bg-muted/20'
                  }`}
                >
                  <Text
                    className={`font-medium ${
                      barber.isActive ? 'text-success' : 'text-muted'
                    }`}
                  >
                    {barber.isActive ? 'Ativo' : 'Inativo'}
                  </Text>
                </View>
              </View>

              {/* Stats */}
              <View className="flex-row gap-3 mb-6">
                <View className="flex-1 bg-surface rounded-2xl p-4 border border-border items-center">
                  <Text className="text-muted text-sm">Atendimentos</Text>
                  <Text className="text-foreground text-2xl font-bold">
                    {stats.totalAppointments}
                  </Text>
                  <Text className="text-muted text-xs">este mês</Text>
                </View>
                <View className="flex-1 bg-surface rounded-2xl p-4 border border-border items-center">
                  <Text className="text-muted text-sm">Vendas</Text>
                  <Text className="text-foreground text-xl font-bold">
                    {formatCurrency(stats.totalSales)}
                  </Text>
                  <Text className="text-muted text-xs">este mês</Text>
                </View>
              </View>

              {/* Commission Card */}
              <View className="bg-primary/10 rounded-2xl p-4 border border-primary/30 mb-6">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-muted text-sm">Comissão do Mês</Text>
                    <Text className="text-primary text-2xl font-bold">
                      {formatCurrency(stats.totalCommission)}
                    </Text>
                  </View>
                  <View className="bg-primary/20 px-3 py-1 rounded-full">
                    <Text className="text-primary font-bold">{barber.commissionRate}%</Text>
                  </View>
                </View>
              </View>

              {/* Contact Info */}
              <View className="bg-surface rounded-2xl p-4 border border-border mb-6">
                <Text className="text-muted text-sm mb-3">Informações de Contato</Text>
                {barber.phone && (
                  <View className="flex-row items-center mb-3">
                    <IconSymbol name="phone.fill" size={20} color={colors.muted} />
                    <Text className="text-foreground ml-3">{barber.phone}</Text>
                  </View>
                )}
                {barber.email && (
                  <View className="flex-row items-center">
                    <IconSymbol name="envelope.fill" size={20} color={colors.muted} />
                    <Text className="text-foreground ml-3">{barber.email}</Text>
                  </View>
                )}
                {!barber.phone && !barber.email && (
                  <Text className="text-muted">Nenhuma informação de contato</Text>
                )}
              </View>

              {/* Barber Portfolio Gallery */}
              <BarberGallerySection
                barberId={barber.id}
                state={state}
                colors={colors}
                router={router}
              />

              {/* Toggle Active/Inactive */}
              <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-foreground font-semibold">Status do Barbeiro</Text>
                    <Text className="text-muted text-sm">
                      {barber.isActive ? 'Disponível para agendamentos' : 'Não disponível'}
                    </Text>
                  </View>
                  <Switch
                    value={barber.isActive}
                    onValueChange={(value) => {
                      dispatch({
                        type: 'UPDATE_BARBER',
                        payload: { ...barber, isActive: value },
                      });
                    }}
                    trackColor={{ false: colors.muted, true: colors.success }}
                    thumbColor={colors.background}
                  />
                </View>
              </View>

              {/* Delete Button */}
              <TouchableOpacity
                className="bg-error/10 rounded-xl py-4 items-center border border-error/30 mb-8 active:opacity-80"
                onPress={handleDelete}
              >
                <View className="flex-row items-center">
                  <IconSymbol name="trash.fill" size={20} color={colors.error} />
                  <Text className="text-error font-semibold text-lg ml-2">Excluir Barbeiro</Text>
                </View>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Edit Form */}
              <View className="mb-6 mt-4">
                <Text className="text-lg font-semibold text-foreground mb-3">Nome *</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Nome do barbeiro"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Telefone</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="(00) 00000-0000"
                  placeholderTextColor={colors.muted}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Email</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="email@exemplo.com"
                  placeholderTextColor={colors.muted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">
                  Comissão (%)
                </Text>
                <View className="flex-row items-center">
                  <TextInput
                    className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border flex-1 text-2xl font-bold text-center"
                    placeholder="50"
                    placeholderTextColor={colors.muted}
                    value={commissionRate}
                    onChangeText={setCommissionRate}
                    keyboardType="decimal-pad"
                  />
                  <Text className="text-foreground text-2xl font-bold ml-2">%</Text>
                </View>
              </View>

              <View className="mb-6">
                <View className="flex-row items-center justify-between bg-surface rounded-xl px-4 py-4 border border-border">
                  <View>
                    <Text className="text-foreground font-semibold">Ativo</Text>
                    <Text className="text-muted text-sm">
                      Barbeiro disponível para agendamentos
                    </Text>
                  </View>
                  <Switch
                    value={isActive}
                    onValueChange={setIsActive}
                    trackColor={{ false: colors.muted, true: colors.primary }}
                    thumbColor={colors.background}
                  />
                </View>
              </View>

              <View className="flex-row gap-3 mb-8">
                <TouchableOpacity
                  className="flex-1 bg-muted/20 rounded-xl py-4 items-center active:opacity-80"
                  onPress={() => setIsEditing(false)}
                >
                  <Text className="text-muted font-semibold text-lg">Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 bg-primary rounded-xl py-4 items-center active:opacity-80"
                  onPress={handleSave}
                >
                  <Text className="text-background font-semibold text-lg">Salvar</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}

// Barber Gallery Section Component
function BarberGallerySection({
  barberId,
  state,
  colors,
  router,
}: {
  barberId: string;
  state: any;
  colors: any;
  router: any;
}) {
  const [selectedPhoto, setSelectedPhoto] = useState<HaircutPhoto | null>(null);
  const screenWidth = Dimensions.get('window').width;
  const photoSize = (screenWidth - 48) / 3; // 3 columns with padding

  // Get all photos for this barber
  const barberPhotos = useMemo(() => {
    return (state.haircutPhotos || [])
      .filter((photo: HaircutPhoto) => photo.barberId === barberId)
      .sort((a: HaircutPhoto, b: HaircutPhoto) => {
        // Featured photos first, then by date
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [state.haircutPhotos, barberId]);

  const featuredCount = barberPhotos.filter((p: HaircutPhoto) => p.isFeatured).length;

  const getClientName = (clientId?: string) => {
    if (!clientId) return 'Cliente não identificado';
    const client = state.clients.find((c: any) => c.id === clientId);
    return client?.name || 'Cliente';
  };

  const formatPhotoDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  if (barberPhotos.length === 0) {
    return (
      <View className="bg-surface rounded-2xl p-4 border border-border mb-6">
        <Text className="text-foreground font-semibold mb-2">Portfólio</Text>
        <View className="items-center py-6">
          <IconSymbol name="photo" size={32} color={colors.muted} />
          <Text className="text-muted mt-2 text-center">
            Nenhuma foto no portfólio ainda
          </Text>
          <TouchableOpacity
            className="mt-3 bg-primary/10 px-4 py-2 rounded-full"
            onPress={() => router.push(`/mais/galeria?barberId=${barberId}` as any)}
          >
            <Text className="text-primary font-medium">Adicionar Fotos</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View className="mb-6">
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text className="text-foreground font-semibold text-lg">Portfólio</Text>
          <Text className="text-muted text-sm">
            {barberPhotos.length} foto{barberPhotos.length !== 1 ? 's' : ''} • {featuredCount} destaque{featuredCount !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.push(`/mais/galeria?barberId=${barberId}` as any)}
          className="active:opacity-70"
        >
          <Text className="text-primary font-medium">Ver Todos</Text>
        </TouchableOpacity>
      </View>

      {/* Photo Grid - Show up to 6 photos */}
      <View className="flex-row flex-wrap bg-surface rounded-2xl border border-border overflow-hidden">
        {barberPhotos.slice(0, 6).map((photo: HaircutPhoto, index: number) => (
          <TouchableOpacity
            key={photo.id}
            onPress={() => setSelectedPhoto(photo)}
            className="active:opacity-80"
            style={{
              width: '33.33%',
              aspectRatio: 1,
            }}
          >
            <Image
              source={{ uri: photo.photoUrl }}
              style={{
                width: '100%',
                height: '100%',
              }}
              resizeMode="cover"
            />
            {photo.isFeatured && (
              <View
                className="absolute top-2 right-2 rounded-full p-1"
                style={{ backgroundColor: colors.warning }}
              >
                <IconSymbol name="star.fill" size={10} color="#FFF" />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {barberPhotos.length > 6 && (
        <TouchableOpacity
          className="mt-3 py-2 items-center"
          onPress={() => router.push(`/mais/galeria?barberId=${barberId}` as any)}
        >
          <Text className="text-primary font-medium">
            Ver mais {barberPhotos.length - 6} fotos
          </Text>
        </TouchableOpacity>
      )}

      {/* Photo Detail Modal */}
      <Modal
        visible={selectedPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View className="flex-1 bg-black/90 justify-center">
          <TouchableOpacity
            className="absolute top-12 right-4 z-10 p-2"
            onPress={() => setSelectedPhoto(null)}
          >
            <IconSymbol name="xmark.circle.fill" size={32} color="#FFF" />
          </TouchableOpacity>

          {selectedPhoto && (
            <View className="flex-1 justify-center">
              <Image
                source={{ uri: selectedPhoto.photoUrl }}
                style={{
                  width: screenWidth,
                  height: screenWidth,
                }}
                resizeMode="contain"
              />
              <View className="px-6 py-4">
                {selectedPhoto.clientId && (
                  <Text className="text-white text-lg font-semibold mb-1">
                    {getClientName(selectedPhoto.clientId)}
                  </Text>
                )}
                <Text className="text-white/70 text-sm mb-2">
                  {formatPhotoDate(selectedPhoto.createdAt)}
                </Text>
                {selectedPhoto.category && (
                  <View className="flex-row items-center mb-2">
                    <View className="bg-white/20 px-2 py-1 rounded-full">
                      <Text className="text-white text-xs">
                        {selectedPhoto.category.charAt(0).toUpperCase() + selectedPhoto.category.slice(1)}
                      </Text>
                    </View>
                    {selectedPhoto.isFeatured && (
                      <View className="bg-warning/80 px-2 py-1 rounded-full ml-2 flex-row items-center">
                        <IconSymbol name="star.fill" size={10} color="#FFF" />
                        <Text className="text-white text-xs ml-1">Destaque</Text>
                      </View>
                    )}
                  </View>
                )}
                {selectedPhoto.description && (
                  <Text className="text-white/80 text-sm mt-2 italic">
                    "{selectedPhoto.description}"
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}
