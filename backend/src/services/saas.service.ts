  import prisma from '../lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export const SUBSCRIPTION_PLANS: Record<string, any> = {
  TRIAL: {
    id: 'TRIAL',
    name: '24-Hour Free Trial',
    priceInr: 0,
    maxBranches: 1,
    maxPrinters: 1,
    printsLimit: 10,
    trialHours: 24,
    features: ['Customer QR Upload', 'Counter POS'],
  },
  STARTER: {
    id: 'STARTER',
    name: 'Starter Plan',
    priceInr: 499,
    maxBranches: 1,
    maxPrinters: 2,
    printsLimit: 500,
    features: ['Customer QR', 'Counter POS', 'Daily Cash Shift'],
  },
  PRO: {
    id: 'PRO',
    name: 'Pro Shop Plan',
    priceInr: 1299,
    maxBranches: 3,
    maxPrinters: 10,
    printsLimit: 99999,
    features: [
      'Customer QR',
      'Counter POS',
      'Photo Studio & Sheet Packing',
      'Document Studio PDF Tools',
      'Windows Auto-Print Agent',
    ],
  },
  ENTERPRISE: {
    id: 'ENTERPRISE',
    name: 'Enterprise Multi-Branch',
    priceInr: 3499,
    maxBranches: 20,
    maxPrinters: 50,
    printsLimit: 99999,
    features: [
      'All Pro Features',
      'White-label Custom Domain',
      'Priority Phone Support',
      'Dedicated Account Manager',
    ],
  },
  LIFETIME: {
    id: 'LIFETIME',
    name: 'Lifetime License',
    priceInr: 1499,
    maxBranches: 5,
    maxPrinters: 20,
    printsLimit: 99999,
    features: [
      'Unlimited prints forever',
      'Zero monthly or annual renewals',
      'Windows Auto-Print Spooler Agent',
    ],
  },
};

export interface PlanCapabilities {
  multiPrinter: boolean;
  counterApproval: boolean;
  fastSync: boolean;
  voiceSoundbox: boolean;
  counterPos: boolean;
  photoStudio: boolean;
  gstInvoicing: boolean;
  customBranding: boolean;
  whatsappAlerts: boolean;
  maxCounters: number;
}

export const DEFAULT_PLAN_CAPABILITIES: Record<string, PlanCapabilities> = {
  STANDARD: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: false,
    whatsappAlerts: true,
    maxCounters: 3,
  },
  TRIAL: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: true,
    whatsappAlerts: true,
    maxCounters: 1,
  },
  STARTER: {
    multiPrinter: false,
    counterApproval: false,
    fastSync: false,
    voiceSoundbox: false,
    counterPos: false,
    photoStudio: false,
    gstInvoicing: false,
    customBranding: false,
    whatsappAlerts: true,
    maxCounters: 1,
  },
  PRO: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: false,
    customBranding: false,
    whatsappAlerts: true,
    maxCounters: 3,
  },
  ENTERPRISE: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: true,
    whatsappAlerts: true,
    maxCounters: 5,
  },
  LIFETIME: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: true,
    whatsappAlerts: true,
    maxCounters: 5,
  },
};

export function resolvePlanCapabilities(planKey: string, rawCaps?: Partial<PlanCapabilities> | null): PlanCapabilities {
  const key = (planKey || 'TRIAL').toUpperCase();
  const base: PlanCapabilities = DEFAULT_PLAN_CAPABILITIES[key] || {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: false,
    customBranding: false,
    whatsappAlerts: true,
    maxCounters: 2,
  };

  if (!rawCaps || typeof rawCaps !== 'object') {
    return { ...base };
  }

  return {
    multiPrinter: rawCaps.multiPrinter !== undefined ? Boolean(rawCaps.multiPrinter) : base.multiPrinter,
    counterApproval: rawCaps.counterApproval !== undefined ? Boolean(rawCaps.counterApproval) : base.counterApproval,
    fastSync: rawCaps.fastSync !== undefined ? Boolean(rawCaps.fastSync) : base.fastSync,
    voiceSoundbox: rawCaps.voiceSoundbox !== undefined ? Boolean(rawCaps.voiceSoundbox) : base.voiceSoundbox,
    counterPos: rawCaps.counterPos !== undefined ? Boolean(rawCaps.counterPos) : base.counterPos,
    photoStudio: rawCaps.photoStudio !== undefined ? Boolean(rawCaps.photoStudio) : base.photoStudio,
    gstInvoicing: rawCaps.gstInvoicing !== undefined ? Boolean(rawCaps.gstInvoicing) : base.gstInvoicing,
    customBranding: rawCaps.customBranding !== undefined ? Boolean(rawCaps.customBranding) : base.customBranding,
    whatsappAlerts: rawCaps.whatsappAlerts !== undefined ? Boolean(rawCaps.whatsappAlerts) : base.whatsappAlerts,
    maxCounters: Math.max(1, Number(rawCaps.maxCounters ?? base.maxCounters) || 1),
  };
}

