import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import prisma from '../src/lib/prisma';
import bcrypt from 'bcryptjs';
import { PDFDocument, rgb } from 'pdf-lib';
import path from 'path';
import fs from 'fs';
import { SmartPageDetectorService } from '../src/services/smart_page_detector.service';
import { SmartPrintRouterService } from '../src/services/smart_print_router.service';
import { GstInvoiceService } from '../src/services/gst_invoice.service';
import { WhatsAppNotificationService } from '../src/services/whatsapp_notification.service';
import { LiveStreamService } from '../src/services/live_stream.service';

describe('Phase 8 — Advanced Document Intelligence, Smart Routing, GST & Live Notifications', () => {
  let token: string;
  let tenant: any;
  let shop: any;
  let branch: any;
  let bwPrinter: any;
  let colorPrinter: any;
  let testOrder: any;
  let samplePdfPath: string;

  beforeAll(async () => {
    const passwordHash = await bcrypt.hash('password123', 10);

    tenant = await prisma.tenant.create({
      data: { name: 'Advanced Print Tech', slug: `adv-tech-${Date.now()}` },
    });

    shop = await prisma.shop.create({
      data: {
        tenantId: tenant.id,
        name: 'Smart Xerox Hub',
        shopCode: `SMART-${Math.floor(1000 + Math.random() * 9000)}`,
        upiId: 'smart@upi',
      },
    });

    branch = await prisma.branch.create({
      data: {
        shopId: shop.id,
        name: 'Main Tech Branch',
        phone: '+91 99999 88888',
      },
    });

    // Create 2 specialized printers in this branch:
    // 1. High speed monochrome laser
    bwPrinter = await prisma.printer.create({
      data: {
        shopId: shop.id,
        branchId: branch.id,
        name: 'HP LaserJet Pro M404dn',
        model: 'LaserJet-M404',
        type: 'LASER',
        isColor: false,
        isDuplex: true,
        supportedPapers: 'A4,Legal',
        isOnline: true,
      },
    });

    // 2. High fidelity color inktank
    colorPrinter = await prisma.printer.create({
      data: {
        shopId: shop.id,
        branchId: branch.id,
        name: 'Epson EcoTank L8050 Photo',
        model: 'EcoTank-L8050',
        type: 'INKJET',
        isColor: true,
        isDuplex: false,
        supportedPapers: 'A4,PHOTO_4X6',
        isOnline: true,
      },
    });

    const user = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        branchId: branch.id,
        email: `adv_owner_${Date.now()}@test.local`,
        passwordHash,
        fullName: 'Smart Shop Owner',
        role: 'SHOP_OWNER',
      },
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: user.email,
      password: 'password123',
    });
    token = loginRes.body.data.token;

    // Create a multi-page sample PDF: 1 content page + 1 blank page
    const pdfDoc = await PDFDocument.create();
    const page1 = pdfDoc.addPage([595, 842]);
    page1.drawText('Sample Page 1 with actual study material text', {
      x: 50,
      y: 800,
      size: 14,
      color: rgb(0, 0, 0),
    });
    // Add page 2 (Blank page)
    pdfDoc.addPage([595, 842]);

    const pdfBytes = await pdfDoc.save();
    const uploadsDir = path.resolve('./uploads');
    if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
    samplePdfPath = path.join(uploadsDir, `smart_test_${Date.now()}.pdf`);
    fs.writeFileSync(samplePdfPath, Buffer.from(pdfBytes));

    // Create test order for GST and WhatsApp testing
    testOrder = await prisma.customerOrder.create({
      data: {
        shopId: shop.id,
        branchId: branch.id,
        orderNumber: 'ORD-ADV-101',
        trackingCode: `TRACK-ADV-${Date.now()}`,
        pickupCode: '9876',
        customerName: 'Priya Verma',
        customerPhone: '9876543210',
        subtotal: 118.0,
        grandTotal: 118.0,
        paymentStatus: 'PAID',
        paymentMethod: 'UPI_ONLINE',
        items: {
          create: {
            fileId: 'mock-file-adv-1',
            fileName: 'ResearchPaper.pdf',
            filePath: '/uploads/mock.pdf',
            mimeType: 'application/pdf',
            fileSizeBytes: 10240,
            pageCount: 10,
            copies: 2,
            colorMode: 'BW',
            isDuplex: false,
            paperSize: 'A4',
            itemTotal: 40.0,
          },
        },
      },
    });
  });

  afterAll(async () => {
    if (fs.existsSync(samplePdfPath)) {
      try {
        fs.unlinkSync(samplePdfPath);
      } catch (_) {}
    }
    await prisma.$disconnect();
  });

  it('1. Smart Document Intelligence: Detects total pages, blank pages, and paper savings', async () => {
    const analysis = await SmartPageDetectorService.analyzeDocument(samplePdfPath);

    expect(analysis.totalPages).toBe(2);
    expect(analysis.blankPages).toBe(1);
    expect(analysis.recommendedPaperSavings).toBe(1);
    expect(analysis.estimatedPrintTimeSeconds).toBeGreaterThan(0);
    expect(analysis.pages.length).toBe(2);
    expect(analysis.pages[1].isBlank).toBe(true);
  });

  it('2. Smart Document Intelligence API: POST /api/v1/public/analyze-document', async () => {
    const res = await request(app)
      .post('/api/v1/public/analyze-document')
      .attach('file', samplePdfPath);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totalPages).toBe(2);
    expect(res.body.data.blankPages).toBe(1);
  });

  it('3. Smart Multi-Printer Router: Routes B&W to laser and Color to photoprinter', async () => {
    // BW job routing
    const bwRoute = await SmartPrintRouterService.routeJob({
      branchId: branch.id,
      colorMode: 'BW',
      paperSize: 'A4',
      isDuplex: false,
      totalCopies: 5,
    });
    expect(bwRoute.selectedPrinterId).toBe(bwPrinter.id);
    expect(bwRoute.printerModel).toContain('LaserJet');

    // Color job routing
    const colorRoute = await SmartPrintRouterService.routeJob({
      branchId: branch.id,
      colorMode: 'COLOR',
      paperSize: 'A4',
      isDuplex: false,
      totalCopies: 1,
    });
    expect(colorRoute.selectedPrinterId).toBe(colorPrinter.id);
    expect(colorRoute.printerModel).toContain('EcoTank');
  });

  it('4. B2B Indian GST Tax Invoice: Generates SAC 9989 invoice with CGST+SGST', async () => {
    const res = await request(app)
      .get(`/api/v1/orders/${testOrder.id}/gst-invoice?customerGstin=07ABCDE1234F1Z5&customerBusinessName=Apex%20Consultants`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const inv = res.body.data;
    expect(inv.sacCode).toBe('9989');
    expect(inv.buyer.gstin).toBe('07ABCDE1234F1Z5');
    expect(inv.taxSummary.cgstAmount).toBeGreaterThan(0);
    expect(inv.taxSummary.sgstAmount).toBeGreaterThan(0);
    // Taxable + CGST + SGST must sum to grand total
    const computedTotal = Math.round((inv.taxSummary.taxableAmount + inv.taxSummary.totalTax) * 100) / 100;
    expect(computedTotal).toBe(testOrder.grandTotal);
  });

  it('5. WhatsApp Notification Service: Generates 1-click wa.me link with pickup token', async () => {
    const res = await request(app)
      .get(`/api/v1/orders/${testOrder.id}/whatsapp-link`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const wa = res.body.data;
    expect(wa.waLink).toContain('https://wa.me/919876543210');
    expect(wa.message).toContain(testOrder.pickupCode);
    expect(wa.message).toContain(shop.name);
  });

  it('6. Live Stream SSE: Broadcasts live event and handles client lifecycle', () => {
    const fakeRes: any = {
      write: () => {},
      on: () => {},
    };

    LiveStreamService.addClient({
      id: 'test-client-99',
      tenantId: tenant.id,
      res: fakeRes,
    });

    expect(LiveStreamService.getActiveClientCount(tenant.id)).toBeGreaterThan(0);

    // Broadcast test
    expect(() => {
      LiveStreamService.broadcast(tenant.id, 'TEST_EVENT', { ping: true });
    }).not.toThrow();

    LiveStreamService.removeClient('test-client-99');
  });
});
