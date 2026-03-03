import { eq, desc, and, gte, lte, sql, asc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser, users,
  InsertAppUser, appUsers,
  InsertBarber, barbers,
  InsertService, services,
  InsertClient, clients,
  InsertAppointment, appointments,
  InsertRecurringAppointment, recurringAppointments,
  InsertFinancialRecord, financialRecords,
  InsertCommission, commissions,
  InsertPartner, partners,
  InsertProfitDistribution, profitDistributions,
  InsertLoyaltyReward, loyaltyRewards,
  InsertPointsTransaction, pointsTransactions,
  InsertRewardRedemption, rewardRedemptions,
  InsertReferral, referrals,
  InsertServiceReview, serviceReviews,
  InsertHaircutPhoto, haircutPhotos,
  InsertWaitlistEntry, waitlist,
  InsertShopSettings, shopSettings,
  InsertProduct, products,
  InsertStockMovement, stockMovements,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// Helper to ensure db is available
async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db;
}

// ==================== AUTH USERS ====================
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await requireDb();
  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  type TextField = (typeof textFields)[number];
  const assignNullable = (field: TextField) => {
    const value = user[field];
    if (value === undefined) return;
    values[field] = value ?? null;
    updateSet[field] = value ?? null;
  };
  textFields.forEach(assignNullable);
  if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
  if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
  else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await requireDb();
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ==================== APP USERS ====================
export async function listAppUsers() {
  const db = await requireDb();
  return db.select().from(appUsers).orderBy(asc(appUsers.name));
}

export async function getAppUser(id: number) {
  const db = await requireDb();
  const result = await db.select().from(appUsers).where(eq(appUsers.id, id)).limit(1);
  return result[0] ?? null;
}

