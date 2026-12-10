import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import prisma from '../lib/prisma';
import { PricingService, buildShopRateCard } from '../services/pricing.service';
import { FileAnalyzerService } from '../services/file_analyzer.service';
import { SmartPageDetectorService } from '../services/smart_page_detector.service';
import { DocumentStudioService } from '../services/document_studio.service';
import { LiveStreamService } from '../services/live_stream.service';
import { PaymentService } from '../services/payment.service';
import { SaasService } from '../services/saas.service';
import { config } from '../config';
import { v4 as uuidv4 } from 'uuid';

export class PublicController {
  /**
   * QR Resolver: Fetches public shop profile and active branches using shopCode
   */
  static async resolveShopQR(req: Request, res: Response) {
    try {
      const { shopCode } = req.params;

      const shop = await prisma.shop.findUnique({
        where: { shopCode: shopCode.toUpperCase() },
        include: {
          tenant: true,
          branches: {
            select: {
              id: true,
              name: true,
              address: true,
              phone: true,
              isOnline: true,
              pricing: true,
            },
          },
        },
      });

      if (!shop) {
        return res.status(404).json({
          success: false,
          error: 'Shop not found',
        });
      }

      const sub = await SaasService.checkTenantSubscription(shop.tenantId);
      const isBranchOnline = shop.branches.length === 0 || shop.branches.some((b) => b.isOnline);
      const isShopOpen = Boolean(shop.isActive && isBranchOnline && !sub.isExpired);

      let parsedSettings: any = {};
      try {
        if ((shop as any).settings) {
          parsedSettings = typeof (shop as any).settings === 'string' ? JSON.parse((shop as any).settings) : (shop as any).settings;
        }
      } catch (_) {}

      return res.json({
        success: true,
        data: {
          shopId: shop.id,
          shopCode: shop.shopCode,
          shopName: shop.name,
          tagline: shop.tagline,
          accentColor: shop.accentColor,
          upiId: shop.upiId,
          isActive: shop.isActive && !sub.isExpired,
          isShopOpen,
          isExpired: sub.isExpired,
          expireMessage: sub.isExpired
            ? (sub.isTrial
                ? 'दुकान का 24 घंटे का फ्री ट्रायल समाप्त हो गया है। प्रिंटिंग और QR ऑर्डर्स बंद हैं। (Free Demo expired. Printing stopped.)'
                : 'दुकान का सब्सक्रिप्शन समाप्त हो गया है। प्रिंटिंग बंद है। (Subscription expired. Printing stopped.)')
            : null,
          paperInkStatus: parsedSettings.paperInkStatus || 'all_good',
          rateCard: buildShopRateCard(shop.branches?.[0]?.pricing || [], (shop as any).settings),
          counterApproval: {
            cash: parsedSettings.cashApproval !== undefined ? Boolean(parsedSettings.cashApproval) : false,
            paid: parsedSettings.paidApproval !== undefined ? Boolean(parsedSettings.paidApproval) : true,
          },
          branches: shop.branches,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Secure Multi-File Upload & Page Count Extraction
   */
  static async uploadFile(req: Request, res: Response) {
    try {
      const shopCode = (req.query.shopCode || req.headers['x-shop-code'] || '').toString().trim().toUpperCase();
      if (shopCode) {
        const shop = await prisma.shop.findUnique({
          where: { shopCode },
          include: { branches: true },
        });
        if (shop && (!shop.isActive || (shop.branches.length > 0 && !shop.branches.some((b) => b.isOnline)))) {
          return res.status(400).json({
            success: false,
            error: 'Shop is currently closed. File upload is paused.',
          });
        }
      }

      const file = req.file;
      if (!file) {
        return res.status(400).json({
          success: false,
          error: 'No file uploaded',
        });
      }

      const analyzed = await FileAnalyzerService.analyzeFile(file.path, file.mimetype);
      const wantAutoCrop = req.query.autoCrop === 'true' || req.body?.autoCrop === 'true' || req.body?.autoCrop === true;
      const isImage = file.mimetype.startsWith('image/') || /\.(jpg|jpeg|png|webp|bmp|gif)$/i.test(file.originalname || '');

      if (wantAutoCrop && isImage) {
        try {
          const uploadDir = path.resolve(config.storageDir);
          const rawBuf = fs.readFileSync(file.path);
          const cropRes = await DocumentStudioService.autoCropImageBuffer(rawBuf);
          if (cropRes.cropped) {
            const cropFilename = `crop_${Date.now()}_${uuidv4().substring(0, 8)}.jpg`;
            const cropPath = path.join(uploadDir, cropFilename);
            fs.writeFileSync(cropPath, cropRes.outputBuffer);
            const cropStats = fs.statSync(cropPath);
            return res.status(201).json({
              success: true,
              data: {
                fileId: pathId(cropFilename),
                downloadFilename: cropFilename,
                originalName: file.originalname,
                filePath: cropPath,
                mimeType: 'image/jpeg',
                sizeBytes: cropStats.size,
                pageCount: 1,
                autoCropped: true,
                removedAreaPercent: cropRes.removedAreaPercent,
              },
            });
          }
        } catch (_) {
          // Fall back to original uploaded image if crop fails
        }
      }

      return res.status(201).json({
        success: true,
        data: {
          fileId: pathId(file.filename),
          downloadFilename: file.filename,
          originalName: file.originalname,
          filePath: file.path,
          mimeType: analyzed.mimeType,
          sizeBytes: analyzed.sizeBytes,
          pageCount: analyzed.pageCount,
          autoCropped: false,
          removedAreaPercent: 0,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Calculate instant quote
   */
  static async calculateQuote(req: Request, res: Response) {
    try {
      const { branchId, items } = req.body;

      if (!branchId || !items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'branchId and items array are required',
        });
      }

      const quote = await PricingService.calculateQuote({ branchId, items });
      return res.json({ success: true, data: quote });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Submit Customer Order from QR portal with Idempotency & Audit Logging
   */
  static async submitOrder(req: Request, res: Response) {
    try {
      let {
        shopId,
        branchId,
        customerName,
        customerPhone,
        paymentMethod,
        items,
        notes,
        idempotencyKey,
      } = req.body;

      // Auto-resolve branchId or shopId if one is omitted
      if (!shopId && branchId) {
        const b = await prisma.branch.findUnique({ where: { id: branchId }, select: { shopId: true } });
        if (b) shopId = b.shopId;
      } else if (shopId && !branchId) {
        const b = await prisma.branch.findFirst({ where: { shopId, isOnline: true }, select: { id: true } });
        if (b) branchId = b.id;
      }

      if (!shopId || !branchId || !items || !Array.isArray(items)) {
        return res.status(400).json({
          success: false,
          error: 'shopId, branchId, and items are required',
        });
      }

      // 1. Idempotency Check: Return existing order if key is re-submitted
      if (idempotencyKey) {
        const existingOrder = await prisma.customerOrder.findUnique({
          where: { idempotencyKey },
          include: { items: true },
        });

        if (existingOrder) {
          return res.status(200).json({
            success: true,
            data: existingOrder,
            meta: { replayed: true },
          });
        }
      }

      // 2. Fetch Shop & Verify Subscription & Open Status
      const shop = await prisma.shop.findUnique({
        where: { id: shopId },
        include: { branches: true, tenant: true },
      });
      if (!shop) {
        return res.status(404).json({ success: false, error: 'Shop not found' });
      }

      // Check Demo / Subscription validity
      const sub = await SaasService.checkTenantSubscription(shop.tenantId);
      if (sub.isExpired) {
        return res.status(403).json({
          success: false,
          error: sub.isTrial
            ? 'दुकान का फ्री ट्रायल समाप्त हो गया है। प्रिंटिंग बंद है। कृपया दुकानदार से संपर्क करें। (Shop free demo expired. Printing stopped.)'
            : 'दुकान का सब्सक्रिप्शन समाप्त हो गया है। प्रिंटिंग बंद है। कृपया दुकानदार से संपर्क करें। (Subscription expired. Printing stopped.)',
          isExpired: true,
        });
      }

      if (!shop.isActive) {
        return res.status(400).json({
          success: false,
          error: 'Shop is currently closed. Customer orders are paused by the shopkeeper.',
        });
      }

      if (branchId) {
        const branch = await prisma.branch.findUnique({ where: { id: branchId } });
        if (branch && !branch.isOnline) {
          return res.status(400).json({
            success: false,
            error: 'This branch is currently offline. Orders cannot be accepted right now.',
          });
        }
      }

      // 3. Server-authoritative Quote Calculation
      const quote = await PricingService.calculateQuote({ branchId, items });

      // 4. Generate Short Tracking & Pickup Code
      const shortId = Math.floor(1000 + Math.random() * 9000).toString();
      const trackingCode = `PHP-${shortId}`;
      const pickupCode = Math.floor(1000 + Math.random() * 9000).toString();
      const orderNumber = `ORD-${Date.now().toString().slice(-6)}`;

      const resolvedPaymentMethod = paymentMethod || 'COUNTER_CASH';
      const isUpiUnpaid = resolvedPaymentMethod === 'UPI_ONLINE';

      // 5. Create Order & Items (UPI_ONLINE stays PENDING_PAYMENT until payment succeeds)
      const order = await prisma.customerOrder.create({
        data: {
          shopId,
          branchId,
          orderNumber,
          trackingCode,
          pickupCode,
          idempotencyKey: idempotencyKey || null,
          customerName: customerName || 'Walk-in Customer',
          customerPhone: customerPhone || null,
          status: isUpiUnpaid ? 'PENDING_PAYMENT' : 'QUEUED',
          paymentStatus: 'PENDING',
          paymentMethod: resolvedPaymentMethod,
          subtotal: quote.subtotal,
          taxAmount: quote.taxAmount,
          discountAmount: quote.discountAmount,
          grandTotal: quote.grandTotal,
          quoteId: quote.quoteId,
          notes: notes || null,
          items: {
            create: quote.items.map((item) => ({
              fileId: item.fileId || uuidv4(),
              fileName: item.originalName,
              filePath: `/uploads/${item.fileId || uuidv4()}`,
              mimeType: 'application/pdf',
              fileSizeBytes: 1024 * 100,
              pageCount: item.pageCount,
              copies: item.copies,
              paperSize: item.paperSize,
              colorMode: item.colorMode,
              isDuplex: item.duplex,
              binding: item.lamination
                ? item.binding && item.binding !== 'NONE'
                  ? `${item.binding}+LAMINATION`
                  : 'LAMINATION'
                : item.binding || 'NONE',
              itemTotal: item.itemTotal,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      // 5b. Auto-dispatch print jobs ONLY for non-UPI (cash) orders; UPI orders spool after payment succeeds
      if (!isUpiUnpaid) {
        await PaymentService.releaseOrderPrintJobs(order.id, { broadcastNewOrder: true });
      }

      // 6. Record Audit Log
      await prisma.auditLog.create({
        data: {
          tenantId: shop.tenantId,
          action: 'ORDER_CREATED',
          entityType: 'CustomerOrder',
          entityId: order.id,
          details: `Order ${order.orderNumber} placed for ₹${order.grandTotal} via ${order.paymentMethod}`,
        },
      });

      // 7. UPI Payload if Online
      let paymentInfo = null;
      if (paymentMethod === 'UPI_ONLINE') {
        paymentInfo = PaymentService.generateUpiPayload({
          orderNumber: order.orderNumber,
          grandTotal: order.grandTotal,
          shopUpiId: shop.upiId,
          shopName: shop.name,
        });
      }

      return res.status(201).json({
        success: true,
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          trackingCode: order.trackingCode,
          pickupCode: order.pickupCode,
          grandTotal: order.grandTotal,
          status: order.status,
          paymentStatus: order.paymentStatus,
          paymentMethod: order.paymentMethod,
          items: order.items,
          paymentInfo,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Track order by trackingCode
   */
  static async trackOrder(req: Request, res: Response) {
    try {
      const { trackingCode } = req.params;

      const order = await prisma.customerOrder.findUnique({
        where: { trackingCode },
        include: {
          shop: {
            select: {
              name: true,
              shopCode: true,
              accentColor: true,
              upiId: true,
            },
          },
          branch: {
            select: {
              name: true,
              address: true,
              phone: true,
            },
          },
          items: {
            include: {
              printJobs: true,
            },
          },
        },
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          error: 'Order not found',
        });
      }

      return res.json({ success: true, data: order });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Sandbox UPI payment simulation
   */
  static async simulatePaymentSuccess(req: Request, res: Response) {
    try {
      const { orderId, txnId } = req.body;
      if (!orderId) {
        return res.status(400).json({ success: false, error: 'orderId is required' });
      }

      const result = await PaymentService.simulatePaymentSuccess(orderId, txnId);
      return res.json({ success: true, data: result });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Get Razorpay Payment Order Configuration
   */
  static async getRazorpayConfig(req: Request, res: Response) {
    try {
      const { orderId } = req.params;
      const order = await prisma.customerOrder.findUnique({
        where: { id: orderId },
        include: { shop: true },
      });

      if (!order) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      const payload = PaymentService.generateRazorpayPayload({
        orderNumber: order.orderNumber,
        grandTotal: order.grandTotal,
        shopName: order.shop.name,
      });

      return res.json({ success: true, data: payload });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Verify and process live Razorpay Payment
   */
  static async verifyRazorpayPayment(req: Request, res: Response) {
    try {
      const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

      if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return res.status(400).json({
          success: false,
          error: 'orderId, razorpayOrderId, razorpayPaymentId, and razorpaySignature are required',
        });
      }

      const result = await PaymentService.completeRazorpayPayment({
        orderId,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      });

      return res.json({ success: true, data: result });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  /**
   * Smart AI/Content Document Inspector (Blank page & Color page detector)
   */
  static async analyzeSmartDocument(req: Request, res: Response) {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ success: false, error: 'No file uploaded' });
      }

      if (file.mimetype !== 'application/pdf') {
        return res.json({
          success: true,
          data: {
            totalPages: 1,
            bwPages: 0,
            colorPages: 1,
            blankPages: 0,
            pages: [{ pageNumber: 1, isColor: true, isBlank: false }],
            recommendedPaperSavings: 0,
            estimatedPrintTimeSeconds: 5,
          },
        });
      }

      const intelligence = await SmartPageDetectorService.analyzeDocument(file.path);
      return res.json({ success: true, data: intelligence });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Self-Serve Cyber Cafe / Shop Registration from Public CMS Landing Page
   */
  static async registerShop(req: Request, res: Response) {
    try {
      const { shopName, ownerName, email, phone, password, upiId, plan, partnerCode } = req.body;
      if (!shopName || !ownerName || !email || !password) {
        return res.status(400).json({
          success: false,
          error: 'shopName, ownerName, email, and password are required',
        });
      }

      const result = await SaasService.registerTenantShop({
        shopName,
        ownerName,
        email,
        phone: phone || '9876543210',
        password,
        upiId,
        plan: plan || 'PRO',
        partnerCode,
      });

      return res.status(201).json({
        success: true,
        message: 'Shop registered successfully!',
        data: result,
      });
    } catch (err: any) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  /**
   * Auto-Adjust Any Uploaded File (PDF / Text / Image) for Print Out with Safe Margins & Target Paper Size
   */
  static async autoAdjustUploadedFile(req: Request, res: Response) {
    try {
      const file = req.file;
      if (!file) {
        return res.status(400).json({ success: false, error: 'No file uploaded for auto-adjust' });
      }

      const paperSize = (req.body.paperSize || 'A4').toString().toUpperCase();
      const orientation = ((req.body.orientation || 'AUTO').toString().toUpperCase()) as 'AUTO' | 'PORTRAIT' | 'LANDSCAPE';
      const uploadDir = path.resolve(config.storageDir);
      const ext = path.extname(file.originalname || '').toLowerCase();

      if (file.mimetype === 'application/pdf' || ext === '.pdf') {
        const buf = fs.readFileSync(file.path);
        const adjusted = await DocumentStudioService.autoAdjustPdfToPaper(buf, {
          paperSize,
          orientation,
          marginPt: 18,
        });
        const outFilename = `auto_${Date.now()}_${uuidv4().substring(0, 8)}.pdf`;
        const outPath = path.join(uploadDir, outFilename);
        fs.writeFileSync(outPath, adjusted.pdfBytes);
        const stats = fs.statSync(outPath);

        return res.status(201).json({
          success: true,
          data: {
            fileId: pathId(outFilename),
            originalName: file.originalname,
            mimeType: 'application/pdf',
            sizeBytes: stats.size,
            pageCount: adjusted.pageCount,
            adjustedPaperSize: paperSize,
            detectedOrientation: adjusted.detectedOrientation,
            autoAdjusted: true,
          },
        });
      }

      if (file.mimetype === 'text/plain' || file.mimetype === 'text/csv' || ext === '.txt' || ext === '.csv') {
        const textContent = fs.readFileSync(file.path, 'utf8');
        const converted = await DocumentStudioService.textToAutoAdjustedPdf(textContent, { paperSize });
        const outFilename = `auto_txt_${Date.now()}_${uuidv4().substring(0, 8)}.pdf`;
        const outPath = path.join(uploadDir, outFilename);
        fs.writeFileSync(outPath, converted.pdfBytes);
        const stats = fs.statSync(outPath);

        return res.status(201).json({
          success: true,
          data: {
            fileId: pathId(outFilename),
            originalName: file.originalname,
            mimeType: 'application/pdf',
            sizeBytes: stats.size,
            pageCount: converted.pageCount,
            adjustedPaperSize: paperSize,
            detectedOrientation: 'PORTRAIT',
            autoAdjusted: true,
          },
        });
      }

      // Image auto-crop + 300 DPI physical sheet fit
      const isImage =
        file.mimetype.startsWith('image/') ||
        ['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.gif'].includes(ext);

      if (isImage) {
        const autoCropFlag = req.body.autoCrop !== 'false' && req.body.autoCrop !== false;
        const buf = fs.readFileSync(file.path);
        const adjusted = await DocumentStudioService.autoCropAndFitImageToPaper(buf, {
          paperSize,
          orientation,
          autoCrop: autoCropFlag,
          marginPt: 18,
        });
        const outFilename = `auto_img_${Date.now()}_${uuidv4().substring(0, 8)}.jpg`;
        const outPath = path.join(uploadDir, outFilename);
        fs.writeFileSync(outPath, adjusted.outputBuffer);
        const stats = fs.statSync(outPath);

        return res.status(201).json({
          success: true,
          data: {
            fileId: pathId(outFilename),
            downloadFilename: outFilename,
            originalName: file.originalname,
            mimeType: 'image/jpeg',
            sizeBytes: stats.size,
            pageCount: 1,
            adjustedPaperSize: paperSize,
            detectedOrientation: adjusted.detectedOrientation,
            autoAdjusted: true,
            autoCropped: adjusted.cropped,
            removedAreaPercent: adjusted.removedAreaPercent,
          },
        });
      }

      // Generic file fallback (analyze normally)
      const analyzed = await FileAnalyzerService.analyzeFile(file.path, file.mimetype);
      return res.status(201).json({
        success: true,
        data: {
          fileId: pathId(file.filename),
          downloadFilename: file.filename,
          originalName: file.originalname,
          mimeType: analyzed.mimeType,
          sizeBytes: analyzed.sizeBytes,
          pageCount: analyzed.pageCount,
          adjustedPaperSize: paperSize,
          detectedOrientation: 'PORTRAIT',
          autoAdjusted: true,
          autoCropped: false,
          removedAreaPercent: 0,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Secure Download of Processed / Uploaded File
   */
  static async downloadFile(req: Request, res: Response) {
    try {
      const { filename } = req.params;
      const safeFilename = path.basename(filename);
      const uploadsRoot = path.join(process.cwd(), 'uploads');
      let filePath = path.join(uploadsRoot, safeFilename);
      let resolvedName = safeFilename;
      if (!fs.existsSync(filePath)) {
        for (const ext of ['.pdf', '.jpg', '.jpeg', '.png']) {
          const candidate = path.join(uploadsRoot, `${safeFilename}${ext}`);
          if (fs.existsSync(candidate)) {
            filePath = candidate;
            resolvedName = `${safeFilename}${ext}`;
            break;
          }
        }
      }
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ success: false, error: 'File not found' });
      }
      return res.download(filePath, resolvedName);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

function pathId(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}
