import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';
import path from 'path';
import fs from 'fs';
import { MaintenanceService } from '../src/services/maintenance.service';

describe('Phase 7 — Production Hardening & Release Gate Verification', () => {
  let victimToken: string;
  let attackerToken: string;
  let victimTenant: any;
  let victimShop: any;
  let attackerTenant: any;
  let victimOrder: any;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('password123', 10);

    // Victim Tenant
    victimTenant = await prisma.tenant.create({
      data: { name: 'Victim Print Shop', slug: `victim-${Date.now()}` },
    });
    victimShop = await prisma.shop.create({
      data: { tenantId: victimTenant.id, name: 'Victim Shop', shopCode: `VIC-${Date.now().toString().slice(-4)}` },
    });
    const victimBranch = await prisma.branch.create({
      data: { shopId: victimShop.id, name: 'Victim Branch' },
    });
    const victimUser = await prisma.user.create({
      data: {
        tenantId: victimTenant.id,
        branchId: victimBranch.id,
        email: `victim_${Date.now()}@test.local`,
        passwordHash,
        fullName: 'Victim Owner',
        role: 'SHOP_OWNER',
      },
    });

    // Attacker Tenant
    attackerTenant = await prisma.tenant.create({
      data: { name: 'Attacker Print Shop', slug: `attacker-${Date.now()}` },
    });
    const attackerShop = await prisma.shop.create({
      data: { tenantId: attackerTenant.id, name: 'Attacker Shop', shopCode: `ATK-${Date.now().toString().slice(-4)}` },
    });
    const attackerBranch = await prisma.branch.create({
      data: { shopId: attackerShop.id, name: 'Attacker Branch' },
    });
    const attackerUser = await prisma.user.create({
      data: {
        tenantId: attackerTenant.id,
        branchId: attackerBranch.id,
        email: `attacker_${Date.now()}@test.local`,
        passwordHash,
        fullName: 'Attacker Owner',
        role: 'SHOP_OWNER',
      },
    });

    // Create Victim's sensitive customer order
    victimOrder = await prisma.customerOrder.create({
      data: {
        shopId: victimShop.id,
        branchId: victimBranch.id,
        orderNumber: 'ORD-SENSITIVE-99',
        trackingCode: `PHP-SEC-${Date.now()}`,
        pickupCode: '1234',
        customerName: 'Top Secret Client',
        subtotal: 100.0,
        grandTotal: 100.0,
      },
    });

    // Logins
    const vRes = await request(app).post('/api/v1/auth/login').send({
      email: victimUser.email,
      password: 'password123',
    });
    victimToken = vRes.body.data.token;

    const aRes = await request(app).post('/api/v1/auth/login').send({
      email: attackerUser.email,
      password: 'password123',
    });
    attackerToken = aRes.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. GET /api/v1/health should verify live database connection', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.database).toBe('connected');
  });

  it('2. IDOR Protection: Attacker MUST NOT be able to update Victim Order status', async () => {
    // Attacker attempts to cancel victim's order
    const res = await request(app)
      .patch(`/api/v1/orders/${victimOrder.id}/status`)
      .set('Authorization', `Bearer ${attackerToken}`)
      .send({ status: 'CANCELLED' });

    expect(res.status).toBe(404); // Blocked: order does not belong to attacker tenant
  });

  it('3. IDOR Protection: Attacker MUST NOT see Victim Order timeline or audit logs', async () => {
    const res = await request(app)
      .get(`/api/v1/orders/${victimOrder.id}/timeline`)
      .set('Authorization', `Bearer ${attackerToken}`);

    expect(res.status).toBe(404); // Blocked
  });

  it('4. Security Gate: Unauthenticated requests to protected endpoints MUST return 401', async () => {
    const res = await request(app).get('/api/v1/orders');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('5. Data Retention: Maintenance service should purge expired temporary files', async () => {
    const uploadsDir = path.resolve('./uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const testPurgeFile = path.join(uploadsDir, `expired_doc_${Date.now()}.pdf`);
    fs.writeFileSync(testPurgeFile, 'Dummy expired content');
    const past = new Date(Date.now() - 5000);
    fs.utimesSync(testPurgeFile, past, past);

    // Run purge for files older than 0 hours (immediate test purge)
    const result = await MaintenanceService.purgeExpiredFiles(0);
    expect(result.filesPurged).toBeGreaterThan(0);
    expect(fs.existsSync(testPurgeFile)).toBe(false); // Successfully wiped from disk!
  });

  it('6. Release Gate: Full API Endpoints Health Check', async () => {
    // QR resolver check
    const qrRes = await request(app).get(`/api/v1/public/qr/${victimShop.shopCode}`);
    expect(qrRes.status).toBe(200);

    // Photo presets check
    const photoRes = await request(app).get('/api/v1/studio/photo/presets');
    expect(photoRes.status).toBe(200);

    // Victim orders check
    const orderRes = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${victimToken}`);
    expect(orderRes.status).toBe(200);
    expect(orderRes.body.data.length).toBe(1);
  });
});