export const DEFAULT_PRICING_CMS: any = {
  plans: {
    TRIAL: {
      name: '24-Hour Free Trial',
      key: 'TRIAL',
      priceMonthly: 0,
      priceYearly: 0,
      printsLimit: 10,
      trialHours: 24,
      description: '24-Hour evaluation window with 10 test prints',
      badge: '24h Free Trial',
      capabilities: { ...DEFAULT_PLAN_CAPABILITIES.TRIAL },
      features: [
        'Up to 10 test prints',
        '24 hours active window',
        'Windows Print Agent spooler',
        'Basic QR code ordering',
      ],
    },
    STARTER: {
      name: 'Monthly Starter',
      key: 'STARTER',
      priceMonthly: 249,
      priceYearly: 1999,
      printsLimit: 500,
      description: 'For small local xerox shops',
      badge: 'Basic',
      capabilities: { ...DEFAULT_PLAN_CAPABILITIES.STARTER },
      features: [
        'Up to 500 prints / month',
        '1 Counter PC Agent',
        'WhatsApp & QR ordering',
        'Audio sound box alerts',
      ],
    },
    PRO: {
      name: 'Pro Super Suite',
      key: 'PRO',
      priceMonthly: 499,
      priceYearly: 799,
      printsLimit: 99999,
      description: 'High volume cyber cafe & schools',
      badge: '★ Most Popular · Unlimited',
      isPopular: true,
      capabilities: { ...DEFAULT_PLAN_CAPABILITIES.PRO },
      features: [
        '100% UNLIMITED PRINTS',
        'Multi-Printer (B&W + Color) Spooler',
        'Counter Approval (Cash & Paid)',
        'Ultra-fast 0.5s Cloud Print Sync',
        'Hindi & English Voice Soundbox',
        '24/7 Priority WhatsApp Support',
      ],
    },
    ENTERPRISE: {
      name: 'Premium Suite',
      key: 'ENTERPRISE',
      priceMonthly: 889,
      priceYearly: 1999,
      printsLimit: 99999,
      description: 'Multi-branch franchises & colleges',
      badge: 'VIP Franchise',
      capabilities: { ...DEFAULT_PLAN_CAPABILITIES.ENTERPRISE },
      features: [
        'Unlimited prints across all branches',
        'Up to 5 Shop Counters',
        'Custom Shop Logo & Domain',
        'Automated GST Invoicing',
        'Dedicated Account Manager',
      ],
    },
    LIFETIME: {
      name: 'Lifetime License',
      key: 'LIFETIME',
      priceMonthly: 1499,
      priceYearly: 1499,
      printsLimit: 99999,
      description: 'Single one-time payment for independent cyber cafe',
      badge: '★ Lifetime VIP',
      capabilities: { ...DEFAULT_PLAN_CAPABILITIES.LIFETIME },
      features: [
        'Unlimited prints forever',
        'Zero monthly or annual renewals',
        'Windows Auto-Print Spooler Agent',
        'Counter POS & Photo Studio',
        'All future updates included',
      ],
    },
  },
  windows: {
    monthly: 249,
    pro: 499,
    lifetime: 1499,
    starterPrints: 500,
    trialPrints: 10,
    trialHours: 24,
  },
  android: {
    monthly: 199,
    sixMonths: 899,
    yearly: 1399,
  },
  international: {
    monthlyUsd: 4.99,
  },
  branding: {
    brandName: 'PrintHub Pro',
    tagline: 'India-First Automatic QR Print Shop Platform',
    domainUrl: 'www.printhubpro.in',
    supportPhone: '+91 84048 32414',
    supportEmail: 'support@printhubpro.in',
  },
  broadcastNotice: '🔥 All-India 50% Startup Discount Active on PrintHub Pro Plans!',
  supportTickets: [
    { id: 'TICK-101', shopCode: 'HAEZ-54', shopName: 'haezal cleaning', issue: 'Print trial extension inquiry', status: 'OPEN', time: '10 mins ago' },
    { id: 'TICK-102', shopCode: 'CHAN-12', shopName: 'Chandan Cyber Cafe', issue: 'Need PVC Card CR-80 custom overlay setting', status: 'RESOLVED', time: '1 hour ago' },
    { id: 'TICK-103', shopCode: 'CAMPUS-02', shopName: 'Delhi University Xerox', issue: 'Inquiry about 5-printer LAN license', status: 'OPEN', time: '2 hours ago' },
  ],
  coupons: [
    { id: 'c1', code: 'STARTUP50', discountPercent: 50, discountAmount: 0, validUntil: '2026-12-31', plan: 'PRO', usesCount: 14, active: true },
    { id: 'c2', code: 'FLAT100', discountPercent: 0, discountAmount: 100, validUntil: '2026-12-31', plan: 'ALL', usesCount: 28, active: true },
    { id: 'c3', code: 'FREE10PRINTS', discountPercent: 100, discountAmount: 0, validUntil: '2026-12-31', plan: 'TRIAL', usesCount: 85, active: true },
  ],
  globalRates: {
    platformCommissionPercent: 0,
    platformFixedFeePerOrder: 0.0,
    defaultRates: {
      bwSingle: 2.0,
      bwDouble: 3.0,
      colorSingle: 10.0,
      colorGlossy: 20.0,
      photo4x6: 20.0,
      pvcCard: 50.0,
      passport8Pack: 30.0,
    },
    allowCash: true,
    allowOnline: true,
    enforceCounterApproval: false,
  },
  releases: {
    currentVersion: 'v3.7.0',
    channel: 'STABLE',
    releaseDate: '2026-12-10',
    minSupportedVersion: 'v3.0.0',
    forceUpdate: false,
    releaseNotes: 'Upgraded to Windows PC Software v3.7.0: Local Hardware Bridge (127.0.0.1:41999) for automatic USB/LAN printer discovery, System Tray + Start Menu launcher, Persistent Cloud Config, and 1-Click OTA Version Auto-Updater.',
    downloadUrl: '/downloads/PrintAgent-Setup.exe',
    standaloneUrl: '/downloads/PrintAgent.exe',
  },
  subscriptions: [],
  auditLogs: [],
};

