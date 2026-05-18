import { Text, View, TouchableOpacity, ScrollView, Alert } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useMemo } from "react";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency, formatDate } from "@/lib/data-context";

export default function FinanceiroDetailScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useData();

  const record = useMemo(() => {
    return state.financialRecords.find((r) => r.id === id);
  }, [state.financialRecords, id]);

  const barber = useMemo(() => {
    if (!record?.barberId) return null;
    return state.barbers.find((b) => b.id === record.barberId);
  }, [state.barbers, record]);

  const handleDelete = () => {
    Alert.alert(
      'Excluir Registro',
      'Deseja excluir permanentemente este registro financeiro? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: () => {
            dispatch({ type: 'DELETE_FINANCIAL_RECORD', payload: id! });
            router.back();
          },
        },
      ]
    );
  };

  if (!record) {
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
            title: 'Registro Financeiro',
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.foreground,
          }}
        />
        <ScreenContainer className="items-center justify-center">
          <IconSymbol name="dollarsign.circle.fill" size={48} color={colors.muted} />
          <Text className="text-muted mt-4">Registro não encontrado</Text>
        </ScreenContainer>
      </>
    );
  }

  const isIncome = record.type === 'income';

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
          title: isIncome ? 'Receita' : 'Despesa',
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.foreground,
        }}
      />
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <ScrollView className="flex-1 px-4" showsVerticalScrollIndicator={false}>
          {/* Amount Card */}
          <View
            className="rounded-2xl p-6 items-center my-6"
            style={{ backgroundColor: isIncome ? colors.success + '15' : colors.error + '15' }}
          >
            <Text className="text-muted text-sm mb-2">
              {isIncome ? 'Receita' : 'Despesa'}
            </Text>
            <Text
              className="text-4xl font-bold"
              style={{ color: isIncome ? colors.success : colors.error }}
            >
              {isIncome ? '+' : '-'} {formatCurrency(record.amount)}
            </Text>
            {record.isRecurring && (
              <View className="flex-row items-center mt-3 px-3 py-1 rounded-full bg-warning/20">
                <IconSymbol name="repeat" size={14} color={colors.warning} />
                <Text className="text-warning text-sm ml-1 font-medium">
                  Recorrente ({record.recurrenceType === 'monthly' ? 'Mensal' : record.recurrenceType === 'weekly' ? 'Semanal' : 'Anual'})
                </Text>
              </View>
            )}
          </View>

          {/* Details */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <View className="mb-4">
              <Text className="text-muted text-sm">Descrição</Text>
              <Text className="text-foreground font-semibold text-lg">{record.description}</Text>
            </View>

            <View className="flex-row mb-4">
              <View className="flex-1">
                <Text className="text-muted text-sm">Categoria</Text>
                <Text className="text-foreground font-medium">{record.category}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-muted text-sm">Data</Text>
                <Text className="text-foreground font-medium">{formatDate(record.date)}</Text>
              </View>
            </View>

            {record.paymentMethod && (
              <View className="mb-4">
                <Text className="text-muted text-sm">Método de Pagamento</Text>
                <Text className="text-foreground font-medium">{record.paymentMethod}</Text>
              </View>
            )}

            {barber && (
              <View className="mb-4">
                <Text className="text-muted text-sm">Barbeiro</Text>
                <Text className="text-foreground font-medium">{barber.name}</Text>
              </View>
            )}

            {record.recurrenceEndDate && (
              <View className="mb-4">
                <Text className="text-muted text-sm">Recorrência até</Text>
                <Text className="text-foreground font-medium">{formatDate(record.recurrenceEndDate)}</Text>
              </View>
            )}
          </View>

          {/* Delete Button */}
          <TouchableOpacity
            className="bg-error/10 rounded-xl py-4 items-center border border-error/30 mb-8 active:opacity-80"
            onPress={handleDelete}
          >
            <View className="flex-row items-center">
              <IconSymbol name="trash.fill" size={20} color={colors.error} />
              <Text className="text-error font-semibold text-lg ml-2">Excluir Registro</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
