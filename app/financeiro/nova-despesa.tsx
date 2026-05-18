import { ScrollView, Text, View, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, Switch } from "react-native";
import { useState } from "react";
import { useRouter, Stack } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, generateId } from "@/lib/data-context";
import { FinancialRecord, RecurrenceType } from "@/types";

const EXPENSE_CATEGORIES = [
  'Aluguel',
  'Energia',
  'Água',
  'Internet',
  'Produtos',
  'Equipamentos',
  'Marketing',
  'Manutenção',
  'Salários',
  'Impostos',
  'Outros',
];

const RECURRENCE_OPTIONS: { value: RecurrenceType; label: string; description: string }[] = [
  { value: 'none', label: 'Única', description: 'Despesa única, sem repetição' },
  { value: 'weekly', label: 'Semanal', description: 'Repete toda semana' },
  { value: 'monthly', label: 'Mensal', description: 'Repete todo mês' },
  { value: 'yearly', label: 'Anual', description: 'Repete todo ano' },
];

export default function NovaDespesaScreen() {
  const colors = useColors();
  const router = useRouter();
  const { dispatch } = useData();

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(() => {
    const now = new Date();
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const year = now.getFullYear();
    return `${day}/${month}/${year}`;
  });
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>('monthly');
  const [recurrenceEndDate, setRecurrenceEndDate] = useState('');
  const [generateFutureRecords, setGenerateFutureRecords] = useState(false);
  const [futureMonths, setFutureMonths] = useState('3');

  // Convert DD/MM/YYYY to YYYY-MM-DD
  const parseDateBR = (dateStr: string): string => {
    const parts = dateStr.split('/');
    if (parts.length === 3 && parts[0].length === 2 && parts[1].length === 2 && parts[2].length === 4) {
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    if (dateStr.includes('-') && dateStr.length === 10) return dateStr;
    return new Date().toISOString().split('T')[0];
  };

  // Gerar registros futuros para despesas recorrentes
  const generateFutureExpenses = (baseRecord: FinancialRecord, months: number): FinancialRecord[] => {
    const records: FinancialRecord[] = [];
    const startDate = new Date(baseRecord.date);
    
    for (let i = 1; i <= months; i++) {
      const futureDate = new Date(startDate);
      
      switch (recurrenceType) {
        case 'weekly':
          futureDate.setDate(futureDate.getDate() + (7 * i));
          break;
        case 'monthly':
          futureDate.setMonth(futureDate.getMonth() + i);
          break;
        case 'yearly':
          futureDate.setFullYear(futureDate.getFullYear() + i);
          break;
      }
      
      // Verificar se passou da data de término
      if (recurrenceEndDate && futureDate > new Date(recurrenceEndDate)) {
        break;
      }
      
      records.push({
        ...baseRecord,
        id: generateId(),
        date: futureDate.toISOString().split('T')[0],
        parentRecordId: baseRecord.id,
        createdAt: new Date().toISOString(),
      });
    }
    
    return records;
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
    if (!category) {
      Alert.alert('Erro', 'Selecione uma categoria');
      return;
    }

    const isoDate = parseDateBR(date);

    const newRecord: FinancialRecord = {
      id: generateId(),
      type: 'expense',
      category,
      amount: parseFloat(amount),
      description: description.trim(),
      date: isoDate,
      createdAt: new Date().toISOString(),
      isRecurring: isRecurring && recurrenceType !== 'none',
      recurrenceType: isRecurring ? recurrenceType : 'none',
      recurrenceEndDate: isRecurring && recurrenceEndDate ? recurrenceEndDate : undefined,
    };

    // Adicionar registro principal
    dispatch({ type: 'ADD_FINANCIAL_RECORD', payload: newRecord });

    // Gerar registros futuros se solicitado
    if (isRecurring && generateFutureRecords && recurrenceType !== 'none') {
      const months = parseInt(futureMonths) || 3;
      const futureRecords = generateFutureExpenses(newRecord, months);
      
      futureRecords.forEach(record => {
        dispatch({ type: 'ADD_FINANCIAL_RECORD', payload: record });
      });

      Alert.alert(
        'Sucesso',
        `Despesa registrada com ${futureRecords.length} lançamentos futuros gerados.`,
        [{ text: 'OK', onPress: () => router.back() }]
      );
    } else {
      router.back();
    }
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
              placeholder="DD/MM/AAAA"
              placeholderTextColor={colors.muted}
            />
            <Text className="text-muted text-xs mt-1">Formato: DD/MM/AAAA (ex: 15/06/2026)</Text>
          </View>

          {/* Despesa Recorrente */}
          <View className="mb-6">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center flex-1">
                <View
                  className="w-10 h-10 rounded-full items-center justify-center mr-3"
                  style={{ backgroundColor: colors.warning + '20' }}
                >
                  <IconSymbol name="repeat" size={20} color={colors.warning} />
                </View>
                <View className="flex-1">
                  <Text className="text-foreground font-semibold">Despesa Fixa/Recorrente</Text>
                  <Text className="text-muted text-sm">Repete automaticamente</Text>
                </View>
              </View>
              <Switch
                value={isRecurring}
                onValueChange={setIsRecurring}
                trackColor={{ false: colors.border, true: colors.warning + '50' }}
                thumbColor={isRecurring ? colors.warning : colors.muted}
              />
            </View>

            {isRecurring && (
              <View className="bg-surface rounded-xl p-4 border border-border">
                {/* Tipo de Recorrência */}
                <Text className="text-foreground font-medium mb-3">Frequência</Text>
                <View className="flex-row flex-wrap gap-2 mb-4">
                  {RECURRENCE_OPTIONS.filter(opt => opt.value !== 'none').map((option) => (
                    <TouchableOpacity
                      key={option.value}
                      className={`rounded-xl px-4 py-3 border ${
                        recurrenceType === option.value
                          ? 'bg-warning/10 border-warning'
                          : 'bg-background border-border'
                      }`}
                      onPress={() => setRecurrenceType(option.value)}
                    >
                      <Text
                        className={`font-medium ${
                          recurrenceType === option.value ? 'text-warning' : 'text-foreground'
                        }`}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Data de Término (opcional) */}
                <Text className="text-foreground font-medium mb-2">Data de Término (opcional)</Text>
                <TextInput
                  className="bg-background rounded-xl px-4 py-3 text-foreground border border-border mb-4"
                  value={recurrenceEndDate}
                  onChangeText={setRecurrenceEndDate}
                  placeholder="AAAA-MM-DD (deixe vazio para indefinido)"
                  placeholderTextColor={colors.muted}
                />

                {/* Gerar Lançamentos Futuros */}
                <View className="flex-row items-center justify-between mb-3">
                  <View className="flex-1">
                    <Text className="text-foreground font-medium">Gerar lançamentos futuros</Text>
                    <Text className="text-muted text-sm">Criar registros antecipadamente</Text>
                  </View>
                  <Switch
                    value={generateFutureRecords}
                    onValueChange={setGenerateFutureRecords}
                    trackColor={{ false: colors.border, true: colors.primary + '50' }}
                    thumbColor={generateFutureRecords ? colors.primary : colors.muted}
                  />
                </View>

                {generateFutureRecords && (
                  <View className="flex-row items-center gap-3">
                    <Text className="text-muted">Gerar para os próximos</Text>
                    <TextInput
                      className="bg-background rounded-lg px-3 py-2 text-foreground border border-border w-16 text-center"
                      value={futureMonths}
                      onChangeText={setFutureMonths}
                      keyboardType="number-pad"
                      maxLength={2}
                    />
                    <Text className="text-muted">
                      {recurrenceType === 'weekly' ? 'semanas' : recurrenceType === 'yearly' ? 'anos' : 'meses'}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          {/* Save Button */}
            <TouchableOpacity
              className="bg-error rounded-xl py-4 items-center mb-8 active:opacity-80"
              onPress={handleSave}
            >
              <Text className="text-white font-semibold text-lg">
                {isRecurring ? 'Registrar Despesa Recorrente' : 'Registrar Despesa'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
