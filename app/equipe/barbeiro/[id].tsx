import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, Switch, Image, Modal, Dimensions } from "react-native";
import { useState, useMemo } from "react";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { HaircutPhoto, BarberSpecialty } from "@/types";
import { pickImage, showImagePickerOptions, type ImageSource } from "@/lib/image-upload";

// Mapeamento de especialidades para exibição
const specialtyOptions: { value: BarberSpecialty; label: string }[] = [
  { value: 'corte_masculino', label: 'Corte Masculino' },
  { value: 'barba', label: 'Barba' },
  { value: 'degrade', label: 'Degradê' },
  { value: 'navalhado', label: 'Navalhado' },
  { value: 'coloracao', label: 'Coloração' },
  { value: 'tratamento_capilar', label: 'Tratamento Capilar' },
  { value: 'design_sobrancelha', label: 'Design de Sobrancelha' },
  { value: 'infantil', label: 'Corte Infantil' },
];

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
  const [bio, setBio] = useState(barber?.bio || '');
  const [specialties, setSpecialties] = useState<BarberSpecialty[]>(barber?.specialties || []);
  const [yearsExperience, setYearsExperience] = useState(barber?.yearsExperience?.toString() || '');
  const [instagram, setInstagram] = useState(barber?.instagram || '');
  const [photoUrl, setPhotoUrl] = useState(barber?.photoUrl || '');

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

  const handlePickPhoto = () => {
    showImagePickerOptions(async (source: ImageSource) => {
      const uri = await pickImage(source);
      if (uri) {
        setPhotoUrl(uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    });
  };

  const toggleSpecialty = (specialty: BarberSpecialty) => {
    setSpecialties((prev) =>
      prev.includes(specialty)
        ? prev.filter((s) => s !== specialty)
        : [...prev, specialty]
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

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

    const years = yearsExperience ? parseInt(yearsExperience) : undefined;
    if (yearsExperience && (isNaN(years!) || years! < 0)) {
      Alert.alert('Erro', 'Anos de experiência deve ser um número válido');
      return;
    }

    dispatch({
      type: 'UPDATE_BARBER',
      payload: {
        ...barber!,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        photoUrl: photoUrl || undefined,
        bio: bio.trim() || undefined,
        specialties: specialties.length > 0 ? specialties : undefined,
        yearsExperience: years,
        instagram: instagram.trim().replace('@', '') || undefined,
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
              <View className="flex-row">
                <TouchableOpacity 
                  onPress={() => router.push(`/equipe/perfil-barbeiro/${barber.id}`)} 
                  className="mr-4"
                >
                  <IconSymbol name="person.fill" size={20} color={colors.primary} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setIsEditing(true)} className="mr-4">
                  <IconSymbol name="pencil" size={20} color={colors.primary} />
                </TouchableOpacity>
              </View>
            ) : null,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {!isEditing ? (
            <>
              {/* Profile Header */}
              <View className="items-center my-6">
                {barber.photoUrl ? (
                  <Image
                    source={{ uri: barber.photoUrl }}
                    className="w-24 h-24 rounded-full mb-4"
                  />
                ) : (
                  <View
                    className="w-24 h-24 rounded-full items-center justify-center mb-4"
                    style={{ backgroundColor: colors.primary + '20' }}
                  >
                    <Text className="text-primary text-4xl font-bold">
                      {barber.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                )}
                <Text className="text-foreground text-2xl font-bold">{barber.name}</Text>
                {barber.yearsExperience && (
                  <Text className="text-muted mt-1">
                    {barber.yearsExperience} {barber.yearsExperience === 1 ? 'ano' : 'anos'} de experiência
                  </Text>
                )}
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

              {/* Bio */}
              {barber.bio && (
                <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
                  <Text className="text-muted text-sm mb-2">Sobre</Text>
                  <Text className="text-foreground leading-5">{barber.bio}</Text>
                </View>
              )}

              {/* Especialidades */}
              {barber.specialties && barber.specialties.length > 0 && (
                <View className="mb-4">
                  <Text className="text-muted text-sm mb-2">Especialidades</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {barber.specialties.map((specialty) => {
                      const option = specialtyOptions.find((o) => o.value === specialty);
                      return (
                        <View
                          key={specialty}
                          className="bg-primary/10 px-3 py-1 rounded-full"
                        >
                          <Text className="text-primary font-medium">
                            {option?.label || specialty}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}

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
                  <View className="flex-row items-center mb-3">
                    <IconSymbol name="envelope.fill" size={20} color={colors.muted} />
                    <Text className="text-foreground ml-3">{barber.email}</Text>
                  </View>
                )}
                {barber.instagram && (
                  <View className="flex-row items-center">
                    <IconSymbol name="camera" size={20} color={colors.muted} />
                    <Text className="text-foreground ml-3">@{barber.instagram}</Text>
                  </View>
                )}
                {!barber.phone && !barber.email && !barber.instagram && (
                  <Text className="text-muted">Nenhuma informação de contato</Text>
                )}
              </View>

              {/* Ver Perfil Completo */}
              <TouchableOpacity
                className="bg-primary/10 rounded-2xl p-4 border border-primary/30 mb-6 flex-row items-center justify-between active:opacity-80"
                onPress={() => router.push(`/equipe/perfil-barbeiro/${barber.id}`)}
              >
                <View className="flex-row items-center">
                  <IconSymbol name="person.fill" size={24} color={colors.primary} />
                  <View className="ml-3">
                    <Text className="text-primary font-semibold">Ver Perfil Completo</Text>
                    <Text className="text-muted text-sm">Avaliações, portfólio e mais</Text>
                  </View>
                </View>
                <IconSymbol name="chevron.right" size={20} color={colors.primary} />
              </TouchableOpacity>

              {/* Barber Portfolio Gallery */}
              <BarberGallerySection
                barberId={barber.id}
                state={state}
                colors={colors}
                router={router}
              />

              {/* Delete Button */}
              <TouchableOpacity
                className="py-4 items-center mb-8 active:opacity-80"
                onPress={handleDelete}
              >
                <Text className="text-error font-medium">Excluir Barbeiro</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              {/* Edit Form */}
              {/* Foto */}
              <View className="mb-6 mt-4 items-center">
                {photoUrl ? (
                  <View className="items-center">
                    <Image
                      source={{ uri: photoUrl }}
                      className="w-28 h-28 rounded-full mb-3"
                    />
                    <TouchableOpacity
                      className="bg-primary/10 rounded-xl px-4 py-2 flex-row items-center"
                      onPress={handlePickPhoto}
                    >
                      <IconSymbol name="photo" size={18} color={colors.primary} />
                      <Text className="text-primary font-medium ml-2">Alterar Foto</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    className="items-center"
                    onPress={handlePickPhoto}
                  >
                    <View className="w-28 h-28 rounded-full bg-primary/10 items-center justify-center mb-3">
                      <IconSymbol name="person.fill" size={40} color={colors.primary} />
                    </View>
                    <Text className="text-primary font-medium">Adicionar Foto</Text>
                  </TouchableOpacity>
                )}
              </View>

              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Nome *</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Nome do barbeiro"
                  placeholderTextColor={colors.muted}
                  value={name}
                  onChangeText={setName}
                />
              </View>

              {/* Bio */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Biografia</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Conte um pouco sobre o barbeiro..."
                  placeholderTextColor={colors.muted}
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  numberOfLines={3}
                  style={{ minHeight: 80, textAlignVertical: 'top' }}
                />
              </View>

              {/* Especialidades */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Especialidades</Text>
                <View className="flex-row flex-wrap gap-2">
                  {specialtyOptions.map((option) => {
                    const isSelected = specialties.includes(option.value);
                    return (
                      <TouchableOpacity
                        key={option.value}
                        onPress={() => toggleSpecialty(option.value)}
                        className={`px-4 py-2 rounded-full border ${
                          isSelected
                            ? 'bg-primary border-primary'
                            : 'bg-surface border-border'
                        }`}
                        activeOpacity={0.7}
                      >
                        <Text
                          className={`font-medium ${
                            isSelected ? 'text-white' : 'text-foreground'
                          }`}
                        >
                          {option.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* Anos de Experiência */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Anos de Experiência</Text>
                <TextInput
                  className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                  placeholder="Ex: 5"
                  placeholderTextColor={colors.muted}
                  value={yearsExperience}
                  onChangeText={setYearsExperience}
                  keyboardType="number-pad"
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

              {/* Instagram */}
              <View className="mb-6">
                <Text className="text-lg font-semibold text-foreground mb-3">Instagram</Text>
                <View className="flex-row items-center bg-surface rounded-xl px-4 py-3 border border-border">
                  <Text className="text-muted">@</Text>
                  <TextInput
                    className="flex-1 text-foreground ml-1"
                    placeholder="usuario"
                    placeholderTextColor={colors.muted}
                    value={instagram}
                    onChangeText={setInstagram}
                    autoCapitalize="none"
                  />
                </View>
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
    <>
      <View className="bg-surface rounded-2xl p-4 border border-border mb-6">
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-foreground font-semibold">Portfólio</Text>
            <Text className="text-muted text-sm">
              {barberPhotos.length} {barberPhotos.length === 1 ? 'foto' : 'fotos'}
              {featuredCount > 0 && ` • ${featuredCount} em destaque`}
            </Text>
          </View>
          <TouchableOpacity
            className="bg-primary/10 px-3 py-1 rounded-full"
            onPress={() => router.push(`/mais/galeria?barberId=${barberId}` as any)}
          >
            <Text className="text-primary font-medium text-sm">Ver Todos</Text>
          </TouchableOpacity>
        </View>

        {/* Photo Grid */}
        <View className="flex-row flex-wrap" style={{ marginHorizontal: -4 }}>
          {barberPhotos.slice(0, 6).map((photo: HaircutPhoto) => (
            <TouchableOpacity
              key={photo.id}
              className="relative"
              style={{ width: photoSize, height: photoSize, padding: 4 }}
              onPress={() => setSelectedPhoto(photo)}
            >
              <Image
                source={{ uri: photo.photoUrl }}
                className="w-full h-full rounded-lg"
                resizeMode="cover"
              />
              {photo.isFeatured && (
                <View className="absolute top-2 right-2 bg-primary rounded-full p-1">
                  <IconSymbol name="star.fill" size={10} color="#fff" />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Photo Modal */}
      <Modal
        visible={!!selectedPhoto}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedPhoto(null)}
      >
        <View className="flex-1 bg-black/90 justify-center">
          <TouchableOpacity
            className="absolute top-12 right-4 z-10 bg-white/20 rounded-full p-2"
            onPress={() => setSelectedPhoto(null)}
          >
            <IconSymbol name="xmark" size={24} color="#fff" />
          </TouchableOpacity>

          {selectedPhoto && (
            <>
              <Image
                source={{ uri: selectedPhoto.photoUrl }}
                className="w-full"
                style={{ height: screenWidth }}
                resizeMode="contain"
              />
              <View className="px-4 py-4">
                <View className="flex-row items-center mb-2">
                  <View
                    className="px-2 py-1 rounded-full mr-2"
                    style={{ backgroundColor: colors.primary + '30' }}
                  >
                    <Text className="text-primary text-xs font-medium">
                      {selectedPhoto.category}
                    </Text>
                  </View>
                  {selectedPhoto.isFeatured && (
                    <View className="flex-row items-center bg-yellow-500/20 px-2 py-1 rounded-full">
                      <IconSymbol name="star.fill" size={12} color="#EAB308" />
                      <Text className="text-yellow-500 text-xs font-medium ml-1">
                        Destaque
                      </Text>
                    </View>
                  )}
                </View>
                {selectedPhoto.description && (
                  <Text className="text-white mb-2">{selectedPhoto.description}</Text>
                )}
                <Text className="text-white/60 text-sm">
                  Cliente: {getClientName(selectedPhoto.clientId)}
                </Text>
                <Text className="text-white/60 text-sm">
                  Data: {formatPhotoDate(selectedPhoto.createdAt)}
                </Text>
                {selectedPhoto.tags.length > 0 && (
                  <View className="flex-row flex-wrap mt-2">
                    {selectedPhoto.tags.map((tag, index) => (
                      <Text key={index} className="text-white/40 text-xs mr-2">
                        #{tag}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </Modal>
    </>
  );
}
