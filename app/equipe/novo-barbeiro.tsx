import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, Switch, KeyboardAvoidingView, Platform } from "react-native";
import { useState } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { Barber } from "@/types";

export default function NovoBarbeiroScreen() {
  const colors = useColors();
  const router = useRouter();
  const { dispatch } = useData();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [commissionRate, setCommissionRate] = useState('50');
  const [isActive, setIsActive] = useState(true);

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
          {/* Nome */}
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
