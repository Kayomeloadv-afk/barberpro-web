import { useState } from 'react';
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
import { router, Stack } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { ScreenContainer } from '@/components/screen-container';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColors } from '@/hooks/use-colors';
import { createProduct, getCategoryName, getCategoryIcon } from '@/lib/inventory';
import { ProductCategory, ProductStatus } from '@/types';

const CATEGORIES: { value: ProductCategory; label: string; icon: string }[] = [
  { value: 'pomade', label: 'Pomadas', icon: 'drop.fill' },
  { value: 'shampoo', label: 'Shampoos', icon: 'drop.fill' },
  { value: 'conditioner', label: 'Condicionadores', icon: 'drop.fill' },
  { value: 'beard', label: 'Barba', icon: 'face.smiling' },
  { value: 'aftershave', label: 'Pós-Barba', icon: 'sparkles' },
  { value: 'accessories', label: 'Acessórios', icon: 'scissors' },
  { value: 'other', label: 'Outros', icon: 'cube.fill' },
];

export default function NewProductScreen() {
  const colors = useColors();
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProductCategory>('pomade');
  const [brand, setBrand] = useState('');
  const [sku, setSku] = useState('');
  const [costPrice, setCostPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [currentStock, setCurrentStock] = useState('');
  const [minStock, setMinStock] = useState('5');
  const [maxStock, setMaxStock] = useState('');
  const [supplier, setSupplier] = useState('');

  const handleSave = async () => {
    // Validação
    if (!name.trim()) {
      Alert.alert('Erro', 'Informe o nome do produto');
      return;
    }

    const costPriceNum = parseFloat(costPrice.replace(',', '.')) || 0;
    const salePriceNum = parseFloat(salePrice.replace(',', '.')) || 0;
    const currentStockNum = parseInt(currentStock) || 0;
    const minStockNum = parseInt(minStock) || 5;
    const maxStockNum = maxStock ? parseInt(maxStock) : undefined;

    if (salePriceNum <= 0) {
      Alert.alert('Erro', 'Informe o preço de venda');
      return;
    }

    setIsSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await createProduct({
        name: name.trim(),
        description: description.trim() || undefined,
        category,
        brand: brand.trim() || undefined,
        sku: sku.trim() || undefined,
        costPrice: costPriceNum,
        salePrice: salePriceNum,
        currentStock: currentStockNum,
        minStock: minStockNum,
        maxStock: maxStockNum,
        supplier: supplier.trim() || undefined,
        status: 'active',
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Sucesso', 'Produto cadastrado com sucesso!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error('Erro ao salvar produto:', error);
      Alert.alert('Erro', 'Não foi possível salvar o produto');
    } finally {
      setIsSaving(false);
    }
  };

  const calculateMargin = () => {
    const cost = parseFloat(costPrice.replace(',', '.')) || 0;
    const sale = parseFloat(salePrice.replace(',', '.')) || 0;
    if (sale === 0) return 0;
    return ((sale - cost) / sale) * 100;
  };

  const margin = calculateMargin();

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Novo Produto',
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
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Informações Básicas */}
            <View className="mb-6">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Informações Básicas
              </Text>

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
            </View>

            {/* Preços */}
            <View className="mb-6">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Preços
              </Text>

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

              {/* Margem de Lucro */}
              {margin > 0 && (
                <View className="bg-success/10 rounded-xl p-3 flex-row items-center justify-between">
                  <Text className="text-success font-medium">Margem de Lucro</Text>
                  <Text className="text-success font-bold text-lg">
                    {margin.toFixed(1)}%
                  </Text>
                </View>
              )}
            </View>

            {/* Estoque */}
            <View className="mb-6">
              <Text className="text-foreground font-semibold text-lg mb-4">
                Estoque
              </Text>

              <View className="flex-row gap-3 mb-4">
                <View className="flex-1">
                  <Text className="text-muted text-sm mb-2">Estoque Atual</Text>
                  <TextInput
                    className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                    placeholder="0"
                    placeholderTextColor={colors.muted}
                    value={currentStock}
                    onChangeText={setCurrentStock}
                    keyboardType="number-pad"
                  />
                </View>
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
              </View>

              <View className="mb-4">
                <Text className="text-muted text-sm mb-2">Estoque Máximo (opcional)</Text>
                <TextInput
                  className="bg-surface border border-border rounded-xl px-4 py-3 text-foreground"
                  placeholder="Deixe vazio para não limitar"
                  placeholderTextColor={colors.muted}
                  value={maxStock}
                  onChangeText={setMaxStock}
                  keyboardType="number-pad"
                />
              </View>

              <View className="bg-primary/5 rounded-xl p-4 border border-primary/20">
                <View className="flex-row items-center mb-2">
                  <IconSymbol name="info.circle.fill" size={16} color={colors.primary} />
                  <Text className="text-primary font-semibold ml-2">Sobre o Estoque Mínimo</Text>
                </View>
                <Text className="text-muted text-sm">
                  Quando o estoque atingir este valor, você receberá um alerta para repor o produto.
                </Text>
              </View>
            </View>

            {/* Botão Salvar */}
            <TouchableOpacity
              onPress={handleSave}
              disabled={isSaving}
              className={`py-4 rounded-xl items-center ${
                isSaving ? 'bg-primary/50' : 'bg-primary'
              }`}
              activeOpacity={0.8}
            >
              <Text className="text-white font-bold text-lg">
                {isSaving ? 'Salvando...' : 'Cadastrar Produto'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </ScreenContainer>
    </>
  );
}
