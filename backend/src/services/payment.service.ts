import prisma from '../lib/prisma';
import crypto from 'crypto';
import { LiveStreamService } from './live_stream.service';

export class PaymentService {
  /**
   * Generates a standard India UPI intent URL and sandbox payment session
   */
  static generateUpiPayload(order: {
    orderNumber: string;
    grandTotal: number;
    shopUpiId?: string | null;
    shopName: string;
  }) {
    const upiId = order.shopUpiId || 'payments@printhub.local';
    const amount = order.grandTotal.toFixed(2);
    const note = `PrintHub_${order.orderNumber}`;

    // Standard NPCI UPI URI Scheme
    const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
      order.shopName
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(note)}`;

    return {
      gateway: 'SANDBOX_UPI',
      upiUri,
      qrPayload: upiUri,
      amount: order.grandTotal,
      currency: 'INR',
    };
  }

  /**
   * Generates Razorpay Order Payload or direct UPI payment intent
   */
  static generateRazorpayPayload(order: {
    orderNumber: string;
    grandTotal: number;
    shopName: string;
  }) {
    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder';
    const amountInPaise = Math.round(order.grandTotal * 100);

    return {
      gateway: 'RAZORPAY',
      keyId,
      amount: amountInPaise,
      currency: 'INR',
      name: order.shopName,
      description: `Print Order #${order.orderNumber}`,
      receipt: order.orderNumber,
    };
  }

  /**
   * Returns true if order is an online UPI order awaiting payment confirmation.
   */
  static isOrderPaymentBlockedForPrint(order: {
    paymentMethod?: string | null;
    paymentStatus?: string | null;
    status?: string | null;
  }): boolean {
    return (
      (order.paymentMethod === 'UPI_ONLINE' && order.paymentStatus !== 'PAID') ||
      order.status === 'PENDING_PAYMENT'
    );
  }

  /**
   * Spools pending PrintJob rows for a confirmed/payable order if not already created,
   * promotes PENDING_PAYMENT -> QUEUED, and broadcasts NEW_ORDER to live shop clients.
   */
  static async releaseOrderPrintJobs(
    orderId: string,
    options?: { broadcastNewOrder?: boolean }
  ): Promise<number> {
    const order = await prisma.customerOrder.findUnique({
      where: { id: orderId },
      include: {
        shop: true,
        items: {
          include: {
            printJobs: true,
          },
        },
      },
    });

    if (!order || this.isOrderPaymentBlockedForPrint(order)) {
      return 0;
    }

    if (order.status === 'PENDING_PAYMENT') {
      await prisma.customerOrder.update({
        where: { id: order.id },
        data: { status: 'QUEUED' },
      });
    }

    let createdCount = 0;
    try {
      const branchPrinters = await prisma.printer.findMany({
        where: { branchId: order.branchId },
      });
      const bwPrinter = branchPrinters.find((p) => !p.isColor) || branchPrinters[0];
      const colorPrinter = branchPrinters.find((p) => p.isColor) || branchPrinters[0];

      for (const item of order.items) {
        if (item.printJobs && item.printJobs.length > 0) continue;
        const targetPrinter = item.colorMode === 'COLOR' ? colorPrinter : bwPrinter;
        await prisma.printJob.create({
          data: {
            orderItemId: item.id,
            printerId: targetPrinter ? targetPrinter.id : null,
            status: 'PENDING',
            totalCopies: item.copies,
            copiesPrinted: 0,
          },
        });
        createdCount++;
      }
    } catch (printJobErr) {
      console.error('Failed to auto-spool print job:', printJobErr);
    }

    if (options?.broadcastNewOrder !== false) {
      LiveStreamService.broadcast(order.shop.tenantId, 'NEW_ORDER', {
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        grandTotal: order.grandTotal,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        itemCount: order.items.length,
      });
    }

    return createdCount;
  }

  /**
   * Verifies Razorpay Webhook/Client signature using HMAC SHA-256
   */
  static verifyRazorpaySignature(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    secret: string = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_secret'
  ): boolean {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
    const generatedSignature = hmac.digest('hex');
    return generatedSignature === razorpaySignature;
  }

  /**
   * Completes a verified Razorpay Payment
   */
  static async completeRazorpayPayment(params: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    secret?: string;
  }) {
    const isValid = this.verifyRazorpaySignature(
      params.razorpayOrderId,
      params.razorpayPaymentId,
      params.razorpaySignature,
      params.secret
    );

    if (!isValid) {
      throw new Error('Invalid Razorpay signature: Potential tampering detected');
    }

    const order = await prisma.customerOrder.findUnique({
      where: { id: params.orderId },
      include: { shop: true },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    const transaction = await prisma.paymentTransaction.create({
      data: {
        orderId: order.id,
        gateway: 'RAZORPAY',
        gatewayTxnId: params.razorpayPaymentId,
        amount: order.grandTotal,
        currency: 'INR',
        status: 'SUCCESS',
        rawResponse: JSON.stringify({
          razorpayOrderId: params.razorpayOrderId,
          razorpayPaymentId: params.razorpayPaymentId,
          timestamp: new Date(),
        }),
      },
    });

    const updatedOrder = await prisma.customerOrder.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        status: 'QUEUED',
      },
    });

    await prisma.auditLog.create({
      data: {
        tenantId: order.shop.tenantId,
        action: 'PAYMENT_RECEIVED',
        entityType: 'CustomerOrder',
        entityId: order.id,
        details: `Live payment of ₹${order.grandTotal} verified via RAZORPAY (${params.razorpayPaymentId})`,
      },
    });

    await this.releaseOrderPrintJobs(order.id, { broadcastNewOrder: true });

    return { order: updatedOrder, transaction };
  }

  /**
   * Simulates an instant payment completion (for Sandbox/Demo testing)
   */
  static async simulatePaymentSuccess(orderId: string, txnId?: string) {
    const order = await prisma.customerOrder.findUnique({
      where: { id: orderId },
      include: { shop: true },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    // Record Payment Transaction
    const transaction = await prisma.paymentTransaction.create({
      data: {
        orderId: order.id,
        gateway: 'SANDBOX_UPI',
        gatewayTxnId: txnId || `TXN_${Date.now()}`,
        amount: order.grandTotal,
        currency: 'INR',
        status: 'SUCCESS',
        rawResponse: JSON.stringify({ simulated: true, timestamp: new Date() }),
      },
    });

    // Update order status
    const updatedOrder = await prisma.customerOrder.update({
      where: { id: order.id },
      data: {
        paymentStatus: 'PAID',
        status: 'QUEUED',
      },
    });

    // Log Audit Event
    await prisma.auditLog.create({
      data: {
        tenantId: order.shop.tenantId,
        action: 'PAYMENT_RECEIVED',
        entityType: 'CustomerOrder',
        entityId: order.id,
        details: `Payment of ₹${order.grandTotal} received via SANDBOX_UPI`,
      },
    });

    await this.releaseOrderPrintJobs(order.id, { broadcastNewOrder: true });

    return { order: updatedOrder, transaction };
  }
}
