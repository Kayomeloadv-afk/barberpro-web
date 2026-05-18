import { Text, View, TouchableOpacity, ScrollView, TextInput, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useState } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { FinancialRecord } from "@/types";

export default function TransferenciaScreen() {
  const colors = useColors();
  const router = useRouter();
  const { dispatch } = useData();

  const [amount, setAmount] = useState('');
  const [fromUnit, setFromUnit] = useState('');
  const [toUnit, setToUnit] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => {
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
  });

  const parseDate = (dateStr: string): string => {
    // Convert DD/MM/YYYY to YYYY-MM-DD
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return new Date().toISOString().split('T')[0];
  };

  const handleSave = () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Erro', 'Digite um valor válido');
      return;
    }
    if (!fromUnit.trim()) {
      Alert.alert('Erro', 'Informe a unidade de origem');
      return;
    }
    if (!toUnit.trim()) {
      Alert.alert('Erro', 'Informe a unidade de destino');
      return;
    }
    if (fromUnit.trim().toLowerCase() === toUnit.trim().toLowerCase()) {
      Alert.alert('Erro', 'As unidades de origem e destino devem ser diferentes');
      return;
    }

    const isoDate = parseDate(date);
    const transferAmount = parseFloat(amount);
    const desc = description.trim() || `Transferência: ${fromUnit.trim()} → ${toUnit.trim()}`;

    // Create expense record for origin unit
    const expenseRecord: FinancialRecord = {
      id: generateId(),
      type: 'expense',
      category: 'Transferência',
      amount: transferAmount,
      description: `[Saída] ${desc}`,
      date: isoDate,
      createdAt: new Date().toISOString(),
    };

    // Create income record for destination unit
    const incomeRecord: FinancialRecord = {
      id: generateId(),
      type: 'income',
      category: 'Transferência',
      amount: transferAmount,
      description: `[Entrada] ${desc}`,
      date: isoDate,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_FINANCIAL_RECORD', payload: expenseRecord });
    dispatch({ type: 'ADD_FINANCIAL_RECORD', payload: incomeRecord });

    Alert.alert(
      'Transferência Realizada',
      `R$ ${transferAmount.toFixed(2).replace('.', ',')} transferido de "${fromUnit.trim()}" para "${toUnit.trim()}"`,
      [{ text: 'OK', onPress: () => router.back() }]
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
          title: 'Transferência entre Unidades',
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
            {/* Header Info */}
            <View className="bg-primary/10 rounded-2xl p-4 border border-primary/30 my-4">
              <View className="flex-row items-center">
                <IconSymbol name="arrow.triangle.swap" size={24} color={colors.primary} />
                <View className="ml-3 flex-1">
                  <Text className="text-foreground font-semibold">Transferência entre Unidades</Text>
                  <Text className="text-muted text-sm">
                    Registra saída em uma unidade e entrada em outra
                  </Text>
                </View>
              </View>
            </View>

            {/* Valor */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">Valor (R$)</Text>
              <TextInput
                className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border text-2xl font-bold"
                placeholder="0,00"
                placeholderTextColor={colors.muted}
                value={amount}
                onChangeText={setAmount}
                keyboardType="decimal-pad"
              />
            </View>

            {/* Unidade Origem */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">Unidade de Origem</Text>
              <TextInput
                className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                placeholder="Ex: Unidade Centro"
                placeholderTextColor={colors.muted}
                value={fromUnit}
                onChangeText={setFromUnit}
              />
            </View>

            {/* Arrow */}
            <View className="items-center mb-6">
              <View className="bg-primary/10 w-12 h-12 rounded-full items-center justify-center">
                <IconSymbol name="arrow.down" size={24} color={colors.primary} />
              </View>
            </View>

            {/* Unidade Destino */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">Unidade de Destino</Text>
              <TextInput
                className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                placeholder="Ex: Unidade Shopping"
                placeholderTextColor={colors.muted}
                value={toUnit}
                onChangeText={setToUnit}
              />
            </View>

            {/* Data */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">Data</Text>
              <TextInput
                className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                value={date}
                onChangeText={setDate}
                placeholder="DD/MM/AAAA"
                placeholderTextColor={colors.muted}
              />
            </View>

            {/* Descrição */}
            <View className="mb-6">
              <Text className="text-lg font-semibold text-foreground mb-3">Descrição (opcional)</Text>
              <TextInput
                className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
                placeholder="Motivo da transferência"
                placeholderTextColor={colors.muted}
                value={description}
                onChangeText={setDescription}
              />
            </View>

            {/* Save Button */}
            <TouchableOpacity
              className="bg-primary rounded-xl py-4 items-center mb-8 active:opacity-80"
              onPress={handleSave}
            >
              <Text className="text-background font-semibold text-lg">
                Realizar Transferência
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
