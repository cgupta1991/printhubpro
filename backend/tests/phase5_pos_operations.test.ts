import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

describe('Phase 5 — Counter POS, Financial Ledger & Shop Operations', () => {
  let token: string;
  let tenant: any;
  let shop: any;
  let branch: any;
  let inventoryItemId: string;
  let activeShiftId: string;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('password123', 10);

    tenant = await prisma.tenant.create({
      data: { name: 'POS Operations Hub', slug: `pos-hub-${Date.now()}` },
    });

    shop = await prisma.shop.create({
      data: {
        tenantId: tenant.id,
        name: 'Shiv Counter POS Shop',
        shopCode: `POS-${Math.floor(1000 + Math.random() * 9000)}`,
      },
    });

    branch = await prisma.branch.create({
      data: {
        shopId: shop.id,
        name: 'Main Counter Branch',
      },
    });

    const user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        branchId: branch.id,
        email: `pos_owner_${Date.now()}@test.local`,
        passwordHash,
        fullName: 'Counter Incharge',
        role: 'SHOP_OWNER',
      },
    });

    // Create an inventory item for tracking
    const inv = await prisma.inventoryItem.create({
      data: {
        shopId: shop.id,
        name: 'JK Copier A4 Ream (500 sheets)',
        category: 'PAPER',
        unit: 'REAM',
        currentStock: 10,
        reorderLevel: 3,
        costPrice: 280.0,
      },
    });
    inventoryItemId = inv.id;

    // Login
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: user.email,
      password: 'password123',
    });
    token = loginRes.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. POST /api/v1/pos/shifts/open should open daily cash drawer shift', async () => {
    const res = await request(app)
      .post('/api/v1/pos/shifts/open')
      .set('Authorization', `Bearer ${token}`)
      .send({ openingFloat: 500.0 });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('OPEN');
    expect(res.body.data.openingCashFloat).toBe(500.0);
    activeShiftId = res.body.data.id;
  });

  it('2. POST /api/v1/pos/sale should process walk-in counter sale with SPLIT payment (Cash + UPI)', async () => {
    // Total sale = 10 B&W copies (₹20) + 1 Spiral Binding (₹30) = ₹50
    // Payment = ₹20 Cash + ₹30 UPI
    const res = await request(app)
      .post('/api/v1/pos/sale')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Rohit Khandelwal',
        customerPhone: '+91 9922114455',
        items: [
          {
            name: 'B&W Photocopy A4',
            quantity: 10,
            unitPrice: 2.0,
            inventoryItemId,
          },
          {
            name: 'Spiral Binding A4',
            quantity: 1,
            unitPrice: 30.0,
          },
        ],
        payments: [
          { method: 'CASH', amount: 20.0 },
          { method: 'UPI', amount: 30.0, txnId: 'UPI_POS_SPLIT_01' },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('COMPLETED');
    expect(res.body.data.paymentStatus).toBe('PAID');
    expect(res.body.data.grandTotal).toBe(50.0);
    expect(res.body.data.paymentMethod).toBe('SPLIT');
    expect(res.body.data.payments.length).toBe(2);

    // Verify inventory deduction
    const invCheck = await prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId },
    });
    // 10 reams - 10 = 0 (or deducted correctly)
    expect(invCheck?.currentStock).toBeLessThan(10);
  });

  it('3. POST /api/v1/pos/sale should reject payment amount mismatch', async () => {
    const res = await request(app)
      .post('/api/v1/pos/sale')
      .set('Authorization', `Bearer ${token}`)
      .send({
        items: [{ name: 'Test Photocopy', quantity: 5, unitPrice: 2.0 }], // Total = 10
        payments: [{ method: 'CASH', amount: 8.0 }], // Underpaid by 2
      });

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('do not match bill total');
  });

  it('4. POST /api/v1/pos/expenses should record shop expenses', async () => {
    const res = await request(app)
      .post('/api/v1/pos/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Morning Tea and Biscuits for Staff',
        category: 'TEA_SNACKS',
        amount: 80.0,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.amount).toBe(80.0);
  });

  it('5. POST /api/v1/pos/shifts/close should calculate expected cash and variance', async () => {
    // Opening float = 500
    // Cash collected = 20
    // Cash expenses = 80
    // Expected cash = 500 + 20 - 80 = 440
    // Let's pass closingCashActual = 440 -> variance = 0
    const res = await request(app)
      .post('/api/v1/pos/shifts/close')
      .set('Authorization', `Bearer ${token}`)
      .send({
        shiftId: activeShiftId,
        closingCashActual: 440.0,
        notes: 'End of day counter closing',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('CLOSED');
    expect(res.body.data.expectedCash).toBe(440.0);
    expect(res.body.data.variance).toBe(0.0);
  });

  it('6. GET /api/v1/pos/reports/daily should return unified daily financial summary', async () => {
    const res = await request(app)
      .get('/api/v1/pos/reports/daily')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalRevenue).toBeGreaterThan(0);
    expect(res.body.data.cashTotal).toBeDefined();
    expect(res.body.data.upiTotal).toBeDefined();
    expect(res.body.data.netProfit).toBeDefined();
  });
});
