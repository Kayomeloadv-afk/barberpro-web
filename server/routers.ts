import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
// NOTE: All procedures are public because the app uses internal PIN-based auth,
// not the Manus OAuth system. The PIN auth is handled client-side.
import * as db from "./db";

// ==================== BARBERS ROUTER ====================
const barbersRouter = router({
  list: publicProcedure.query(() => db.listBarbers()),
  get: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getBarber(input.id)),
  create: publicProcedure.input(z.object({
    name: z.string(),
    phone: z.string(),
    email: z.string().optional(),
    photoUrl: z.string().optional(),
    bio: z.string().optional(),
    specialties: z.array(z.string()).optional(),
    yearsExperience: z.number().optional(),
    instagram: z.string().optional(),
    commissionRate: z.string().default("0"),
    isActive: z.boolean().default(true),
  })).mutation(({ input }) => db.createBarber(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      name: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      photoUrl: z.string().optional(),
      bio: z.string().optional(),
      specialties: z.array(z.string()).optional(),
      yearsExperience: z.number().optional(),
      instagram: z.string().optional(),
      commissionRate: z.string().optional(),
      isActive: z.boolean().optional(),
    }),
  })).mutation(({ input }) => db.updateBarber(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteBarber(input.id)),
});

// ==================== SERVICES ROUTER ====================
const servicesRouter = router({
  list: publicProcedure.query(() => db.listServices()),
  get: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getService(input.id)),
  create: publicProcedure.input(z.object({
    name: z.string(),
    price: z.string(),
    duration: z.number(),
    isActive: z.boolean().default(true),
  })).mutation(({ input }) => db.createService(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      name: z.string().optional(),
      price: z.string().optional(),
      duration: z.number().optional(),
      isActive: z.boolean().optional(),
    }),
  })).mutation(({ input }) => db.updateService(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteService(input.id)),
});

// ==================== CLIENTS ROUTER ====================
const clientsRouter = router({
  list: publicProcedure.query(() => db.listClients()),
  get: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getClient(input.id)),
  create: publicProcedure.input(z.object({
    name: z.string(),
    phone: z.string(),
    email: z.string().optional(),
    birthDate: z.string().optional(),
    photoUrl: z.string().optional(),
    instagramHandle: z.string().optional(),
    instagramPhotoUrl: z.string().optional(),
    instagramAnalysis: z.any().optional(),
    otherSocialMedia: z.any().optional(),
    notes: z.string().optional(),
    loyaltyPoints: z.number().default(0),
    referralCode: z.string().optional(),
    referredBy: z.number().optional(),
  })).mutation(({ input }) => db.createClient(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      name: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      birthDate: z.string().optional(),
      photoUrl: z.string().optional(),
      instagramHandle: z.string().optional(),
      instagramPhotoUrl: z.string().optional(),
      instagramAnalysis: z.any().optional(),
      otherSocialMedia: z.any().optional(),
      notes: z.string().optional(),
      loyaltyPoints: z.number().optional(),
      referralCode: z.string().optional(),
      referredBy: z.number().optional(),
      birthdayBonusYear: z.number().optional(),
    }),
  })).mutation(({ input }) => db.updateClient(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteClient(input.id)),
});

// ==================== APPOINTMENTS ROUTER ====================
const appointmentsRouter = router({
  list: publicProcedure.input(z.object({
    date: z.string().optional(),
    barberId: z.number().optional(),
    status: z.string().optional(),
  }).optional()).query(({ input }) => db.listAppointments(input)),
  get: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getAppointment(input.id)),
  create: publicProcedure.input(z.object({
    clientId: z.number(),
    barberId: z.number(),
    serviceIds: z.array(z.number()),
    date: z.string(),
    time: z.string(),
    status: z.enum(["scheduled", "confirmed", "completed", "cancelled"]).default("scheduled"),
    totalPrice: z.string(),
    notes: z.string().optional(),
    recurringId: z.number().optional(),
  })).mutation(({ input }) => db.createAppointment(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      clientId: z.number().optional(),
      barberId: z.number().optional(),
      serviceIds: z.array(z.number()).optional(),
      date: z.string().optional(),
      time: z.string().optional(),
      status: z.enum(["scheduled", "confirmed", "completed", "cancelled"]).optional(),
      totalPrice: z.string().optional(),
      notes: z.string().optional(),
    }),
  })).mutation(({ input }) => db.updateAppointment(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteAppointment(input.id)),
});