export class SaasService {
  static async getPlatformPricingCms(): Promise<any> {
    const base = JSON.parse(JSON.stringify(DEFAULT_PRICING_CMS));
    try {
      const row = await prisma.platformConfig.findUnique({ where: { key: 'pricing_cms' } });
      const rawPlans = row?.value ? JSON.parse(row.value)?.plans : null;
      const saved = row?.value ? JSON.parse(row.value) : {};
      const mergedPlansSrc = rawPlans && Object.keys(rawPlans).length > 0 ? rawPlans : base.plans;
      const normalizedPlans: Record<string, any> = {};
      for (const [k, p] of Object.entries<any>(mergedPlansSrc)) {
        const key = (p?.key || k).toUpperCase();
        normalizedPlans[key] = {
          ...(base.plans[key] || {}),
          ...p,
          key,
          capabilities: resolvePlanCapabilities(key, p?.capabilities),
        };
      }
      if (!row?.value) {
        return { ...base, plans: normalizedPlans };
      }
      return {
        ...base,
        ...saved,
        plans: normalizedPlans,
        windows: { ...base.windows, ...(saved.windows || {}) },
        android: { ...base.android, ...(saved.android || {}) },
        international: { ...base.international, ...(saved.international || {}) },
        branding: { ...base.branding, ...(saved.branding || {}) },
        globalRates: { ...base.globalRates, ...(saved.globalRates || {}) },
        releases:
          saved.releases?.currentVersion === 'v3.6.0' &&
          saved.releases?.downloadUrl === '/downloads/PrintAgent-v3.6-Setup.exe'
            ? base.releases
            : { ...base.releases, ...(saved.releases || {}) },
      };
    } catch {
      return base;
    }
  }

  static async savePlatformPricingCms(data: any): Promise<any> {
    const serialized = JSON.stringify(data);
    await prisma.platformConfig.upsert({
      where: { key: 'pricing_cms' },
      create: { key: 'pricing_cms', value: serialized },
      update: { value: serialized },
    });
    return data;
  }

  static async resolvePlanSpec(planKey: string): Promise<any | null> {
    const key = (planKey || 'TRIAL').toUpperCase();
    const cms = await this.getPlatformPricingCms();
    if (cms.plans?.[key]) return cms.plans[key];
    const fallback = SUBSCRIPTION_PLANS[key] || null;
    if (!fallback) return null;
    return {
      ...fallback,
      capabilities: resolvePlanCapabilities(key, fallback.capabilities),
    };
  }

