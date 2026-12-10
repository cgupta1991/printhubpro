import prisma from '../lib/prisma';
import { v4 as uuidv4 } from 'uuid';

export interface CounterSaleItem {
  name: string;
  category?: string;
  quantity: number;
  unitPrice: number;
  inventoryItemId?: string;
}

export interface CreateCounterSaleInput {
  shopId: string;
  branchId: string;
  userId?: string;
  customerName?: string;
  customerPhone?: string;
  items: CounterSaleItem[];
  discountAmount?: number;
  payments: {
    method: 'CASH' | 'UPI' | 'CARD';
    amount: number;
    txnId?: string;
  }[];
  notes?: string;
}

export class PosService {
  /**
   * 1. Create Counter POS Sale (Unified Ledger with QR orders)
   */
  static async createCounterSale(input: CreateCounterSaleInput) {
    const {
      shopId,
      branchId,
      userId,
      customerName = 'Walk-in Customer',
      customerPhone,
      items,
      discountAmount = 0.0,
      payments,
      notes,
    } = input;

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
    const grandTotal = Math.max(0, subtotal - discountAmount);

    const totalPaid = payments.reduce((sum, p) => sum + p.amount, 0);
    if (Math.abs(totalPaid - grandTotal) > 0.01) {
      throw new Error(`Total payments (₹${totalPaid}) do not match bill total (₹${grandTotal})`);
    }

    const orderNumber = `POS-${Date.now().toString().slice(-6)}`;
    const trackingCode = `POS-${Math.floor(1000 + Math.random() * 9000)}`;
    const pickupCode = Math.floor(1000 + Math.random() * 9000).toString();

    // Determine primary payment method or SPLIT
    const primaryMethod =
      payments.length > 1
        ? 'SPLIT'
        : payments[0]?.method === 'CASH'
        ? 'COUNTER_CASH'
        : 'UPI_ONLINE';

    // 1. Create CustomerOrder in Unified Ledger
    const order = await prisma.customerOrder.create({
      data: {
        shopId,
        branchId,
        orderNumber,
        trackingCode,
        pickupCode,
        customerName,
        customerPhone: customerPhone || null,
        status: 'COMPLETED', // POS counter sales are completed immediately
        paymentStatus: 'PAID',
        paymentMethod: primaryMethod,
        subtotal,
        discountAmount,
        grandTotal,
        notes: notes || null,
        items: {
          create: items.map((item) => ({
            fileId: uuidv4(),
            fileName: item.name,
            filePath: '/pos/receipt',
            mimeType: 'application/pos-item',
            fileSizeBytes: 0,
            pageCount: item.quantity,
            copies: 1,
            paperSize: 'A4',
            colorMode: 'BW',
            itemTotal: item.quantity * item.unitPrice,
          })),
        },
        payments: {
          create: payments.map((p) => ({
            gateway: p.method,
            gatewayTxnId: p.txnId || `TXN_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            amount: p.amount,
            currency: 'INR',
            status: 'SUCCESS',
            rawResponse: JSON.stringify({ posTerminal: true }),
          })),
        },
      },
      include: {
        items: true,
        payments: true,
        shop: true,
        branch: true,
      },
    });

    // 2. Deduct Inventory if items have inventoryItemId
    for (const item of items) {
      if (item.inventoryItemId) {
        await this.updateStock(item.inventoryItemId, 'OUT', item.quantity, `POS Sale ${order.orderNumber}`);
      }
    }

    // 3. Audit Log
    await prisma.auditLog.create({
      data: {
        tenantId: order.shop.tenantId,
        userId: userId || null,
        action: 'POS_SALE_COMPLETED',
        entityType: 'CustomerOrder',
        entityId: order.id,
        details: `POS Sale ${order.orderNumber} for ₹${grandTotal} (${primaryMethod})`,
      },
    });

    return order;
  }

  /**
   * 2. Open Daily Cash Register Shift
   */
  static async openCashShift(shopId: string, branchId: string, userId: string, openingFloat: number) {
    // Check if open shift exists
    const existing = await prisma.cashShift.findFirst({
      where: { branchId, status: 'OPEN' },
    });

    if (existing) {
      return existing;
    }

    return await prisma.cashShift.create({
      data: {
        shopId,
        branchId,
        userId,
        openingCashFloat: openingFloat,
        status: 'OPEN',
      },
    });
  }

  /**
   * 3. Close Daily Cash Register Shift with Variance Calculation
   */
  static async closeCashShift(shiftId: string, closingCashActual: number, notes?: string) {
    const shift = await prisma.cashShift.findUnique({
      where: { id: shiftId },
    });

    if (!shift || shift.status === 'CLOSED') {
      throw new Error('Shift not found or already closed');
    }

    // Total Cash collected since openedAt
    const cashTransactions = await prisma.paymentTransaction.findMany({
      where: {
        gateway: 'CASH',
        createdAt: { gte: shift.openedAt },
        order: { branchId: shift.branchId },
      },
    });

    const cashCollected = cashTransactions.reduce((sum, t) => sum + t.amount, 0);

    // Cash expenses paid out
    const cashExpenses = await prisma.expense.findMany({
      where: {
        shopId: shift.shopId,
        createdAt: { gte: shift.openedAt },
      },
    });
    const totalExpenses = cashExpenses.reduce((sum, e) => sum + e.amount, 0);

    const expectedCash = shift.openingCashFloat + cashCollected - totalExpenses;
    const variance = closingCashActual - expectedCash;

    return await prisma.cashShift.update({
      where: { id: shiftId },
      data: {
        closedAt: new Date(),
        closingCashActual,
        expectedCash,
        variance,
        status: 'CLOSED',
        notes: notes || null,
      },
    });
  }

  /**
   * 4. Update Inventory Stock & Log Movement
   */
  static async updateStock(
    inventoryItemId: string,
    type: 'IN' | 'OUT' | 'ADJUSTMENT',
    quantity: number,
    reason?: string
  ) {
    const item = await prisma.inventoryItem.findUnique({
      where: { id: inventoryItemId },
    });

    if (!item) {
      throw new Error('Inventory item not found');
    }

    const newStock =
      type === 'IN'
        ? item.currentStock + quantity
        : type === 'OUT'
        ? Math.max(0, item.currentStock - quantity)
        : quantity; // ADJUSTMENT sets exact count

    const updated = await prisma.inventoryItem.update({
      where: { id: inventoryItemId },
      data: { currentStock: newStock },
    });

    await prisma.stockMovement.create({
      data: {
        inventoryItemId,
        type,
        quantity,
        reason,
      },
    });

    return updated;
  }

  /**
   * 5. Record Shop Expense
   */
  static async recordExpense(shopId: string, title: string, category: string, amount: number, notes?: string) {
    return await prisma.expense.create({
      data: {
        shopId,
        title,
        category,
        amount,
        notes: notes || null,
      },
    });
  }
}