// ==================== RECURRING APPOINTMENTS ROUTER ====================
const recurringAppointmentsRouter = router({
  list: publicProcedure.query(() => db.listRecurringAppointments()),
  create: publicProcedure.input(z.object({
    clientId: z.number(),
    barberId: z.number(),
    serviceIds: z.array(z.number()),
    time: z.string(),
    dayOfWeek: z.number(),
    interval: z.enum(["weekly", "biweekly", "triweekly", "monthly"]),
    totalPrice: z.string(),
    notes: z.string().optional(),
    startDate: z.string(),
    endDate: z.string().optional(),
    isActive: z.boolean().default(true),
  })).mutation(({ input }) => db.createRecurringAppointment(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      isActive: z.boolean().optional(),
      endDate: z.string().optional(),
    }),
  })).mutation(({ input }) => db.updateRecurringAppointment(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteRecurringAppointment(input.id)),
});

// ==================== FINANCIAL RECORDS ROUTER ====================
const financialRouter = router({
  list: publicProcedure.input(z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    type: z.string().optional(),
  }).optional()).query(({ input }) => db.listFinancialRecords(input)),
  create: publicProcedure.input(z.object({
    type: z.enum(["income", "expense"]),
    category: z.string(),
    amount: z.string(),
    description: z.string().optional(),
    appointmentId: z.number().optional(),
    barberId: z.number().optional(),
    paymentMethod: z.enum(["cash", "card", "pix", "stripe", "other"]).optional(),
    paymentLinkId: z.string().optional(),
    date: z.string(),
    isRecurring: z.boolean().default(false),
    recurrenceType: z.enum(["none", "weekly", "monthly", "yearly"]).optional(),
    recurrenceEndDate: z.string().optional(),
    parentRecordId: z.number().optional(),
  })).mutation(({ input }) => db.createFinancialRecord(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      type: z.enum(["income", "expense"]).optional(),
      category: z.string().optional(),
      amount: z.string().optional(),
      description: z.string().optional(),
      paymentMethod: z.enum(["cash", "card", "pix", "stripe", "other"]).optional(),
      date: z.string().optional(),
      isRecurring: z.boolean().optional(),
      recurrenceType: z.enum(["none", "weekly", "monthly", "yearly"]).optional(),
      recurrenceEndDate: z.string().optional(),
    }),
  })).mutation(({ input }) => db.updateFinancialRecord(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteFinancialRecord(input.id)),
});

// ==================== COMMISSIONS ROUTER ====================
const commissionsRouter = router({
  list: publicProcedure.input(z.object({
    barberId: z.number().optional(),
    period: z.string().optional(),
  }).optional()).query(({ input }) => db.listCommissions(input)),
  create: publicProcedure.input(z.object({
    barberId: z.number(),
    period: z.string(),
    totalSales: z.string(),
    commissionRate: z.string(),
    commissionAmount: z.string(),
    status: z.enum(["pending", "paid"]).default("pending"),
    paidAt: z.string().optional(),
  })).mutation(({ input }) => {
    const data: any = { ...input };
    if (data.paidAt) data.paidAt = new Date(data.paidAt);
    return db.createCommission(data);
  }),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      status: z.enum(["pending", "paid"]).optional(),
      paidAt: z.string().optional(),
    }),
  })).mutation(({ input }) => {
    const data: any = { ...input.data };
    if (data.paidAt) data.paidAt = new Date(data.paidAt);
    return db.updateCommission(input.id, data);
  }),
});

