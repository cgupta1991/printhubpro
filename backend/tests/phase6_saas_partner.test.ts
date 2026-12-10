  import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import fs from 'fs';
import path from 'path';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

describe('Phase 6 — SaaS Super Admin, Partner Reseller & White-Label Portal', () => {
  let superAdminToken: string;
  let partnerA: any;
  let partnerB: any;
  let tenantAttributed: any;
  let payoutId: string;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('password123', 10);

    // 1. Create Super Admin User & Tenant
    const saTenant = await prisma.tenant.create({
      data: { name: 'PrintHub Global HQ', slug: `sa-hq-${Date.now()}` },
    });

    const superAdmin = await prisma.user.create({
      data: {
        tenantId: saTenant.id,
        email: `superadmin_${Date.now()}@printhub.local`,
        passwordHash,
        fullName: 'Platform Super Admin',
        role: 'SUPER_ADMIN',
      },
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: superAdmin.email,
      password: 'password123',
    });
    superAdminToken = loginRes.body.data.token;

    // 2. Register 2 Reseller Partners
    partnerA = await prisma.partner.create({
      data: {
        name: 'Delhi NCR Print Reseller',
        email: `partner_a_${Date.now()}@reseller.local`,
        partnerCode: `NCR-${Math.floor(1000 + Math.random() * 9000)}`,
        brandName: 'NCR Print Connect',
        commissionRate: 0.20, // 20%
      },
    });

    partnerB = await prisma.partner.create({
      data: {
        name: 'Mumbai Print Distributors',
        email: `partner_b_${Date.now()}@reseller.local`,
        partnerCode: `MUM-${Math.floor(1000 + Math.random() * 9000)}`,
        brandName: 'Mumbai Print Hub',
        commissionRate: 0.20,
      },
    });

    // 3. Create Tenant Attributed to Partner A
    tenantAttributed = await prisma.tenant.create({
      data: {
        name: 'Sharma Xerox Centre',
        slug: `sharma-xerox-${Date.now()}`,
        plan: 'TRIAL',
        partnerId: partnerA.id,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. GET /api/v1/saas/superadmin/overview should return platform telemetry and health', async () => {
    const res = await request(app)
      .get('/api/v1/saas/superadmin/overview')
      .set('Authorization', `Bearer ${superAdminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalTenants).toBeGreaterThan(0);
    expect(res.body.data.estimatedMrrInr).toBeDefined();
    expect(res.body.data.totalPlatformGmv).toBeDefined();
  });

  it('2. Tenant Plan Upgrade should trigger Partner Commission Attribution (20% immutable)', async () => {
    // Upgrade tenant from TRIAL to PRO (₹1,299/mo)
    const res = await request(app)
      .patch(`/api/v1/saas/superadmin/tenants/${tenantAttributed.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ plan: 'PRO', status: 'ACTIVE' });

    expect(res.status).toBe(200);
    expect(res.body.data.plan).toBe('PRO');

    // Verify Partner A's commission: 20% of ₹1,299 = ₹259.80
    const partnerCheck = await prisma.partner.findUnique({
      where: { id: partnerA.id },
      include: { commissions: true },
    });

    expect(partnerCheck?.totalEarned).toBeCloseTo(259.8, 1);
    expect(partnerCheck?.payoutEligibleBalance).toBeCloseTo(259.8, 1);
    expect(partnerCheck?.commissions.length).toBe(1);
    expect(partnerCheck?.commissions[0].commissionAmount).toBeCloseTo(259.8, 1);
  });

  it('3. Partner Data Boundary: Partner B MUST NOT see Partner A attributed tenants', async () => {
    // Partner A gets ledger -> sees Sharma Xerox Centre
    const resA = await request(app).get(`/api/v1/saas/partners/${partnerA.id}/ledger`);
    expect(resA.status).toBe(200);
    expect(resA.body.data.attributedTenants.length).toBe(1);
    expect(resA.body.data.attributedTenants[0].name).toBe('Sharma Xerox Centre');

    // Partner B gets ledger -> sees 0 tenants and 0 commissions
    const resB = await request(app).get(`/api/v1/saas/partners/${partnerB.id}/ledger`);
    expect(resB.status).toBe(200);
    expect(resB.body.data.attributedTenants.length).toBe(0);
    expect(resB.body.data.commissions.length).toBe(0);
  });

  it('4. Reseller Partner Payout Request and Super Admin Approval', async () => {
    // Credit additional balance to meet payout threshold for testing
    await prisma.partner.update({
      where: { id: partnerA.id },
      data: { payoutEligibleBalance: 1000.0 },
    });

    // Partner requests ₹600 payout
    const payoutRes = await request(app)
      .post(`/api/v1/saas/partners/${partnerA.id}/payouts`)
      .send({
        amount: 600.0,
        payoutAccount: 'ncrpartner@upi',
      });

    expect(payoutRes.status).toBe(201);
    expect(payoutRes.body.data.status).toBe('REQUESTED');
    payoutId = payoutRes.body.data.id;

    // Super Admin approves payout
    const approveRes = await request(app)
      .post(`/api/v1/saas/superadmin/payouts/${payoutId}/approve`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ notes: 'Verified and paid to UPI' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.status).toBe('PAID');
    expect(approveRes.body.data.processedAt).toBeDefined();
  });

  it('5. Super Admin can suspend and reactivate tenants', async () => {
    const res = await request(app)
      .patch(`/api/v1/saas/superadmin/tenants/${tenantAttributed.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ plan: 'PRO', status: 'SUSPENDED' });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('SUSPENDED');
  });

  it('6. Super Admin can add custom plan (GOLD_PACK) & edit STARTER price persisted in MySQL PlatformConfig', async () => {
    const initialGet = await request(app).get('/api/v1/saas/superadmin/pricing-cms');
    expect(initialGet.status).toBe(200);
    const existingPlans = initialGet.body.data.plans;

    const updatedPlans = {
      ...existingPlans,
      STARTER: {
        ...existingPlans.STARTER,
        priceMonthly: 299,
        priceYearly: 1799,
      },
      GOLD_PACK: {
        key: 'GOLD_PACK',
        name: 'Gold Cyber Pack',
        badge: 'Best Seller',
        description: 'Custom mid-tier pack for CSC centers',
        priceMonthly: 349,
        priceYearly: 2499,
        printsLimit: 1200,
        isPopular: false,
        features: ['1,200 high-speed prints', 'Multi-printer sync'],
      },
    };

    const postRes = await request(app)
      .post('/api/v1/saas/superadmin/pricing-cms')
      .send({ plans: updatedPlans });

    expect(postRes.status).toBe(200);
    expect(postRes.body.success).toBe(true);
    expect(postRes.body.data.plans.STARTER.priceMonthly).toBe(299);
    expect(postRes.body.data.plans.GOLD_PACK.name).toBe('Gold Cyber Pack');
    expect(postRes.body.data.plans.GOLD_PACK.printsLimit).toBe(1200);

    // Verify stored in MySQL PlatformConfig table & returned via fresh GET
    const dbRow = await prisma.platformConfig.findUnique({ where: { key: 'pricing_cms' } });
    expect(dbRow).not.toBeNull();
    const persisted = JSON.parse(dbRow!.value);
    expect(persisted.plans.GOLD_PACK.priceYearly).toBe(2499);

    const freshGet = await request(app).get('/api/v1/saas/superadmin/pricing-cms');
    expect(freshGet.status).toBe(200);
    expect(freshGet.body.data.plans.GOLD_PACK.printsLimit).toBe(1200);
  });

  it('7. Print Agent can upgrade a shop directly to Super Admin custom plan (GOLD_PACK) and inherit its printsLimit', async () => {
    const shopCode = `GOLD-${Math.floor(1000 + Math.random() * 9000)}`;
    const goldTenant = await prisma.tenant.create({
      data: {
        name: 'Gold Custom Tenant',
        slug: `gold-tenant-${Date.now()}`,
        plan: 'TRIAL',
        status: 'ACTIVE',
      },
    });
    const branch = await prisma.shop.create({
      data: {
        tenantId: goldTenant.id,
        name: 'Gold Custom Shop',
        shopCode,
      },
    });
    expect(branch.shopCode).toBe(shopCode);

    // 1. Unauthenticated unpaid upgrade to a paid plan MUST be blocked (402 Payment Required)
    const unpaidRes = await request(app)
      .post(`/api/v1/public/agent/shop/${shopCode}/upgrade`)
      .send({ newPlan: 'GOLD_PACK', billingCycle: 'yearly' });

    expect(unpaidRes.status).toBe(402);
    expect(unpaidRes.body.paymentRequired).toBe(true);

    // 2. Super Admin / Verified UTR payment activates custom plan properly
    const upgradeRes = await request(app)
      .post(`/api/v1/public/agent/shop/${shopCode}/upgrade`)
      .send({ newPlan: 'GOLD_PACK', billingCycle: 'yearly', utr: '412398765432' });

    expect(upgradeRes.status).toBe(200);
    expect(upgradeRes.body.success).toBe(true);
    expect(upgradeRes.body.data.plan).toBe('GOLD_PACK');
    expect(upgradeRes.body.data.totalPrintsLimit).toBe(1200);
    expect(upgradeRes.body.data.trialPrintsLeft).toBe(1200);

    const statusRes = await request(app).get(`/api/v1/public/agent/shop/${shopCode}/status`);
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.plan).toBe('GOLD_PACK');
    expect(statusRes.body.data.totalPrintsLimit).toBe(1200);
  });

  it('8. Super Admin can delete custom plan while preserving TRIAL & existing tiers', async () => {
    const curRes = await request(app).get('/api/v1/saas/superadmin/pricing-cms');
    const plansAfterDelete = { ...curRes.body.data.plans };
    delete plansAfterDelete.GOLD_PACK;

    const delRes = await request(app)
      .post('/api/v1/saas/superadmin/pricing-cms')
      .send({ plans: plansAfterDelete });

    expect(delRes.status).toBe(200);
    expect(delRes.body.data.plans.GOLD_PACK).toBeUndefined();
    expect(delRes.body.data.plans.TRIAL).toBeDefined();

    const verifyGet = await request(app).get('/api/v1/saas/superadmin/pricing-cms');
    expect(verifyGet.body.data.plans.GOLD_PACK).toBeUndefined();
  });

  it('9. Feature Permissions: STARTER plan enforces Counter Approval, Multi-Printer, POS, Photo Studio, GST, Branding & 1-Counter limits', async () => {
    const pwHash = await bcrypt.hash('password123', 10);
    const starterShopCode = `STRT-${Math.floor(1000 + Math.random() * 9000)}`;
    const starterTenant = await prisma.tenant.create({
      data: {
        name: 'Starter Plan Cafe',
        slug: `starter-cafe-${Date.now()}`,
        plan: 'STARTER',
        status: 'ACTIVE',
      },
    });
    const starterShop = await prisma.shop.create({
      data: {
        tenantId: starterTenant.id,
        name: 'Starter Print Shop',
        shopCode: starterShopCode,
        upiId: 'starter@upi',
      },
    });
    const starterBranch = await prisma.branch.create({
      data: { shopId: starterShop.id, name: 'Main Counter' },
    });
    const starterUser = await prisma.user.create({
      data: {
        tenantId: starterTenant.id,
        branchId: starterBranch.id,
        email: `starter_${Date.now()}@shop.local`,
        passwordHash: pwHash,
        fullName: 'Starter Owner',
        role: 'SHOP_OWNER',
      },
    });
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: starterUser.email,
      password: 'password123',
    });
    const starterToken = loginRes.body.data.token;

    const starterOrder = await prisma.customerOrder.create({
      data: {
        shopId: starterShop.id,
        branchId: starterBranch.id,
        orderNumber: `ORD-STRT-${Date.now()}`,
        pickupCode: '4321',
        trackingCode: `TRK-STRT-${Date.now()}`,
        customerName: 'Starter Customer',
        paymentMethod: 'COUNTER_CASH',
        paymentStatus: 'PAID',
        status: 'QUEUED',
        subtotal: 20,
        grandTotal: 20,
      },
    });

    // 1. Status reflects STARTER capabilities & 3000ms sync
    const stRes = await request(app).get(`/api/v1/public/agent/shop/${starterShopCode}/status`);
    expect(stRes.status).toBe(200);
    expect(stRes.body.data.syncIntervalMs).toBe(3000);
    expect(stRes.body.data.capabilities.multiPrinter).toBe(false);
    expect(stRes.body.data.capabilities.counterApproval).toBe(false);
    expect(stRes.body.data.capabilities.counterPos).toBe(false);
    expect(stRes.body.data.capabilities.gstInvoicing).toBe(false);
    expect(stRes.body.data.capabilities.maxCounters).toBe(1);

    // 2. Counter Approval locked
    const caRes = await request(app)
      .patch(`/api/v1/public/agent/shop/${starterShopCode}/settings`)
      .send({ cashApproval: true });
    expect(caRes.status).toBe(403);
    expect(caRes.body.requiredCapability).toBe('counterApproval');

    // 3. Dual Color Printer locked
    const mpRes = await request(app)
      .patch(`/api/v1/public/agent/shop/${starterShopCode}/settings`)
      .send({ colorPrinter: 'Canon PIXMA G3010' });
    expect(mpRes.status).toBe(403);
    expect(mpRes.body.requiredCapability).toBe('multiPrinter');

    // 4. Counter POS locked
    const posRes = await request(app)
      .post('/api/v1/pos/sale')
      .set('Authorization', `Bearer ${starterToken}`)
      .send({
        items: [{ itemType: 'PRINT', description: 'Copy', quantity: 1, unitPrice: 10 }],
        payments: [{ method: 'CASH', amount: 10 }],
      });
    expect(posRes.status).toBe(403);
    expect(posRes.body.requiredCapability).toBe('counterPos');

    // 5. GST Invoice locked
    const gstRes = await request(app)
      .get(`/api/v1/orders/${starterOrder.id}/gst-invoice`)
      .set('Authorization', `Bearer ${starterToken}`);
    expect(gstRes.status).toBe(403);
    expect(gstRes.body.requiredCapability).toBe('gstInvoicing');

    // 6. Custom Branding locked (while plain UPI save allowed)
    const upiOk = await request(app)
      .patch(`/api/v1/shop/${starterShopCode}/payment-setup`)
      .send({ upiId: 'starter.updated@upi' });
    expect(upiOk.status).toBe(200);

    const brandFail = await request(app)
      .patch(`/api/v1/shop/${starterShopCode}/payment-setup`)
      .send({ upiId: 'starter.updated@upi', customDomain: 'print.starter.in' });
    expect(brandFail.status).toBe(403);
    expect(brandFail.body.requiredCapability).toBe('customBranding');

    // 7. Photo Studio locked for authenticated STARTER shop
    const psRes = await request(app)
      .post('/api/v1/studio/photo/render-sheet')
      .set('Authorization', `Bearer ${starterToken}`)
      .send({ imageBase64: 'data:image/png;base64,iVBORw0KGgo=' });
    expect(psRes.status).toBe(403);
    expect(psRes.body.requiredCapability).toBe('photoStudio');

    // 8. Max 1 Counter PC Agent enforced on STARTER
    const code1 = await request(app)
      .post('/api/v1/agent/generate-pairing-code')
      .set('Authorization', `Bearer ${starterToken}`);
    const pair1 = await request(app)
      .post('/api/v1/agent/pair')
      .send({ pairingCode: code1.body.data.pairingCode, machineName: 'COUNTER-PC-1' });
    expect(pair1.status).toBe(200);

    const code2 = await request(app)
      .post('/api/v1/agent/generate-pairing-code')
      .set('Authorization', `Bearer ${starterToken}`);
    const pair2 = await request(app)
      .post('/api/v1/agent/pair')
      .send({ pairingCode: code2.body.data.pairingCode, machineName: 'COUNTER-PC-2' });
    expect(pair2.status).toBe(403);
    expect(pair2.body.requiredCapability).toBe('maxCounters');

    // 9. Super Admin upgrade to ENTERPRISE unlocks 0.5s sync, approvals, dual printers, GST, branding, and multiple counters!
    const upgRes = await request(app)
      .post(`/api/v1/public/agent/shop/${starterShopCode}/upgrade`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ newPlan: 'ENTERPRISE', billingCycle: 'yearly' });
    expect(upgRes.status).toBe(200);
    expect(upgRes.body.data.syncIntervalMs).toBe(500);
    expect(upgRes.body.data.capabilities.gstInvoicing).toBe(true);
    expect(upgRes.body.data.capabilities.maxCounters).toBe(5);

    const caUnlock = await request(app)
      .patch(`/api/v1/public/agent/shop/${starterShopCode}/settings`)
      .send({ cashApproval: true, colorPrinter: 'Canon PIXMA G3010' });
    expect(caUnlock.status).toBe(200);

    const gstUnlock = await request(app)
      .get(`/api/v1/orders/${starterOrder.id}/gst-invoice`)
      .set('Authorization', `Bearer ${starterToken}`);
    expect(gstUnlock.status).toBe(200);

    const brandUnlock = await request(app)
      .patch(`/api/v1/shop/${starterShopCode}/payment-setup`)
      .send({ upiId: 'ent@upi', customDomain: 'print.ent.in', logoUrl: 'https://ent.in/logo.png' });
    expect(brandUnlock.status).toBe(200);

    const code3 = await request(app)
      .post('/api/v1/agent/generate-pairing-code')
      .set('Authorization', `Bearer ${starterToken}`);
    const pair3 = await request(app)
      .post('/api/v1/agent/pair')
      .send({ pairingCode: code3.body.data.pairingCode, machineName: 'COUNTER-PC-2' });
    expect(pair3.status).toBe(200);
  });

  it('10. Payment Security & Backend Sync: UPI UTR checkout works end-to-end & Super Admin backend plan change reactivates expired shop in Agent status', async () => {
    const syncShopCode = `SYNC-${Math.floor(1000 + Math.random() * 9000)}`;
    const syncTenant = await prisma.tenant.create({
      data: {
        name: 'Expired Demo Cafe',
        slug: `expired-sync-${Date.now()}`,
        plan: 'TRIAL',
        status: 'TRIAL_EXPIRED',
        createdAt: new Date(Date.now() - 48 * 3600 * 1000),
      },
    });
    await prisma.shop.create({
      data: {
        tenantId: syncTenant.id,
        name: 'Sync Verification Shop',
        shopCode: syncShopCode,
        upiId: 'sync@upi',
      },
    });

    // 1. Short/fake UTR is rejected (400)
    const badUtr = await request(app)
      .post('/api/v1/saas/subscriptions/verify-utr')
      .send({ shopCode: syncShopCode, plan: 'PRO', billingCycle: 'yearly', utr: '1234' });
    expect(badUtr.status).toBe(400);

    // 2. Super Admin changes expired shop to STARTER via backend tenants endpoint (without needing UTR)
    const adminChange = await request(app)
      .patch(`/api/v1/saas/superadmin/tenants/${syncTenant.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ plan: 'STARTER' });
    expect(adminChange.status).toBe(200);
    expect(adminChange.body.data.plan).toBe('STARTER');
    expect(adminChange.body.data.status).toBe('ACTIVE');

    // Agent status endpoint reflects new plan & ACTIVE status immediately!
    const st1 = await request(app).get(`/api/v1/public/agent/shop/${syncShopCode}/status`);
    expect(st1.status).toBe(200);
    expect(st1.body.data.plan).toBe('STARTER');
    expect(st1.body.data.isExpired).toBe(false);
    expect(st1.body.data.totalPrintsLimit).toBe(500);

    // 3. Real UPI UTR payment upgrades STARTER -> PRO, and duplicate UTR is blocked
    const goodUtr = `UTR${Date.now()}`;
    const qrRes = await request(app)
      .post('/api/v1/saas/subscriptions/generate-autopay-qr')
      .send({ shopCode: syncShopCode, plan: 'PRO', billingCycle: 'yearly' });
    expect(qrRes.status).toBe(200);
    expect(qrRes.body.data.amount).toBe(799);

    const payRes = await request(app)
      .post('/api/v1/saas/subscriptions/verify-utr')
      .send({ shopCode: syncShopCode, plan: 'PRO', billingCycle: 'yearly', utr: goodUtr });
    expect(payRes.status).toBe(200);
    expect(payRes.body.isInstantActive).toBe(true);
    expect(payRes.body.data.plan).toBe('PRO');

    const dupRes = await request(app)
      .post('/api/v1/saas/subscriptions/verify-utr')
      .send({ shopCode: syncShopCode, plan: 'ENTERPRISE', billingCycle: 'yearly', utr: goodUtr });
    expect(dupRes.status).toBe(409);

    const st2 = await request(app).get(`/api/v1/public/agent/shop/${syncShopCode}/status`);
    expect(st2.status).toBe(200);
    expect(st2.body.data.plan).toBe('PRO');
    expect(st2.body.data.syncIntervalMs).toBe(500);
    expect(st2.body.data.totalPrintsLimit).toBe(99999);
  });

  it('11. Desktop Software OTA Updater: Compares installed SemVer against Super Admin releases & forceUpdate flags', async () => {
    // 1. Installed matches default latest v3.7.0
    const latestRes = await request(app).get('/api/v1/public/agent/update-check?currentVersion=v3.7.0&shopCode=CHAN-81');
    expect(latestRes.status).toBe(200);
    expect(latestRes.body.data.currentVersion).toBe('v3.7.0');
    expect(latestRes.body.data.hasUpdate).toBe(false);
    expect(latestRes.body.data.mustUpdate).toBe(false);
    expect(latestRes.body.data.downloadUrl).toBe('/downloads/PrintAgent-Setup.exe');

    // 2. Older v3.5.0 sees optional update
    const olderRes = await request(app).get('/api/v1/public/agent/update-check?currentVersion=v3.5.0');
    expect(olderRes.status).toBe(200);
    expect(olderRes.body.data.hasUpdate).toBe(true);
    expect(olderRes.body.data.mustUpdate).toBe(false);

    // 3. Version below minSupportedVersion (v2.9.0 < v3.0.0) triggers mandatory update
    const belowMinRes = await request(app).get('/api/v1/public/agent/update-check?currentVersion=v2.9.0');
    expect(belowMinRes.status).toBe(200);
    expect(belowMinRes.body.data.isBelowMinimum).toBe(true);
    expect(belowMinRes.body.data.mustUpdate).toBe(true);

    // 4. Super Admin publishes v3.8.0 with forceUpdate: true -> v3.7.0 receives mustUpdate: true
    const pubRes = await request(app)
      .post('/api/v1/saas/superadmin/releases')
      .send({
        currentVersion: 'v3.8.0',
        minSupportedVersion: 'v3.2.0',
        channel: 'BETA',
        forceUpdate: true,
        releaseNotes: 'Test OTA v3.8.0 release',
      });
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.currentVersion).toBe('v3.8.0');

    const v37Res = await request(app).get('/api/v1/public/agent/update-check?currentVersion=v3.7.0');
    expect(v37Res.status).toBe(200);
    expect(v37Res.body.data.currentVersion).toBe('v3.8.0');
    expect(v37Res.body.data.hasUpdate).toBe(true);
    expect(v37Res.body.data.mustUpdate).toBe(true);
    expect(v37Res.body.data.channel).toBe('BETA');

    // Restore v3.7.0 STABLE cleanly
    await request(app)
      .post('/api/v1/saas/superadmin/releases')
      .send({
        currentVersion: 'v3.7.0',
        minSupportedVersion: 'v3.0.0',
        channel: 'STABLE',
        forceUpdate: false,
      });
  });

  it('12. Desktop Spooler File Stream: Blocks unpaid UPI item (402) & streams paid OrderItem binary cleanly (200)', async () => {
    const t = await prisma.tenant.create({
      data: { name: 'Spool File Shop', slug: `spool-shop-${Date.now()}`, plan: 'PRO', status: 'ACTIVE' },
    });
    const s = await prisma.shop.create({
      data: { tenantId: t.id, name: 'Spool Shop', shopCode: `SPL-${Date.now().toString().slice(-4)}`, upiId: 'spool@upi' },
    });
    const b = await prisma.branch.create({
      data: { shopId: s.id, name: 'Main Counter', isOnline: true },
    });

    const uploadsRoot = path.resolve(process.cwd(), 'uploads');
    fs.mkdirSync(uploadsRoot, { recursive: true });
    const tempName = `qa_spool_${Date.now()}.txt`;
    const tempFullPath = path.join(uploadsRoot, tempName);
    fs.writeFileSync(tempFullPath, 'PRINTHUB_REAL_SPOOL_CONTENT');

    try {
      const order = await prisma.customerOrder.create({
        data: {
          shopId: s.id,
          branchId: b.id,
          orderNumber: `ORD-SPL-${Date.now()}`,
          pickupCode: '9988',
          trackingCode: `TRK-SPL-${Date.now()}`,
          customerName: 'Spool Tester',
          paymentMethod: 'UPI_ONLINE',
          paymentStatus: 'PENDING',
          status: 'PENDING_PAYMENT',
          subtotal: 10,
          grandTotal: 10,
        },
      });
      const item = await prisma.orderItem.create({
        data: {
          orderId: order.id,
          fileId: tempName,
          fileName: tempName,
          filePath: `/uploads/${tempName}`,
          mimeType: 'text/plain',
          fileSizeBytes: 27,
          pageCount: 1,
          copies: 1,
          paperSize: 'A4',
          colorMode: 'BW',
          isDuplex: false,
          itemTotal: 10,
        },
      });

      const blockedRes = await request(app).get(`/api/v1/public/agent/items/${item.id}/download`);
      expect(blockedRes.status).toBe(402);

      await prisma.customerOrder.update({
        where: { id: order.id },
        data: { paymentStatus: 'PAID', status: 'QUEUED' },
      });

      const okRes = await request(app).get(`/api/v1/public/agent/items/${item.id}/download`);
      expect(okRes.status).toBe(200);
      expect(okRes.text).toContain('PRINTHUB_REAL_SPOOL_CONTENT');
    } finally {
      if (fs.existsSync(tempFullPath)) fs.unlinkSync(tempFullPath);
    }
  });
});
