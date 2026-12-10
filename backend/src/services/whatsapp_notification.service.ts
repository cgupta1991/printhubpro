export class WhatsAppNotificationService {
  /**
   * Generates a 1-click WhatsApp wa.me link with URL-encoded bilingual notification message
   */
  static generateNotificationLink(params: {
    customerPhone?: string | null;
    shopName: string;
    orderNumber: string;
    pickupCode: string;
    grandTotal: number;
    status: string;
    trackingUrl: string;
  }): { phone: string; message: string; waLink: string } {
    const rawPhone = (params.customerPhone || '').replace(/[^0-9]/g, '');
    const cleanPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone || '919876543210';

    let message = '';
    if (params.status === 'READY_FOR_PICKUP') {
      message = `🎉 *आपका प्रिंट ऑर्डर तैयार है! / Your Print Order is Ready!* 🖨️\n\n` +
        `दुकान / Shop: *${params.shopName}*\n` +
        `ऑर्डर नं / Order #: *${params.orderNumber}*\n` +
        `कुल राशि / Amount: *₹${params.grandTotal}*\n` +
        `🔑 *पिकअप कोड / Pickup Code: ${params.pickupCode}*\n\n` +
        `कृपया काउंटर पर यह 4-अंकीय कोड बताकर अपना प्रिंट प्राप्त करें।\n` +
        `Track: ${params.trackingUrl}`;
    } else {
      message = `📄 *प्रिंट ऑर्डर कन्फर्मेशन / Print Order Received* 🖨️\n\n` +
        `दुकान / Shop: *${params.shopName}*\n` +
        `ऑर्डर नं / Order #: *${params.orderNumber}*\n` +
        `कुल राशि / Total: *₹${params.grandTotal}*\n` +
        `पिकअप टोकन: *${params.pickupCode}*\n\n` +
        `स्टेटस ट्रैक करने के लिए लिंक: ${params.trackingUrl}`;
    }

    const encoded = encodeURIComponent(message);
    const waLink = `https://wa.me/${cleanPhone}?text=${encoded}`;

    return {
      phone: cleanPhone,
      message,
      waLink,
    };
  }
}
