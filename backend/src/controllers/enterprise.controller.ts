import { Request, Response } from 'express';
import { SarkariHubService } from '../services/sarkari_hub.service';
import { PvcCardService } from '../services/pvc_card.service';
import { KhataService } from '../services/khata.service';
import prisma from '../lib/prisma';

export class EnterpriseController {
  /**
   * Get Active Indian Govt Exams & Specs
   */
  static getSarkariExams(req: Request, res: Response) {
    const exams = SarkariHubService.getActiveExams();
    return res.json({ success: true, data: exams });
  }

  /**
   * Generate Production PVC Card PDF (CR-80 or A4 Sheet)
   */
  static async generatePvcCard(req: Request, res: Response) {
    try {
      const { cardType, frontImageBase64, backImageBase64, sheetType } = req.body;
      const result = await PvcCardService.generatePvcPdf({
        cardType: cardType || 'AADHAAR',
        frontImageBase64,
        backImageBase64,
        sheetType: sheetType || 'A4_SHEET_5_CARDS',
      });
      return res.json({ success: true, data: result });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * Udhar Khata: Get customer credit list
   */
  static getKhataLedger(req: Request, res: Response) {
    const tenantId = req.user?.tenantId || 'demo-tenant';
    const ledger = KhataService.getLedger(tenantId);
    return res.json({ success: true, data: ledger });
  }

  /**
   * Udhar Khata: Add credit entry
   */
  static addCreditEntry(req: Request, res: Response) {
    const tenantId = req.user?.tenantId || 'demo-tenant';
    const { customerName, customerPhone, amount, note } = req.body;

    if (!customerName || !customerPhone || !amount) {
      return res.status(400).json({ success: false, error: 'customerName, customerPhone, and amount are required' });
    }

    const updated = KhataService.addCreditEntry(tenantId, {
      customerName,
      customerPhone,
      amount: Number(amount),
      note,
    });
    return res.json({ success: true, data: updated });
  }

  /**
   * Udhar Khata: Record repayment
   */
  static recordPayment(req: Request, res: Response) {
    const tenantId = req.user?.tenantId || 'demo-tenant';
    const { customerPhone, amount } = req.body;

    if (!customerPhone || !amount) {
      return res.status(400).json({ success: false, error: 'customerPhone and amount are required' });
    }

    try {
      const updated = KhataService.recordPayment(tenantId, customerPhone, Number(amount));
      return res.json({ success: true, data: updated });
    } catch (err: any) {
      return res.status(404).json({ success: false, error: err.message });
    }
  }

  /**
   * Udhar Khata: Generate WhatsApp Payment Reminder
   */
  static getKhataReminder(req: Request, res: Response) {
    const tenantId = req.user?.tenantId || 'demo-tenant';
    const { customerPhone } = req.params;

    const list = KhataService.getLedger(tenantId);
    const customer = list.find((c) => c.customerPhone === customerPhone);

    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    const reminder = KhataService.generateWhatsAppReminder('Shiv Xerox & Cyber Cafe', customer);
    return res.json({ success: true, data: reminder });
  }

  /**
   * Hardware & Ink Fleet Diagnostics
   */
  static async getHardwareDiagnostics(req: Request, res: Response) {
    try {
      const user = req.user;
      let branchId = user?.branchId;

      const printers = await prisma.printer.findMany({
        where: branchId ? { branchId } : undefined,
      });

      const diagnostics = printers.map((p, idx) => ({
        printerId: p.id,
        name: p.name,
        model: p.model,
        type: p.type,
        isOnline: p.isOnline,
        // Hardware telemetry simulation
        blackTonerPercent: 78 - idx * 12,
        cyanPercent: p.isColor ? 85 : null,
        magentaPercent: p.isColor ? 62 : null,
        yellowPercent: p.isColor ? 91 : null,
        paperTray1Remaining: 340, // out of 500 sheets
        paperTray2Remaining: 180, // out of 250 sheets
        drumLifeRemainingPercent: 88,
        totalPagesPrintedLifetime: 28450 + idx * 4500,
      }));

      // Cost & Profit margin breakdown
      const costAnalytics = {
        paperCostPerSheet: 0.45,
        tonerCostPerSheet: 0.22,
        electricityAndRentPerSheet: 0.18,
        totalCostPerBwSheet: 0.85,
        standardPricePerSheet: 2.00,
        netProfitMarginPerSheet: 1.15,
        netProfitPercentage: 57.5,
      };

      return res.json({ success: true, data: { printers: diagnostics, costAnalytics } });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}
