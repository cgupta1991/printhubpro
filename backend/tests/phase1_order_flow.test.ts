import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';
import { PDFDocument } from 'pdf-lib';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

describe('Phase 1 — Customer QR & Core Print Workflow', () => {
  let token: string;
  let tenant: any;
  let shop: any;
  let branch: any;
  let samplePdfPath: string;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('password123', 10);

    // 1. Ensure isolated tenant, shop, branch, user for this test suite
    tenant = await prisma.tenant.create({
      data: { name: 'Phase 1 Print Hub', slug: `p1-hub-${Date.now()}` },
    });

    shop = await prisma.shop.create({
      data: {
        tenantId: tenant.id,
        name: 'Shiv Xerox Phase 1',
        shopCode: `P1-${Math.floor(1000 + Math.random() * 9000)}`,
        upiId: 'shiv@upi',
      },
    });

    branch = await prisma.branch.create({
      data: {
        shopId: shop.id,
        name: 'Main Campus Branch',
      },
    });

    await prisma.pricingRule.create({
      data: {
        branchId: branch.id,
        paperSize: 'A4',
        colorMode: 'BW',
        isDuplex: false,
        pricePerPage: 2.0,
      },
    });

    await prisma.printer.create({
      data: {
        shopId: shop.id,
        branchId: branch.id,
        name: 'HP LaserJet Heavy',
        type: 'LASER',
        supportedPapers: 'A4',
      },
    });

    const user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        branchId: branch.id,
        email: `phase1_owner_${Date.now()}@test.local`,
        passwordHash,
        fullName: 'Phase 1 Tester',
        role: 'SHOP_OWNER',
      },
    });

    // 2. Log in with the newly created test user
    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: user.email,
      password: 'password123',
    });
    token = loginRes.body.data.token;

    // 3. Create a real 3-page test PDF file in uploads
    const pdfDoc = await PDFDocument.create();
    pdfDoc.addPage([595, 842]);
    pdfDoc.addPage([595, 842]);
    pdfDoc.addPage([595, 842]);
    const pdfBytes = await pdfDoc.save();

    const uploadDir = path.resolve('./uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    samplePdfPath = path.join(uploadDir, `test_3pages_${Date.now()}.pdf`);
    fs.writeFileSync(samplePdfPath, pdfBytes);
  });

  afterAll(async () => {
    if (samplePdfPath && fs.existsSync(samplePdfPath)) {
      fs.unlinkSync(samplePdfPath);
    }
    await prisma.$disconnect();
  });

  it('1. GET /public/qr/:shopCode should return shop details and active branch', async () => {
    const res = await request(app).get(`/api/v1/public/qr/${shop.shopCode}`);
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.shopCode).toBe(shop.shopCode);
    expect(res.body.data.branches.length).toBeGreaterThan(0);
  });

  it('2. POST /public/upload should upload PDF and accurately count pages', async () => {
    const res = await request(app)
      .post('/api/v1/public/upload')
      .attach('file', samplePdfPath);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.pageCount).toBe(3); // Accurately extracted from PDF!
    expect(res.body.data.mimeType).toBe('application/pdf');
  });

  it('3. POST /public/quotes/calculate should calculate server-side price correctly', async () => {
    const res = await request(app)
      .post('/api/v1/public/quotes/calculate')
      .send({
        branchId: branch.id,
        items: [
          {
            fileId: 'mock-file-1',
            originalName: 'Assignment.pdf',
            pageCount: 3,
            copies: 2, // 3 pages * 2 copies = 6 pages total
            colorMode: 'BW',
            duplex: false, // Rate: ₹2.00
            paperSize: 'A4',
          },
        ],
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    // 6 pages * ₹2.00 = ₹12.00
    expect(res.body.data.grandTotal).toBe(12.0);
    expect(res.body.data.quoteId).toBeDefined();
  });

  it('4. POST /public/orders should enforce Idempotency', async () => {
    const idempotencyKey = `idemp_${Date.now()}`;

    const orderPayload = {
      shopId: shop.id,
      branchId: branch.id,
      customerName: 'Sanjay Rawat',
      customerPhone: '+91 9898989898',
      paymentMethod: 'UPI_ONLINE',
      idempotencyKey,
      items: [
        {
          fileId: 'mock-file-idempotent',
          originalName: 'Thesis.pdf',
          pageCount: 10,
          copies: 1,
          colorMode: 'BW',
          duplex: false,
          paperSize: 'A4',
        },
      ],
    };

    // First submission
    const res1 = await request(app).post('/api/v1/public/orders').send(orderPayload);
    expect(res1.status).toBe(201);
    expect(res1.body.data.trackingCode).toBeDefined();
    const firstOrderId = res1.body.data.orderId;

    // Second submission with identical idempotencyKey
    const res2 = await request(app).post('/api/v1/public/orders').send(orderPayload);
    expect(res2.status).toBe(200);
    expect(res2.body.data.id).toBe(firstOrderId);
    expect(res2.body.meta?.replayed).toBe(true);
  });

  it('5. POST /public/payments/simulate-success should record transaction and mark PAID', async () => {
    // Create an order first
    const orderRes = await request(app).post('/api/v1/public/orders').send({
      shopId: shop.id,
      branchId: branch.id,
      customerName: 'Pooja Hegde',
      paymentMethod: 'UPI_ONLINE',
      items: [
        {
          fileId: 'file-upi-test',
          originalName: 'Form.pdf',
          pageCount: 1,
          copies: 1,
          colorMode: 'BW',
          duplex: false,
          paperSize: 'A4',
        },
      ],
    });

    const orderId = orderRes.body.data.orderId;

    // Simulate payment
    const payRes = await request(app)
      .post('/api/v1/public/payments/simulate-success')
      .send({ orderId, txnId: 'UPI_SANDBOX_SUCCESS_991' });

    expect(payRes.status).toBe(200);
    expect(payRes.body.data.order.paymentStatus).toBe('PAID');
    expect(payRes.body.data.transaction.status).toBe('SUCCESS');
  });

  it('6. Dispatch to Printer and Mock Print Agent execution cycle', async () => {
    // Create order with 1 item
    const orderRes = await request(app).post('/api/v1/public/orders').send({
      shopId: shop.id,
      branchId: branch.id,
      customerName: 'Vikas Dubey',
      paymentMethod: 'COUNTER_CASH',
      items: [
        {
          fileId: 'file-print-agent-test',
          originalName: 'OfficeDoc.pdf',
          pageCount: 5,
          copies: 1,
          colorMode: 'BW',
          duplex: false,
          paperSize: 'A4',
        },
      ],
    });

    const order = orderRes.body.data;
    const orderItemId = order.items[0].id;

    // Dispatch item to printer
    const dispatchRes = await request(app)
      .post(`/api/v1/orders/items/${orderItemId}/print`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(dispatchRes.status).toBe(201);
    expect(dispatchRes.body.data.status).toBe('PENDING');

    // Trigger Mock Print Agent Cycle
    const agentRes = await request(app)
      .post('/api/v1/orders/mock-agent/cycle')
      .set('Authorization', `Bearer ${token}`);

    expect(agentRes.status).toBe(200);
    expect(agentRes.body.data.jobsProcessed).toBeGreaterThan(0);

    // Verify parent order reached READY_FOR_PICKUP
    const orderCheck = await prisma.customerOrder.findUnique({
      where: { id: order.orderId },
    });
    expect(orderCheck?.status).toBe('READY_FOR_PICKUP');
  });

  it('7. Razorpay Signature Verification and Live Payment Flow', async () => {
    // Create test order
    const orderRes = await request(app).post('/api/v1/public/orders').send({
      shopId: shop.id,
      branchId: branch.id,
      customerName: 'Anita Sharma',
      paymentMethod: 'UPI_ONLINE',
      items: [
        {
          fileId: 'mock-file-rzp',
          originalName: 'Ticket.pdf',
          pageCount: 1,
          copies: 1,
          colorMode: 'COLOR',
          duplex: false,
          paperSize: 'A4',
        },
      ],
    });

    const orderId = orderRes.body.data.orderId;

    // Get Razorpay config
    const configRes = await request(app).get(`/api/v1/public/payments/razorpay/config/${orderId}`);
    expect(configRes.status).toBe(200);
    expect(configRes.body.data.gateway).toBe('RAZORPAY');

    // Generate valid HMAC signature
    const secret = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret';
    const razorpayOrderId = 'order_test_998811';
    const razorpayPaymentId = 'pay_test_776655';
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
    const validSignature = hmac.digest('hex');

    // Test Tampered Signature (Must be rejected with 400)
    const badRes = await request(app).post('/api/v1/public/payments/razorpay/verify').send({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: 'tampered_fake_signature_hex',
    });
    expect(badRes.status).toBe(400);

    // Test Valid Signature (Must succeed with 200)
    const goodRes = await request(app).post('/api/v1/public/payments/razorpay/verify').send({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature: validSignature,
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.data.order.paymentStatus).toBe('PAID');
    expect(goodRes.body.data.order.status).toBe('QUEUED');
    expect(goodRes.body.data.transaction.gateway).toBe('RAZORPAY');

    // Verify PrintJob was released automatically once Razorpay payment succeeded
    const jobsAfterPay = await prisma.printJob.findMany({
      where: { orderItem: { orderId } },
    });
    expect(jobsAfterPay.length).toBe(1);
    expect(jobsAfterPay[0].status).toBe('PENDING');
  });

  it('8. Unpaid UPI_ONLINE order must NOT dispatch or print until payment succeeds', async () => {
    // Pair an agent device so we can test /agent/jobs/pending directly
    const pairCodeRes = await request(app)
      .post('/api/v1/agent/generate-pairing-code')
      .set('Authorization', `Bearer ${token}`);
    const pairRes = await request(app).post('/api/v1/agent/pair').send({
      pairingCode: pairCodeRes.body.data.pairingCode,
      machineName: 'UPI-GATE-TEST-PC',
    });
    const deviceToken = pairRes.body.data.deviceToken;

    // 1. Customer submits UPI_ONLINE order
    const orderRes = await request(app).post('/api/v1/public/orders').send({
      shopId: shop.id,
      branchId: branch.id,
      customerName: 'Unpaid UPI Tester',
      paymentMethod: 'UPI_ONLINE',
      items: [
        {
          fileId: 'file-upi-gate-1',
          originalName: 'LockedDoc.pdf',
          pageCount: 2,
          copies: 1,
          colorMode: 'BW',
          duplex: false,
          paperSize: 'A4',
        },
      ],
    });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.status).toBe('PENDING_PAYMENT');
    expect(orderRes.body.data.paymentStatus).toBe('PENDING');

    const orderId = orderRes.body.data.orderId;
    const orderItemId = orderRes.body.data.items[0].id;

    // 2. Zero PrintJob rows should exist while UPI payment is PENDING
    const jobsBeforePay = await prisma.printJob.findMany({
      where: { orderItemId },
    });
    expect(jobsBeforePay.length).toBe(0);

    // 3. Agent order list & pending spooler queue must NOT expose unpaid UPI order
    const agentOrdersBefore = await request(app).get(`/api/v1/public/agent/orders/${shop.shopCode}`);
    expect(agentOrdersBefore.status).toBe(200);
    expect(agentOrdersBefore.body.data.some((o: any) => o.id === orderId)).toBe(false);

    const agentJobsBefore = await request(app)
      .get('/api/v1/agent/jobs/pending')
      .set('X-Device-Token', deviceToken);
    expect(agentJobsBefore.status).toBe(200);
    expect(agentJobsBefore.body.data.some((j: any) => j.orderItemId === orderItemId)).toBe(false);

    // 4. Direct dispatch or print-status jumps must fail with 402
    const dispatchBlocked = await request(app)
      .post(`/api/v1/orders/items/${orderItemId}/print`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(dispatchBlocked.status).toBe(402);

    const statusBlocked = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PRINTING' });
    expect(statusBlocked.status).toBe(402);

    const agentStatusBlocked = await request(app)
      .patch(`/api/v1/public/agent/orders/${orderId}/status`)
      .send({ status: 'PRINTED' });
    expect(agentStatusBlocked.status).toBe(402);

    // 5. Simulate UPI payment success -> order releases for printing
    const payRes = await request(app)
      .post('/api/v1/public/payments/simulate-success')
      .send({ orderId, txnId: `UPI_OK_${Date.now()}` });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.order.paymentStatus).toBe('PAID');
    expect(payRes.body.data.order.status).toBe('QUEUED');

    const jobsAfterPay = await prisma.printJob.findMany({
      where: { orderItemId },
    });
    expect(jobsAfterPay.length).toBe(1);
    expect(jobsAfterPay[0].status).toBe('PENDING');

    // 6. Now Agent sees both the order & pending job cleanly
    const agentOrdersAfter = await request(app).get(`/api/v1/public/agent/orders/${shop.shopCode}`);
    expect(agentOrdersAfter.body.data.some((o: any) => o.id === orderId)).toBe(true);

    const agentJobsAfter = await request(app)
      .get('/api/v1/agent/jobs/pending')
      .set('X-Device-Token', deviceToken);
    expect(agentJobsAfter.body.data.some((j: any) => j.orderItemId === orderItemId)).toBe(true);
  });
});
