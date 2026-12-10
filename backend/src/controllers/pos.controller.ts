import { Request, Response } from 'express';
import prisma from '../lib/prisma';
import { PosService } from '../services/pos.service';
import { SaasService } from '../services/saas.service';

export class PosController {
  /**
   * 1. Counter POS Checkout
   */
  static async createSale(req: Request, res: Response) {
    try {
      const user = req.user!;
      if (user.tenantId) {
        const cap = await SaasService.checkTenantCapability(user.tenantId, 'counterPos');
        if (!cap.allowed) {
          return res.status(403).json({
            success: false,
            upgradeRequired: true,
            requiredCapability: 'counterPos',
            isExpired: cap.isExpired,
            plan: cap.plan,
            error: cap.isExpired
              ? cap.plan === 'TRIAL'
                ? 'दुकान का 24 घंटे का फ्री ट्रायल समाप्त हो गया है। काउंटर बिलिंग व प्रिंटिंग बंद है। कृपया प्लान अपग्रेड करें।'
                : 'दुकान का सब्सक्रिप्शन समाप्त हो गया है। काउंटर बिलिंग व प्रिंटिंग बंद है। कृपया प्लान रिन्यू करें।'
              : `Counter POS Billing aapke "${cap.planName}" plan me shamil nahi hai. Upgrade plan karke unlock karein.`,
          });
        }
      }

      const branchId = user.branchId;
      if (!branchId) {
        return res.status(400).json({ success: false, error: 'User not assigned to branch' });
      }

      // Find shop from branch
      const branch = await prisma.branch.findUnique({
        where: { id: branchId },
      });

      if (!branch) {
        return res.status(404).json({ success: false, error: 'Branch not found' });
      }

      const { customerName, customerPhone, items, discountAmount, payments, notes } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ success: false, error: 'At least one item is required' });
      }

      if (!payments || !Array.isArray(payments) || payments.length === 0) {
        return res.status(400).json({ success: false, error: 'Payment details are required' });
      }

      const order = await PosService.createCounterSale({
        shopId: branch.shopId,
        branchId: branch.id,
        userId: user.id,
        customerName,
        customerPhone,
        items,
        discountAmount: Number(discountAmount) || 0,
        payments,
        notes,
      });

      return res.status(201).json({
        success: true,
        data: order,
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 2. Products Catalog
   */
  static async getProducts(req: Request, res: Response) {
    try {
      const user = req.user!;
      const products = await prisma.productCatalogItem.findMany({
        where: { shop: { tenantId: user.tenantId }, isActive: true },
        orderBy: { category: 'asc' },
      });
      return res.json({ success: true, data: products });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async createProduct(req: Request, res: Response) {
    try {
      const user = req.user!;
      if (user.tenantId) {
        const cap = await SaasService.checkTenantCapability(user.tenantId, 'counterPos');
        if (!cap.allowed) {
          return res.status(403).json({
            success: false,
            upgradeRequired: true,
            requiredCapability: 'counterPos',
            error: cap.error,
          });
        }
      }
      const branch = await prisma.branch.findUnique({
        where: { id: user.branchId! },
      });

      if (!branch) {
        return res.status(404).json({ success: false, error: 'Branch not found' });
      }

      const { name, sku, category, sellingPrice, costPrice } = req.body;

      const product = await prisma.productCatalogItem.create({
        data: {
          shopId: branch.shopId,
          name,
          sku,
          category: category || 'STATIONARY',
          sellingPrice: Number(sellingPrice),
          costPrice: Number(costPrice || 0),
        },
      });

      return res.status(201).json({ success: true, data: product });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 3. Inventory Stock
   */
  static async getInventory(req: Request, res: Response) {
    try {
      const user = req.user!;
      const items = await prisma.inventoryItem.findMany({
        where: { shop: { tenantId: user.tenantId } },
        include: { movements: { take: 5, orderBy: { createdAt: 'desc' } } },
        orderBy: { category: 'asc' },
      });

      const enriched = items.map((item) => ({
        ...item,
        isLowStock: item.currentStock <= item.reorderLevel,
      }));

      return res.json({ success: true, data: enriched });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async recordStockMovement(req: Request, res: Response) {
    try {
      const { inventoryItemId, type, quantity, reason } = req.body;

      const updated = await PosService.updateStock(
        inventoryItemId,
        type,
        Number(quantity),
        reason
      );

      return res.json({ success: true, data: updated });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 4. Cash Shift Management
   */
  static async openShift(req: Request, res: Response) {
    try {
      const user = req.user!;
      if (user.tenantId) {
        const cap = await SaasService.checkTenantCapability(user.tenantId, 'counterPos');
        if (!cap.allowed) {
          return res.status(403).json({
            success: false,
            upgradeRequired: true,
            requiredCapability: 'counterPos',
            error: cap.error,
          });
        }
      }
      const branch = await prisma.branch.findUnique({ where: { id: user.branchId! } });
      if (!branch) return res.status(404).json({ success: false, error: 'Branch not found' });

      const { openingFloat = 500.0 } = req.body;

      const shift = await PosService.openCashShift(
        branch.shopId,
        branch.id,
        user.id,
        Number(openingFloat)
      );

      return res.status(201).json({ success: true, data: shift });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async closeShift(req: Request, res: Response) {
    try {
      const { shiftId, closingCashActual, notes } = req.body;
      const closedShift = await PosService.closeCashShift(
        shiftId,
        Number(closingCashActual),
        notes
      );

      return res.json({ success: true, data: closedShift });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getActiveShift(req: Request, res: Response) {
    try {
      const user = req.user!;
      const shift = await prisma.cashShift.findFirst({
        where: { branchId: user.branchId!, status: 'OPEN' },
      });

      return res.json({ success: true, data: shift });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 5. Expenses
   */
  static async getExpenses(req: Request, res: Response) {
    try {
      const user = req.user!;
      const expenses = await prisma.expense.findMany({
        where: { shop: { tenantId: user.tenantId } },
        orderBy: { createdAt: 'desc' },
      });
      return res.json({ success: true, data: expenses });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async createExpense(req: Request, res: Response) {
    try {
      const user = req.user!;
      const branch = await prisma.branch.findUnique({ where: { id: user.branchId! } });
      if (!branch) return res.status(404).json({ success: false, error: 'Branch not found' });

      const { title, category, amount, notes } = req.body;

      const expense = await PosService.recordExpense(
        branch.shopId,
        title,
        category || 'OTHER',
        Number(amount),
        notes
      );

      return res.status(201).json({ success: true, data: expense });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * 6. Daily Financial Close & Unified Ledger Report
   */
  static async getDailyFinancialReport(req: Request, res: Response) {
    try {
      const user = req.user!;
      const branchId = user.branchId!;

      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      // Orders (QR + POS)
      const allOrders = await prisma.customerOrder.findMany({
        where: {
          branchId,
          createdAt: { gte: startOfDay },
          paymentStatus: 'PAID',
        },
        include: { payments: true },
      });

      const totalRevenue = allOrders.reduce((sum, o) => sum + o.grandTotal, 0);
      const posRevenue = allOrders.filter((o) => o.orderNumber.startsWith('POS-')).reduce((sum, o) => sum + o.grandTotal, 0);
      const qrRevenue = allOrders.filter((o) => !o.orderNumber.startsWith('POS-')).reduce((sum, o) => sum + o.grandTotal, 0);

      // Payments split
      let cashTotal = 0;
      let upiTotal = 0;

      allOrders.forEach((o) => {
        o.payments.forEach((p) => {
          if (p.gateway === 'CASH') cashTotal += p.amount;
          else upiTotal += p.amount;
        });
      });

      // Branch shop expenses
      const branch = await prisma.branch.findUnique({ where: { id: branchId } });
      const expenses = await prisma.expense.findMany({
        where: {
          shopId: branch?.shopId,
          createdAt: { gte: startOfDay },
        },
      });

      const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
      const netProfit = totalRevenue - totalExpenses;

      return res.json({
        success: true,
        data: {
          date: startOfDay.toISOString().split('T')[0],
          totalRevenue,
          qrRevenue,
          posRevenue,
          cashTotal,
          upiTotal,
          totalExpenses,
          netProfit,
          orderCount: allOrders.length,
        },
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}
