import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

describe('Phase 9 — Enterprise Cyber Cafe Suite, PVC Card Studio, Udhar Khata & Fleet Diagnostics', () => {
  let token: string;
  let tenant: any;
  let shop: any;
  let branch: any;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('password123', 10);

    tenant = await prisma.tenant.create({
      data: { name: 'Enterprise Print Empire', slug: `ent-emp-${Date.now()}` },
    });

    shop = await prisma.shop.create({
      data: {
        tenantId: tenant.id,
        name: 'Om Cyber Cafe & Digital Studio',
        shopCode: `OM-${Math.floor(1000 + Math.random() * 9000)}`,
        upiId: 'omcyber@upi',
      },
    });

    branch = await prisma.branch.create({
      data: {
        shopId: shop.id,
        name: 'Station Road Digital Center',
        phone: '+91 91111 22222',
      },
    });

    const user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        branchId: branch.id,
        email: `om_owner_${Date.now()}@test.local`,
        passwordHash,
        fullName: 'Om Prakash (Cyber Cafe Owner)',
        role: 'SHOP_OWNER',
      },
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: user.email,
      password: 'password123',
    });
    token = loginRes.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. GET /api/v1/enterprise/sarkari/exams should return active exam notifications and photo/sign specs', async () => {
    const res = await request(app).get('/api/v1/enterprise/sarkari/exams');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(4);

    const ssc = res.body.data.find((e: any) => e.id === 'SSC_CGL');
    expect(ssc).toBeDefined();
    expect(ssc.photoSpecs.widthPx).toBe(200);
    expect(ssc.photoSpecs.heightPx).toBe(230);
    expect(ssc.signatureSpecs.minKb).toBe(10);
  });

  it('2. POST /api/v1/enterprise/pvc/generate should generate production CR-80 and A4 PVC card layouts', async () => {
    // Test A4 layout
    const a4Res = await request(app)
      .post('/api/v1/enterprise/pvc/generate')
      .send({
        cardType: 'AADHAAR',
        sheetType: 'A4_SHEET_5_CARDS',
      });

    expect(a4Res.status).toBe(200);
    expect(a4Res.body.success).toBe(true);
    expect(a4Res.body.data.pdfBase64).toBeDefined();

    // Test Single CR-80 PVC plastic badge
    const cr80Res = await request(app)
      .post('/api/v1/enterprise/pvc/generate')
      .send({
        cardType: 'PAN',
        sheetType: 'SINGLE_CR80',
      });

    expect(cr80Res.status).toBe(200);
    expect(cr80Res.body.success).toBe(true);
    expect(cr80Res.body.data.pdfBase64).toBeDefined();
  });

  it('3. Udhar Khata: Should fetch credit ledger, record entry, and settle payment', async () => {
    // 1. Fetch initial ledger
    const getRes = await request(app)
      .get('/api/v1/enterprise/khata')
      .set('Authorization', `Bearer ${token}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.success).toBe(true);

    // 2. Add credit entry
    const addRes = await request(app)
      .post('/api/v1/enterprise/khata/entry')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Suresh Advocate',
        customerPhone: '9899001122',
        amount: 250.0,
        note: '50 copies Supreme Court Affidavit print',
      });
    expect(addRes.status).toBe(200);
    expect(addRes.body.data.balanceDue).toBe(250.0);

    // 3. Settle partial payment
    const payRes = await request(app)
      .post('/api/v1/enterprise/khata/payment')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerPhone: '9899001122',
        amount: 150.0,
      });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.balanceDue).toBe(100.0); // 250 - 150 = 100 remaining
  });

  it('4. Udhar Khata: Generate 1-Click WhatsApp Payment Reminder with UPI link', async () => {
    const res = await request(app)
      .get('/api/v1/enterprise/khata/reminder/9899001122')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.waLink).toContain('https://wa.me/919899001122');
    expect(res.body.data.message).toContain('100.00'); // Current balance due
    expect(res.body.data.message).toContain('upi://pay');
  });

  it('5. GET /api/v1/enterprise/hardware/diagnostics should return ink gauges and margin breakdown', async () => {
    const res = await request(app)
      .get('/api/v1/enterprise/hardware/diagnostics')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.costAnalytics.netProfitMarginPerSheet).toBeGreaterThan(0);
    expect(res.body.data.costAnalytics.netProfitPercentage).toBeGreaterThan(50);
  });
});
