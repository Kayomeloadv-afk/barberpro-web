import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Product,
  StockMovement,
  StockAlert,
  ProductCategory,
  ProductStatus,
  MovementType,
  ProductFilters,
  UnitStockSummary,
  ConsolidatedStockSummary,
  InventorySettings,
} from '@/types';

// Chaves de armazenamento
const PRODUCTS_KEY = '@barberpro_products';
const MOVEMENTS_KEY = '@barberpro_stock_movements';
const ALERTS_KEY = '@barberpro_stock_alerts';
const INVENTORY_SETTINGS_KEY = '@barberpro_inventory_settings';

// ==================== GERENCIAMENTO DE PRODUTOS ====================

/**
 * Obtém todos os produtos
 */
export async function getProducts(): Promise<Product[]> {
  try {
    const productsJson = await AsyncStorage.getItem(PRODUCTS_KEY);
    if (productsJson) {
      return JSON.parse(productsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar produtos:', error);
  }
  return [];
}

/**
 * Salva todos os produtos
 */
export async function saveProducts(products: Product[]): Promise<void> {
  await AsyncStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}

/**
 * Obtém produtos filtrados
 */
export async function getFilteredProducts(filters: ProductFilters): Promise<Product[]> {
  const products = await getProducts();
  
  return products.filter((product) => {
    // Filtro por unidade
    if (filters.unitId && product.unitId && product.unitId !== filters.unitId) {
      return false;
    }
    
    // Filtro por categoria
    if (filters.category && product.category !== filters.category) {
      return false;
    }
    
    // Filtro por status
    if (filters.status && product.status !== filters.status) {
      return false;
    }
    
    // Filtro por estoque baixo
    if (filters.lowStockOnly && product.currentStock > product.minStock) {
      return false;
    }
    
    // Filtro por busca
    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      const matchesName = product.name.toLowerCase().includes(query);
      const matchesBrand = product.brand?.toLowerCase().includes(query);
      const matchesSku = product.sku?.toLowerCase().includes(query);
      if (!matchesName && !matchesBrand && !matchesSku) {
        return false;
      }
    }
    
    return true;
  });
}

/**
 * Obtém um produto por ID
 */
export async function getProductById(productId: string): Promise<Product | null> {
  const products = await getProducts();
  return products.find((p) => p.id === productId) || null;
}

/**
 * Cria um novo produto
 */
export async function createProduct(
  product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>
): Promise<Product> {
  const products = await getProducts();
  
  const newProduct: Product = {
    ...product,
    id: `prod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  
  products.push(newProduct);
  await saveProducts(products);
  
  return newProduct;
}

/**
 * Atualiza um produto existente
 */
export async function updateProduct(
  productId: string,
  updates: Partial<Product>
): Promise<Product | null> {
  const products = await getProducts();
  const index = products.findIndex((p) => p.id === productId);
  
  if (index === -1) return null;
  
  products[index] = {
    ...products[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  
  await saveProducts(products);
  
  // Verificar alertas de estoque
  await checkStockAlerts(products[index]);
  
  return products[index];
}

/**
 * Remove um produto
 */
export async function deleteProduct(productId: string): Promise<boolean> {
  const products = await getProducts();
  const filtered = products.filter((p) => p.id !== productId);
  
  if (filtered.length === products.length) return false;
  
  await saveProducts(filtered);
  return true;
}

// ==================== MOVIMENTAÇÕES DE ESTOQUE ====================

/**
 * Obtém todas as movimentações
 */
export async function getMovements(): Promise<StockMovement[]> {
  try {
    const movementsJson = await AsyncStorage.getItem(MOVEMENTS_KEY);
    if (movementsJson) {
      return JSON.parse(movementsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar movimentações:', error);
  }
  return [];
}

/**
 * Salva todas as movimentações
 */
export async function saveMovements(movements: StockMovement[]): Promise<void> {
  await AsyncStorage.setItem(MOVEMENTS_KEY, JSON.stringify(movements));
}

/**
 * Obtém movimentações de um produto
 */
export async function getProductMovements(productId: string): Promise<StockMovement[]> {
  const movements = await getMovements();
  return movements
    .filter((m) => m.productId === productId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Obtém movimentações de uma unidade
 */
export async function getUnitMovements(
  unitId: string,
  startDate?: string,
  endDate?: string
): Promise<StockMovement[]> {
  const movements = await getMovements();
  
  return movements
    .filter((m) => {
      if (m.unitId !== unitId) return false;
      if (startDate && m.createdAt < startDate) return false;
      if (endDate && m.createdAt > endDate) return false;
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Registra uma movimentação de estoque
 */
export async function registerMovement(
  movement: Omit<StockMovement, 'id' | 'previousStock' | 'newStock' | 'createdAt'>
): Promise<StockMovement> {
  const products = await getProducts();
  const productIndex = products.findIndex((p) => p.id === movement.productId);
  
  if (productIndex === -1) {
    throw new Error('Produto não encontrado');
  }
  
  const product = products[productIndex];
  const previousStock = product.currentStock;
  const newStock = previousStock + movement.quantity;
  
  if (newStock < 0) {
    throw new Error('Estoque insuficiente para esta operação');
  }
  
  // Atualizar estoque do produto
  products[productIndex].currentStock = newStock;
  products[productIndex].updatedAt = new Date().toISOString();
  await saveProducts(products);
  
  // Criar movimentação
  const movements = await getMovements();
  const newMovement: StockMovement = {
    ...movement,
    id: `mov_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    previousStock,
    newStock,
    totalCost: movement.unitCost ? movement.unitCost * Math.abs(movement.quantity) : undefined,
    createdAt: new Date().toISOString(),
  };
  
  movements.push(newMovement);
  await saveMovements(movements);
  
  // Verificar alertas
  await checkStockAlerts(products[productIndex]);
  
  return newMovement;
}

/**
 * Registra entrada de estoque (compra)
 */
export async function registerPurchase(
  productId: string,
  unitId: string,
  quantity: number,
  unitCost?: number,
  reason?: string
): Promise<StockMovement> {
  return registerMovement({
    productId,
    unitId,
    type: 'purchase',
    quantity: Math.abs(quantity),
    unitCost,
    reason,
  });
}

/**
 * Registra saída de estoque (venda)
 */
export async function registerSale(
  productId: string,
  unitId: string,
  quantity: number,
  referenceId?: string
): Promise<StockMovement> {
  return registerMovement({
    productId,
    unitId,
    type: 'sale',
    quantity: -Math.abs(quantity),
    referenceId,
    referenceType: referenceId ? 'appointment' : undefined,
  });
}

/**
 * Registra ajuste de inventário
 */
export async function registerAdjustment(
  productId: string,
  unitId: string,
  newQuantity: number,
  reason: string
): Promise<StockMovement> {
  const product = await getProductById(productId);
  if (!product) throw new Error('Produto não encontrado');
  
  const difference = newQuantity - product.currentStock;
  
  return registerMovement({
    productId,
    unitId,
    type: 'adjustment',
    quantity: difference,
    reason,
  });
}

/**
 * Registra transferência entre unidades
 */
export async function registerTransfer(
  productId: string,
  fromUnitId: string,
  toUnitId: string,
  quantity: number,
  reason?: string
): Promise<{ outMovement: StockMovement; inMovement: StockMovement }> {
  // Saída da unidade origem
  const outMovement = await registerMovement({
    productId,
    unitId: fromUnitId,
    type: 'transfer_out',
    quantity: -Math.abs(quantity),
    transferToUnitId: toUnitId,
    reason,
  });
  
  // Entrada na unidade destino
  const inMovement = await registerMovement({
    productId,
    unitId: toUnitId,
    type: 'transfer_in',
    quantity: Math.abs(quantity),
    transferToUnitId: fromUnitId,
    reason,
  });
  
  return { outMovement, inMovement };
}

// ==================== ALERTAS DE ESTOQUE ====================

/**
 * Obtém todos os alertas
 */
export async function getAlerts(): Promise<StockAlert[]> {
  try {
    const alertsJson = await AsyncStorage.getItem(ALERTS_KEY);
    if (alertsJson) {
      return JSON.parse(alertsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar alertas:', error);
  }
  return [];
}

/**
 * Salva todos os alertas
 */
export async function saveAlerts(alerts: StockAlert[]): Promise<void> {
  await AsyncStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
}

/**
 * Verifica e cria alertas de estoque para um produto
 */
export async function checkStockAlerts(product: Product): Promise<void> {
  const alerts = await getAlerts();
  const unitId = product.unitId || 'global';
  
  // Remover alertas antigos do mesmo produto
  const filteredAlerts = alerts.filter(
    (a) => !(a.productId === product.id && a.unitId === unitId)
  );
  
  // Verificar estoque zerado
  if (product.currentStock === 0) {
    filteredAlerts.push({
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      productId: product.id,
      unitId,
      type: 'out_of_stock',
      currentStock: product.currentStock,
      threshold: product.minStock,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
  // Verificar estoque baixo
  else if (product.currentStock <= product.minStock) {
    filteredAlerts.push({
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      productId: product.id,
      unitId,
      type: 'low_stock',
      currentStock: product.currentStock,
      threshold: product.minStock,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
  // Verificar excesso de estoque
  else if (product.maxStock && product.currentStock > product.maxStock) {
    filteredAlerts.push({
      id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      productId: product.id,
      unitId,
      type: 'overstock',
      currentStock: product.currentStock,
      threshold: product.maxStock,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  }
  
  await saveAlerts(filteredAlerts);
}

/**
 * Obtém alertas não lidos
 */
export async function getUnreadAlerts(unitId?: string): Promise<StockAlert[]> {
  const alerts = await getAlerts();
  return alerts.filter((a) => {
    if (a.isRead) return false;
    if (unitId && a.unitId !== unitId && a.unitId !== 'global') return false;
    return true;
  });
}

/**
 * Marca alerta como lido
 */
export async function markAlertAsRead(alertId: string): Promise<void> {
  const alerts = await getAlerts();
  const index = alerts.findIndex((a) => a.id === alertId);
  if (index !== -1) {
    alerts[index].isRead = true;
    await saveAlerts(alerts);
  }
}

/**
 * Marca todos os alertas como lidos
 */
export async function markAllAlertsAsRead(unitId?: string): Promise<void> {
  const alerts = await getAlerts();
  alerts.forEach((alert) => {
    if (!unitId || alert.unitId === unitId || alert.unitId === 'global') {
      alert.isRead = true;
    }
  });
  await saveAlerts(alerts);
}

// ==================== RESUMOS E ESTATÍSTICAS ====================

/**
 * Obtém resumo de estoque de uma unidade
 */
export async function getUnitStockSummary(unitId: string): Promise<UnitStockSummary> {
  const products = await getProducts();
  const movements = await getMovements();
  
  const unitProducts = products.filter(
    (p) => !p.unitId || p.unitId === unitId
  );
  
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  
  const recentMovements = movements.filter(
    (m) => m.unitId === unitId && new Date(m.createdAt) >= sevenDaysAgo
  ).length;
  
  return {
    unitId,
    totalProducts: unitProducts.length,
    totalValue: unitProducts.reduce((sum, p) => sum + p.costPrice * p.currentStock, 0),
    totalSaleValue: unitProducts.reduce((sum, p) => sum + p.salePrice * p.currentStock, 0),
    lowStockCount: unitProducts.filter((p) => p.currentStock <= p.minStock && p.currentStock > 0).length,
    outOfStockCount: unitProducts.filter((p) => p.currentStock === 0).length,
    recentMovements,
  };
}

/**
 * Obtém resumo consolidado de estoque
 */
export async function getConsolidatedStockSummary(): Promise<ConsolidatedStockSummary> {
  const products = await getProducts();
  const movements = await getMovements();
  const alerts = await getAlerts();
  
  // Calcular produtos mais vendidos
  const salesByProduct: Record<string, { quantity: number; revenue: number }> = {};
  
  movements
    .filter((m) => m.type === 'sale')
    .forEach((m) => {
      if (!salesByProduct[m.productId]) {
        salesByProduct[m.productId] = { quantity: 0, revenue: 0 };
      }
      salesByProduct[m.productId].quantity += Math.abs(m.quantity);
      salesByProduct[m.productId].revenue += m.totalCost || 0;
    });
  
  const topSellingProducts = Object.entries(salesByProduct)
    .map(([productId, data]) => {
      const product = products.find((p) => p.id === productId);
      return {
        productId,
        productName: product?.name || 'Produto Removido',
        totalSold: data.quantity,
        revenue: data.revenue,
      };
    })
    .sort((a, b) => b.totalSold - a.totalSold)
    .slice(0, 5);
  
  // Obter unidades únicas
  const unitIds = [...new Set(products.map((p) => p.unitId).filter(Boolean))] as string[];
  
  // Calcular resumo por unidade
  const unitBreakdown: UnitStockSummary[] = [];
  for (const unitId of unitIds) {
    const summary = await getUnitStockSummary(unitId);
    unitBreakdown.push(summary);
  }
  
  return {
    totalProducts: products.length,
    totalUnits: unitIds.length,
    totalStockValue: products.reduce((sum, p) => sum + p.costPrice * p.currentStock, 0),
    totalSaleValue: products.reduce((sum, p) => sum + p.salePrice * p.currentStock, 0),
    lowStockAlerts: alerts.filter((a) => a.type === 'low_stock' && !a.isRead).length,
    outOfStockAlerts: alerts.filter((a) => a.type === 'out_of_stock' && !a.isRead).length,
    topSellingProducts,
    unitBreakdown,
  };
}

// ==================== CONFIGURAÇÕES ====================

/**
 * Obtém configurações de inventário de uma unidade
 */
export async function getInventorySettings(unitId: string): Promise<InventorySettings | null> {
  try {
    const settingsJson = await AsyncStorage.getItem(`${INVENTORY_SETTINGS_KEY}_${unitId}`);
    if (settingsJson) {
      return JSON.parse(settingsJson);
    }
  } catch (error) {
    console.error('Erro ao carregar configurações de inventário:', error);
  }
  return null;
}

/**
 * Salva configurações de inventário
 */
export async function saveInventorySettings(settings: InventorySettings): Promise<void> {
  await AsyncStorage.setItem(
    `${INVENTORY_SETTINGS_KEY}_${settings.unitId}`,
    JSON.stringify(settings)
  );
}

/**
 * Cria configurações padrão de inventário
 */
export async function createDefaultInventorySettings(unitId: string): Promise<InventorySettings> {
  const settings: InventorySettings = {
    unitId,
    lowStockAlertEnabled: true,
    lowStockEmailNotification: false,
    autoReorderEnabled: false,
    defaultMinStock: 5,
    trackCostPrice: true,
  };
  await saveInventorySettings(settings);
  return settings;
}

// ==================== UTILITÁRIOS ====================

/**
 * Obtém o nome da categoria
 */
export function getCategoryName(category: ProductCategory): string {
  switch (category) {
    case 'pomade':
      return 'Pomadas';
    case 'shampoo':
      return 'Shampoos';
    case 'conditioner':
      return 'Condicionadores';
    case 'beard':
      return 'Barba';
    case 'aftershave':
      return 'Pós-Barba';
    case 'accessories':
      return 'Acessórios';
    case 'other':
      return 'Outros';
    default:
      return category;
  }
}

/**
 * Obtém o ícone da categoria
 */
export function getCategoryIcon(category: ProductCategory): string {
  switch (category) {
    case 'pomade':
      return 'drop.fill';
    case 'shampoo':
      return 'drop.fill';
    case 'conditioner':
      return 'drop.fill';
    case 'beard':
      return 'face.smiling';
    case 'aftershave':
      return 'sparkles';
    case 'accessories':
      return 'scissors';
    case 'other':
      return 'cube.fill';
    default:
      return 'cube.fill';
  }
}

/**
 * Obtém o nome do tipo de movimentação
 */
export function getMovementTypeName(type: MovementType): string {
  switch (type) {
    case 'purchase':
      return 'Compra';
    case 'sale':
      return 'Venda';
    case 'adjustment':
      return 'Ajuste';
    case 'transfer_in':
      return 'Transferência (Entrada)';
    case 'transfer_out':
      return 'Transferência (Saída)';
    case 'loss':
      return 'Perda';
    case 'return':
      return 'Devolução';
    default:
      return type;
  }
}

/**
 * Obtém a cor do tipo de movimentação
 */
export function getMovementTypeColor(type: MovementType): string {
  switch (type) {
    case 'purchase':
    case 'transfer_in':
    case 'return':
      return 'success';
    case 'sale':
    case 'transfer_out':
      return 'primary';
    case 'loss':
      return 'error';
    case 'adjustment':
      return 'warning';
    default:
      return 'muted';
  }
}

/**
 * Formata valor monetário
 */
export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/**
 * Calcula margem de lucro
 */
export function calculateProfitMargin(costPrice: number, salePrice: number): number {
  if (salePrice === 0) return 0;
  return ((salePrice - costPrice) / salePrice) * 100;
}

/**
 * Verifica se produto está com estoque crítico
 */
export function isStockCritical(product: Product): boolean {
  return product.currentStock <= product.minStock;
}

/**
 * Verifica se produto está sem estoque
 */
export function isOutOfStock(product: Product): boolean {
  return product.currentStock === 0;
}
