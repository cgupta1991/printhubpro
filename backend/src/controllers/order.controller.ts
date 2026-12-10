import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { MockAgentService } from '../services/mock_agent.service';
import { LiveStreamService } from '../services/live_stream.service';
import { GstInvoiceService } from '../services/gst_invoice.service';
import { WhatsAppNotificationService } from '../services/whatsapp_notification.service';
import { SmartPrintRouterService } from '../services/smart_print_router.service';
import { PaymentService } from '../services/payment.service';
import { SaasService } from '../services/saas.service';
import { v4 as uuidv4 } from 'uuid';

export class OrderController {
  /**
   * Get orders for the authenticated shop/branch
   */
  static async getOrders(req: Request, res: Response) {
    try {
      const user = req.user!;
      const { status, branchId } = req.query;

      // Filter within user's tenant
      const whereClause: any = {
        shop: {
          tenantId: user.tenantId,
        },
      };

      if (branchId) {
        whereClause.branchId = String(branchId);
      } else if (user.branchId) {
        whereClause.branchId = user.branchId;
      }

      if (status) {
        whereClause.status = String(status);
      }

      const orders = await prisma.customerOrder.findMany({
        where: whereClause,
        include: {
          items: {
            include: {
              printJobs: {
                include: {
                  printer: true,
                },
              },
            },
          },
          branch: {
            select: { name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return res.json({ success: true, data: orders });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Update order status
   */
  static async updateOrderStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, paymentStatus } = req.body;

      const order = await prisma.customerOrder.findUnique({
        where: { id },
        include: { shop: true },
      });

      if (!order || order.shop.tenantId !== req.user!.tenantId) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      const nextPaymentStatus = paymentStatus || order.paymentStatus;
      if (
        status &&
        status !== 'CANCELLED' &&
        status !== 'PENDING_PAYMENT' &&
        order.paymentMethod === 'UPI_ONLINE' &&
        nextPaymentStatus !== 'PAID'
      ) {
        return res.status(402).json({
          success: false,
          error: 'UPI payment is still PENDING. Order cannot be printed until payment succeeds.',
        });
      }

      const resolvedNextStatus =
        status || (nextPaymentStatus === 'PAID' && order.status === 'PENDING_PAYMENT' ? 'QUEUED' : undefined);

      const updated = await prisma.customerOrder.update({
        where: { id },
        data: {
          ...(resolvedNextStatus && { status: resolvedNextStatus }),
          ...(paymentStatus && { paymentStatus }),
        },
      });

      if (nextPaymentStatus === 'PAID' && order.paymentStatus !== 'PAID') {
        await PaymentService.releaseOrderPrintJobs(order.id, {
          broadcastNewOrder: resolvedNextStatus === 'QUEUED',
        });
      }

      // Audit Log
      await prisma.auditLog.create({
        data: {
          tenantId: order.shop.tenantId,
          userId: req.user!.id,
          action: 'STATUS_CHANGED',
          entityType: 'CustomerOrder',
          entityId: order.id,
          details: `Status changed to ${resolvedNextStatus || order.status}, payment: ${paymentStatus || order.paymentStatus}`,
        },
      });

      // Live SSE Broadcast to all connected dashboard screens
      LiveStreamService.broadcast(order.shop.tenantId, 'ORDER_UPDATED', {
        orderId: order.id,
        orderNumber: order.orderNumber,
        status: resolvedNextStatus || order.status,
        paymentStatus: paymentStatus || order.paymentStatus,
      });

      return res.json({ success: true, data: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Dispatch an order item to a printer
   */
  static async dispatchToPrinter(req: Request, res: Response) {
    try {
      const { orderItemId } = req.params;
      const { printerId } = req.body;

      const item = await prisma.orderItem.findUnique({
        where: { id: orderItemId },
        include: { order: { include: { shop: true } } },
      });

      if (!item || item.order.shop.tenantId !== req.user!.tenantId) {
        return res.status(404).json({ success: false, error: 'Order item not found' });
      }

      if (PaymentService.isOrderPaymentBlockedForPrint(item.order)) {
        return res.status(402).json({
          success: false,
          error: 'UPI payment is still PENDING. Cannot dispatch order to printer until payment succeeds.',
        });
      }

      const printJob = await prisma.printJob.create({
        data: {
          orderItemId: item.id,
          printerId: printerId || null,
          status: 'PENDING',
          totalCopies: item.copies,
          copiesPrinted: 0,
        },
        include: {
          printer: true,
        },
      });

      // Update parent order status to PROCESSING
      await prisma.customerOrder.update({
        where: { id: item.orderId },
        data: { status: 'PROCESSING' },
      });

      // Audit log
      await prisma.auditLog.create({
        data: {
          tenantId: item.order.shop.tenantId,
          userId: req.user!.id,
          action: 'PRINT_DISPATCHED',
          entityType: 'PrintJob',
          entityId: printJob.id,
          details: `Dispatched item ${item.fileName} to printer`,
        },
      });

      return res.status(201).json({ success: true, data: printJob });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Get Chronological Timeline for an Order
   */
  static async getOrderTimeline(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const order = await prisma.customerOrder.findUnique({
        where: { id },
        include: {
          shop: true,
          items: {
            include: {
              printJobs: {
                include: { printer: true },
              },
            },
          },
          payments: true,
        },
      });

      if (!order || order.shop.tenantId !== req.user!.tenantId) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      // Fetch audit events
      const audits = await prisma.auditLog.findMany({
        where: {
          tenantId: order.shop.tenantId,
          entityId: order.id,
        },
        orderBy: { createdAt: 'asc' },
      });

      return res.json({
        success: true,
        data: {
          order,
          timeline: audits,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Trigger Mock Windows Print Agent Cycle
   */
  static async triggerMockAgent(req: Request, res: Response) {
    try {
      const branchId = req.user!.branchId;
      if (!branchId) {
        return res.status(400).json({ success: false, error: 'User is not assigned to a branch' });
      }

      const result = await MockAgentService.processPendingJobs(branchId);
      return res.json({ success: true, data: result });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Today's snapshot summary for Dashboard & Flutter Companion
   */
  static async getTodaySummary(req: Request, res: Response) {
    try {
      const user = req.user!;
      const branchId = user.branchId;

      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const whereClause: any = {
        shop: { tenantId: user.tenantId },
        createdAt: { gte: startOfDay },
      };
      if (branchId) whereClause.branchId = branchId;

      const todayOrders = await prisma.customerOrder.findMany({
        where: whereClause,
      });

      const totalRevenue = todayOrders
        .filter((o) => o.paymentStatus === 'PAID')
        .reduce((sum, o) => sum + o.grandTotal, 0);

      const queuedCount = todayOrders.filter((o) => o.status === 'QUEUED').length;
      const processingCount = todayOrders.filter((o) => o.status === 'PROCESSING' || o.status === 'PRINTING').length;
      const completedCount = todayOrders.filter((o) => o.status === 'COMPLETED' || o.status === 'READY_FOR_PICKUP').length;

      return res.json({
        success: true,
        data: {
          totalOrdersToday: todayOrders.length,
          totalRevenueToday: totalRevenue,
          queuedCount,
          processingCount,
          completedCount,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Real-time Server-Sent Events (SSE) Stream for Shop Dashboard
   */
  static getLiveStream(req: Request, res: Response) {
    const user = req.user!;

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const clientId = uuidv4();
    LiveStreamService.addClient({
      id: clientId,
      tenantId: user.tenantId,
      branchId: user.branchId || undefined,
      res,
    });
  }

  /**
   * Generate official B2B Indian GST Tax Invoice
   */
  static async getGstInvoice(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { customerGstin, customerBusinessName, customerAddress, isInterState } = req.query;

      const order = await prisma.customerOrder.findUnique({
        where: { id },
        include: { shop: true },
      });

      if (!order || order.shop.tenantId !== req.user!.tenantId) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      const cap = await SaasService.checkTenantCapability(req.user!.tenantId, 'gstInvoicing');
      if (!cap.allowed) {
        return res.status(403).json({
          success: false,
          upgradeRequired: true,
          requiredCapability: 'gstInvoicing',
          plan: cap.plan,
          error: `Automated GST Invoicing is locked on "${cap.planName}" plan. Upgrade plan to generate official GST tax invoices.`,
        });
      }

      const invoice = await GstInvoiceService.generateGstInvoice({
        orderId: order.id,
        customerGstin: customerGstin ? String(customerGstin) : undefined,
        customerBusinessName: customerBusinessName ? String(customerBusinessName) : undefined,
        customerAddress: customerAddress ? String(customerAddress) : undefined,
        isInterState: isInterState === 'true',
      });

      return res.json({ success: true, data: invoice });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Get 1-Click WhatsApp customer notification link
   */
  static async getWhatsAppLink(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const order = await prisma.customerOrder.findUnique({
        where: { id },
        include: { shop: true },
      });

      if (!order || order.shop.tenantId !== req.user!.tenantId) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }

      const waCap = await SaasService.checkTenantCapability(req.user!.tenantId, 'whatsappAlerts');
      if (!waCap.allowed) {
        return res.status(403).json({
          success: false,
          upgradeRequired: true,
          requiredCapability: 'whatsappAlerts',
          plan: waCap.plan,
          error: waCap.error,
        });
      }

      const trackingUrl = `http://localhost:5180/?track=${order.trackingCode}`;
      const waData = WhatsAppNotificationService.generateNotificationLink({
        customerPhone: order.customerPhone,
        shopName: order.shop.name,
        orderNumber: order.orderNumber,
        pickupCode: order.pickupCode,
        grandTotal: order.grandTotal,
        status: order.status,
        trackingUrl,
      });

      return res.json({ success: true, data: waData });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Intelligent Printer Recommendation & Load Balancing
   */
  static async getSmartRouting(req: Request, res: Response) {
    try {
      const { branchId, colorMode, paperSize, isDuplex, totalCopies } = req.body;
      const effectiveBranchId = branchId || req.user!.branchId;

      if (!effectiveBranchId) {
        return res.status(400).json({ success: false, error: 'branchId is required' });
      }

      if (String(colorMode || '').toUpperCase() === 'COLOR') {
        const mpCap = await SaasService.checkTenantCapability(req.user!.tenantId, 'multiPrinter');
        if (!mpCap.allowed) {
          return res.status(403).json({
            success: false,
            upgradeRequired: true,
            requiredCapability: 'multiPrinter',
            plan: mpCap.plan,
            error: `Multi-Printer (B&W + Color) routing is locked on "${mpCap.planName}" plan.`,
          });
        }
      }

      const recommendation = await SmartPrintRouterService.routeJob({
        branchId: effectiveBranchId,
        colorMode: colorMode || 'BW',
        paperSize: paperSize || 'A4',
        isDuplex: Boolean(isDuplex),
        totalCopies: Number(totalCopies) || 1,
      });

      return res.json({ success: true, data: recommendation });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}