  static async checkTenantCapability(tenantId: string, capKey: keyof PlanCapabilities) {
    const sub = await this.checkTenantSubscription(tenantId);
    if (sub.isExpired) {
      return {
        allowed: false,
        isExpired: true,
        upgradeRequired: true,
        plan: sub.plan,
        planName: sub.planName || sub.plan,
        requiredCapability: capKey,
        capabilities: sub.capabilities,
        error: 'दुकान का प्लान समाप्त हो चुका है। कृपया प्लान रिन्यू या अपग्रेड करें।',
      };
    }

    const val = (sub.capabilities as any)?.[capKey];
    const allowed = typeof val === 'number' ? val > 0 : Boolean(val);
    return {
      allowed,
      isExpired: false,
      upgradeRequired: !allowed,
      plan: sub.plan,
      planName: sub.planName || sub.plan,
      requiredCapability: capKey,
      capabilities: sub.capabilities,
      error: allowed
        ? undefined
        : `यह फीचर आपके वर्तमान "${sub.planName || sub.plan}" प्लान में शामिल नहीं है। इसे अनलॉक करने के लिए प्लान अपग्रेड करें।`,
    };
  }

  /**
   * 1. Super Admin Platform-Wide Telemetry
   */
  static async getPlatformOverview() {
    const totalTenants = await prisma.tenant.count();
    const activeTenants = await prisma.tenant.count({ where: { status: 'ACTIVE' } });
    const totalShops = await prisma.shop.count();
    const totalBranches = await prisma.branch.count();
    const totalPrinters = await prisma.printer.count();
    const totalOrders = await prisma.customerOrder.count();

    // Total GMV (Gross Merchandise Value of prints processed)
    const orders = await prisma.customerOrder.findMany({
      where: { paymentStatus: 'PAID' },
      select: { grandTotal: true },
    });
    const totalPlatformGmv = orders.reduce((sum, o) => sum + o.grandTotal, 0);

    // Approximate Monthly Recurring Revenue (MRR) based on tenant plans
    const allTenants = await prisma.tenant.findMany({
      select: { plan: true, status: true },
    });

    let mrrInr = 0;
    allTenants.forEach((t) => {
      if (t.status === 'ACTIVE') {
        const plan = (SUBSCRIPTION_PLANS as any)[t.plan];
        if (plan) mrrInr += plan.priceInr;
      }
    });

    return {
      totalTenants,
      activeTenants,
      totalShops,
      totalBranches,
      totalPrinters,
      totalOrders,
      totalPlatformGmv,
      estimatedMrrInr: mrrInr,
    };
  }

