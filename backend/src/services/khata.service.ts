import prisma from '../lib/prisma';

export interface CustomerCreditRecord {
  id: string;
  customerName: string;
  customerPhone: string;
  totalCredit: number;
  totalPaid: number;
  balanceDue: number;
  lastActivity: string;
}

export class KhataService {
  // In-memory / audit backed ledger for shop credit balances
  private static ledgers: Map<string, CustomerCreditRecord[]> = new Map();

  static initializeDemoLedger(tenantId: string) {
    if (!this.ledgers.has(tenantId)) {
      this.ledgers.set(tenantId, [
        {
          id: 'khata-1',
          customerName: 'Advocate Rajesh Sharma',
          customerPhone: '9876543210',
          totalCredit: 450.0,
          totalPaid: 300.0,
          balanceDue: 150.0,
          lastActivity: new Date().toISOString(),
        },
        {
          id: 'khata-2',
          customerName: 'Bright Coaching Classes (Amit Sir)',
          customerPhone: '9811223344',
          totalCredit: 1200.0,
          totalPaid: 600.0,
          balanceDue: 600.0,
          lastActivity: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          id: 'khata-3',
          customerName: 'Dr. Verma Clinic',
          customerPhone: '9822334455',
          totalCredit: 250.0,
          totalPaid: 250.0,
          balanceDue: 0.0,
          lastActivity: new Date(Date.now() - 172800000).toISOString(),
        },
      ]);
    }
  }

  static getLedger(tenantId: string): CustomerCreditRecord[] {
    this.initializeDemoLedger(tenantId);
    return this.ledgers.get(tenantId) || [];
  }

  static addCreditEntry(tenantId: string, entry: { customerName: string; customerPhone: string; amount: number; note?: string }): CustomerCreditRecord {
    const list = this.getLedger(tenantId);
    let existing = list.find((c) => c.customerPhone === entry.customerPhone);

    if (!existing) {
      existing = {
        id: `khata-${Date.now()}`,
        customerName: entry.customerName,
        customerPhone: entry.customerPhone,
        totalCredit: entry.amount,
        totalPaid: 0,
        balanceDue: entry.amount,
        lastActivity: new Date().toISOString(),
      };
      list.push(existing);
    } else {
      existing.totalCredit += entry.amount;
      existing.balanceDue += entry.amount;
      existing.lastActivity = new Date().toISOString();
    }

    return existing;
  }

  static recordPayment(tenantId: string, customerPhone: string, amount: number): CustomerCreditRecord {
    const list = this.getLedger(tenantId);
    const existing = list.find((c) => c.customerPhone === customerPhone);
    if (!existing) {
      throw new Error('Customer not found in credit ledger');
    }

    existing.totalPaid += amount;
    existing.balanceDue = Math.max(0, existing.balanceDue - amount);
    existing.lastActivity = new Date().toISOString();
    return existing;
  }

  static generateWhatsAppReminder(shopName: string, customer: CustomerCreditRecord, upiId: string = 'shivxerox@upi') {
    const amount = customer.balanceDue.toFixed(2);
    const upiPayUrl = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(shopName)}&am=${amount}&cu=INR&tn=UdharPayment`;

    const message = `🙏 *नमस्ते ${customer.customerName} ji,*\n\n` +
      `*${shopName}* की तरफ से आपका पुराना प्रिंटिंग/ज़ेरॉक्स उधारी हिसाब:\n` +
      `बकाया राशि (Balance Due): *₹${amount}*\n\n` +
      `कृपया नीचे दिए गए UPI लिंक से भुगतान करें या दुकान पर जमा कराएं:\n` +
      `📱 Pay via UPI: ${upiPayUrl}\n\n` +
      `धन्यवाद! 🙏`;

    const cleanPhone = customer.customerPhone.replace(/[^0-9]/g, '');
    const fullPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const waLink = `https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`;

    return {
      customerName: customer.customerName,
      customerPhone: fullPhone,
      balanceDue: customer.balanceDue,
      message,
      waLink,
    };
  }
}
