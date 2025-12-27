import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, Image, KeyboardAvoidingView, Platform } from "react-native";
import { useState, useMemo } from "react";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import * as ImagePicker from 'expo-image-picker';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { HaircutCategory, HaircutPhoto } from "@/types";

const CATEGORIES: { value: HaircutCategory; label: string }[] = [
  { value: 'degradê', label: 'Degradê' },
  { value: 'undercut', label: 'Undercut' },
  { value: 'pompadour', label: 'Pompadour' },
  { value: 'fade', label: 'Fade' },
  { value: 'clássico', label: 'Clássico' },
  { value: 'moderno', label: 'Moderno' },
  { value: 'barba', label: 'Barba' },
  { value: 'outro', label: 'Outro' },
];

export default function NovaFotoScreen() {
  const colors = useColors();
  const router = useRouter();
  const { appointmentId, clientId, barberId } = useLocalSearchParams<{
    appointmentId?: string;
    clientId?: string;
    barberId?: string;
  }>();
  const { state, dispatch } = useData();

  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<HaircutCategory>('moderno');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [selectedBarberId, setSelectedBarberId] = useState(barberId || '');
  const [selectedClientId, setSelectedClientId] = useState(clientId || '');

  const activeBarbers = useMemo(() => {
    return state.barbers.filter((b) => b.isActive);
  }, [state.barbers]);

  const clients = useMemo(() => {
    return state.clients.sort((a, b) => a.name.localeCompare(b.name));
  }, [state.clients]);

  const selectedClient = useMemo(() => {
    return state.clients.find((c) => c.id === selectedClientId);
  }, [state.clients, selectedClientId]);

  const selectedBarber = useMemo(() => {
    return state.barbers.find((b) => b.id === selectedBarberId);
  }, [state.barbers, selectedBarberId]);

  const handlePickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (!permissionResult.granted) {
      Alert.alert('Permissão Necessária', 'Precisamos de acesso à sua galeria para selecionar fotos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    
    if (!permissionResult.granted) {
      Alert.alert('Permissão Necessária', 'Precisamos de acesso à câmera para tirar fotos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = () => {
    if (!photoUri) {
      Alert.alert('Erro', 'Selecione ou tire uma foto do corte.');
      return;
    }

    if (!selectedBarberId) {
      Alert.alert('Erro', 'Selecione o barbeiro que realizou o corte.');
      return;
    }

    const tagsArray = tags
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t.length > 0);

    const newPhoto: HaircutPhoto = {
      id: generateId(),
      photoUrl: photoUri,
      barberId: selectedBarberId,
      clientId: selectedClientId || undefined,
      appointmentId: appointmentId || undefined,
      category: selectedCategory,
      tags: tagsArray,
      description: description.trim() || undefined,
      isFeatured,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_HAIRCUT_PHOTO', payload: newPhoto });

    Alert.alert('Sucesso', 'Foto adicionada à galeria!', [
      { text: 'OK', onPress: () => router.back() },
    ]);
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
          title: 'Nova Foto',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
            {/* Photo Selection */}
            <View className="my-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Foto do Corte *</Text>
              
              {photoUri ? (
                <View className="items-center">
                  <Image
                    source={{ uri: photoUri }}
                    style={{
                      width: 200,
                      height: 200,
                      borderRadius: 16,
                    }}
                    resizeMode="cover"
                  />
                  <TouchableOpacity
                    className="mt-3 px-4 py-2 bg-muted/20 rounded-full"
                    onPress={() => setPhotoUri(null)}
                  >
                    <Text className="text-muted font-medium">Trocar Foto</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    className="flex-1 bg-primary/10 rounded-2xl py-6 items-center border border-primary/30 active:opacity-80"
                    onPress={handleTakePhoto}
                  >
                    <IconSymbol name="camera.fill" size={32} color={colors.primary} />
                    <Text style={{ color: colors.primary }} className="font-medium mt-2">
                      Tirar Foto
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    className="flex-1 bg-surface rounded-2xl py-6 items-center border border-border active:opacity-80"
                    onPress={handlePickImage}
                  >
                    <IconSymbol name="photo" size={32} color={colors.muted} />
                    <Text className="text-muted font-medium mt-2">
                      Galeria
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Barber Selection */}
            <View className="mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Barbeiro *</Text>
              <View className="flex-row flex-wrap gap-2">
                {activeBarbers.map((barber) => (
                  <TouchableOpacity
                    key={barber.id}
                    className={`px-4 py-2 rounded-full border ${
                      selectedBarberId === barber.id
                        ? 'bg-primary border-primary'
                        : 'bg-surface border-border'
                    }`}
                    onPress={() => setSelectedBarberId(barber.id)}
                  >
                    <Text
                      className={`font-medium ${
                        selectedBarberId === barber.id ? 'text-background' : 'text-foreground'
                      }`}
                    >
                      {barber.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Client Selection */}
            <View className="mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Cliente (opcional)</Text>
              {selectedClient ? (
                <View className="flex-row items-center justify-between bg-surface rounded-xl px-4 py-3 border border-border">
                  <Text className="text-foreground font-medium">{selectedClient.name}</Text>
                  <TouchableOpacity onPress={() => setSelectedClientId('')}>
                    <IconSymbol name="xmark.circle.fill" size={20} color={colors.muted} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  className="bg-surface rounded-xl px-4 py-3 border border-border flex-row items-center justify-between"
                  onPress={() => {
                    Alert.alert(
                      'Selecionar Cliente',
                      'Escolha um cliente da lista:',
                      [
                        { text: 'Cancelar', style: 'cancel' },
                        ...clients.slice(0, 10).map((client) => ({
                          text: client.name,
                          onPress: () => setSelectedClientId(client.id),
                        })),
                      ]
                    );
                  }}
                >
                  <Text className="text-muted">Selecionar cliente...</Text>
                  <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                </TouchableOpacity>
              )}
            </View>

            {/* Category Selection */}
            <View className="mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Categoria *</Text>
              <View className="flex-row flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                  <TouchableOpacity
                    key={category.value}
                    className={`px-4 py-2 rounded-full border ${
                      selectedCategory === category.value
                        ? 'bg-primary border-primary'
                        : 'bg-surface border-border'
                    }`}
                    onPress={() => setSelectedCategory(category.value)}
                  >
                    <Text
                      className={`font-medium ${
                        selectedCategory === category.value ? 'text-background' : 'text-foreground'
                      }`}
                    >
                      {category.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Description */}
            <View className="mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Descrição</Text>
              <TextInput
                className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                placeholder="Descreva o corte realizado..."
                placeholderTextColor={colors.muted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            {/* Tags */}
            <View className="mb-4">
              <Text className="text-lg font-semibold text-foreground mb-3">Tags</Text>
              <TextInput
                className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                placeholder="Ex: degradê alto, barba desenhada, moderno"
                placeholderTextColor={colors.muted}
                value={tags}
                onChangeText={setTags}
              />
              <Text className="text-muted text-sm mt-1">Separe as tags por vírgula</Text>
            </View>

            {/* Featured Toggle */}
            <TouchableOpacity
              className={`flex-row items-center justify-between bg-surface rounded-xl px-4 py-4 border mb-6 ${
                isFeatured ? 'border-warning' : 'border-border'
              }`}
              onPress={() => setIsFeatured(!isFeatured)}
            >
              <View className="flex-row items-center flex-1">
                <IconSymbol
                  name="star.fill"
                  size={24}
                  color={isFeatured ? colors.warning : colors.muted}
                />
                <View className="ml-3 flex-1">
                  <Text className="text-foreground font-semibold">Destaque no Portfólio</Text>
                  <Text className="text-muted text-sm">
                    Marque para destacar esta foto no portfólio do barbeiro
                  </Text>
                </View>
              </View>
              <View
                className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                  isFeatured ? 'bg-warning border-warning' : 'border-muted'
                }`}
              >
                {isFeatured && <IconSymbol name="checkmark" size={14} color="#FFF" />}
              </View>
            </TouchableOpacity>

            {/* Save Button */}
            <TouchableOpacity
              className="bg-primary rounded-xl py-4 items-center active:opacity-80 mb-8"
              onPress={handleSave}
            >
              <Text className="text-background font-semibold text-lg">Salvar Foto</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