// ==================== PARTNERS ROUTER ====================
const partnersRouter = router({
  list: publicProcedure.query(() => db.listPartners()),
  create: publicProcedure.input(z.object({
    name: z.string(),
    sharePercentage: z.string(),
    isActive: z.boolean().default(true),
  })).mutation(({ input }) => db.createPartner(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      name: z.string().optional(),
      sharePercentage: z.string().optional(),
      isActive: z.boolean().optional(),
    }),
  })).mutation(({ input }) => db.updatePartner(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deletePartner(input.id)),
});

// ==================== PROFIT DISTRIBUTIONS ROUTER ====================
const profitDistributionsRouter = router({
  list: publicProcedure.query(() => db.listProfitDistributions()),
  create: publicProcedure.input(z.object({
    period: z.string(),
    totalRevenue: z.string(),
    totalExpenses: z.string(),
    totalCommissions: z.string(),
    netProfit: z.string(),
    distributions: z.array(z.object({ partnerId: z.number(), amount: z.number() })),
    status: z.enum(["calculated", "distributed"]).default("calculated"),
    distributedAt: z.string().optional(),
  })).mutation(({ input }) => {
    const data: any = { ...input };
    if (data.distributedAt) data.distributedAt = new Date(data.distributedAt);
    return db.createProfitDistribution(data);
  }),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      status: z.enum(["calculated", "distributed"]).optional(),
      distributedAt: z.string().optional(),
    }),
  })).mutation(({ input }) => {
    const data: any = { ...input.data };
    if (data.distributedAt) data.distributedAt = new Date(data.distributedAt);
    return db.updateProfitDistribution(input.id, data);
  }),
});

// ==================== LOYALTY ROUTER ====================
const loyaltyRouter = router({
  rewards: router({
    list: publicProcedure.query(() => db.listLoyaltyRewards()),
    create: publicProcedure.input(z.object({
      name: z.string(),
      description: z.string().optional(),
      pointsCost: z.number(),
      type: z.enum(["discount", "free_service", "gift"]),
      discountValue: z.string().optional(),
      discountType: z.enum(["fixed", "percentage"]).optional(),
      serviceId: z.number().optional(),
      isActive: z.boolean().default(true),
    })).mutation(({ input }) => db.createLoyaltyReward(input)),
    update: publicProcedure.input(z.object({
      id: z.number(),
      data: z.object({
        name: z.string().optional(),
        description: z.string().optional(),
        pointsCost: z.number().optional(),
        isActive: z.boolean().optional(),
      }),
    })).mutation(({ input }) => db.updateLoyaltyReward(input.id, input.data)),
    delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteLoyaltyReward(input.id)),
  }),
  transactions: router({
    list: publicProcedure.input(z.object({ clientId: z.number().optional() }).optional()).query(({ input }) => db.listPointsTransactions(input?.clientId)),
    create: publicProcedure.input(z.object({
      clientId: z.number(),
      type: z.enum(["earned", "redeemed", "expired", "bonus", "adjusted", "referral", "birthday"]),
      points: z.number(),
      description: z.string().optional(),
      appointmentId: z.number().optional(),
      rewardId: z.number().optional(),
      referralId: z.number().optional(),
    })).mutation(({ input }) => db.createPointsTransaction(input)),
  }),
  redemptions: router({
    list: publicProcedure.input(z.object({ clientId: z.number().optional() }).optional()).query(({ input }) => db.listRewardRedemptions(input?.clientId)),
    create: publicProcedure.input(z.object({
      clientId: z.number(),
      rewardId: z.number(),
      pointsUsed: z.number(),
      expiresAt: z.string(),
    })).mutation(({ input }) => {
      const data: any = { ...input, expiresAt: new Date(input.expiresAt) };
      return db.createRewardRedemption(data);
    }),
    update: publicProcedure.input(z.object({
      id: z.number(),
      data: z.object({
        status: z.enum(["pending", "used", "expired"]).optional(),
        usedAt: z.string().optional(),
      }),
    })).mutation(({ input }) => {
      const data: any = { ...input.data };
      if (data.usedAt) data.usedAt = new Date(data.usedAt);
      return db.updateRewardRedemption(input.id, data);
    }),
  }),
});

