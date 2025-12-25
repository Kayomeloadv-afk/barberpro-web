import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { useState } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { FinancialRecord } from "@/types";

const EXPENSE_CATEGORIES = [
  'Aluguel',
  'Energia',
  'Água',
  'Internet',
  'Produtos',
  'Equipamentos',
  'Marketing',
  'Manutenção',
  'Outros',
];

export default function NovaDespesaScreen() {
  const colors = useColors();
  const router = useRouter();
  const { dispatch } = useData();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSave = () => {
    if (!description.trim()) {
      Alert.alert('Erro', 'Digite uma descrição');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Erro', 'Digite um valor válido');
      return;
    }
    if (!category) {
      Alert.alert('Erro', 'Selecione uma categoria');
      return;
    }

    const newRecord: FinancialRecord = {
      id: generateId(),
      type: 'expense',
      category,
      amount: parseFloat(amount),
      description: description.trim(),
      date,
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
          title: 'Nova Despesa',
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
              placeholder="Ex: Conta de luz"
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
              {EXPENSE_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  className={`rounded-xl px-4 py-3 border ${
                    category === cat
                      ? 'bg-error/10 border-error'
                      : 'bg-surface border-border'
                  }`}
                  onPress={() => setCategory(cat)}
                >
                  <Text
                    className={`font-medium ${
                      category === cat ? 'text-error' : 'text-foreground'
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
              placeholder="AAAA-MM-DD"
              placeholderTextColor={colors.muted}
            />
          </View>

          {/* Save Button */}
            <TouchableOpacity
              className="bg-error rounded-xl py-4 items-center mb-8 active:opacity-80"
              onPress={handleSave}
            >
              <Text className="text-white font-semibold text-lg">Registrar Despesa</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
