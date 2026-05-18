import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useState } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { FinancialRecord } from "@/types";

const INCOME_CATEGORIES = [
  'Atendimento',
  'Produto',
  'Outros',
];

export default function NovaReceitaScreen() {
  const colors = useColors();
  const router = useRouter();
  const { dispatch } = useData();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Atendimento');
  const [date, setDate] = useState(() => {
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
  });

  // Convert DD/MM/YYYY to YYYY-MM-DD
  const parseDateBR = (dateStr: string): string => {
    const parts = dateStr.split('/');
    if (parts.length === 3 && parts[0].length === 2 && parts[1].length === 2 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    if (dateStr.includes('-') && dateStr.length === 10) return dateStr;
    return new Date().toISOString().split('T')[0];
  };

  const handleSave = () => {
    if (!description.trim()) {
      Alert.alert('Erro', 'Digite uma descrição');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Erro', 'Digite um valor válido');
      return;
    }

    const isoDate = parseDateBR(date);

    const newRecord: FinancialRecord = {
      id: generateId(),
      type: 'income',
      category,
      amount: parseFloat(amount),
      description: description.trim(),
      date: isoDate,
      createdAt: new Date().toISOString(),
    };

    dispatch({ type: 'ADD_FINANCIAL_RECORD', payload: newRecord });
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
          title: 'Nova Receita',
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
          {/* Descrição */}
          <View className="mb-6 mt-4">
            <Text className="text-lg font-semibold text-foreground mb-3">Descrição</Text>
            <TextInput
              className="bg-surface rounded-xl px-4 py-3 text-foreground border border-border"
              placeholder="Ex: Corte de cabelo"
              placeholderTextColor={colors.muted}
              value={description}
              onChangeText={setDescription}
            />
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

          {/* Categoria */}
          <View className="mb-6">
            <Text className="text-lg font-semibold text-foreground mb-3">Categoria</Text>
            <View className="flex-row flex-wrap gap-2">
              {INCOME_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  className={`rounded-xl px-4 py-3 border ${
                    category === cat
                      ? 'bg-success/10 border-success'
                      : 'bg-surface border-border'
                  }`}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    className={`font-medium ${
                      category === cat ? 'text-success' : 'text-foreground'
                    }`}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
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
            <Text className="text-muted text-xs mt-1">Formato: DD/MM/AAAA (ex: 15/06/2026)</Text>
          </View>

          {/* Save Button */}
            <TouchableOpacity
              className="bg-success rounded-xl py-4 items-center mb-8 active:opacity-80"
              onPress={handleSave}
            >
              <Text className="text-white font-semibold text-lg">Registrar Receita</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