  /**
   * 2. Update Tenant Plan & Trigger Reseller Commission Attribution
   */
  static async updateTenantPlan(tenantId: string, newPlan: string, status?: string) {
    const cleanId = (tenantId || '').trim();
    let tenant = await prisma.tenant
      .findUnique({
        where: { id: cleanId },
        include: { partner: true },
      })
      .catch(() => null);

    if (!tenant) {
      const shop = await prisma.shop
        .findFirst({
          where: { OR: [{ id: cleanId }, { shopCode: cleanId.toUpperCase() }, { shopCode: cleanId }] },
          include: { tenant: { include: { partner: true } } },
        })
        .catch(() => null);
      if (shop?.tenant) tenant = shop.tenant;
    }

    if (!tenant) {
      throw new Error('Tenant not found');
    }

    const targetPlan = (newPlan || tenant.plan || 'TRIAL').toUpperCase();
    const effectiveStatus = status || 'ACTIVE';
    const shouldResetCycle =
      targetPlan === 'TRIAL' ||
      tenant.status === 'EXPIRED' ||
      tenant.status === 'TRIAL_EXPIRED' ||
      targetPlan !== (tenant.plan || '').toUpperCase();

    const updated = await prisma.tenant.update({
      where: { id: tenant.id },
      data: {
        plan: targetPlan,
        status: effectiveStatus,
        ...(shouldResetCycle && effectiveStatus === 'ACTIVE' ? { createdAt: new Date() } : {}),
      },
      include: {
        partner: true,
        shops: true,
      },
    });

    // Sync into PlatformConfig subscriptions ledger only if a pricing_cms record exists & has matching shop entry
    try {
      const existingRow = await prisma.platformConfig.findUnique({ where: { key: 'pricing_cms' } });
      if (existingRow?.value) {
        const cms = await this.getPlatformPricingCms();
        const spec = cms?.plans?.[targetPlan];
        const shopCodes = (updated.shops || []).map((s) => s.shopCode);
        let dirty = false;
        if (Array.isArray(cms?.subscriptions) && shopCodes.length > 0) {
          cms.subscriptions.forEach((s: any) => {
            if (shopCodes.includes(s.shopCode)) {
              s.plan = targetPlan;
              s.status = effectiveStatus;
              if (spec) s.amount = Number(spec.priceYearly ?? spec.priceMonthly ?? s.amount ?? 0);
              dirty = true;
            }
          });
        }
        if (dirty) {
          await this.savePlatformPricingCms(cms);
        }
      }
    } catch {}

    // If tenant has an attributed reseller partner and plan has a price > 0
    const key = newPlan.toUpperCase();
    const savedCmsRow = await prisma.platformConfig.findUnique({ where: { key: 'pricing_cms' } }).catch(() => null);
    let planPrice = 0;
    if (savedCmsRow?.value) {
      try {
        const parsed = JSON.parse(savedCmsRow.value);
        const cmsPlan = parsed?.plans?.[key];
        if (cmsPlan) {
          planPrice = Number(cmsPlan.priceInr ?? cmsPlan.priceYearly ?? cmsPlan.priceMonthly ?? 0);
        }
      } catch {}
    }
    if (!planPrice) {
      const fallbackSpec = SUBSCRIPTION_PLANS[key] || (await this.resolvePlanSpec(key));
      planPrice = Number(fallbackSpec?.priceInr ?? fallbackSpec?.priceYearly ?? fallbackSpec?.priceMonthly ?? 0);
    }
    if (tenant.partner && planPrice > 0) {
      const commissionRate = tenant.partner.commissionRate || 0.20; // 20% default
      const commissionAmount = parseFloat((planPrice * commissionRate).toFixed(2));

      // Record in Immutable Commission Ledger
      await prisma.commissionRecord.create({
        data: {
          partnerId: tenant.partner.id,
          tenantId: tenant.id,
          subscriptionAmount: planPrice,
          commissionAmount,
          status: 'APPROVED',
        },
      });

      // Update partner total earned and eligible payout balance
      await prisma.partner.update({
        where: { id: tenant.partner.id },
        data: {
          totalEarned: { increment: commissionAmount },
          payoutEligibleBalance: { increment: commissionAmount },
        },
      });
    }

    return updated;
  }

  /**
   * 3. Register Reseller Partner
   */
  static async registerPartner(input: {
    name: string;
    email: string;
    partnerCode: string;
    brandName?: string;
    customDomain?: string;
    commissionRate?: number;
  }) {
    return await prisma.partner.create({
      data: {
        name: input.name,
        email: input.email,
        partnerCode: input.partnerCode.toUpperCase(),
        brandName: input.brandName || input.name,
        customDomain: input.customDomain || null,
        commissionRate: input.commissionRate || 0.20,
      },
    });
  }

  /**
   * 4. Request Partner Commission Payout
   */
  static async requestPayout(partnerId: string, amount: number, payoutAccount: string) {
    const partner = await prisma.partner.findUnique({
      where: { id: partnerId },
    });

    if (!partner) {
      throw new Error('Partner not found');
    }

    if (amount > partner.payoutEligibleBalance) {
      throw new Error(`Requested amount ₹${amount} exceeds eligible balance ₹${partner.payoutEligibleBalance}`);
    }

    if (amount < 500) {
      throw new Error('Minimum payout threshold is ₹500');
    }

    // Deduct eligible balance & create payout request
    const payout = await prisma.partnerPayout.create({
      data: {
        partnerId,
        amount,
        payoutAccount,
        status: 'REQUESTED',
      },
    });

    await prisma.partner.update({
      where: { id: partnerId },
      data: {
        payoutEligibleBalance: { decrement: amount },
      },
    });

    return payout;
  }

  /**
   * 5. Super Admin Approves Payout
   */
  static async approvePayout(payoutId: string, notes?: string) {
    const payout = await prisma.partnerPayout.findUnique({
      where: { id: payoutId },
    });

    if (!payout || payout.status !== 'REQUESTED') {
      throw new Error('Payout request not found or already processed');
    }

    return await prisma.partnerPayout.update({
      where: { id: payoutId },
      data: {
        status: 'PAID',
        processedAt: new Date(),
        notes: notes || 'Approved & Settled by Super Admin',
      },
    });
  }