export async function createAppUser(data: InsertAppUser) {
  const db = await requireDb();
  const result = await db.insert(appUsers).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateAppUser(id: number, data: Partial<InsertAppUser>) {
  const db = await requireDb();
  await db.update(appUsers).set(data).where(eq(appUsers.id, id));
  return getAppUser(id);
}

export async function deleteAppUser(id: number) {
  const db = await requireDb();
  await db.delete(appUsers).where(eq(appUsers.id, id));
}

// ==================== BARBERS ====================
export async function listBarbers() {
  const db = await requireDb();
  return db.select().from(barbers).orderBy(asc(barbers.name));
}

export async function getBarber(id: number) {
  const db = await requireDb();
  const result = await db.select().from(barbers).where(eq(barbers.id, id)).limit(1);
  return result[0] ?? null;
}

export async function createBarber(data: InsertBarber) {
  const db = await requireDb();
  const result = await db.insert(barbers).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateBarber(id: number, data: Partial<InsertBarber>) {
  const db = await requireDb();
  await db.update(barbers).set(data).where(eq(barbers.id, id));
  return getBarber(id);
}

export async function deleteBarber(id: number) {
  const db = await requireDb();
  await db.delete(barbers).where(eq(barbers.id, id));
}

// ==================== SERVICES ====================
export async function listServices() {
  const db = await requireDb();
  return db.select().from(services).orderBy(asc(services.name));
}

export async function getService(id: number) {
  const db = await requireDb();
  const result = await db.select().from(services).where(eq(services.id, id)).limit(1);
  return result[0] ?? null;
}

export async function createService(data: InsertService) {
  const db = await requireDb();
  const result = await db.insert(services).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateService(id: number, data: Partial<InsertService>) {
  const db = await requireDb();
  await db.update(services).set(data).where(eq(services.id, id));
  return getService(id);
}

export async function deleteService(id: number) {
  const db = await requireDb();
  await db.delete(services).where(eq(services.id, id));
}

// ==================== CLIENTS ====================
export async function listClients() {
  const db = await requireDb();
  return db.select().from(clients).orderBy(asc(clients.name));
}

export async function getClient(id: number) {
  const db = await requireDb();
  const result = await db.select().from(clients).where(eq(clients.id, id)).limit(1);
  return result[0] ?? null;
}

export async function createClient(data: InsertClient) {
  const db = await requireDb();
  const result = await db.insert(clients).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateClient(id: number, data: Partial<InsertClient>) {
  const db = await requireDb();
  await db.update(clients).set(data).where(eq(clients.id, id));
  return getClient(id);
}

export async function deleteClient(id: number) {
  const db = await requireDb();
  await db.delete(clients).where(eq(clients.id, id));
}

// ==================== APPOINTMENTS ====================
export async function listAppointments(filters?: { date?: string; barberId?: number; status?: string }) {
  const db = await requireDb();
  const conditions = [];
  if (filters?.date) conditions.push(eq(appointments.date, filters.date));
  if (filters?.barberId) conditions.push(eq(appointments.barberId, filters.barberId));
  if (filters?.status) conditions.push(eq(appointments.status, filters.status as any));
  const query = conditions.length > 0
    ? db.select().from(appointments).where(and(...conditions)).orderBy(desc(appointments.date), asc(appointments.time))
    : db.select().from(appointments).orderBy(desc(appointments.date), asc(appointments.time));
  return query;
}

export async function getAppointment(id: number) {
  const db = await requireDb();
  const result = await db.select().from(appointments).where(eq(appointments.id, id)).limit(1);
  return result[0] ?? null;
}

export async function createAppointment(data: InsertAppointment) {
  const db = await requireDb();
  const result = await db.insert(appointments).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateAppointment(id: number, data: Partial<InsertAppointment>) {
  const db = await requireDb();
  await db.update(appointments).set(data).where(eq(appointments.id, id));
  return getAppointment(id);
}

export async function deleteAppointment(id: number) {
  const db = await requireDb();
  await db.delete(appointments).where(eq(appointments.id, id));
}

// ==================== RECURRING APPOINTMENTS ====================
export async function listRecurringAppointments() {
  const db = await requireDb();
  return db.select().from(recurringAppointments).orderBy(desc(recurringAppointments.createdAt));
}

export async function createRecurringAppointment(data: InsertRecurringAppointment) {
  const db = await requireDb();
  const result = await db.insert(recurringAppointments).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateRecurringAppointment(id: number, data: Partial<InsertRecurringAppointment>) {
  const db = await requireDb();
  await db.update(recurringAppointments).set(data).where(eq(recurringAppointments.id, id));
}

export async function deleteRecurringAppointment(id: number) {
  const db = await requireDb();
  await db.delete(recurringAppointments).where(eq(recurringAppointments.id, id));
}

// ==================== FINANCIAL RECORDS ====================
export async function listFinancialRecords(filters?: { startDate?: string; endDate?: string; type?: string }) {
  const db = await requireDb();
  const conditions = [];
  if (filters?.startDate) conditions.push(gte(financialRecords.date, filters.startDate));
  if (filters?.endDate) conditions.push(lte(financialRecords.date, filters.endDate));
  if (filters?.type) conditions.push(eq(financialRecords.type, filters.type as any));
  const query = conditions.length > 0
    ? db.select().from(financialRecords).where(and(...conditions)).orderBy(desc(financialRecords.date))
    : db.select().from(financialRecords).orderBy(desc(financialRecords.date));
  return query;
}

export async function createFinancialRecord(data: InsertFinancialRecord) {
  const db = await requireDb();
  const result = await db.insert(financialRecords).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateFinancialRecord(id: number, data: Partial<InsertFinancialRecord>) {
  const db = await requireDb();
  await db.update(financialRecords).set(data).where(eq(financialRecords.id, id));
}

export async function deleteFinancialRecord(id: number) {
  const db = await requireDb();
  await db.delete(financialRecords).where(eq(financialRecords.id, id));
}

// ==================== COMMISSIONS ====================
export async function listCommissions(filters?: { barberId?: number; period?: string }) {
  const db = await requireDb();
  const conditions = [];
  if (filters?.barberId) conditions.push(eq(commissions.barberId, filters.barberId));
  if (filters?.period) conditions.push(eq(commissions.period, filters.period));
  const query = conditions.length > 0
    ? db.select().from(commissions).where(and(...conditions)).orderBy(desc(commissions.period))
    : db.select().from(commissions).orderBy(desc(commissions.period));
  return query;
}

export async function createCommission(data: InsertCommission) {
  const db = await requireDb();
  const result = await db.insert(commissions).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateCommission(id: number, data: Partial<InsertCommission>) {
  const db = await requireDb();
  await db.update(commissions).set(data).where(eq(commissions.id, id));
}

// ==================== PARTNERS ====================
export async function listPartners() {
  const db = await requireDb();
  return db.select().from(partners).orderBy(asc(partners.name));
}

export async function createPartner(data: InsertPartner) {
  const db = await requireDb();
  const result = await db.insert(partners).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updatePartner(id: number, data: Partial<InsertPartner>) {
  const db = await requireDb();
  await db.update(partners).set(data).where(eq(partners.id, id));
  const result = await db.select().from(partners).where(eq(partners.id, id)).limit(1);
  return result[0] ?? null;
}

export async function deletePartner(id: number) {
  const db = await requireDb();
  await db.delete(partners).where(eq(partners.id, id));
}

// ==================== PROFIT DISTRIBUTIONS ====================
export async function listProfitDistributions() {
  const db = await requireDb();
  return db.select().from(profitDistributions).orderBy(desc(profitDistributions.period));
}

export async function createProfitDistribution(data: InsertProfitDistribution) {
  const db = await requireDb();
  const result = await db.insert(profitDistributions).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateProfitDistribution(id: number, data: Partial<InsertProfitDistribution>) {
  const db = await requireDb();
  await db.update(profitDistributions).set(data).where(eq(profitDistributions.id, id));
}

// ==================== LOYALTY REWARDS ====================
export async function listLoyaltyRewards() {
  const db = await requireDb();
  return db.select().from(loyaltyRewards).orderBy(asc(loyaltyRewards.name));
}

export async function createLoyaltyReward(data: InsertLoyaltyReward) {
  const db = await requireDb();
  const result = await db.insert(loyaltyRewards).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateLoyaltyReward(id: number, data: Partial<InsertLoyaltyReward>) {
  const db = await requireDb();
  await db.update(loyaltyRewards).set(data).where(eq(loyaltyRewards.id, id));
}

export async function deleteLoyaltyReward(id: number) {
  const db = await requireDb();
  await db.delete(loyaltyRewards).where(eq(loyaltyRewards.id, id));
}

// ==================== POINTS TRANSACTIONS ====================
export async function listPointsTransactions(clientId?: number) {
  const db = await requireDb();
  if (clientId) {
    return db.select().from(pointsTransactions).where(eq(pointsTransactions.clientId, clientId)).orderBy(desc(pointsTransactions.createdAt));
  }
  return db.select().from(pointsTransactions).orderBy(desc(pointsTransactions.createdAt));
}

export async function createPointsTransaction(data: InsertPointsTransaction) {
  const db = await requireDb();
  const result = await db.insert(pointsTransactions).values(data);
  // Update client loyalty points
  if (data.clientId) {
    const client = await getClient(data.clientId);
    if (client) {
      const newPoints = (client.loyaltyPoints ?? 0) + data.points;
      await updateClient(data.clientId, { loyaltyPoints: newPoints });
    }
  }
  return { id: result[0].insertId, ...data };
}

// ==================== REWARD REDEMPTIONS ====================
export async function listRewardRedemptions(clientId?: number) {
  const db = await requireDb();
  if (clientId) {
    return db.select().from(rewardRedemptions).where(eq(rewardRedemptions.clientId, clientId)).orderBy(desc(rewardRedemptions.createdAt));
  }
  return db.select().from(rewardRedemptions).orderBy(desc(rewardRedemptions.createdAt));
}

export async function createRewardRedemption(data: InsertRewardRedemption) {
  const db = await requireDb();
  const result = await db.insert(rewardRedemptions).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateRewardRedemption(id: number, data: Partial<InsertRewardRedemption>) {
  const db = await requireDb();
  await db.update(rewardRedemptions).set(data).where(eq(rewardRedemptions.id, id));
}

// ==================== REFERRALS ====================
export async function listReferrals() {
  const db = await requireDb();
  return db.select().from(referrals).orderBy(desc(referrals.createdAt));
}

export async function createReferral(data: InsertReferral) {
  const db = await requireDb();
  const result = await db.insert(referrals).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateReferral(id: number, data: Partial<InsertReferral>) {
  const db = await requireDb();
  await db.update(referrals).set(data).where(eq(referrals.id, id));
}

// ==================== SERVICE REVIEWS ====================
export async function listServiceReviews(barberId?: number) {
  const db = await requireDb();
  if (barberId) {
    return db.select().from(serviceReviews).where(eq(serviceReviews.barberId, barberId)).orderBy(desc(serviceReviews.createdAt));
  }
  return db.select().from(serviceReviews).orderBy(desc(serviceReviews.createdAt));
}

export async function createServiceReview(data: InsertServiceReview) {
  const db = await requireDb();
  const result = await db.insert(serviceReviews).values(data);
  return { id: result[0].insertId, ...data };
}

// ==================== HAIRCUT PHOTOS ====================
export async function listHaircutPhotos(barberId?: number) {
  const db = await requireDb();
  if (barberId) {
    return db.select().from(haircutPhotos).where(eq(haircutPhotos.barberId, barberId)).orderBy(desc(haircutPhotos.createdAt));
  }
  return db.select().from(haircutPhotos).orderBy(desc(haircutPhotos.createdAt));
}

export async function createHaircutPhoto(data: InsertHaircutPhoto) {
  const db = await requireDb();
  const result = await db.insert(haircutPhotos).values(data);
  return { id: result[0].insertId, ...data };
}

export async function deleteHaircutPhoto(id: number) {
  const db = await requireDb();
  await db.delete(haircutPhotos).where(eq(haircutPhotos.id, id));
}

// ==================== WAITLIST ====================
export async function listWaitlist() {
  const db = await requireDb();
  return db.select().from(waitlist).orderBy(desc(waitlist.createdAt));
}

export async function createWaitlistEntry(data: InsertWaitlistEntry) {
  const db = await requireDb();
  const result = await db.insert(waitlist).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateWaitlistEntry(id: number, data: Partial<InsertWaitlistEntry>) {
  const db = await requireDb();
  await db.update(waitlist).set(data).where(eq(waitlist.id, id));
}

export async function deleteWaitlistEntry(id: number) {
  const db = await requireDb();
  await db.delete(waitlist).where(eq(waitlist.id, id));
}

// ==================== SHOP SETTINGS ====================
export async function getShopSettings() {
  const db = await requireDb();
  const result = await db.select().from(shopSettings).limit(1);
  if (result.length === 0) {
    // Create default settings
    const defaultSettings: InsertShopSettings = {
      barbershopName: "Minha Barbearia",
      openTime: "09:00",
      closeTime: "19:00",
      workDays: [1, 2, 3, 4, 5, 6],
      slotDuration: 30,
      currency: "BRL",
    };
    await db.insert(shopSettings).values(defaultSettings);
    const newResult = await db.select().from(shopSettings).limit(1);
    return newResult[0];
  }
  return result[0];
}

export async function updateShopSettings(data: Partial<InsertShopSettings>) {
  const db = await requireDb();
  const existing = await getShopSettings();
  if (existing) {
    await db.update(shopSettings).set(data).where(eq(shopSettings.id, existing.id));
    return getShopSettings();
  }
  return null;
}

// ==================== PRODUCTS ====================
export async function listProducts() {
  const db = await requireDb();
  return db.select().from(products).orderBy(asc(products.name));
}

export async function getProduct(id: number) {
  const db = await requireDb();
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0] ?? null;
}

export async function createProduct(data: InsertProduct) {
  const db = await requireDb();
  const result = await db.insert(products).values(data);
  return { id: result[0].insertId, ...data };
}

export async function updateProduct(id: number, data: Partial<InsertProduct>) {
  const db = await requireDb();
  await db.update(products).set(data).where(eq(products.id, id));
  return getProduct(id);
}

export async function deleteProduct(id: number) {
  const db = await requireDb();
  await db.delete(products).where(eq(products.id, id));
}

// ==================== STOCK MOVEMENTS ====================
export async function listStockMovements(productId?: number) {
  const db = await requireDb();
  if (productId) {
    return db.select().from(stockMovements).where(eq(stockMovements.productId, productId)).orderBy(desc(stockMovements.createdAt));
  }
  return db.select().from(stockMovements).orderBy(desc(stockMovements.createdAt));
}

export async function createStockMovement(data: InsertStockMovement) {
  const db = await requireDb();
  const result = await db.insert(stockMovements).values(data);
  // Update product stock
  if (data.productId) {
    await db.update(products).set({ currentStock: data.newStock }).where(eq(products.id, data.productId));
  }
  return { id: result[0].insertId, ...data };
}
