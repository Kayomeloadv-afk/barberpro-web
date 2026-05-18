import { Text, View, TouchableOpacity, Image, Modal, Dimensions, FlatList, Alert, Share } from "react-native";
import { useState, useMemo } from "react";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatDate } from "@/lib/data-context";
import { HaircutPhoto, HaircutCategory } from "@/types";

const CATEGORIES: { value: HaircutCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'degradê', label: 'Degradê' },
  { value: 'undercut', label: 'Undercut' },
  { value: 'pompadour', label: 'Pompadour' },
  { value: 'fade', label: 'Fade' },
  { value: 'clássico', label: 'Clássico' },
  { value: 'moderno', label: 'Moderno' },
  { value: 'barba', label: 'Barba' },
  { value: 'outro', label: 'Outro' },
];

export default function GaleriaScreen() {
  const colors = useColors();
  const router = useRouter();
  const { clientId, barberId } = useLocalSearchParams<{
    clientId?: string;
    barberId?: string;
  }>();
  const { state, dispatch } = useData();

  const [selectedCategory, setSelectedCategory] = useState<HaircutCategory | 'all'>('all');
  const [selectedPhoto, setSelectedPhoto] = useState<HaircutPhoto | null>(null);
  const [showFeaturedOnly, setShowFeaturedOnly] = useState(false);

  const screenWidth = Dimensions.get('window').width;
  const photoSize = (screenWidth - 32) / 3; // 3 columns with padding

  // Get filtered photos
  const photos = useMemo(() => {
    let filtered = state.haircutPhotos || [];

    // Filter by client if specified
    if (clientId) {
      filtered = filtered.filter((p) => p.clientId === clientId);
    }

    // Filter by barber if specified
    if (barberId) {
      filtered = filtered.filter((p) => p.barberId === barberId);
    }

    // Filter by category
    if (selectedCategory !== 'all') {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    // Filter by featured
    if (showFeaturedOnly) {
      filtered = filtered.filter((p) => p.isFeatured);
    }

    // Sort by date (newest first), featured photos first
    return filtered.sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [state.haircutPhotos, clientId, barberId, selectedCategory, showFeaturedOnly]);

  const client = useMemo(() => {
    if (!clientId) return null;
    return state.clients.find((c) => c.id === clientId);
  }, [state.clients, clientId]);

  const barber = useMemo(() => {
    if (!barberId) return null;
    return state.barbers.find((b) => b.id === barberId);
  }, [state.barbers, barberId]);

  const getBarberName = (bId: string) => {
    const b = state.barbers.find((bar) => bar.id === bId);
    return b?.name || 'Barbeiro';
  };

  const getClientName = (cId?: string) => {
    if (!cId) return null;
    const c = state.clients.find((cli) => cli.id === cId);
    return c?.name || null;
  };

  const formatPhotoDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const handleToggleFeatured = (photo: HaircutPhoto) => {
    dispatch({
      type: 'UPDATE_HAIRCUT_PHOTO',
      payload: { ...photo, isFeatured: !photo.isFeatured },
    });
    setSelectedPhoto({ ...photo, isFeatured: !photo.isFeatured });
  };

  const handleDeletePhoto = (photo: HaircutPhoto) => {
    Alert.alert(
      'Excluir Foto',
      'Deseja excluir esta foto da galeria?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_HAIRCUT_PHOTO', payload: photo.id });
            setSelectedPhoto(null);
          },
        },
      ]
    );
  };

  const handleSharePhoto = async (photo: HaircutPhoto) => {
    try {
      await Share.share({
        message: `Confira este corte incrível! ${photo.description || ''}`,
        url: photo.photoUrl,
      });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível compartilhar a foto.');
    }
  };

  const getTitle = () => {
    if (client) return `Cortes de ${client.name}`;
    if (barber) return `Portfólio de ${barber.name}`;
    return 'Galeria de Cortes';
  };

  const renderPhoto = ({ item }: { item: HaircutPhoto }) => {
    const hasValidUrl = item.photoUrl && item.photoUrl.startsWith('http');
    return (
      <TouchableOpacity
        onPress={() => setSelectedPhoto(item)}
        onLongPress={() => handleDeletePhoto(item)}
        className="active:opacity-80"
        style={{
          width: photoSize,
          height: photoSize,
          padding: 2,
        }}
      >
        {hasValidUrl ? (
          <Image
            source={{ uri: item.photoUrl }}
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 8,
            }}
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: '100%',
              height: '100%',
              borderRadius: 8,
              backgroundColor: colors.surface,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <IconSymbol name="photo" size={24} color={colors.muted} />
            <Text style={{ color: colors.muted, fontSize: 10, marginTop: 4 }}>Sem imagem</Text>
          </View>
        )}
        {item.isFeatured && (
          <View
            className="absolute top-2 right-2 rounded-full p-1"
            style={{ backgroundColor: colors.warning }}
          >
            <IconSymbol name="star.fill" size={10} color="#FFF" />
          </View>
        )}
      </TouchableOpacity>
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
          title: getTitle(),
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
          headerRight: () => (
            <TouchableOpacity
              onPress={() => router.push(`/mais/galeria/nova${barberId ? `?barberId=${barberId}` : ''}${clientId ? `?clientId=${clientId}` : ''}` as any)}
              className="mr-4"
            >
              <IconSymbol name="plus.circle.fill" size={28} color={colors.primary} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        {/* Filters */}
        <View className="px-4 py-3 border-b border-border">
          {/* Category Filter */}
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={CATEGORIES}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => (
              <TouchableOpacity
                className={`px-4 py-2 rounded-full mr-2 ${
                  selectedCategory === item.value
                    ? 'bg-primary'
                    : 'bg-surface border border-border'
                }`}
                onPress={() => setSelectedCategory(item.value)}
              >
                <Text
                  className={`font-medium ${
                    selectedCategory === item.value ? 'text-background' : 'text-foreground'
                  }`}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            )}
          />

          {/* Featured Toggle */}
          <TouchableOpacity
            className={`flex-row items-center mt-3 px-3 py-2 rounded-full self-start ${
              showFeaturedOnly ? 'bg-warning/20' : 'bg-surface'
            }`}
            onPress={() => setShowFeaturedOnly(!showFeaturedOnly)}
          >
            <IconSymbol
              name="star.fill"
              size={16}
              color={showFeaturedOnly ? colors.warning : colors.muted}
            />
            <Text
              className={`ml-2 font-medium ${
                showFeaturedOnly ? 'text-warning' : 'text-muted'
              }`}
            >
              Apenas Destaques
            </Text>
          </TouchableOpacity>
        </View>

        {/* Photo Grid */}
        {photos.length === 0 ? (
          <View className="flex-1 items-center justify-center px-4">
            <IconSymbol name="photo" size={64} color={colors.muted} />
            <Text className="text-muted text-lg mt-4 text-center">
              Nenhuma foto encontrada
            </Text>
            <Text className="text-muted text-sm mt-2 text-center">
              {showFeaturedOnly
                ? 'Não há fotos em destaque com os filtros selecionados'
                : 'Adicione fotos dos cortes realizados'}
            </Text>
            <TouchableOpacity
              className="mt-4 bg-primary px-6 py-3 rounded-full"
              onPress={() => router.push('/mais/galeria/nova' as any)}
            >
              <Text className="text-background font-semibold">Adicionar Foto</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={photos}
            keyExtractor={(item) => item.id}
            renderItem={renderPhoto}
            numColumns={3}
            contentContainerStyle={{ padding: 8 }}
            showsVerticalScrollIndicator={false}
          />
        )}

        {/* Photo Detail Modal */}
        <Modal
          visible={selectedPhoto !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedPhoto(null)}
        >
          <View className="flex-1 bg-black/95">
            {/* Header */}
            <View className="flex-row items-center justify-between px-4 pt-12 pb-4">
              <TouchableOpacity onPress={() => setSelectedPhoto(null)} className="p-2">
                <IconSymbol name="xmark" size={24} color="#FFF" />
              </TouchableOpacity>
              <View className="flex-row gap-4">
                <TouchableOpacity
                  onPress={() => selectedPhoto && handleSharePhoto(selectedPhoto)}
                  className="p-2"
                >
                  <IconSymbol name="square.and.arrow.up" size={24} color="#FFF" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => selectedPhoto && handleToggleFeatured(selectedPhoto)}
                  className="p-2"
                >
                  <IconSymbol
                    name="star.fill"
                    size={24}
                    color={selectedPhoto?.isFeatured ? colors.warning : '#FFF'}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => selectedPhoto && handleDeletePhoto(selectedPhoto)}
                  className="p-2"
                >
                  <IconSymbol name="trash" size={24} color={colors.error} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Photo */}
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

                {/* Info */}
                <View className="px-6 py-4">
                  <View className="flex-row items-center justify-between mb-2">
                    <Text className="text-white text-lg font-semibold">
                      {getBarberName(selectedPhoto.barberId)}
                    </Text>
                    {selectedPhoto.isFeatured && (
                      <View className="bg-warning/80 px-2 py-1 rounded-full flex-row items-center">
                        <IconSymbol name="star.fill" size={12} color="#FFF" />
                        <Text className="text-white text-xs ml-1">Destaque</Text>
                      </View>
                    )}
                  </View>

                  {selectedPhoto.clientId && (
                    <Text className="text-white/70 text-sm mb-1">
                      Cliente: {getClientName(selectedPhoto.clientId)}
                    </Text>
                  )}

                  <Text className="text-white/60 text-sm mb-3">
                    {formatPhotoDate(selectedPhoto.createdAt)}
                  </Text>

                  {/* Category and Tags */}
                  <View className="flex-row flex-wrap gap-2 mb-3">
                    <View className="bg-white/20 px-3 py-1 rounded-full">
                      <Text className="text-white text-sm">
                        {selectedPhoto.category.charAt(0).toUpperCase() + selectedPhoto.category.slice(1)}
                      </Text>
                    </View>
                    {selectedPhoto.tags.map((tag, index) => (
                      <View key={index} className="bg-white/10 px-3 py-1 rounded-full">
                        <Text className="text-white/80 text-sm">#{tag}</Text>
                      </View>
                    ))}
                  </View>

                  {selectedPhoto.description && (
                    <Text className="text-white/80 text-sm italic">
                      &quot;{selectedPhoto.description}&quot;
                    </Text>
                  )}
                </View>
              </View>
            )}
          </View>
        </Modal>
      </ScreenContainer>
    </>
  );
}
