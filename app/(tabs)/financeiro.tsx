import { ScrollView, Text, View, TouchableOpacity, FlatList } from "react-native";
import { useState, useMemo } from "react";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency, formatDate } from "@/lib/data-context";
import { FinancialRecord } from "@/types";

type PeriodFilter = 'day' | 'week' | 'month' | 'year';

const PERIOD_LABELS: Record<PeriodFilter, string> = {
  day: 'Hoje',
  week: 'Semana',
  month: 'Mês',
  year: 'Ano',
};

export default function FinanceiroScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state } = useData();

  const [period, setPeriod] = useState<PeriodFilter>('month');

  const filteredRecords = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    let startDate: Date;
    switch (period) {
      case 'day':
        startDate = new Date(today);
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    return state.financialRecords
      .filter((r) => new Date(r.date) >= startDate)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [state.financialRecords, period]);

  const stats = useMemo(() => {
    const income = filteredRecords
      .filter((r) => r.type === 'income')
      .reduce((sum, r) => sum + r.amount, 0);
    const expenses = filteredRecords
      .filter((r) => r.type === 'expense')
      .reduce((sum, r) => sum + r.amount, 0);

    return {
      income,
      expenses,
      balance: income - expenses,
    };
  }, [filteredRecords]);

  const renderRecordItem = ({ item }: { item: FinancialRecord }) => {
    const isIncome = item.type === 'income';

    return (
      <TouchableOpacity
        className="bg-surface rounded-2xl p-4 border border-border mb-3 active:opacity-80"
        onPress={() => router.push(`/financeiro/${item.id}` as any)}
      >
        <View className="flex-row justify-between items-start">
          <View className="flex-1">
            <View className="flex-row items-center">
              <View
                className="w-10 h-10 rounded-full items-center justify-center mr-3"
                style={{ backgroundColor: isIncome ? colors.success + '20' : colors.error + '20' }}
              >
                <IconSymbol
                  name={isIncome ? 'checkmark.circle.fill' : 'xmark.circle.fill'}
                  size={20}
                  color={isIncome ? colors.success : colors.error}
                />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center">
                  <Text className="text-foreground font-medium">{item.description}</Text>
                  {item.isRecurring && (
                    <View className="ml-2 px-2 py-0.5 rounded-full bg-warning/20">
                      <Text className="text-warning text-xs font-medium">Fixo</Text>
                    </View>
                  )}
                </View>
                <Text className="text-muted text-sm">{item.category}</Text>
              </View>
            </View>
          </View>
          <View className="items-end">
            <Text
              className="font-semibold"
              style={{ color: isIncome ? colors.success : colors.error }}
            >
              {isIncome ? '+' : '-'} {formatCurrency(item.amount)}
            </Text>
            <Text className="text-muted text-xs">{formatDate(item.date)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ScreenContainer className="px-4 pt-4">
      {/* Header */}
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-2xl font-bold text-foreground">Financeiro</Text>
        <TouchableOpacity
          className="bg-primary w-10 h-10 rounded-full items-center justify-center active:opacity-80"
          onPress={() => router.push('/financeiro/nova-despesa' as any)}
        >
          <IconSymbol name="plus" size={24} color={colors.background} />
        </TouchableOpacity>
      </View>

      {/* Period Filter */}
      <View className="flex-row bg-surface rounded-xl p-1 mb-4 border border-border">
        {(Object.keys(PERIOD_LABELS) as PeriodFilter[]).map((p) => (
          <TouchableOpacity
            key={p}
            className={`flex-1 py-2 rounded-lg ${period === p ? 'bg-primary' : ''}`}
            onPress={() => setPeriod(p)}
          >
            <Text
              className={`text-center font-medium ${
                period === p ? 'text-background' : 'text-muted'
              }`}
            >
              {PERIOD_LABELS[p]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Stats Cards */}
      <View className="flex-row gap-3 mb-4">
        <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
          <Text className="text-muted text-sm mb-1">Receitas</Text>
          <Text className="text-success text-xl font-bold">
            {formatCurrency(stats.income)}
          </Text>
        </View>
        <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
          <Text className="text-muted text-sm mb-1">Despesas</Text>
          <Text className="text-error text-xl font-bold">
            {formatCurrency(stats.expenses)}
          </Text>
        </View>
      </View>

      {/* Balance Card */}
      <View className="bg-primary rounded-2xl p-4 mb-4">
        <Text className="text-background/70 text-sm mb-1">Saldo do Período</Text>
        <Text className="text-background text-3xl font-bold">
          {formatCurrency(stats.balance)}
        </Text>
      </View>

      {/* Quick Actions */}
      <View className="flex-row gap-3 mb-4">
        <TouchableOpacity
          className="flex-1 bg-success/10 rounded-xl py-3 items-center border border-success/30 active:opacity-80"
          onPress={() => router.push('/financeiro/nova-receita' as any)}
        >
          <IconSymbol name="plus" size={20} color={colors.success} />
          <Text style={{ color: colors.success }} className="font-medium mt-1">
            Nova Receita
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 bg-error/10 rounded-xl py-3 items-center border border-error/30 active:opacity-80"
          onPress={() => router.push('/financeiro/nova-despesa' as any)}
        >
          <IconSymbol name="plus" size={20} color={colors.error} />
          <Text style={{ color: colors.error }} className="font-medium mt-1">
            Nova Despesa
          </Text>
        </TouchableOpacity>
      </View>

      {/* Transfer Button */}
      <TouchableOpacity
        className="bg-primary/10 rounded-xl py-3 items-center border border-primary/30 mb-4 active:opacity-80 flex-row justify-center"
        onPress={() => router.push('/financeiro/transferencia' as any)}
      >
        <IconSymbol name="arrow.triangle.swap" size={20} color={colors.primary} />
        <Text style={{ color: colors.primary }} className="font-medium ml-2">
          Transferência entre Unidades
        </Text>
      </TouchableOpacity>

      {/* Transactions Header */}
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-lg font-semibold text-foreground">Transações</Text>
        <Text className="text-muted text-sm">
          {filteredRecords.length} registro{filteredRecords.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Transactions List */}
      {filteredRecords.length === 0 ? (
        <View className="flex-1 items-center justify-center py-12">
          <IconSymbol name="dollarsign.circle.fill" size={48} color={colors.muted} />
          <Text className="text-muted text-center mt-4">
            Nenhuma transação neste período
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredRecords}
          renderItem={renderRecordItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 100 }}
        />
      )}
    </ScreenContainer>
  );
}
