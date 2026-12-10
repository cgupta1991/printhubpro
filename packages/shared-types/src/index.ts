// Print Hub Pro — Shared Domain Types and Enums

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  TENANT_ADMIN = 'TENANT_ADMIN',
  SHOP_OWNER = 'SHOP_OWNER',
  STAFF = 'STAFF',
  OPERATOR = 'OPERATOR',
  CUSTOMER = 'CUSTOMER'
}

export enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  PRINTING = 'PRINTING',
  READY_FOR_PICKUP = 'READY_FOR_PICKUP',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  REFUNDED = 'REFUNDED',
  FAILED = 'FAILED'
}

export enum PaymentMethod {
  UPI_ONLINE = 'UPI_ONLINE',
  COUNTER_CASH = 'COUNTER_CASH',
  CARD = 'CARD',
  CREDIT = 'CREDIT'
}

export enum PaperSize {
  A4 = 'A4',
  A3 = 'A3',
  LEGAL = 'LEGAL',
  PHOTO_4X6 = 'PHOTO_4X6',
  PHOTO_PASSPORT = 'PHOTO_PASSPORT'
}

export enum ColorMode {
  BW = 'BW',
  COLOR = 'COLOR'
}

export enum PrintJobStatus {
  PENDING = 'PENDING',
  DISPATCHED = 'DISPATCHED',
  SPOOLING = 'SPOOLING',
  PRINTING = 'PRINTING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  UNCERTAIN = 'UNCERTAIN'
}

export interface QuoteItemRequest {
  fileId: string;
  originalName: string;
  pageCount: number;
  copies: number;
  colorMode: ColorMode;
  duplex: boolean;
  paperSize: PaperSize;
  binding?: 'NONE' | 'CORNER_STAPLE' | 'SPIRAL' | 'HARDCOVER';
  lamination?: boolean;
}

export interface QuoteItemCalculation extends QuoteItemRequest {
  unitPricePerPage: number;
  totalPages: number;
  printCost: number;
  finishingCost: number;
  itemTotal: number;
}

export interface QuoteResponse {
  quoteId: string;
  shopId: string;
  branchId: string;
  items: QuoteItemCalculation[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  grandTotal: number;
  expiresAt: string;
}

export interface ShopPublicProfile {
  shopId: string;
  shopCode: string;
  shopName: string;
  tagline?: string;
  logoUrl?: string;
  accentColor?: string;
  isAcceptingOrders: boolean;
  upiId?: string;
  branches: {
    branchId: string;
    branchName: string;
    address: string;
    phone: string;
    isOnline: boolean;
  }[];
}

export interface CustomerOrderSummary {
  orderId: string;
  orderNumber: string;
  trackingCode: string;
  pickupCode: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  grandTotal: number;
  itemCount: number;
  createdAt: string;
  customerPhone?: string;
}
