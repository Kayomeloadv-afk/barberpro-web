import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  decimal,
  json,
} from "drizzle-orm/mysql-core";

// ==================== USERS (AUTH) ====================
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ==================== APP USERS (PERFIS DE ACESSO) ====================
export const appUsers = mysqlTable("app_users", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  role: mysqlEnum("appRole", ["manager", "assistant", "barber"]).notNull(),
  pin: varchar("pin", { length: 10 }).notNull(),
  barberId: int("barberId"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AppUser = typeof appUsers.$inferSelect;
export type InsertAppUser = typeof appUsers.$inferInsert;

// ==================== BARBERS ====================
export const barbers = mysqlTable("barbers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  email: varchar("email", { length: 320 }),
  photoUrl: text("photoUrl"),
  bio: text("bio"),
  specialties: json("specialties").$type<string[]>(),
  yearsExperience: int("yearsExperience"),
  instagram: varchar("instagram", { length: 100 }),
  commissionRate: decimal("commissionRate", { precision: 5, scale: 2 }).notNull().default("0"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Barber = typeof barbers.$inferSelect;
export type InsertBarber = typeof barbers.$inferInsert;

// ==================== SERVICES ====================
export const services = mysqlTable("services", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  duration: int("duration").notNull(), // minutos
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ServiceRow = typeof services.$inferSelect;
export type InsertService = typeof services.$inferInsert;

// ==================== CLIENTS ====================
export const clients = mysqlTable("clients", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  phone: varchar("phone", { length: 30 }).notNull(),
  email: varchar("email", { length: 320 }),
  birthDate: varchar("birthDate", { length: 10 }),
  photoUrl: text("photoUrl"),
  instagramHandle: varchar("instagramHandle", { length: 100 }),
  instagramPhotoUrl: text("instagramPhotoUrl"),
  instagramAnalysis: json("instagramAnalysis"),
  otherSocialMedia: json("otherSocialMedia"),
  notes: text("notes"),
  loyaltyPoints: int("loyaltyPoints").default(0),
  referralCode: varchar("referralCode", { length: 20 }),
  referredBy: int("referredBy"),
  birthdayBonusYear: int("birthdayBonusYear"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Client = typeof clients.$inferSelect;
export type InsertClient = typeof clients.$inferInsert;

// ==================== APPOINTMENTS ====================
export const appointments = mysqlTable("appointments", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  barberId: int("barberId").notNull(),
  serviceIds: json("serviceIds").$type<number[]>().notNull(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD
  time: varchar("time", { length: 5 }).notNull(), // HH:mm
  status: mysqlEnum("status", ["scheduled", "confirmed", "completed", "cancelled"]).default("scheduled").notNull(),
  totalPrice: decimal("totalPrice", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  recurringId: int("recurringId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Appointment = typeof appointments.$inferSelect;
export type InsertAppointment = typeof appointments.$inferInsert;

// ==================== RECURRING APPOINTMENTS ====================
export const recurringAppointments = mysqlTable("recurring_appointments", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  barberId: int("barberId").notNull(),
  serviceIds: json("serviceIds").$type<number[]>().notNull(),
  time: varchar("time", { length: 5 }).notNull(),
  dayOfWeek: int("dayOfWeek").notNull(),
  interval: mysqlEnum("interval_type", ["weekly", "biweekly", "triweekly", "monthly"]).notNull(),
  totalPrice: decimal("totalPrice", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  startDate: varchar("startDate", { length: 10 }).notNull(),
  endDate: varchar("endDate", { length: 10 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RecurringAppointment = typeof recurringAppointments.$inferSelect;
export type InsertRecurringAppointment = typeof recurringAppointments.$inferInsert;

// ==================== FINANCIAL RECORDS ====================
export const financialRecords = mysqlTable("financial_records", {
  id: int("id").autoincrement().primaryKey(),
  type: mysqlEnum("type", ["income", "expense"]).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  description: text("description"),
  appointmentId: int("appointmentId"),
  barberId: int("barberId"),
  paymentMethod: mysqlEnum("paymentMethod", ["cash", "card", "pix", "stripe", "other"]),
  paymentLinkId: varchar("paymentLinkId", { length: 255 }),
  date: varchar("date", { length: 10 }).notNull(),
  isRecurring: boolean("isRecurring").default(false),
  recurrenceType: mysqlEnum("recurrenceType", ["none", "weekly", "monthly", "yearly"]),
  recurrenceEndDate: varchar("recurrenceEndDate", { length: 10 }),
  parentRecordId: int("parentRecordId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FinancialRecord = typeof financialRecords.$inferSelect;
export type InsertFinancialRecord = typeof financialRecords.$inferInsert;

// ==================== COMMISSIONS ====================
export const commissions = mysqlTable("commissions", {
  id: int("id").autoincrement().primaryKey(),
  barberId: int("barberId").notNull(),
  period: varchar("period", { length: 7 }).notNull(), // YYYY-MM
  totalSales: decimal("totalSales", { precision: 10, scale: 2 }).notNull(),
  commissionRate: decimal("commissionRate", { precision: 5, scale: 2 }).notNull(),
  commissionAmount: decimal("commissionAmount", { precision: 10, scale: 2 }).notNull(),
  status: mysqlEnum("commissionStatus", ["pending", "paid"]).default("pending").notNull(),
  paidAt: timestamp("paidAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Commission = typeof commissions.$inferSelect;
export type InsertCommission = typeof commissions.$inferInsert;

// ==================== PARTNERS ====================
export const partners = mysqlTable("partners", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  sharePercentage: decimal("sharePercentage", { precision: 5, scale: 2 }).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Partner = typeof partners.$inferSelect;
export type InsertPartner = typeof partners.$inferInsert;

// ==================== PROFIT DISTRIBUTIONS ====================
export const profitDistributions = mysqlTable("profit_distributions", {
  id: int("id").autoincrement().primaryKey(),
  period: varchar("period", { length: 7 }).notNull(),
  totalRevenue: decimal("totalRevenue", { precision: 10, scale: 2 }).notNull(),
  totalExpenses: decimal("totalExpenses", { precision: 10, scale: 2 }).notNull(),
  totalCommissions: decimal("totalCommissions", { precision: 10, scale: 2 }).notNull(),
  netProfit: decimal("netProfit", { precision: 10, scale: 2 }).notNull(),
  distributions: json("distributions").$type<{ partnerId: number; amount: number }[]>().notNull(),
  status: mysqlEnum("distributionStatus", ["calculated", "distributed"]).default("calculated").notNull(),
  distributedAt: timestamp("distributedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ProfitDistribution = typeof profitDistributions.$inferSelect;
export type InsertProfitDistribution = typeof profitDistributions.$inferInsert;

// ==================== LOYALTY REWARDS ====================
export const loyaltyRewards = mysqlTable("loyalty_rewards", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  pointsCost: int("pointsCost").notNull(),
  type: mysqlEnum("rewardType", ["discount", "free_service", "gift"]).notNull(),
  discountValue: decimal("discountValue", { precision: 10, scale: 2 }),
  discountType: mysqlEnum("discountType", ["fixed", "percentage"]),
  serviceId: int("serviceId"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LoyaltyReward = typeof loyaltyRewards.$inferSelect;
export type InsertLoyaltyReward = typeof loyaltyRewards.$inferInsert;

// ==================== POINTS TRANSACTIONS ====================
export const pointsTransactions = mysqlTable("points_transactions", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  type: mysqlEnum("transactionType", ["earned", "redeemed", "expired", "bonus", "adjusted", "referral", "birthday"]).notNull(),
  points: int("points").notNull(),
  description: text("description"),
  appointmentId: int("appointmentId"),
  rewardId: int("rewardId"),
  referralId: int("referralId"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PointsTransaction = typeof pointsTransactions.$inferSelect;
export type InsertPointsTransaction = typeof pointsTransactions.$inferInsert;

// ==================== REWARD REDEMPTIONS ====================
export const rewardRedemptions = mysqlTable("reward_redemptions", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  rewardId: int("rewardId").notNull(),
  pointsUsed: int("pointsUsed").notNull(),
  status: mysqlEnum("redemptionStatus", ["pending", "used", "expired"]).default("pending").notNull(),
  usedAt: timestamp("usedAt"),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RewardRedemption = typeof rewardRedemptions.$inferSelect;
export type InsertRewardRedemption = typeof rewardRedemptions.$inferInsert;

// ==================== REFERRALS ====================
export const referrals = mysqlTable("referrals", {
  id: int("id").autoincrement().primaryKey(),
  referrerId: int("referrerId").notNull(),
  referredId: int("referredId").notNull(),
  status: mysqlEnum("referralStatus", ["pending", "completed", "expired"]).default("pending").notNull(),
  referrerBonusAwarded: boolean("referrerBonusAwarded").default(false).notNull(),
  referredBonusAwarded: boolean("referredBonusAwarded").default(false).notNull(),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Referral = typeof referrals.$inferSelect;
export type InsertReferral = typeof referrals.$inferInsert;

// ==================== SERVICE REVIEWS ====================
export const serviceReviews = mysqlTable("service_reviews", {
  id: int("id").autoincrement().primaryKey(),
  appointmentId: int("appointmentId").notNull(),
  clientId: int("clientId").notNull(),
  barberId: int("barberId").notNull(),
  rating: int("rating").notNull(),
  comment: text("comment"),
  serviceQuality: int("serviceQuality").notNull(),
  punctuality: int("punctuality").notNull(),
  cleanliness: int("cleanliness").notNull(),
  wouldRecommend: boolean("wouldRecommend").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ServiceReview = typeof serviceReviews.$inferSelect;
export type InsertServiceReview = typeof serviceReviews.$inferInsert;

// ==================== HAIRCUT PHOTOS ====================
export const haircutPhotos = mysqlTable("haircut_photos", {
  id: int("id").autoincrement().primaryKey(),
  photoUrl: text("photoUrl").notNull(),
  clientId: int("clientId"),
  barberId: int("barberId").notNull(),
  appointmentId: int("appointmentId"),
  category: varchar("category", { length: 50 }).notNull(),
  tags: json("tags").$type<string[]>(),
  description: text("description"),
  isFeatured: boolean("isFeatured").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HaircutPhoto = typeof haircutPhotos.$inferSelect;
export type InsertHaircutPhoto = typeof haircutPhotos.$inferInsert;

// ==================== WAITLIST ====================
export const waitlist = mysqlTable("waitlist", {
  id: int("id").autoincrement().primaryKey(),
  clientId: int("clientId").notNull(),
  barberId: int("barberId"),
  serviceIds: json("serviceIds").$type<number[]>().notNull(),
  preferredDate: varchar("preferredDate", { length: 10 }).notNull(),
  preferredTimeStart: varchar("preferredTimeStart", { length: 5 }),
  preferredTimeEnd: varchar("preferredTimeEnd", { length: 5 }),
  flexibleDate: boolean("flexibleDate").default(false),
  flexibleBarber: boolean("flexibleBarber").default(false),
  status: mysqlEnum("waitlistStatus", ["waiting", "notified", "converted", "expired", "cancelled"]).default("waiting").notNull(),
  priority: mysqlEnum("waitlistPriority", ["normal", "high", "vip"]).default("normal").notNull(),
  notes: text("notes"),
  notifiedAt: timestamp("notifiedAt"),
  convertedAppointmentId: int("convertedAppointmentId"),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type WaitlistEntry = typeof waitlist.$inferSelect;
export type InsertWaitlistEntry = typeof waitlist.$inferInsert;

// ==================== SHOP SETTINGS ====================
export const shopSettings = mysqlTable("shop_settings", {
  id: int("id").autoincrement().primaryKey(),
  barbershopName: varchar("barbershopName", { length: 255 }).notNull().default("Minha Barbearia"),
  logoUrl: text("logoUrl"),
  phone: varchar("phone", { length: 30 }),
  address: text("address"),
  openTime: varchar("openTime", { length: 5 }).default("09:00").notNull(),
  closeTime: varchar("closeTime", { length: 5 }).default("19:00").notNull(),
  workDays: json("workDays").$type<number[]>(),
  weekSchedule: json("weekSchedule"),
  slotDuration: int("slotDuration").default(30).notNull(),
  currency: varchar("currency", { length: 5 }).default("BRL").notNull(),
  loyaltyEnabled: boolean("loyaltyEnabled").default(true),
  pointsPerReal: int("pointsPerReal").default(1),
  referralEnabled: boolean("referralEnabled").default(true),
  referralBonusPoints: int("referralBonusPoints").default(100),
  referredBonusPoints: int("referredBonusPoints").default(50),
  birthdayBonusEnabled: boolean("birthdayBonusEnabled").default(true),
  birthdayBonusPoints: int("birthdayBonusPoints").default(200),
  customColors: json("customColors"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ShopSettings = typeof shopSettings.$inferSelect;
export type InsertShopSettings = typeof shopSettings.$inferInsert;

// ==================== PRODUCTS (INVENTORY) ====================
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 50 }).notNull(),
  brand: varchar("brand", { length: 100 }),
  sku: varchar("sku", { length: 50 }),
  costPrice: decimal("costPrice", { precision: 10, scale: 2 }).notNull(),
  salePrice: decimal("salePrice", { precision: 10, scale: 2 }).notNull(),
  currentStock: int("currentStock").default(0).notNull(),
  minStock: int("minStock").default(5).notNull(),
  maxStock: int("maxStock"),
  status: mysqlEnum("productStatus", ["active", "inactive", "discontinued"]).default("active").notNull(),
  imageUrl: text("imageUrl"),
  supplier: varchar("supplier", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

// ==================== STOCK MOVEMENTS ====================
export const stockMovements = mysqlTable("stock_movements", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  type: mysqlEnum("movementType", ["purchase", "sale", "adjustment", "transfer_in", "transfer_out", "loss", "return"]).notNull(),
  quantity: int("quantity").notNull(),
  previousStock: int("previousStock").notNull(),
  newStock: int("newStock").notNull(),
  unitCost: decimal("unitCost", { precision: 10, scale: 2 }),
  totalCost: decimal("totalCost", { precision: 10, scale: 2 }),
  reason: text("reason"),
  referenceId: int("referenceId"),
  referenceType: varchar("referenceType", { length: 50 }),
  createdBy: varchar("createdBy", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertStockMovement = typeof stockMovements.$inferInsert;