// ==================== REFERRALS ROUTER ====================
const referralsRouter = router({
  list: publicProcedure.query(() => db.listReferrals()),
  create: publicProcedure.input(z.object({
    referrerId: z.number(),
    referredId: z.number(),
  })).mutation(({ input }) => db.createReferral(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      status: z.enum(["pending", "completed", "expired"]).optional(),
      referrerBonusAwarded: z.boolean().optional(),
      referredBonusAwarded: z.boolean().optional(),
      completedAt: z.string().optional(),
    }),
  })).mutation(({ input }) => {
    const data: any = { ...input.data };
    if (data.completedAt) data.completedAt = new Date(data.completedAt);
    return db.updateReferral(input.id, data);
  }),
});

// ==================== REVIEWS ROUTER ====================
const reviewsRouter = router({
  list: publicProcedure.input(z.object({ barberId: z.number().optional() }).optional()).query(({ input }) => db.listServiceReviews(input?.barberId)),
  create: publicProcedure.input(z.object({
    appointmentId: z.number(),
    clientId: z.number(),
    barberId: z.number(),
    rating: z.number(),
    comment: z.string().optional(),
    serviceQuality: z.number(),
    punctuality: z.number(),
    cleanliness: z.number(),
    wouldRecommend: z.boolean().default(true),
  })).mutation(({ input }) => db.createServiceReview(input)),
});

// ==================== PHOTOS ROUTER ====================
const photosRouter = router({
  list: publicProcedure.input(z.object({ barberId: z.number().optional() }).optional()).query(({ input }) => db.listHaircutPhotos(input?.barberId)),
  create: publicProcedure.input(z.object({
    photoUrl: z.string(),
    clientId: z.number().optional(),
    barberId: z.number(),
    appointmentId: z.number().optional(),
    category: z.string(),
    tags: z.array(z.string()).optional(),
    description: z.string().optional(),
    isFeatured: z.boolean().default(false),
  })).mutation(({ input }) => db.createHaircutPhoto(input)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteHaircutPhoto(input.id)),
});

// ==================== WAITLIST ROUTER ====================
const waitlistRouter = router({
  list: publicProcedure.query(() => db.listWaitlist()),
  create: publicProcedure.input(z.object({
    clientId: z.number(),
    barberId: z.number().optional(),
    serviceIds: z.array(z.number()),
    preferredDate: z.string(),
    preferredTimeStart: z.string().optional(),
    preferredTimeEnd: z.string().optional(),
    flexibleDate: z.boolean().default(false),
    flexibleBarber: z.boolean().default(false),
    priority: z.enum(["normal", "high", "vip"]).default("normal"),
    notes: z.string().optional(),
    expiresAt: z.string(),
  })).mutation(({ input }) => {
    const data: any = { ...input, expiresAt: new Date(input.expiresAt) };
    return db.createWaitlistEntry(data);
  }),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      status: z.enum(["waiting", "notified", "converted", "expired", "cancelled"]).optional(),
      notifiedAt: z.string().optional(),
      convertedAppointmentId: z.number().optional(),
    }),
  })).mutation(({ input }) => {
    const data: any = { ...input.data };
    if (data.notifiedAt) data.notifiedAt = new Date(data.notifiedAt);
    return db.updateWaitlistEntry(input.id, data);
  }),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteWaitlistEntry(input.id)),
});

// ==================== SETTINGS ROUTER ====================
const settingsRouter = router({
  get: publicProcedure.query(() => db.getShopSettings()),
  update: publicProcedure.input(z.object({
    barbershopName: z.string().optional(),
    logoUrl: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    openTime: z.string().optional(),
    closeTime: z.string().optional(),
    workDays: z.array(z.number()).optional(),
    weekSchedule: z.any().optional(),
    slotDuration: z.number().optional(),
    currency: z.string().optional(),
    loyaltyEnabled: z.boolean().optional(),
    pointsPerReal: z.number().optional(),
    referralEnabled: z.boolean().optional(),
    referralBonusPoints: z.number().optional(),
    referredBonusPoints: z.number().optional(),
    birthdayBonusEnabled: z.boolean().optional(),
    birthdayBonusPoints: z.number().optional(),
    customColors: z.any().optional(),
  })).mutation(({ input }) => db.updateShopSettings(input)),
});

