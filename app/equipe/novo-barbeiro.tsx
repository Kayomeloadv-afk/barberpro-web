import { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Switch, Image, KeyboardAvoidingView, Platform } from "react-native";
import { useRouter, Stack } from "expo-router";
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { Barber } from "@/types";
import { pickImage, showImagePickerOptions, type ImageSource } from "@/lib/image-upload";

export default function NovoBarbeiroScreen() {
  const colors = useColors();
  const router = useRouter();
  const { dispatch } = useData();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [commissionRate, setCommissionRate] = useState('50');
  const [isActive, setIsActive] = useState(true);
  const [photoUrl, setPhotoUrl] = useState('');

  const handlePickPhoto = () => {
    showImagePickerOptions(async (source: ImageSource) => {
      const uri = await pickImage(source);
      if (uri) {
        setPhotoUrl(uri);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
    });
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

    const newBarber: Barber = {
      id: generateId(),
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      photoUrl: photoUrl || undefined,
      commissionRate: rate,
      isActive,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_BARBER', payload: newBarber });
    router.back();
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
          title: 'Novo Barbeiro',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
          keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
          <ScrollView 
            className="flex-1 px-4" 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 120 }}
            keyboardShouldPersistTaps="handled"
          >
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

          {/* Nome */}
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

          {/* Telefone */}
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

          {/* Email */}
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

          {/* Comissão */}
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
            <Text className="text-muted text-sm mt-2">
              Percentual sobre o valor dos serviços realizados
            </Text>
          </View>

          {/* Status */}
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

          {/* Save Button */}
            <TouchableOpacity
              className="bg-primary rounded-xl py-4 items-center mb-8 active:opacity-80"
              onPress={handleSave}
            >
              <Text className="text-background font-semibold text-lg">Cadastrar Barbeiro</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
