import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import {
  getMovements,
  getProducts,
  getMovementTypeName,
  getMovementTypeColor,
  formatCurrency,
} from '@/lib/inventory';
import { StockMovement, Product, MovementType } from '@/types';

const MOVEMENT_FILTERS: { value: MovementType | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'purchase', label: 'Compras' },
  { value: 'sale', label: 'Vendas' },
  { value: 'adjustment', label: 'Ajustes' },
  { value: 'transfer_in', label: 'Transf. Entrada' },
  { value: 'transfer_out', label: 'Transf. Saída' },
  { value: 'loss', label: 'Perdas' },
];

export default function MovementsHistoryScreen() {
  const colors = useColors();
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<MovementType | 'all'>('all');

  const loadData = useCallback(async () => {
    try {
      const [loadedMovements, loadedProducts] = await Promise.all([
        getMovements(),
        getProducts(),
      ]);
      
      // Ordenar por data decrescente
      const sortedMovements = loadedMovements.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      
      setMovements(sortedMovements);
      setProducts(loadedProducts);
    } catch (error) {
      console.error('Erro ao carregar movimentações:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getProductName = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    return product?.name || 'Produto Removido';
  };

  const filteredMovements = movements.filter((m) => {
    if (selectedFilter === 'all') return true;
    return m.type === selectedFilter;
  });

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatShortDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    });
  };

  // Agrupar movimentações por data
  const groupedMovements: Record<string, StockMovement[]> = {};
  filteredMovements.forEach((movement) => {
    const dateKey = new Date(movement.createdAt).toLocaleDateString('pt-BR');
    if (!groupedMovements[dateKey]) {
      groupedMovements[dateKey] = [];
    }
    groupedMovements[dateKey].push(movement);
  });

  // Calcular totais
  const totalEntries = filteredMovements.filter((m) => m.quantity > 0).length;
  const totalExits = filteredMovements.filter((m) => m.quantity < 0).length;
  const totalQuantityIn = filteredMovements
    .filter((m) => m.quantity > 0)
    .reduce((sum, m) => sum + m.quantity, 0);
  const totalQuantityOut = filteredMovements
    .filter((m) => m.quantity < 0)
    .reduce((sum, m) => sum + Math.abs(m.quantity), 0);

  if (isLoading) {
    return (
      <>
        <Stack.Screen
          options={{
            title: 'Movimentações',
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
          }}
        />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted text-lg">Carregando movimentações...</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Movimentações',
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
        }}
      />
      <ScreenContainer>
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Resumo */}
          <View className="p-4 bg-surface border-b border-border">
            <View className="flex-row justify-between">
              <View className="items-center flex-1">
                <View className="flex-row items-center">
                  <IconSymbol name="arrow.up" size={16} color={colors.success} />
                  <Text className="text-success font-bold text-xl ml-1">{totalEntries}</Text>
                </View>
                <Text className="text-muted text-xs">Entradas</Text>
                <Text className="text-success text-sm">+{totalQuantityIn} un.</Text>
              </View>
              <View className="w-px bg-border" />
              <View className="items-center flex-1">
                <View className="flex-row items-center">
                  <IconSymbol name="arrow.down" size={16} color={colors.error} />
                  <Text className="text-error font-bold text-xl ml-1">{totalExits}</Text>
                </View>
                <Text className="text-muted text-xs">Saídas</Text>
                <Text className="text-error text-sm">-{totalQuantityOut} un.</Text>
              </View>
              <View className="w-px bg-border" />
              <View className="items-center flex-1">
                <Text className="text-foreground font-bold text-xl">{filteredMovements.length}</Text>
                <Text className="text-muted text-xs">Total</Text>
                <Text className="text-muted text-sm">movimentações</Text>
              </View>
            </View>
          </View>

          {/* Filtros */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="px-4 py-3"
            contentContainerStyle={{ gap: 8 }}
          >
            {MOVEMENT_FILTERS.map((filter) => (
              <TouchableOpacity
                key={filter.value}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedFilter(filter.value);
                }}
                className={`px-4 py-2 rounded-full ${
                  selectedFilter === filter.value
                    ? 'bg-primary'
                    : 'bg-surface border border-border'
                }`}
                activeOpacity={0.7}
              >
                <Text
                  className={`font-medium ${
                    selectedFilter === filter.value ? 'text-white' : 'text-muted'
                  }`}
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Lista de Movimentações */}
          <View className="px-4">
            {filteredMovements.length === 0 ? (
              <View className="items-center justify-center py-12">
                <View className="w-20 h-20 rounded-full bg-surface items-center justify-center mb-4">
                  <IconSymbol name="clock.arrow.circlepath" size={40} color={colors.muted} />
                </View>
                <Text className="text-foreground font-semibold text-lg mb-2">
                  Nenhuma Movimentação
                </Text>
                <Text className="text-muted text-center px-4">
                  {selectedFilter !== 'all'
                    ? 'Nenhuma movimentação encontrada com este filtro'
                    : 'As movimentações de estoque aparecerão aqui'}
                </Text>
              </View>
            ) : (
              Object.entries(groupedMovements).map(([date, dayMovements]) => (
                <View key={date} className="mb-4">
                  {/* Header da Data */}
                  <View className="flex-row items-center mb-2">
                    <View className="bg-surface px-3 py-1 rounded-full">
                      <Text className="text-muted font-medium text-sm">{date}</Text>
                    </View>
                    <View className="flex-1 h-px bg-border ml-2" />
                  </View>

                  {/* Movimentações do Dia */}
                  <View className="gap-2">
                    {dayMovements.map((movement) => {
                      const colorName = getMovementTypeColor(movement.type);
                      const color =
                        colorName === 'success'
                          ? colors.success
                          : colorName === 'error'
                          ? colors.error
                          : colorName === 'warning'
                          ? colors.warning
                          : colorName === 'primary'
                          ? colors.primary
                          : colors.muted;

                      return (
                        <View
                          key={movement.id}
                          className="bg-surface rounded-xl p-3 border border-border"
                        >
                          <View className="flex-row items-center">
                            {/* Ícone */}
                            <View
                              className="w-10 h-10 rounded-full items-center justify-center mr-3"
                              style={{ backgroundColor: `${color}20` }}
                            >
                              <IconSymbol
                                name={movement.quantity > 0 ? 'arrow.up' : 'arrow.down'}
                                size={18}
                                color={color}
                              />
                            </View>

                            {/* Informações */}
                            <View className="flex-1">
                              <Text className="text-foreground font-medium" numberOfLines={1}>
                                {getProductName(movement.productId)}
                              </Text>
                              <View className="flex-row items-center">
                                <Text className="text-muted text-xs">
                                  {getMovementTypeName(movement.type)}
                                </Text>
                                <Text className="text-muted text-xs mx-1">•</Text>
                                <Text className="text-muted text-xs">
                                  {new Date(movement.createdAt).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </Text>
                              </View>
                            </View>

                            {/* Quantidade */}
                            <View className="items-end">
                              <Text
                                className="font-bold text-lg"
                                style={{ color }}
                              >
                                {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                              </Text>
                              <Text className="text-muted text-xs">
                                {movement.previousStock} → {movement.newStock}
                              </Text>
                            </View>
                          </View>

                          {/* Motivo */}
                          {movement.reason && (
                            <View className="mt-2 pt-2 border-t border-border">
                              <Text className="text-muted text-sm">{movement.reason}</Text>
                            </View>
                          )}

                          {/* Valor */}
                          {movement.totalCost && movement.totalCost > 0 && (
                            <View className="mt-2 pt-2 border-t border-border flex-row justify-between">
                              <Text className="text-muted text-sm">Valor Total</Text>
                              <Text className="text-foreground font-medium">
                                {formatCurrency(movement.totalCost)}
                              </Text>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
