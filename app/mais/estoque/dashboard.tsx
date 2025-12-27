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
  getProducts,
  getUnreadAlerts,
  getConsolidatedStockSummary,
  markAllAlertsAsRead,
  getCategoryName,
  formatCurrency,
  isStockCritical,
  isOutOfStock,
} from '@/lib/inventory';
import { Product, StockAlert, ConsolidatedStockSummary, ProductCategory } from '@/types';

export default function InventoryDashboardScreen() {
  const colors = useColors();
  const [products, setProducts] = useState<Product[]>([]);
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [summary, setSummary] = useState<ConsolidatedStockSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [loadedProducts, loadedAlerts, loadedSummary] = await Promise.all([
        getProducts(),
        getUnreadAlerts(),
        getConsolidatedStockSummary(),
      ]);
      setProducts(loadedProducts);
      setAlerts(loadedAlerts);
      setSummary(loadedSummary);
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error);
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

  const handleMarkAllRead = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await markAllAlertsAsRead();
    setAlerts([]);
  };

  const handleViewProduct = (productId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/mais/estoque/${productId}` as any);
  };

  // Produtos com estoque crítico
  const criticalProducts = products.filter((p) => isStockCritical(p) || isOutOfStock(p));
  const lowStockProducts = criticalProducts.filter((p) => !isOutOfStock(p));
  const outOfStockProducts = criticalProducts.filter((p) => isOutOfStock(p));

  // Produtos por categoria
  const productsByCategory: Record<ProductCategory, number> = {
    pomade: 0,
    shampoo: 0,
    conditioner: 0,
    beard: 0,
    aftershave: 0,
    accessories: 0,
    other: 0,
  };
  products.forEach((p) => {
    productsByCategory[p.category]++;
  });

  // Calcular valor total em estoque
  const totalStockValue = products.reduce((sum, p) => sum + p.costPrice * p.currentStock, 0);
  const totalSaleValue = products.reduce((sum, p) => sum + p.salePrice * p.currentStock, 0);
  const potentialProfit = totalSaleValue - totalStockValue;

  if (isLoading) {
    return (
      <>
        <Stack.Screen
        options={{
          title: 'Dashboard de Estoque',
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
          <Text className="text-muted text-lg">Carregando dashboard...</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Dashboard de Estoque',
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
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          {/* Alertas */}
          {alerts.length > 0 && (
            <View className="bg-error/10 rounded-2xl p-4 border border-error/30 mb-4">
              <View className="flex-row items-center justify-between mb-3">
                <View className="flex-row items-center">
                  <IconSymbol name="exclamationmark.triangle.fill" size={20} color={colors.error} />
                  <Text className="text-error font-bold text-lg ml-2">
                    {alerts.length} Alerta{alerts.length > 1 ? 's' : ''}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={handleMarkAllRead}
                  className="bg-error/20 px-3 py-1 rounded-full"
                  activeOpacity={0.7}
                >
                  <Text className="text-error text-sm font-medium">Marcar como lidos</Text>
                </TouchableOpacity>
              </View>

              <View className="gap-2">
                {alerts.slice(0, 3).map((alert) => {
                  const product = products.find((p) => p.id === alert.productId);
                  return (
                    <TouchableOpacity
                      key={alert.id}
                      onPress={() => product && handleViewProduct(product.id)}
                      className="bg-white/50 rounded-xl p-3 flex-row items-center"
                      activeOpacity={0.7}
                    >
                      <View
                        className="w-8 h-8 rounded-full items-center justify-center mr-3"
                        style={{
                          backgroundColor:
                            alert.type === 'out_of_stock' ? `${colors.error}30` : `${colors.warning}30`,
                        }}
                      >
                        <IconSymbol
                          name={alert.type === 'out_of_stock' ? 'xmark.circle.fill' : 'exclamationmark.triangle.fill'}
                          size={16}
                          color={alert.type === 'out_of_stock' ? colors.error : colors.warning}
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="text-foreground font-medium" numberOfLines={1}>
                          {product?.name || 'Produto'}
                        </Text>
                        <Text className="text-muted text-sm">
                          {alert.type === 'out_of_stock'
                            ? 'Sem estoque'
                            : `Estoque baixo: ${alert.currentStock} un.`}
                        </Text>
                      </View>
                      <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                    </TouchableOpacity>
                  );
                })}

                {alerts.length > 3 && (
                  <Text className="text-error text-sm text-center mt-1">
                    +{alerts.length - 3} outros alertas
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* Cards de Resumo */}
          <View className="flex-row gap-3 mb-4">
            <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="cube.fill" size={20} color={colors.primary} />
                <Text className="text-muted text-sm ml-2">Produtos</Text>
              </View>
              <Text className="text-foreground font-bold text-2xl">{products.length}</Text>
              <Text className="text-muted text-xs">cadastrados</Text>
            </View>

            <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="dollarsign.circle.fill" size={20} color={colors.success} />
                <Text className="text-muted text-sm ml-2">Valor</Text>
              </View>
              <Text className="text-success font-bold text-lg">{formatCurrency(totalStockValue)}</Text>
              <Text className="text-muted text-xs">em estoque (custo)</Text>
            </View>
          </View>

          <View className="flex-row gap-3 mb-4">
            <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="exclamationmark.triangle.fill" size={20} color={colors.warning} />
                <Text className="text-muted text-sm ml-2">Baixo</Text>
              </View>
              <Text className="text-warning font-bold text-2xl">{lowStockProducts.length}</Text>
              <Text className="text-muted text-xs">estoque baixo</Text>
            </View>

            <View className="flex-1 bg-surface rounded-2xl p-4 border border-border">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="xmark.circle.fill" size={20} color={colors.error} />
                <Text className="text-muted text-sm ml-2">Zerado</Text>
              </View>
              <Text className="text-error font-bold text-2xl">{outOfStockProducts.length}</Text>
              <Text className="text-muted text-xs">sem estoque</Text>
            </View>
          </View>

          {/* Lucro Potencial */}
          <View className="bg-primary/10 rounded-2xl p-4 border border-primary/30 mb-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-muted text-sm">Lucro Potencial</Text>
                <Text className="text-primary font-bold text-2xl">
                  {formatCurrency(potentialProfit)}
                </Text>
                <Text className="text-muted text-xs">
                  Venda: {formatCurrency(totalSaleValue)}
                </Text>
              </View>
              <View className="items-end">
                <View className="bg-primary/20 px-3 py-1 rounded-full">
                  <Text className="text-primary font-medium">
                    {totalStockValue > 0
                      ? `${((potentialProfit / totalStockValue) * 100).toFixed(0)}%`
                      : '0%'}
                  </Text>
                </View>
                <Text className="text-muted text-xs mt-1">margem média</Text>
              </View>
            </View>
          </View>

          {/* Produtos por Categoria */}
          <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
            <Text className="text-foreground font-semibold text-lg mb-4">
              Produtos por Categoria
            </Text>
            <View className="gap-3">
              {(Object.entries(productsByCategory) as [ProductCategory, number][])
                .filter(([_, count]) => count > 0)
                .sort((a, b) => b[1] - a[1])
                .map(([category, count]) => {
                  const percentage = products.length > 0 ? (count / products.length) * 100 : 0;
                  return (
                    <View key={category}>
                      <View className="flex-row items-center justify-between mb-1">
                        <Text className="text-foreground">{getCategoryName(category)}</Text>
                        <Text className="text-muted">{count} produtos</Text>
                      </View>
                      <View className="h-2 bg-border rounded-full overflow-hidden">
                        <View
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </View>
                    </View>
                  );
                })}

              {Object.values(productsByCategory).every((count) => count === 0) && (
                <Text className="text-muted text-center py-4">
                  Nenhum produto cadastrado
                </Text>
              )}
            </View>
          </View>

          {/* Produtos Mais Vendidos */}
          {summary && summary.topSellingProducts.length > 0 && (
            <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Mais Vendidos
              </Text>
              <View className="gap-3">
                {summary.topSellingProducts.map((item, index) => (
                  <TouchableOpacity
                    key={item.productId}
                    onPress={() => handleViewProduct(item.productId)}
                    className="flex-row items-center"
                    activeOpacity={0.7}
                  >
                    <View
                      className="w-8 h-8 rounded-full items-center justify-center mr-3"
                      style={{
                        backgroundColor:
                          index === 0
                            ? `${colors.warning}30`
                            : index === 1
                            ? `${colors.muted}30`
                            : `${colors.primary}20`,
                      }}
                    >
                      <Text
                        className="font-bold"
                        style={{
                          color:
                            index === 0
                              ? colors.warning
                              : index === 1
                              ? colors.muted
                              : colors.primary,
                        }}
                      >
                        {index + 1}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-medium" numberOfLines={1}>
                        {item.productName}
                      </Text>
                      <Text className="text-muted text-sm">{item.totalSold} vendidos</Text>
                    </View>
                    <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Produtos com Estoque Crítico */}
          {criticalProducts.length > 0 && (
            <View className="bg-surface rounded-2xl p-4 border border-border">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Atenção Necessária
              </Text>
              <View className="gap-3">
                {criticalProducts.slice(0, 5).map((product) => (
                  <TouchableOpacity
                    key={product.id}
                    onPress={() => handleViewProduct(product.id)}
                    className="flex-row items-center"
                    activeOpacity={0.7}
                  >
                    <View
                      className="w-10 h-10 rounded-xl items-center justify-center mr-3"
                      style={{
                        backgroundColor: isOutOfStock(product)
                          ? `${colors.error}20`
                          : `${colors.warning}20`,
                      }}
                    >
                      <IconSymbol
                        name={isOutOfStock(product) ? 'xmark.circle.fill' : 'exclamationmark.triangle.fill'}
                        size={20}
                        color={isOutOfStock(product) ? colors.error : colors.warning}
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-medium" numberOfLines={1}>
                        {product.name}
                      </Text>
                      <Text
                        className="text-sm"
                        style={{
                          color: isOutOfStock(product) ? colors.error : colors.warning,
                        }}
                      >
                        {isOutOfStock(product)
                          ? 'Sem estoque'
                          : `${product.currentStock} un. (mín: ${product.minStock})`}
                      </Text>
                    </View>
                    <IconSymbol name="chevron.right" size={16} color={colors.muted} />
                  </TouchableOpacity>
                ))}

                {criticalProducts.length > 5 && (
                  <TouchableOpacity
                    onPress={() => router.push('/mais/estoque' as any)}
                    className="bg-primary/10 rounded-xl py-3 items-center mt-2"
                    activeOpacity={0.7}
                  >
                    <Text className="text-primary font-medium">
                      Ver todos ({criticalProducts.length} produtos)
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* Estado Vazio */}
          {products.length === 0 && (
            <View className="items-center justify-center py-12">
              <View className="w-20 h-20 rounded-full bg-surface items-center justify-center mb-4">
                <IconSymbol name="cube.fill" size={40} color={colors.muted} />
              </View>
              <Text className="text-foreground font-semibold text-lg mb-2">
                Comece a Gerenciar seu Estoque
              </Text>
              <Text className="text-muted text-center mb-6 px-4">
                Cadastre seus produtos para acompanhar o estoque e receber alertas de reposição.
              </Text>
              <TouchableOpacity
                onPress={() => router.push('/mais/estoque/novo' as any)}
                className="bg-primary px-6 py-3 rounded-full"
                activeOpacity={0.8}
              >
                <Text className="text-white font-semibold">Adicionar Primeiro Produto</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