// ==================== PRODUCTS ROUTER ====================
const productsRouter = router({
  list: publicProcedure.query(() => db.listProducts()),
  get: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getProduct(input.id)),
  create: publicProcedure.input(z.object({
    name: z.string(),
    description: z.string().optional(),
    category: z.string(),
    brand: z.string().optional(),
    sku: z.string().optional(),
    costPrice: z.string(),
    salePrice: z.string(),
    currentStock: z.number().default(0),
    minStock: z.number().default(5),
    maxStock: z.number().optional(),
    status: z.enum(["active", "inactive", "discontinued"]).default("active"),
    imageUrl: z.string().optional(),
    supplier: z.string().optional(),
  })).mutation(({ input }) => db.createProduct(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      name: z.string().optional(),
      description: z.string().optional(),
      category: z.string().optional(),
      brand: z.string().optional(),
      sku: z.string().optional(),
      costPrice: z.string().optional(),
      salePrice: z.string().optional(),
      currentStock: z.number().optional(),
      minStock: z.number().optional(),
      maxStock: z.number().optional(),
      status: z.enum(["active", "inactive", "discontinued"]).optional(),
      imageUrl: z.string().optional(),
      supplier: z.string().optional(),
    }),
  })).mutation(({ input }) => db.updateProduct(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteProduct(input.id)),
  movements: router({
    list: publicProcedure.input(z.object({ productId: z.number().optional() }).optional()).query(({ input }) => db.listStockMovements(input?.productId)),
    create: publicProcedure.input(z.object({
      productId: z.number(),
      type: z.enum(["purchase", "sale", "adjustment", "transfer_in", "transfer_out", "loss", "return"]),
      quantity: z.number(),
      previousStock: z.number(),
      newStock: z.number(),
      unitCost: z.string().optional(),
      totalCost: z.string().optional(),
      reason: z.string().optional(),
      referenceId: z.number().optional(),
      referenceType: z.string().optional(),
      createdBy: z.string().optional(),
    })).mutation(({ input }) => db.createStockMovement(input)),
  }),
});

// ==================== APP USERS ROUTER ====================
const appUsersRouter = router({
  list: publicProcedure.query(() => db.listAppUsers()),
  get: publicProcedure.input(z.object({ id: z.number() })).query(({ input }) => db.getAppUser(input.id)),
  create: publicProcedure.input(z.object({
    name: z.string(),
    role: z.enum(["manager", "assistant", "barber"]),
    pin: z.string(),
    barberId: z.number().optional(),
    isActive: z.boolean().default(true),
  })).mutation(({ input }) => db.createAppUser(input)),
  update: publicProcedure.input(z.object({
    id: z.number(),
    data: z.object({
      name: z.string().optional(),
      role: z.enum(["manager", "assistant", "barber"]).optional(),
      pin: z.string().optional(),
      barberId: z.number().optional(),
      isActive: z.boolean().optional(),
    }),
  })).mutation(({ input }) => db.updateAppUser(input.id, input.data)),
  delete: publicProcedure.input(z.object({ id: z.number() })).mutation(({ input }) => db.deleteAppUser(input.id)),
});

// ==================== MAIN APP ROUTER ====================
export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  appUsers: appUsersRouter,
  barbers: barbersRouter,
  services: servicesRouter,
  clients: clientsRouter,
  appointments: appointmentsRouter,
  recurringAppointments: recurringAppointmentsRouter,
  financial: financialRouter,
  commissions: commissionsRouter,
  partners: partnersRouter,
  profitDistributions: profitDistributionsRouter,
  loyalty: loyaltyRouter,
  referrals: referralsRouter,
  reviews: reviewsRouter,
  photos: photosRouter,
  waitlist: waitlistRouter,
  settings: settingsRouter,
  products: productsRouter,
});

export type AppRouter = typeof appRouter;
