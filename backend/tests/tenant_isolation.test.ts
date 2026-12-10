  import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

describe('Print Hub Pro — Core Foundation & Tenant Isolation', () => {
  let tenant1: any;
  let tenant2: any;
  let shop1: any;
  let shop2: any;
  let branch1: any;
  let branch2: any;
  let tokenTenant1: string;
  let tokenTenant2: string;

  beforeAll(async () => {
    // Clean test data
    await prisma.customerOrder.deleteMany();
    await prisma.user.deleteMany();
    await prisma.branch.deleteMany();
    await prisma.shop.deleteMany();
    await prisma.tenant.deleteMany();

    const passwordHash = await bcrypt.hash('password123', 10);

    // Create Tenant 1
    tenant1 = await prisma.tenant.create({
      data: { name: 'Tenant 1 Services', slug: 'tenant-1' },
    });
    shop1 = await prisma.shop.create({
      data: { tenantId: tenant1.id, name: 'Shop 1', shopCode: 'SHOP-01' },
    });
    branch1 = await prisma.branch.create({
      data: { shopId: shop1.id, name: 'Branch 1' },
    });
    await prisma.user.create({
      data: {
        tenantId: tenant1.id,
        branchId: branch1.id,
        email: 'user1@tenant1.local',
        passwordHash,
        fullName: 'Tenant 1 Owner',
        role: 'SHOP_OWNER',
      },
    });

    // Create Tenant 2
    tenant2 = await prisma.tenant.create({
      data: { name: 'Tenant 2 Services', slug: 'tenant-2' },
    });
    shop2 = await prisma.shop.create({
      data: { tenantId: tenant2.id, name: 'Shop 2', shopCode: 'SHOP-02' },
    });
    branch2 = await prisma.branch.create({
      data: { shopId: shop2.id, name: 'Branch 2' },
    });
    await prisma.user.create({
      data: {
        tenantId: tenant2.id,
        branchId: branch2.id,
        email: 'user2@tenant2.local',
        passwordHash,
        fullName: 'Tenant 2 Owner',
        role: 'SHOP_OWNER',
      },
    });

    // Create Order in Tenant 1
    await prisma.customerOrder.create({
      data: {
        shopId: shop1.id,
        branchId: branch1.id,
        orderNumber: 'ORD-T1-001',
        trackingCode: 'PHP-T1',
        pickupCode: '1111',
        subtotal: 50.0,
        grandTotal: 50.0,
      },
    });

    // Log in as Tenant 1
    const res1 = await request(app).post('/api/v1/auth/login').send({
      email: 'user1@tenant1.local',
      password: 'password123',
    });
    tokenTenant1 = res1.body.data.token;

    // Log in as Tenant 2
    const res2 = await request(app).post('/api/v1/auth/login').send({
      email: 'user2@tenant2.local',
      password: 'password123',
    });
    tokenTenant2 = res2.body.data.token;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('1. GET /api/v1/health should return 200 OK', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('2. GET /api/v1/public/qr/:shopCode should resolve shop profile publicly', async () => {
    const res = await request(app).get('/api/v1/public/qr/SHOP-01');
    expect(res.status).toBe(200);
    expect(res.body.data.shopCode).toBe('SHOP-01');
    expect(res.body.data.shopName).toBe('Shop 1');
  });

  it('3. Multi-Tenant Isolation: Tenant 2 MUST NOT see Tenant 1 orders', async () => {
    // Tenant 1 fetches orders -> sees 1 order
    const resTenant1 = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${tokenTenant1}`);
    expect(resTenant1.status).toBe(200);
    expect(resTenant1.body.data.length).toBe(1);
    expect(resTenant1.body.data[0].orderNumber).toBe('ORD-T1-001');

    // Tenant 2 fetches orders -> sees 0 orders
    const resTenant2 = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${tokenTenant2}`);
    expect(resTenant2.status).toBe(200);
    expect(resTenant2.body.data.length).toBe(0);
  });

  it('4. POST /api/v1/auth/change-password should validate current password and update login hash', async () => {
    const noAuth = await request(app)
      .post('/api/v1/auth/change-password')
      .send({ currentPassword: 'password123', newPassword: 'newpass999' });
    expect(noAuth.status).toBe(401);

    const badCurrent = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${tokenTenant1}`)
      .send({ currentPassword: 'wrongpassword', newPassword: 'newpass999' });
    expect(badCurrent.status).toBe(400);

    const okRes = await request(app)
      .post('/api/v1/auth/change-password')
      .set('Authorization', `Bearer ${tokenTenant1}`)
      .send({ currentPassword: 'password123', newPassword: 'newpass999' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);

    const oldLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'user1@tenant1.local',
      password: 'password123',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'user1@tenant1.local',
      password: 'newpass999',
    });
    expect(newLogin.status).toBe(200);
  });

  it('5. POST /api/v1/saas/superadmin/tenants/:id/reset-password requires SUPER_ADMIN and updates DB password', async () => {
    // Non-admin SHOP_OWNER cannot reset tenant passwords
    const forbidden = await request(app)
      .post(`/api/v1/saas/superadmin/tenants/${shop2.shopCode}/reset-password`)
      .set('Authorization', `Bearer ${tokenTenant1}`)
      .send({ newPassword: 'resetpass777' });
    expect(forbidden.status).toBe(403);

    // Seed SUPER_ADMIN user & obtain token
    const sysTenant = await prisma.tenant.create({
      data: { name: 'Root Admin Tenant', slug: 'system-root-admin', plan: 'ENTERPRISE', status: 'ACTIVE' },
    });
    const adminHash = await bcrypt.hash('admin123', 10);
    await prisma.user.create({
      data: {
        tenantId: sysTenant.id,
        email: 'admin_test@printhub.local',
        passwordHash: adminHash,
        fullName: 'Root Admin',
        role: 'SUPER_ADMIN',
      },
    });
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin_test@printhub.local',
      password: 'admin123',
    });
    const adminToken = adminLogin.body.data.token;

    const resetRes = await request(app)
      .post(`/api/v1/saas/superadmin/tenants/${shop2.shopCode}/reset-password`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ newPassword: 'resetpass777' });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.email).toBe('user2@tenant2.local');

    const shop2Login = await request(app).post('/api/v1/auth/login').send({
      email: 'user2@tenant2.local',
      password: 'resetpass777',
    });
    expect(shop2Login.status).toBe(200);
  });

  it('6. POST /api/v1/saas/superadmin/tenants creates shop, branch, and owner login in DB (SUPER_ADMIN only)', async () => {
    const unauth = await request(app)
      .post('/api/v1/saas/superadmin/tenants')
      .send({
        shopName: 'Unauthorized Shop',
        ownerName: 'Unauth Owner',
        email: 'unauth@shop.local',
        password: 'password123',
      });
    expect(unauth.status).toBe(401);

    const forbidden = await request(app)
      .post('/api/v1/saas/superadmin/tenants')
      .set('Authorization', `Bearer ${tokenTenant1}`)
      .send({
        shopName: 'Forbidden Shop',
        ownerName: 'Forbidden Owner',
        email: 'forbidden@shop.local',
        password: 'password123',
      });
    expect(forbidden.status).toBe(403);

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin_test@printhub.local',
      password: 'admin123',
    });
    const adminToken = adminLogin.body.data.token;

    const createRes = await request(app)
      .post('/api/v1/saas/superadmin/tenants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        shopName: 'Anand Xerox Center',
        shopCode: 'ANAND-99',
        ownerName: 'Anand Kumar',
        email: 'anand99@xerox.local',
        password: 'anandpass99',
        phone: '+91 98765 43210',
        address: 'Boring Road, Patna',
        upiId: 'anand99@okaxis',
        plan: 'PRO',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    expect(createRes.body.data.shop.shopCode).toBe('ANAND-99');
    expect(createRes.body.data.shop.upiId).toBe('anand99@okaxis');
    expect(createRes.body.data.user.email).toBe('anand99@xerox.local');
    expect(createRes.body.data.branch.address).toBe('Boring Road, Patna');

    // Newly created owner can log in immediately
    const ownerLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'anand99@xerox.local',
      password: 'anandpass99',
    });
    expect(ownerLogin.status).toBe(200);
    expect(ownerLogin.body.data.user.shopCode).toBe('ANAND-99');

    // Super Admin list returns owner metadata without passwordHash
    const listRes = await request(app).get('/api/v1/saas/superadmin/tenants');
    expect(listRes.status).toBe(200);
    const createdTenant = listRes.body.data.find((t: any) => t.shops?.[0]?.shopCode === 'ANAND-99');
    expect(createdTenant).toBeTruthy();
    expect(createdTenant.users?.[0]?.email).toBe('anand99@xerox.local');
    expect(createdTenant.users?.[0]?.passwordHash).toBeUndefined();

    // Duplicate shopCode rejected cleanly
    const dupRes = await request(app)
      .post('/api/v1/saas/superadmin/tenants')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        shopName: 'Duplicate Shop',
        shopCode: 'ANAND-99',
        ownerName: 'Other Owner',
        email: 'other99@xerox.local',
        password: 'password123',
      });
    expect(dupRes.status).toBe(400);
  });
});
