import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import {
  getProducts,
  getFilteredProducts,
  getUnreadAlerts,
  getCategoryName,
  getCategoryIcon,
  formatCurrency,
  isStockCritical,
  isOutOfStock,
  deleteProduct,
} from '@/lib/inventory';
import { Product, ProductCategory, StockAlert } from '@/types';

const CATEGORIES: { value: ProductCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'pomade', label: 'Pomadas' },
  { value: 'shampoo', label: 'Shampoos' },
  { value: 'conditioner', label: 'Condicionadores' },
  { value: 'beard', label: 'Barba' },
  { value: 'aftershave', label: 'Pós-Barba' },
  { value: 'accessories', label: 'Acessórios' },
  { value: 'other', label: 'Outros' },
];

export default function InventoryListScreen() {
  const colors = useColors();
  const [products, setProducts] = useState<Product[]>([]);
  const [alerts, setAlerts] = useState<StockAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [loadedProducts, loadedAlerts] = await Promise.all([
        getFilteredProducts({
          category: selectedCategory === 'all' ? undefined : selectedCategory,
          searchQuery: searchQuery || undefined,
          lowStockOnly: showLowStockOnly,
          status: 'active',
        }),
        getUnreadAlerts(),
      ]);
      setProducts(loadedProducts);
      setAlerts(loadedAlerts);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, searchQuery, showLowStockOnly]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAddProduct = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/mais/estoque/novo' as any);
  };

  const handleViewProduct = (productId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push(`/mais/estoque/${productId}` as any);
  };

  const handleDeleteProduct = (product: Product) => {
    Alert.alert(
      'Excluir Produto',
      `Tem certeza que deseja excluir "${product.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await deleteProduct(product.id);
            loadData();
          },
        },
      ]
    );
  };

  const handleViewDashboard = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/mais/estoque/dashboard' as any);
  };

  const handleViewMovements = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/mais/estoque/movimentacoes' as any);
  };

  // Calcular totais
  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + p.costPrice * p.currentStock, 0);
  const lowStockCount = products.filter((p) => isStockCritical(p) && !isOutOfStock(p)).length;
  const outOfStockCount = products.filter((p) => isOutOfStock(p)).length;

  const getStockStatusColor = (product: Product) => {
    if (isOutOfStock(product)) return colors.error;
    if (isStockCritical(product)) return colors.warning;
    return colors.success;
  };

  const getStockStatusLabel = (product: Product) => {
    if (isOutOfStock(product)) return 'Sem Estoque';
    if (isStockCritical(product)) return 'Estoque Baixo';
    return 'OK';
  };

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Estoque', headerShown: true }} />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted text-lg">Carregando produtos...</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Estoque',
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
          headerRight: () => (
            <View className="flex-row items-center">
              {alerts.length > 0 && (
                <View className="mr-2 bg-error w-5 h-5 rounded-full items-center justify-center">
                  <Text className="text-white text-xs font-bold">{alerts.length}</Text>
                </View>
              )}
              <TouchableOpacity
                onPress={handleAddProduct}
                style={{ marginRight: 8 }}
                activeOpacity={0.7}
              >
                <IconSymbol name="plus" size={24} color={colors.primary} />
              </TouchableOpacity>
            </View>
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
          {/* Header com Resumo */}
          <View className="p-4 bg-surface border-b border-border">
            <View className="flex-row justify-between mb-4">
              <TouchableOpacity
                onPress={handleViewDashboard}
                className="flex-1 mr-2 bg-primary/10 rounded-xl p-3 items-center"
                activeOpacity={0.7}
              >
                <IconSymbol name="chart.pie.fill" size={24} color={colors.primary} />
                <Text className="text-primary font-medium text-sm mt-1">Dashboard</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleViewMovements}
                className="flex-1 ml-2 bg-surface border border-border rounded-xl p-3 items-center"
                activeOpacity={0.7}
              >
                <IconSymbol name="clock.arrow.circlepath" size={24} color={colors.muted} />
                <Text className="text-muted font-medium text-sm mt-1">Movimentações</Text>
              </TouchableOpacity>
            </View>

            {/* Resumo Rápido */}
            <View className="flex-row justify-between">
              <View className="items-center">
                <Text className="text-2xl font-bold text-foreground">{totalProducts}</Text>
                <Text className="text-muted text-xs">Produtos</Text>
              </View>
              <View className="items-center">
                <Text className="text-2xl font-bold text-primary">{formatCurrency(totalValue)}</Text>
                <Text className="text-muted text-xs">Valor Total</Text>
              </View>
              <View className="items-center">
                <Text className="text-2xl font-bold text-warning">{lowStockCount}</Text>
                <Text className="text-muted text-xs">Estoque Baixo</Text>
              </View>
              <View className="items-center">
                <Text className="text-2xl font-bold text-error">{outOfStockCount}</Text>
                <Text className="text-muted text-xs">Sem Estoque</Text>
              </View>
            </View>
          </View>

          {/* Barra de Busca */}
          <View className="p-4">
            <View className="flex-row items-center bg-surface border border-border rounded-xl px-3">
              <IconSymbol name="magnifyingglass" size={20} color={colors.muted} />
              <TextInput
                className="flex-1 py-3 px-2 text-foreground"
                placeholder="Buscar produto..."
                placeholderTextColor={colors.muted}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <IconSymbol name="xmark" size={18} color={colors.muted} />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Filtros de Categoria */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="px-4 mb-4"
            contentContainerStyle={{ gap: 8 }}
          >
            {CATEGORIES.map((category) => (
              <TouchableOpacity
                key={category.value}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setSelectedCategory(category.value);
                }}
                className={`px-4 py-2 rounded-full ${
                  selectedCategory === category.value
                    ? 'bg-primary'
                    : 'bg-surface border border-border'
                }`}
                activeOpacity={0.7}
              >
                <Text
                  className={`font-medium ${
                    selectedCategory === category.value ? 'text-white' : 'text-muted'
                  }`}
                >
                  {category.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Toggle Estoque Baixo */}
          <View className="px-4 mb-4">
            <TouchableOpacity
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setShowLowStockOnly(!showLowStockOnly);
              }}
              className={`flex-row items-center justify-center py-2 px-4 rounded-xl ${
                showLowStockOnly ? 'bg-warning/20' : 'bg-surface border border-border'
              }`}
              activeOpacity={0.7}
            >
              <IconSymbol
                name="exclamationmark.triangle.fill"
                size={18}
                color={showLowStockOnly ? colors.warning : colors.muted}
              />
              <Text
                className={`ml-2 font-medium ${
                  showLowStockOnly ? 'text-warning' : 'text-muted'
                }`}
              >
                Mostrar apenas estoque baixo
              </Text>
            </TouchableOpacity>
          </View>

          {/* Lista de Produtos */}
          <View className="px-4">
            {products.length === 0 ? (
              <View className="items-center justify-center py-12">
                <View className="w-20 h-20 rounded-full bg-surface items-center justify-center mb-4">
                  <IconSymbol name="cube.fill" size={40} color={colors.muted} />
                </View>
                <Text className="text-foreground font-semibold text-lg mb-2">
                  {searchQuery || selectedCategory !== 'all' || showLowStockOnly
                    ? 'Nenhum produto encontrado'
                    : 'Nenhum Produto Cadastrado'}
                </Text>
                <Text className="text-muted text-center mb-6 px-4">
                  {searchQuery || selectedCategory !== 'all' || showLowStockOnly
                    ? 'Tente ajustar os filtros de busca'
                    : 'Cadastre seu primeiro produto para começar a gerenciar o estoque'}
                </Text>
                {!searchQuery && selectedCategory === 'all' && !showLowStockOnly && (
                  <TouchableOpacity
                    onPress={handleAddProduct}
                    className="bg-primary px-6 py-3 rounded-full"
                    activeOpacity={0.8}
                  >
                    <Text className="text-white font-semibold">Adicionar Produto</Text>
                  </TouchableOpacity>
                )}
              </View>
            ) : (
              <View className="gap-3">
                {products.map((product) => (
                  <TouchableOpacity
                    key={product.id}
                    onPress={() => handleViewProduct(product.id)}
                    onLongPress={() => handleDeleteProduct(product)}
                    className="bg-surface rounded-2xl p-4 border border-border"
                    activeOpacity={0.7}
                  >
                    <View className="flex-row items-start">
                      {/* Ícone da Categoria */}
                      <View
                        className="w-12 h-12 rounded-xl items-center justify-center mr-3"
                        style={{ backgroundColor: `${colors.primary}20` }}
                      >
                        <IconSymbol
                          name={getCategoryIcon(product.category) as any}
                          size={24}
                          color={colors.primary}
                        />
                      </View>

                      {/* Informações do Produto */}
                      <View className="flex-1">
                        <View className="flex-row items-center justify-between">
                          <Text className="text-foreground font-bold text-base flex-1" numberOfLines={1}>
                            {product.name}
                          </Text>
                          <View
                            className="px-2 py-1 rounded-full ml-2"
                            style={{ backgroundColor: `${getStockStatusColor(product)}20` }}
                          >
                            <Text
                              className="text-xs font-medium"
                              style={{ color: getStockStatusColor(product) }}
                            >
                              {getStockStatusLabel(product)}
                            </Text>
                          </View>
                        </View>

                        <View className="flex-row items-center mt-1">
                          <Text className="text-muted text-sm">
                            {getCategoryName(product.category)}
                          </Text>
                          {product.brand && (
                            <>
                              <Text className="text-muted text-sm mx-1">•</Text>
                              <Text className="text-muted text-sm">{product.brand}</Text>
                            </>
                          )}
                        </View>

                        {/* Estoque e Preço */}
                        <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-border">
                          <View>
                            <Text className="text-muted text-xs">Estoque</Text>
                            <Text
                              className="font-bold text-lg"
                              style={{ color: getStockStatusColor(product) }}
                            >
                              {product.currentStock}
                              <Text className="text-muted text-sm font-normal">
                                {' '}/ mín. {product.minStock}
                              </Text>
                            </Text>
                          </View>
                          <View className="items-end">
                            <Text className="text-muted text-xs">Preço Venda</Text>
                            <Text className="text-primary font-bold text-lg">
                              {formatCurrency(product.salePrice)}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          {/* Dica */}
          {products.length > 0 && (
            <View className="mx-4 mt-6 p-4 bg-primary/5 rounded-xl border border-primary/20">
              <View className="flex-row items-center mb-2">
                <IconSymbol name="lightbulb.fill" size={16} color={colors.primary} />
                <Text className="text-primary font-semibold ml-2">Dica</Text>
              </View>
              <Text className="text-muted text-sm">
                Pressione e segure um produto para excluí-lo. Toque para ver detalhes e registrar movimentações.
              </Text>
            </View>
          )}
        </ScrollView>
      </ScreenContainer>
    </>
  );
}
