import prisma from '../lib/prisma';

export interface GenerateInvoiceParams {
  orderId: string;
  customerGstin?: string;
  customerBusinessName?: string;
  customerAddress?: string;
  isInterState?: boolean; // Default false (intra-state CGST+SGST)
}

export class GstInvoiceService {
  /**
   * Generates standard India GST Tax Invoice data (SAC 9989 - Printing Services)
   */
  static async generateGstInvoice(params: GenerateInvoiceParams) {
    const { orderId, customerGstin, customerBusinessName, customerAddress, isInterState = false } = params;

    const order = await prisma.customerOrder.findUnique({
      where: { id: orderId },
      include: {
        shop: true,
        branch: true,
        items: true,
        payments: true,
      },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    const grandTotal = order.grandTotal;
    const gstRate = 18; // 18% standard for commercial printing

    // Reverse calculate base taxable value and tax from total (MRP inclusive)
    const taxableAmount = Math.round((grandTotal / (1 + gstRate / 100)) * 100) / 100;
    const totalTax = Math.round((grandTotal - taxableAmount) * 100) / 100;

    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    if (isInterState) {
      igstAmount = totalTax;
    } else {
      cgstAmount = Math.round((totalTax / 2) * 100) / 100;
      sgstAmount = Math.round((totalTax - cgstAmount) * 100) / 100;
    }

    const invoiceNumber = `TAX-${new Date().getFullYear()}-${order.orderNumber.replace(/[^0-9]/g, '').slice(-6) || Math.floor(100000 + Math.random() * 900000)}`;

    const lineItems = order.items.map((item, idx) => {
      const itemTaxable = Math.round((item.itemTotal / (1 + gstRate / 100)) * 100) / 100;
      const itemTax = Math.round((item.itemTotal - itemTaxable) * 100) / 100;
      const effectiveRate = Math.round((item.itemTotal / (item.pageCount * item.copies)) * 100) / 100;
      return {
        srNo: idx + 1,
        description: `${item.fileName} (${item.pageCount} pgs, ${item.copies} copies, ${item.colorMode}, ${item.paperSize})`,
        sacCode: '9989', // SAC for Printing Services
        quantity: item.copies,
        rate: effectiveRate,
        taxableValue: itemTaxable,
        cgstRate: isInterState ? 0 : 9,
        cgstAmount: isInterState ? 0 : Math.round((itemTax / 2) * 100) / 100,
        sgstRate: isInterState ? 0 : 9,
        sgstAmount: isInterState ? 0 : Math.round((itemTax / 2) * 100) / 100,
        igstRate: isInterState ? 18 : 0,
        igstAmount: isInterState ? itemTax : 0,
        total: item.itemTotal,
      };
    });

    return {
      invoiceNumber,
      invoiceDate: new Date().toISOString().split('T')[0],
      sacCode: '9989',
      seller: {
        shopName: order.shop.name,
        branchName: order.branch?.name,
        address: order.branch?.address || 'Main Market Road',
        phone: order.branch?.phone || '+91 9876543210',
        gstin: '07AAAAA0000A1Z5', // Standard Format Demo GSTIN
        pan: 'AAAAA0000A',
        state: 'Delhi (07)',
      },
      buyer: {
        name: customerBusinessName || order.customerName || 'Cash Customer',
        address: customerAddress || 'Counter Walk-in',
        gstin: customerGstin || 'URP (Unregistered Person)',
      },
      lineItems,
      taxSummary: {
        taxableAmount,
        cgstAmount,
        sgstAmount,
        igstAmount,
        totalTax,
        grandTotal,
      },
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
    };
  }
}
