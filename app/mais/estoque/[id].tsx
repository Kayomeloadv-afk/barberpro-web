import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import {
  getProductById,
  updateProduct,
  deleteProduct,
  getProductMovements,
  registerPurchase,
  registerSale,
  registerAdjustment,
  getCategoryName,
  getCategoryIcon,
  formatCurrency,
  getMovementTypeName,
  getMovementTypeColor,
  isStockCritical,
  isOutOfStock,
  calculateProfitMargin,
} from '@/lib/inventory';
import { Product, StockMovement, ProductCategory } from '@/types';

const CATEGORIES: { value: ProductCategory; label: string; icon: string }[] = [
  { value: 'pomade', label: 'Pomadas', icon: 'drop.fill' },
  { value: 'shampoo', label: 'Shampoos', icon: 'drop.fill' },
  { value: 'conditioner', label: 'Condicionadores', icon: 'drop.fill' },
  { value: 'beard', label: 'Barba', icon: 'face.smiling' },
  { value: 'aftershave', label: 'Pós-Barba', icon: 'sparkles' },
  { value: 'accessories', label: 'Acessórios', icon: 'scissors' },
  { value: 'other', label: 'Outros', icon: 'cube.fill' },
];

type TabType = 'details' | 'movements' | 'edit';

export default function ProductDetailScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('details');

  // Form state for editing
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProductCategory>('pomade');
  const [brand, setBrand] = useState('');
  const [sku, setSku] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [minStock, setMinStock] = useState('');
  const [maxStock, setMaxStock] = useState('');
  const [supplier, setSupplier] = useState('');

  // Movement form
  const [movementType, setMovementType] = useState<'purchase' | 'sale' | 'adjustment'>('purchase');
  const [movementQuantity, setMovementQuantity] = useState('');
  const [movementReason, setMovementReason] = useState('');
  const [showMovementForm, setShowMovementForm] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;

    try {
      const [loadedProduct, loadedMovements] = await Promise.all([
        getProductById(id),
        getProductMovements(id),
      ]);

      if (loadedProduct) {
        setProduct(loadedProduct);
        // Populate form fields
        setName(loadedProduct.name);
        setDescription(loadedProduct.description || '');
        setCategory(loadedProduct.category);
        setBrand(loadedProduct.brand || '');
        setSku(loadedProduct.sku || '');
        setCostPrice(loadedProduct.costPrice.toString());
        setSalePrice(loadedProduct.salePrice.toString());
        setMinStock(loadedProduct.minStock.toString());
        setMaxStock(loadedProduct.maxStock?.toString() || '');
        setSupplier(loadedProduct.supplier || '');
      }

      setMovements(loadedMovements);
    } catch (error) {
      console.error('Erro ao carregar produto:', error);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveEdit = async () => {
    if (!product) return;

    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome do produto');
      return;
    }

    const costPriceNum = parseFloat(costPrice.replace(',', '.')) || 0;
    const salePriceNum = parseFloat(salePrice.replace(',', '.')) || 0;
    const minStockNum = parseInt(minStock) || 5;
    const maxStockNum = maxStock ? parseInt(maxStock) : undefined;

    if (salePriceNum <= 0) {
      Alert.alert('Erro', 'Informe o preço de venda');
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await updateProduct(product.id, {
        name: name.trim(),
        description: description.trim() || undefined,
        category,
        brand: brand.trim() || undefined,
        sku: sku.trim() || undefined,
        costPrice: costPriceNum,
        salePrice: salePriceNum,
        minStock: minStockNum,
        maxStock: maxStockNum,
        supplier: supplier.trim() || undefined,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Sucesso', 'Produto atualizado com sucesso!');
      setActiveTab('details');
      loadData();
    } catch (error) {
      console.error('Erro ao salvar produto:', error);
      Alert.alert('Erro', 'Não foi possível salvar o produto');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    if (!product) return;

    Alert.alert(
      'Excluir Produto',
      `Tem certeza que deseja excluir "${product.name}"? Esta ação não pode ser desfeita.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            await deleteProduct(product.id);
            router.back();
          },
        },
      ]
    );
  };

  const handleRegisterMovement = async () => {
    if (!product) return;

    const quantity = parseInt(movementQuantity);
    if (!quantity || quantity <= 0) {
      Alert.alert('Erro', 'Informe uma quantidade válida');
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      if (movementType === 'purchase') {
        await registerPurchase(
          product.id,
          product.unitId || 'global',
          quantity,
          product.costPrice,
          movementReason || 'Compra de estoque'
        );
      } else if (movementType === 'sale') {
        if (quantity > product.currentStock) {
          Alert.alert('Erro', 'Quantidade maior que o estoque disponível');
          setIsSaving(false);
          return;
        }
        await registerSale(product.id, product.unitId || 'global', quantity);
      } else if (movementType === 'adjustment') {
        await registerAdjustment(
          product.id,
          product.unitId || 'global',
          quantity,
          movementReason || 'Ajuste de inventário'
        );
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowMovementForm(false);
      setMovementQuantity('');
      setMovementReason('');
      loadData();
    } catch (error: any) {
      console.error('Erro ao registrar movimentação:', error);
      Alert.alert('Erro', error.message || 'Não foi possível registrar a movimentação');
    } finally {
      setIsSaving(false);
    }
  };

  const getStockStatusColor = () => {
    if (!product) return colors.muted;
    if (isOutOfStock(product)) return colors.error;
    if (isStockCritical(product)) return colors.warning;
    return colors.success;
  };

  const getStockStatusLabel = () => {
    if (!product) return '';
    if (isOutOfStock(product)) return 'Sem Estoque';
    if (isStockCritical(product)) return 'Estoque Baixo';
    return 'Estoque OK';
  };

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

  if (isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Produto', headerShown: true }} />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted text-lg">Carregando produto...</Text>
        </ScreenContainer>
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Stack.Screen options={{ title: 'Produto', headerShown: true }} />
        <ScreenContainer className="items-center justify-center">
          <Text className="text-muted text-lg">Produto não encontrado</Text>
        </ScreenContainer>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: product.name,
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
            <TouchableOpacity onPress={handleDelete} style={{ marginRight: 8 }}>
              <IconSymbol name="trash.fill" size={22} color={colors.error} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScreenContainer>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          {/* Tabs */}
          <View className="flex-row border-b border-border">
            {(['details', 'movements', 'edit'] as TabType[]).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setActiveTab(tab);
                }}
                className={`flex-1 py-3 items-center border-b-2 ${
                  activeTab === tab ? 'border-primary' : 'border-transparent'
                }`}
                activeOpacity={0.7}
              >
                <Text
                  className={`font-medium ${
                    activeTab === tab ? 'text-primary' : 'text-muted'
                  }`}
                >
                  {tab === 'details' ? 'Detalhes' : tab === 'movements' ? 'Movimentações' : 'Editar'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Tab: Detalhes */}
            {activeTab === 'details' && (
              <>
                {/* Card Principal */}
                <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
                  <View className="flex-row items-center mb-4">
                    <View
                      className="w-16 h-16 rounded-xl items-center justify-center mr-4"
                      style={{ backgroundColor: `${colors.primary}20` }}
                    >
                      <IconSymbol
                        name={getCategoryIcon(product.category) as any}
                        size={32}
                        color={colors.primary}
                      />
                    </View>
                    <View className="flex-1">
                      <Text className="text-foreground font-bold text-xl">{product.name}</Text>
                      <Text className="text-muted">
                        {getCategoryName(product.category)}
                        {product.brand ? ` • ${product.brand}` : ''}
                      </Text>
                    </View>
                  </View>

                  {product.description && (
                    <Text className="text-muted mb-4">{product.description}</Text>
                  )}

                  {/* Status do Estoque */}
                  <View
                    className="rounded-xl p-4 mb-4"
                    style={{ backgroundColor: `${getStockStatusColor()}15` }}
                  >
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text className="text-muted text-sm">Estoque Atual</Text>
                        <Text
                          className="text-3xl font-bold"
                          style={{ color: getStockStatusColor() }}
                        >
                          {product.currentStock}
                        </Text>
                      </View>
                      <View className="items-end">
                        <View
                          className="px-3 py-1 rounded-full"
                          style={{ backgroundColor: `${getStockStatusColor()}30` }}
                        >
                          <Text
                            className="font-medium"
                            style={{ color: getStockStatusColor() }}
                          >
                            {getStockStatusLabel()}
                          </Text>
                        </View>
                        <Text className="text-muted text-sm mt-1">
                          Mín: {product.minStock}
                          {product.maxStock ? ` | Máx: ${product.maxStock}` : ''}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Preços */}
                  <View className="flex-row justify-between mb-4">
                    <View>
                      <Text className="text-muted text-sm">Preço de Custo</Text>
                      <Text className="text-foreground font-semibold text-lg">
                        {formatCurrency(product.costPrice)}
                      </Text>
                    </View>
                    <View className="items-center">
                      <Text className="text-muted text-sm">Margem</Text>
                      <Text className="text-success font-semibold text-lg">
                        {calculateProfitMargin(product.costPrice, product.salePrice).toFixed(1)}%
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-muted text-sm">Preço de Venda</Text>
                      <Text className="text-primary font-bold text-lg">
                        {formatCurrency(product.salePrice)}
                      </Text>
                    </View>
                  </View>

                  {/* Valor em Estoque */}
                  <View className="bg-background rounded-xl p-3 flex-row justify-between">
                    <View>
                      <Text className="text-muted text-sm">Valor em Estoque (Custo)</Text>
                      <Text className="text-foreground font-semibold">
                        {formatCurrency(product.costPrice * product.currentStock)}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-muted text-sm">Valor em Estoque (Venda)</Text>
                      <Text className="text-primary font-semibold">
                        {formatCurrency(product.salePrice * product.currentStock)}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Informações Adicionais */}
                <View className="bg-surface rounded-2xl p-4 border border-border mb-4">
                  <Text className="text-foreground font-semibold mb-3">Informações Adicionais</Text>
                  
                  {product.sku && (
                    <View className="flex-row justify-between py-2 border-b border-border">
                      <Text className="text-muted">SKU / Código</Text>
                      <Text className="text-foreground">{product.sku}</Text>
                    </View>
                  )}
                  
                  {product.supplier && (
                    <View className="flex-row justify-between py-2 border-b border-border">
                      <Text className="text-muted">Fornecedor</Text>
                      <Text className="text-foreground">{product.supplier}</Text>
                    </View>
                  )}
                  
                  <View className="flex-row justify-between py-2 border-b border-border">
                    <Text className="text-muted">Cadastrado em</Text>
                    <Text className="text-foreground">{formatDate(product.createdAt)}</Text>
                  </View>
                  
                  <View className="flex-row justify-between py-2">
                    <Text className="text-muted">Última atualização</Text>
                    <Text className="text-foreground">{formatDate(product.updatedAt)}</Text>
                  </View>
                </View>

                {/* Botões de Ação Rápida */}
                <View className="flex-row gap-3">
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setMovementType('purchase');
                      setShowMovementForm(true);
                    }}
                    className="flex-1 bg-success/10 rounded-xl py-3 items-center"
                    activeOpacity={0.7}
                  >
                    <IconSymbol name="plus.circle.fill" size={24} color={colors.success} />
                    <Text className="text-success font-medium mt-1">Entrada</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setMovementType('sale');
                      setShowMovementForm(true);
                    }}
                    className="flex-1 bg-primary/10 rounded-xl py-3 items-center"
                    activeOpacity={0.7}
                  >
                    <IconSymbol name="minus.circle.fill" size={24} color={colors.primary} />
                    <Text className="text-primary font-medium mt-1">Saída</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      setMovementType('adjustment');
                      setShowMovementForm(true);
                    }}
                    className="flex-1 bg-warning/10 rounded-xl py-3 items-center"
                    activeOpacity={0.7}
                  >
                    <IconSymbol name="arrow.up.arrow.down" size={24} color={colors.warning} />
                    <Text className="text-warning font-medium mt-1">Ajuste</Text>
                  </TouchableOpacity>
                </View>

                {/* Form de Movimentação */}
                {showMovementForm && (
                  <View className="mt-4 bg-surface rounded-2xl p-4 border border-border">
                    <View className="flex-row items-center justify-between mb-4">
                      <Text className="text-foreground font-semibold text-lg">
                        {movementType === 'purchase'
                          ? 'Registrar Entrada'
                          : movementType === 'sale'
                          ? 'Registrar Saída'
                          : 'Ajustar Estoque'}
                      </Text>
                      <TouchableOpacity onPress={() => setShowMovementForm(false)}>
                        <IconSymbol name="xmark" size={20} color={colors.muted} />
                      </TouchableOpacity>
                    </View>

                    <View className="mb-4">
                      <Text className="text-muted text-sm mb-2">
                        {movementType === 'adjustment' ? 'Novo Estoque' : 'Quantidade'}
                      </Text>
                      <TextInput
                        className="bg-background border border-border rounded-xl px-4 py-3 text-foreground text-lg"
                        placeholder="0"
                        placeholderTextColor={colors.muted}
                        value={movementQuantity}
                        onChangeText={setMovementQuantity}
                        keyboardType="number-pad"
                      />
                    </View>

                    {(movementType === 'purchase' || movementType === 'adjustment') && (
                      <View className="mb-4">
                        <Text className="text-muted text-sm mb-2">Motivo (opcional)</Text>
                        <TextInput
                          className="bg-background border border-border rounded-xl px-4 py-3 text-foreground"
                          placeholder="Ex: Reposição de estoque"
                          placeholderTextColor={colors.muted}
                          value={movementReason}
                          onChangeText={setMovementReason}
                        />
                      </View>
                    )}

                    <TouchableOpacity
                      onPress={handleRegisterMovement}
                      disabled={isSaving}
                      className={`py-3 rounded-xl items-center ${
                        isSaving ? 'bg-primary/50' : 'bg-primary'
                      }`}
                      activeOpacity={0.8}
                    >
                      <Text className="text-white font-bold">
                        {isSaving ? 'Registrando...' : 'Confirmar'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}

            {/* Tab: Movimentações */}
            {activeTab === 'movements' && (
              <>
                {movements.length === 0 ? (
                  <View className="items-center justify-center py-12">
                    <View className="w-20 h-20 rounded-full bg-surface items-center justify-center mb-4">
                      <IconSymbol name="clock.arrow.circlepath" size={40} color={colors.muted} />
                    </View>
                    <Text className="text-foreground font-semibold text-lg mb-2">
                      Nenhuma Movimentação
                    </Text>
                    <Text className="text-muted text-center px-4">
                      As movimentações de entrada e saída aparecerão aqui
                    </Text>
                  </View>
                ) : (
                  <View className="gap-3">
                    {movements.map((movement) => {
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
                          className="bg-surface rounded-xl p-4 border border-border"
                        >
                          <View className="flex-row items-center justify-between mb-2">
                            <View className="flex-row items-center">
                              <View
                                className="w-8 h-8 rounded-full items-center justify-center mr-3"
                                style={{ backgroundColor: `${color}20` }}
                              >
                                <IconSymbol
                                  name={movement.quantity > 0 ? 'arrow.up' : 'arrow.down'}
                                  size={16}
                                  color={color}
                                />
                              </View>
                              <View>
                                <Text className="text-foreground font-medium">
                                  {getMovementTypeName(movement.type)}
                                </Text>
                                <Text className="text-muted text-xs">
                                  {formatDate(movement.createdAt)}
                                </Text>
                              </View>
                            </View>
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
                          {movement.reason && (
                            <Text className="text-muted text-sm mt-2 pt-2 border-t border-border">
                              {movement.reason}
                            </Text>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </>
            )}

            {/* Tab: Editar */}
            {activeTab === 'edit' && (
              <>
                {/* Nome */}
                <View className="mb-4">
                  <Text className="text-muted text-sm mb-2">Nome do Produto *</Text>
                  <TextInput
                    className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                    placeholder="Ex: Pomada Matte"
                    placeholderTextColor={colors.muted}
                    value={name}
                    onChangeText={setName}
                  />
                </View>

                {/* Descrição */}
                <View className="mb-4">
                  <Text className="text-muted text-sm mb-2">Descrição</Text>
                  <TextInput
                    className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                    placeholder="Descrição do produto"
                    placeholderTextColor={colors.muted}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    numberOfLines={3}
                    style={{ minHeight: 80, textAlignVertical: 'top' }}
                  />
                </View>

                {/* Categoria */}
                <View className="mb-4">
                  <Text className="text-muted text-sm mb-2">Categoria *</Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 8 }}
                  >
                    {CATEGORIES.map((cat) => (
                      <TouchableOpacity
                        key={cat.value}
                        onPress={() => {
                          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                          setCategory(cat.value);
                        }}
                        className={`flex-row items-center px-4 py-2 rounded-xl ${
                          category === cat.value
                            ? 'bg-primary'
                            : 'bg-surface border border-border'
                        }`}
                        activeOpacity={0.7}
                      >
                        <IconSymbol
                          name={cat.icon as any}
                          size={18}
                          color={category === cat.value ? '#fff' : colors.muted}
                        />
                        <Text
                          className={`ml-2 font-medium ${
                            category === cat.value ? 'text-white' : 'text-muted'
                          }`}
                        >
                          {cat.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* Marca e SKU */}
                <View className="flex-row gap-3 mb-4">
                  <View className="flex-1">
                    <Text className="text-muted text-sm mb-2">Marca</Text>
                    <TextInput
                      className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                      placeholder="Ex: Keune"
                      placeholderTextColor={colors.muted}
                      value={brand}
                      onChangeText={setBrand}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-muted text-sm mb-2">SKU / Código</Text>
                    <TextInput
                      className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                      placeholder="Ex: PM001"
                      placeholderTextColor={colors.muted}
                      value={sku}
                      onChangeText={setSku}
                    />
                  </View>
                </View>

                {/* Fornecedor */}
                <View className="mb-4">
                  <Text className="text-muted text-sm mb-2">Fornecedor</Text>
                  <TextInput
                    className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                    placeholder="Nome do fornecedor"
                    placeholderTextColor={colors.muted}
                    value={supplier}
                    onChangeText={setSupplier}
                  />
                </View>

                {/* Preços */}
                <View className="flex-row gap-3 mb-4">
                  <View className="flex-1">
                    <Text className="text-muted text-sm mb-2">Preço de Custo</Text>
                    <View className="flex-row items-center bg-surface border border-border rounded-xl px-4">
                      <Text className="text-muted mr-2">R$</Text>
                      <TextInput
                        className="flex-1 py-3 text-foreground"
                        placeholder="0,00"
                        placeholderTextColor={colors.muted}
                        value={costPrice}
                        onChangeText={setCostPrice}
                        keyboardType="decimal-pad"
                      />
                    </View>
                  </View>
                  <View className="flex-1">
                    <Text className="text-muted text-sm mb-2">Preço de Venda *</Text>
                    <View className="flex-row items-center bg-surface border border-border rounded-xl px-4">
                      <Text className="text-muted mr-2">R$</Text>
                      <TextInput
                        className="flex-1 py-3 text-foreground"
                        placeholder="0,00"
                        placeholderTextColor={colors.muted}
                        value={salePrice}
                        onChangeText={setSalePrice}
                        keyboardType="decimal-pad"
                      />
                    </View>
                  </View>
                </View>

                {/* Estoque */}
                <View className="flex-row gap-3 mb-6">
                  <View className="flex-1">
                    <Text className="text-muted text-sm mb-2">Estoque Mínimo</Text>
                    <TextInput
                      className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                      placeholder="5"
                      placeholderTextColor={colors.muted}
                      value={minStock}
                      onChangeText={setMinStock}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-muted text-sm mb-2">Estoque Máximo</Text>
                    <TextInput
                      className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                      placeholder="Opcional"
                      placeholderTextColor={colors.muted}
                      value={maxStock}
                      onChangeText={setMaxStock}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>

                {/* Botão Salvar */}
                <TouchableOpacity
                  onPress={handleSaveEdit}
                  disabled={isSaving}
                  className={`py-4 rounded-xl items-center ${
                    isSaving ? 'bg-primary/50' : 'bg-primary'
                  }`}
                  activeOpacity={0.8}
                >
                  <Text className="text-white font-bold text-lg">
                    {isSaving ? 'Salvando...' : 'Salvar Alterações'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
