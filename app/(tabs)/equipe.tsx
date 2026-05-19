import { ScrollView, Text, View, TouchableOpacity, FlatList } from "react-native";
import { useState, useMemo } from "react";
import { useRouter } from "expo-router";

import { ScreenContainer } from "@/components/screen-container";
import { IconSymbol } from "@/components/ui/icon-symbol";
import { useColors } from "@/hooks/use-colors";
import { useData, formatCurrency } from "@/lib/data-context";
import { Barber } from "@/types";

type TabType = 'barbeiros' | 'comissoes';

export default function EquipeScreen() {
  const colors = useColors();
  const router = useRouter();
  const { state } = useData();

  const [activeTab, setActiveTab] = useState<TabType>('barbeiros');

  const currentMonth = new Date().toISOString().slice(0, 7);

  const barberStats = useMemo(() => {
    const stats: Record<string, { sales: number; commission: number }> = {};

    state.barbers.forEach((barber) => {
      const barberAppointments = state.appointments.filter(
        (a) =>
          a.barberId === barber.id &&
          a.status === 'completed' &&
          a.date.startsWith(currentMonth)
      );
      const totalSales = barberAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
      const commission = totalSales * (barber.commissionRate / 100);

      stats[barber.id] = { sales: totalSales, commission };
    });

    return stats;
  }, [state.barbers, state.appointments, currentMonth]);

  const pendingCommissions = useMemo(() => {
    // Calcular comissões pendentes a partir de agendamentos concluídos do mês
    const barberPendingCommissions: Array<{
      id: string;
      barberId: string;
      period: string;
      totalSales: number;
      commissionRate: number;
      commissionAmount: number;
      status: string;
    }> = [];

    state.barbers.forEach((barber) => {
      const barberAppointments = state.appointments.filter(
        (a) =>
          a.barberId === barber.id &&
          a.status === 'completed' &&
          a.date.startsWith(currentMonth)
      );
      const totalSales = barberAppointments.reduce((sum, a) => sum + a.totalPrice, 0);
      if (totalSales <= 0) return;

      const commissionAmount = totalSales * (barber.commissionRate / 100);

      // Check if already paid
      const existingPaid = state.commissions.find(
        (c) => c.barberId === barber.id && c.period === currentMonth && c.status === 'paid'
      );
      if (existingPaid) return;

      barberPendingCommissions.push({
        id: `pending-${barber.id}-${currentMonth}`,
        barberId: barber.id,
        period: currentMonth,
        totalSales,
        commissionRate: barber.commissionRate,
        commissionAmount,
        status: 'pending',
      });
    });

    return barberPendingCommissions;
  }, [state.barbers, state.appointments, state.commissions, currentMonth]);

  const renderBarberItem = ({ item }: { item: Barber }) => {
    const stats = barberStats[item.id] || { sales: 0, commission: 0 };

    return (
      <TouchableOpacity
        className="bg-surface rounded-2xl p-4 border border-border mb-3 active:opacity-80"
        onPress={() => router.push(`/equipe/barbeiro/${item.id}` as any)}
      >
        <View className="flex-row items-center">
          <View
            className="w-12 h-12 rounded-full items-center justify-center mr-4"
            style={{ backgroundColor: colors.primary + '20' }}
          >
            <Text className="text-primary text-lg font-bold">
              {item.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View className="flex-1">
            <View className="flex-row items-center">
              <Text className="text-foreground font-semibold text-base">
                {item.name}
              </Text>
              <View
                className={`ml-2 px-2 py-0.5 rounded-full ${
                  item.isActive ? 'bg-success/20' : 'bg-muted/20'
                }`}
              >
                <Text
                  className={`text-xs font-medium ${
                    item.isActive ? 'text-success' : 'text-muted'
                  }`}
                >
                  {item.isActive ? 'Ativo' : 'Inativo'}
                </Text>
              </View>
            </View>
            <Text className="text-muted text-sm">
              Comissão: {item.commissionRate}%
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-foreground font-medium">
              {formatCurrency(stats.sales)}
            </Text>
            <Text className="text-muted text-xs">vendas do mês</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderCommissionItem = ({ item }: { item: typeof pendingCommissions[0] }) => {
    const barber = state.barbers.find((b) => b.id === item.barberId);

    return (
      <TouchableOpacity
        className="bg-surface rounded-2xl p-4 border border-border mb-3 active:opacity-80"
        onPress={() => router.push(`/equipe/comissao/${item.id}` as any)}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <View
              className="w-12 h-12 rounded-full items-center justify-center mr-4"
              style={{ backgroundColor: colors.warning + '20' }}
            >
              <IconSymbol name="percent" size={20} color={colors.warning} />
            </View>
            <View className="flex-1">
              <Text className="text-foreground font-semibold">
                {barber?.name || 'Barbeiro não encontrado'}
              </Text>
              <Text className="text-muted text-sm">
                Período: {item.period}
              </Text>
              <Text className="text-muted text-sm">
                Vendas: {formatCurrency(item.totalSales)}
              </Text>
            </View>
          </View>
          <View className="items-end">
            <Text className="text-warning font-bold text-lg">
              {formatCurrency(item.commissionAmount)}
            </Text>
            <View className="bg-warning/20 px-2 py-0.5 rounded-full mt-1">
              <Text className="text-warning text-xs font-medium">Pendente</Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const totalPendingCommissions = pendingCommissions.reduce(
    (sum, c) => sum + c.commissionAmount,
    0
  );

  return (
    <ScreenContainer className="px-4 pt-4">
      {/* Header */}
      <View className="flex-row justify-between items-center mb-4">
        <Text className="text-2xl font-bold text-foreground">Equipe</Text>
        <TouchableOpacity
          className="bg-primary w-10 h-10 rounded-full items-center justify-center active:opacity-80"
          onPress={() => router.push('/equipe/novo-barbeiro' as any)}
        >
          <IconSymbol name="plus" size={24} color={colors.background} />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View className="flex-row bg-surface rounded-xl p-1 mb-4 border border-border">
        <TouchableOpacity
          className={`flex-1 py-2 rounded-lg ${activeTab === 'barbeiros' ? 'bg-primary' : ''}`}
          onPress={() => setActiveTab('barbeiros')}
        >
          <Text
            className={`text-center font-medium ${
              activeTab === 'barbeiros' ? 'text-background' : 'text-muted'
            }`}
          >
            Barbeiros
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 py-2 rounded-lg ${activeTab === 'comissoes' ? 'bg-primary' : ''}`}
          onPress={() => setActiveTab('comissoes')}
        >
          <Text
            className={`text-center font-medium ${
              activeTab === 'comissoes' ? 'text-background' : 'text-muted'
            }`}
          >
            Comissões
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'barbeiros' ? (
        <>
          {/* Stats */}
          <View className="flex-row gap-3 mb-4">
            <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-muted text-sm mb-1">Total de Barbeiros</Text>
              <Text className="text-foreground text-2xl font-bold">
                {state.barbers.length}
              </Text>
            </View>
            <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-muted text-sm mb-1">Ativos</Text>
              <Text className="text-success text-2xl font-bold">
                {state.barbers.filter((b) => b.isActive).length}
              </Text>
            </View>
          </View>

          {/* Barbers List */}
          {state.barbers.length === 0 ? (
            <View className="flex-1 items-center justify-center py-12">
              <IconSymbol name="person.2.fill" size={48} color={colors.muted} />
              <Text className="text-muted text-center mt-4">
                Nenhum barbeiro cadastrado
              </Text>
              <TouchableOpacity
                className="mt-4 bg-primary px-6 py-3 rounded-full active:opacity-80"
                onPress={() => router.push('/equipe/novo-barbeiro' as any)}
              >
                <Text className="text-background font-medium">
                  Cadastrar Barbeiro
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={state.barbers}
              renderItem={renderBarberItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 100 }}
            />
          )}
        </>
      ) : (
        <>
          {/* Commission Stats */}
          <View className="bg-warning/10 rounded-2xl p-4 border border-warning/30 mb-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-muted text-sm">Comissões Pendentes</Text>
                <Text className="text-warning text-2xl font-bold">
                  {formatCurrency(totalPendingCommissions)}
                </Text>
              </View>
              <TouchableOpacity
                className="bg-warning px-4 py-2 rounded-full active:opacity-80"
                onPress={() => router.push('/equipe/pagar-comissoes' as any)}
              >
                <Text className="text-white font-medium">Pagar Todas</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Commissions List */}
          {pendingCommissions.length === 0 ? (
            <View className="flex-1 items-center justify-center py-12">
              <IconSymbol name="checkmark.circle.fill" size={48} color={colors.success} />
              <Text className="text-muted text-center mt-4">
                Todas as comissões estão pagas!
              </Text>
            </View>
          ) : (
            <FlatList
              data={pendingCommissions}
              renderItem={renderCommissionItem}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 100 }}
            />
          )}
        </>
      )}
    </ScreenContainer>
  );
}