  /**
   * 6. Public Self-Registration & Super Admin Creation for New Cyber Cafe / Print Shop
   */
  static async registerTenantShop(input: {
    shopName: string;
    ownerName: string;
    email: string;
    password?: string;
    phone: string;
    shopCode?: string;
    city?: string;
    address?: string;
    branchName?: string;
    tagline?: string;
    upiId?: string;
    plan?: string;
    partnerCode?: string;
  }) {
    const {
      shopName,
      ownerName,
      password = 'password123',
      phone,
      shopCode: requestedShopCode,
      city,
      address,
      branchName,
      tagline,
      upiId,
      plan = 'PRO',
      partnerCode,
    } = input;

    const cleanShopName = shopName.trim();
    const cleanOwnerName = ownerName.trim();
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanPhone = (phone || '').trim() || '9876543210';
    const cleanAddress = (address || city || '').trim() || undefined;

    // Check if email already registered
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      throw new Error(`Email ${cleanEmail} is already registered. Please log in.`);
    }

    // Resolve and validate unique Shop Code
    let shopCode = '';
    if (requestedShopCode && requestedShopCode.trim()) {
      shopCode = requestedShopCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (shopCode.length < 3) {
        throw new Error('Shop Code must be at least 3 alphanumeric characters.');
      }
      const existingShop = await prisma.shop.findFirst({ where: { shopCode } });
      if (existingShop) {
        throw new Error(`Shop Code "${shopCode}" is already taken. Please choose another.`);
      }
    } else {
      const prefix = cleanShopName.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, 'X').padEnd(2, 'X');
      shopCode = `${prefix}-${Math.floor(10 + Math.random() * 90)}`;
      for (let i = 0; i < 5; i++) {
        const collision = await prisma.shop.findFirst({ where: { shopCode } });
        if (!collision) break;
        shopCode = `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
      }
    }

    // Check optional partner
    let partnerId: string | undefined = undefined;
    if (partnerCode && partnerCode.trim()) {
      const partner = await prisma.partner.findUnique({
        where: { partnerCode: partnerCode.trim().toUpperCase() },
      });
      if (partner) {
        partnerId = partner.id;
      }
    }

    const baseSlug = cleanShopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'shop';
    const slug = `${baseSlug}-${Math.floor(100 + Math.random() * 900)}`;
    const passwordHash = await bcrypt.hash(password.trim(), 10);

    const { tenant, shop, branch, user } = await prisma.$transaction(async (tx) => {
      // 1. Create Tenant
      const createdTenant = await tx.tenant.create({
        data: {
          name: cleanShopName,
          slug,
          plan: plan.toUpperCase(),
          status: 'ACTIVE',
          partnerId,
        },
      });

      // 2. Create Shop
      const createdShop = await tx.shop.create({
        data: {
          tenantId: createdTenant.id,
          name: cleanShopName,
          shopCode,
          tagline: tagline?.trim() || 'Fast Printing, Photo Studio & Online Forms',
          accentColor: '#2563EB',
          upiId: upiId?.trim() || `${shopCode.toLowerCase()}@upi`,
          isActive: true,
        },
      });

      // 3. Create Branch
      const createdBranch = await tx.branch.create({
        data: {
          shopId: createdShop.id,
          name: branchName?.trim() || 'Main Counter',
          address: cleanAddress,
          phone: cleanPhone,
          isOnline: true,
        },
      });

      // 4. Default Pricing Rules
      await tx.pricingRule.createMany({
        data: [
          {
            branchId: createdBranch.id,
            paperSize: 'A4',
            colorMode: 'BW',
            isDuplex: false,
            pricePerPage: 2.0,
            bindingPrice: 30.0,
          },
          {
            branchId: createdBranch.id,
            paperSize: 'A4',
            colorMode: 'BW',
            isDuplex: true,
            pricePerPage: 3.0,
            bindingPrice: 30.0,
          },
          {
            branchId: createdBranch.id,
            paperSize: 'A4',
            colorMode: 'COLOR',
            isDuplex: false,
            pricePerPage: 10.0,
            bindingPrice: 30.0,
          },
          {
            branchId: createdBranch.id,
            paperSize: 'PHOTO_4X6',
            colorMode: 'COLOR',
            isDuplex: false,
            pricePerPage: 40.0,
            bindingPrice: 0.0,
          },
        ],
      });

      // 5. Default Printer
      await tx.printer.create({
        data: {
          shopId: createdShop.id,
          branchId: createdBranch.id,
          name: 'High Speed Laser Spooler',
          model: 'Universal Heavy Duty Spooler',
          type: 'LASER',
          isColor: false,
          isDuplex: true,
          supportedPapers: 'A4,A3,Legal',
          isOnline: true,
        },
      });

      // 6. User Account
      const createdUser = await tx.user.create({
        data: {
          tenantId: createdTenant.id,
          branchId: createdBranch.id,
          email: cleanEmail,
          passwordHash,
          fullName: cleanOwnerName,
          role: 'SHOP_OWNER',
        },
      });

      return {
        tenant: createdTenant,
        shop: createdShop,
        branch: createdBranch,
        user: createdUser,
      };
    });

    const token = jwt.sign(
      {
        userId: user.id,
        role: user.role,
        tenantId: user.tenantId,
        branchId: user.branchId,
      },
      config.jwtSecret,
      { expiresIn: '24h' }
    );

    return {
      token,
      tenant: {
        id: tenant.id,
        name: tenant.name,
        slug: tenant.slug,
        plan: tenant.plan,
        status: tenant.status,
      },
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        tenantId: user.tenantId,
        branchId: user.branchId,
        shopName: shop.name,
        shopCode: shop.shopCode,
      },
      shop: {
        id: shop.id,
        name: shop.name,
        shopCode: shop.shopCode,
        upiId: shop.upiId,
      },
      branch: {
        id: branch.id,
        name: branch.name,
        address: branch.address,
        phone: branch.phone,
      },
    };
  }

  /**
   * Central Subscription & Demo Expiry Verification Guard
   * Strictly enforces 24-hour limit & 10-print maximum for Free Trials
   */
  static async checkTenantSubscription(tenantId: string) {
    try {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: { shops: true },
      });

      if (!tenant) {
        const capabilities = resolvePlanCapabilities('TRIAL');
        return {
          isExpired: true,
          isTrial: true,
          plan: 'TRIAL',
          planName: '24-Hour Free Trial',
          status: 'NOT_FOUND',
          remainingSeconds: 0,
          trialHoursLeft: '0h 00m',
          trialPrintsLeft: 0,
          totalPrintsLimit: 10,
          printedCount: 0,
          expiryReason: 'CANCELLED_OR_EXPIRED',
          capabilities,
          syncIntervalMs: capabilities.fastSync ? 500 : 3000,
        };
      }

      if (tenant.status === 'SUSPENDED') {
        const capabilities = resolvePlanCapabilities(tenant.plan || 'TRIAL');
        return {
          isExpired: true,
          isTrial: false,
          plan: tenant.plan,
          planName: tenant.plan,
          status: 'SUSPENDED',
          remainingSeconds: 0,
          trialHoursLeft: 'Suspended by Super Admin',
          trialPrintsLeft: 0,
          totalPrintsLimit: 0,
          printedCount: 0,
          expiryReason: 'SUSPENDED',
          capabilities,
          syncIntervalMs: 3000,
        };
      }

      const plan = (tenant.plan || 'TRIAL').toUpperCase();
      const isTrial = plan === 'TRIAL';
      const cms = await this.getPlatformPricingCms();
      const planSpec = cms?.plans?.[plan] || SUBSCRIPTION_PLANS[plan] || {};
      const planName = planSpec?.name || plan;
      const capabilities = resolvePlanCapabilities(plan, planSpec?.capabilities);
      const syncIntervalMs = capabilities.fastSync ? 500 : 3000;

      if (isTrial) {
        const shopIds = (tenant.shops || []).map((s) => s.id);
        const printedCount = await prisma.customerOrder.count({
          where: {
            shopId: { in: shopIds },
            status: { in: ['PRINTED', 'READY_FOR_PICKUP', 'COMPLETED'] },
          },
        });

        const totalPrintsLimit = Number(planSpec?.printsLimit ?? 10);
        const trialPrintsLeft = Math.max(0, totalPrintsLimit - printedCount);
        const trialDurationHours = Number(planSpec?.trialHours ?? 24);
        const trialDurationMs = trialDurationHours * 60 * 60 * 1000;
        const elapsedMs = Date.now() - new Date(tenant.createdAt).getTime();
        const remainingMs = Math.max(0, trialDurationMs - elapsedMs);

        const isTimeExpired = remainingMs <= 0;
        const isPrintsExhausted = trialPrintsLeft <= 0;
        const isStatusExpired = tenant.status === 'TRIAL_EXPIRED' || tenant.status === 'EXPIRED';

        if (isStatusExpired || isTimeExpired || isPrintsExhausted) {
          if (tenant.status !== 'TRIAL_EXPIRED') {
            await prisma.tenant.update({
              where: { id: tenant.id },
              data: { status: 'TRIAL_EXPIRED' },
            }).catch(() => {});
          }

          return {
            isExpired: true,
            isTrial: true,
            plan: 'TRIAL',
            planName,
            status: 'TRIAL_EXPIRED',
            remainingSeconds: 0,
            trialHoursLeft: '0h 00m',
            trialPrintsLeft: 0,
            totalPrintsLimit,
            printedCount,
            expiryReason: isPrintsExhausted ? '10_PRINTS_EXCEEDED' : '24_HOURS_EXCEEDED',
            capabilities,
            syncIntervalMs,
          };
        }

        const hrs = Math.floor(remainingMs / (1000 * 60 * 60));
        const mins = Math.floor((remainingMs % (1000 * 60 * 60)) / (1000 * 60));

        return {
          isExpired: false,
          isTrial: true,
          plan: 'TRIAL',
          planName,
          status: 'ACTIVE',
          remainingSeconds: Math.floor(remainingMs / 1000),
          trialHoursLeft: `${hrs}h ${String(mins).padStart(2, '0')}m`,
          trialPrintsLeft,
          totalPrintsLimit,
          printedCount,
          capabilities,
          syncIntervalMs,
        };
      }

      // Paid & Custom Plans (STARTER, PRO, ENTERPRISE, LIFETIME, custom plans)
      const configuredLimit = Number(planSpec?.printsLimit ?? 99999);
      const isQuotaLimited = configuredLimit > 0 && configuredLimit < 50000;
      const isLifetimePlan = plan === 'LIFETIME' || planSpec?.billingCycle === 'LIFETIME';

      if (tenant.status === 'EXPIRED') {
        return {
          isExpired: true,
          isTrial: false,
          plan,
          planName,
          status: 'EXPIRED',
          remainingSeconds: 0,
          trialHoursLeft: isLifetimePlan ? 'Lifetime' : 'Unlimited',
          trialPrintsLeft: 0,
          totalPrintsLimit: configuredLimit,
          printedCount: 0,
          expiryReason: 'CANCELLED_OR_EXPIRED',
          capabilities,
          syncIntervalMs,
        };
      }

      const paidCycleMs = (isLifetimePlan ? 3650 : 365) * 24 * 60 * 60 * 1000;
      const elapsedMs = Date.now() - new Date(tenant.createdAt).getTime();
      const remainingMs = Math.max(0, paidCycleMs - elapsedMs);

      if (!isLifetimePlan && remainingMs <= 0) {
        await prisma.tenant.update({
          where: { id: tenant.id },
          data: { status: 'EXPIRED' },
        }).catch(() => {});

        return {
          isExpired: true,
          isTrial: false,
          plan,
          planName,
          status: 'EXPIRED',
          remainingSeconds: 0,
          trialHoursLeft: 'Unlimited',
          trialPrintsLeft: 0,
          totalPrintsLimit: configuredLimit,
          printedCount: 0,
          expiryReason: 'CANCELLED_OR_EXPIRED',
          capabilities,
          syncIntervalMs,
        };
      }

      let printedCount = 0;
      let trialPrintsLeft = 99999;
      if (isQuotaLimited) {
        const shopIds = (tenant.shops || []).map((s) => s.id);
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        printedCount = await prisma.customerOrder.count({
          where: {
            shopId: { in: shopIds },
            status: { in: ['PRINTED', 'READY_FOR_PICKUP', 'COMPLETED'] },
            createdAt: { gte: startOfMonth },
          },
        });
        trialPrintsLeft = Math.max(0, configuredLimit - printedCount);
      }

      return {
        isExpired: false,
        isTrial: false,
        plan,
        planName,
        status: 'ACTIVE',
        remainingSeconds: Math.floor(remainingMs / 1000),
        trialHoursLeft: isLifetimePlan ? 'Lifetime Access' : 'Unlimited',
        trialPrintsLeft,
        totalPrintsLimit: isQuotaLimited ? configuredLimit : 99999,
        printedCount,
        capabilities,
        syncIntervalMs,
      };
    } catch (err: any) {
      console.error('checkTenantSubscription error:', err);
      const capabilities = resolvePlanCapabilities('PRO');
      return {
        isExpired: false,
        isTrial: false,
        plan: 'PRO',
        planName: 'Pro Super Suite',
        status: 'ACTIVE',
        remainingSeconds: 86400,
        trialHoursLeft: 'Unlimited',
        trialPrintsLeft: 99999,
        totalPrintsLimit: 99999,
        printedCount: 0,
        capabilities,
        syncIntervalMs: capabilities.fastSync ? 500 : 3000,
      };
    }
  }
}
