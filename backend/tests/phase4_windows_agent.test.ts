import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

describe('Phase 4 — Windows Print Agent & Spooler Integration', () => {
  let token: string;
  let tenant: any;
  let shop: any;
  let branch: any;
  let pairingCode: string;
  let deviceToken: string;
  let testJobId: string;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('password123', 10);

    tenant = await prisma.tenant.create({
      data: { name: 'Windows Agent Test Hub', slug: `agent-hub-${Date.now()}` },
    });

    shop = await prisma.shop.create({
      data: {
        tenantId: tenant.id,
        name: 'Shiv Print Agent Test Shop',
        shopCode: `AGT-${Math.floor(1000 + Math.random() * 9000)}`,
      },
    });

    branch = await prisma.branch.create({
      data: {
        shopId: shop.id,
        name: 'Agent Testing Branch',
      },
    });

    const user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        branchId: branch.id,
        email: `agent_owner_${Date.now()}@test.local`,
        passwordHash,
        fullName: 'Agent Branch Owner',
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

  it('1. Owner should generate a 6-digit one-time pairing code', async () => {
    const res = await request(app)
      .post('/api/v1/agent/generate-pairing-code')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pairingCode).toMatch(/^\d{6}$/); // Exactly 6 digits
    pairingCode = res.body.data.pairingCode;
  });

  it('2. Windows Agent should pair successfully with the 6-digit code', async () => {
    const res = await request(app).post('/api/v1/agent/pair').send({
      pairingCode,
      machineName: 'DESKTOP-PRINT-COUNTER-1',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.deviceToken).toBeDefined();
    expect(res.body.data.branchId).toBe(branch.id);
    deviceToken = res.body.data.deviceToken;
  });

  it('3. Re-using the same consumed pairing code should fail', async () => {
    const res = await request(app).post('/api/v1/agent/pair').send({
      pairingCode,
      machineName: 'DESKTOP-ATTACKER',
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('4. Agent should sync discovered physical printers with the branch catalog', async () => {
    const discovered = [
      {
        name: 'Canon imageRUNNER 2520 (USB)',
        model: 'Canon iR2520 Heavy Duty Laser',
        type: 'LASER',
        isColor: false,
        isDuplex: true,
        supportedPapers: ['A4', 'Legal'],
      },
      {
        name: 'Epson EcoTank L805 (USB)',
        model: 'Epson L805 6-Color Photo Inkjet',
        type: 'INKJET',
        isColor: true,
        isDuplex: false,
        supportedPapers: ['A4', 'Photo_4x6'],
      },
    ];

    const res = await request(app)
      .post('/api/v1/agent/printers/sync')
      .set('X-Device-Token', deviceToken)
      .send({ printers: discovered });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBe(2);

    // Verify in database
    const savedPrinters = await prisma.printer.findMany({
      where: { branchId: branch.id },
    });
    expect(savedPrinters.length).toBe(2);
  });

  it('5. Agent should poll pending jobs with verified SHA-256 manifest', async () => {
    // Create an order and dispatch print job
    const order = await prisma.customerOrder.create({
      data: {
        shopId: shop.id,
        branchId: branch.id,
        orderNumber: 'ORD-AGT-01',
        trackingCode: 'PHP-AGT',
        pickupCode: '9021',
        subtotal: 20.0,
        grandTotal: 20.0,
      },
    });

    const item = await prisma.orderItem.create({
      data: {
        orderId: order.id,
        fileId: 'file-agent-test',
        fileName: 'Project_Contract.pdf',
        filePath: '/uploads/Project_Contract.pdf',
        mimeType: 'application/pdf',
        fileSizeBytes: 20480,
        pageCount: 5,
        paperSize: 'A4',
        colorMode: 'BW',
        itemTotal: 20.0,
      },
    });

    const job = await prisma.printJob.create({
      data: {
        orderItemId: item.id,
        status: 'PENDING',
        totalCopies: 1,
      },
    });
    testJobId = job.id;

    // Agent polls
    const res = await request(app)
      .get('/api/v1/agent/jobs/pending')
      .set('X-Device-Token', deviceToken);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);

    const receivedJob = res.body.data.find((j: any) => j.id === testJobId);
    expect(receivedJob).toBeDefined();
    expect(receivedJob.sha256Checksum).toBeDefined();
    expect(receivedJob.sha256Checksum.length).toBe(64); // Valid SHA-256 hex string
  });

  it('6. Agent updates status to UNCERTAIN when spooler is ambiguous', async () => {
    const res = await request(app)
      .post(`/api/v1/agent/jobs/${testJobId}/status`)
      .set('X-Device-Token', deviceToken)
      .send({
        status: 'UNCERTAIN',
        errorCode: 'SPOOLER_TIMEOUT_BEFORE_HARDWARE_ACK',
      });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('UNCERTAIN');
    expect(res.body.data.errorCode).toContain('SPOOLER_TIMEOUT');
  });

  it('7. Reconciliation should resolve uncertain job without duplicate printing', async () => {
    const res = await request(app)
      .post(`/api/v1/agent/jobs/${testJobId}/reconcile`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        resolution: 'MARK_COMPLETED',
        notes: 'Operator physically verified printed pages on output tray',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('COMPLETED');
  });

  it('8. Shop agent settings persist duplexPrinter, a3Printer, and photo4x6Printer slots', async () => {
    const patchRes = await request(app)
      .patch(`/api/v1/public/agent/shop/${shop.shopCode}/settings`)
      .send({
        bwPrinter: 'Canon LBP2900',
        duplexPrinter: 'HP LaserJet M404dn',
        a3Printer: 'Canon imageRUNNER 2425',
        photo4x6Printer: 'Epson L805 Photo',
      });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.success).toBe(true);

    const getRes = await request(app)
      .get(`/api/v1/public/agent/shop/${shop.shopCode}/settings`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.data.bwPrinter).toBe('Canon LBP2900');
    expect(getRes.body.data.duplexPrinter).toBe('HP LaserJet M404dn');
    expect(getRes.body.data.a3Printer).toBe('Canon imageRUNNER 2425');
    expect(getRes.body.data.photo4x6Printer).toBe('Epson L805 Photo');
  });
});
