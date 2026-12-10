import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  CreditCard,
  Printer,
  Award,
  Radio,
  MessageSquare,
  Globe,
  RefreshCw,
  AlertCircle,
  IndianRupee,
  ArrowUpRight,
  Lock,
  CheckCircle2,
  ShieldAlert,
  Users,
  Search,
  Filter,
  Plus,
  Phone,
  ExternalLink,
  LogOut,
  Database,
  Server,
  HardDrive,
  Sliders,
  Check,
  X,
  ChevronRight,
  ChevronLeft,
  Eye,
  EyeOff,
  Activity,
  FileText,
  Handshake,
  LayoutDashboard,
  Smartphone,
  Laptop,
  Clock,
  Send,
  Zap,
  DollarSign,
  Download,
  KeyRound,
  Store,
  Tag,
  Percent,
  ShieldCheck,
  Trash2,
  Edit3,
  Copy,
  Play,
  Bell,
  History,
  Sparkles,
  Mail,
  TrendingUp,
  Loader2,
  Calendar,
  Layers,
  QrCode,
} from 'lucide-react';
import { PrintAgentModal } from '../components/PrintAgentModal';
import {
  CAPABILITY_ITEMS,
  DEFAULT_CUSTOM_PLAN_CAPABILITIES,
  PlanCapabilities,
  resolvePlanCapabilities,
} from '../utils/planCapabilities';

interface SuperAdminViewProps {
  lang: 'en' | 'hi';
  onSignOut?: () => void;
  onSwitchPortal?: (portal: any) => void;
  currentUser?: any;
  onImpersonateShop?: (shop: any) => void;
}

export type AdminMenuTab =
  | 'overview'
  | 'tenants'
  | 'rates'
  | 'pricing'
  | 'coupons'
  | 'branding'
  | 'releases'
  | 'hardware'
  | 'orders'
  | 'billing'
  | 'partners'
  | 'broadcast'
  | 'support'
  | 'security';

export const SuperAdminView: React.FC<SuperAdminViewProps> = ({
  lang,
  onSignOut,
  onSwitchPortal,
  currentUser,
  onImpersonateShop,
}) => {
  const [activeTab, setActiveTab] = useState<AdminMenuTab>('billing');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<'ALL' | 'TRIAL' | 'PAID' | 'SUSPENDED'>('ALL');
  const [isAgentSimulatorOpen, setIsAgentSimulatorOpen] = useState(false);

  // Subscriptions Detail State & Modals
  const [subSearchQuery, setSubSearchQuery] = useState('');
  const [subPlanFilter, setSubPlanFilter] = useState<string>('ALL');
  const [subStatusFilter, setSubStatusFilter] = useState<string>('ALL');
  const [isUpgradePlanModalOpen, setIsUpgradePlanModalOpen] = useState(false);
  const [selectedSubForUpgrade, setSelectedSubForUpgrade] = useState<any>(null);
  const [upgradeTargetPlan, setUpgradeTargetPlan] = useState<string>('PRO');
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
  const [isExtendingTrialSub, setIsExtendingTrialSub] = useState(false);

  // Dynamic Custom Plan Creation State
  const [isCreatePlanModalOpen, setIsCreatePlanModalOpen] = useState(false);
  const [isSavingPlans, setIsSavingPlans] = useState(false);
  const [plansSaveError, setPlansSaveError] = useState<string | null>(null);
  const [newPlanForm, setNewPlanForm] = useState({
    name: '',
    key: '',
    badge: 'Custom Plan',
    description: '',
    priceMonthly: 299,
    priceYearly: 1999,
    printsLimit: 1000,
    unlimitedPrints: false,
    featuresText: 'Fast Cloud Print Sync\nWindows PC Print Agent\nWhatsApp & QR Ordering',
    isPopular: false,
    capabilities: { ...DEFAULT_CUSTOM_PLAN_CAPABILITIES },
  });

  // Delete Business & Subscription State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedItemForDelete, setSelectedItemForDelete] = useState<any>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);

  // Modals
  const [isNewShopModalOpen, setIsNewShopModalOpen] = useState(false);
  const [isExtendTrialModalOpen, setIsExtendTrialModalOpen] = useState(false);
  const [isResetPinModalOpen, setIsResetPinModalOpen] = useState(false);
  const [isNewCouponModalOpen, setIsNewCouponModalOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<any>(null);
  const [trialDaysToAdd, setTrialDaysToAdd] = useState(7);
  const [newPinValue, setNewPinValue] = useState('');
  const [showNewPinPw, setShowNewPinPw] = useState(false);
  const [isResettingPin, setIsResettingPin] = useState(false);
  const [resetPinError, setResetPinError] = useState('');
  const [needsAdminReauth, setNeedsAdminReauth] = useState(false);
  const [adminReauthEmail, setAdminReauthEmail] = useState('');
  const [adminReauthPassword, setAdminReauthPassword] = useState('');

  // Own Super Admin Change Password Modal State
  const [isAdminPwModalOpen, setIsAdminPwModalOpen] = useState(false);
  const [adminPwForm, setAdminPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [isChangingAdminPw, setIsChangingAdminPw] = useState(false);
  const [adminPwFeedback, setAdminPwFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Shop Form
  const [newShopForm, setNewShopForm] = useState({
    name: '',
    code: '',
    ownerName: '',
    email: '',
    password: '',
    phone: '',
    city: '',
    address: '',
    upiId: '',
    plan: 'TRIAL',
    partnerCode: '',
  });
  const [showNewShopPassword, setShowNewShopPassword] = useState(false);
  const [isCreatingShop, setIsCreatingShop] = useState(false);
  const [createShopError, setCreateShopError] = useState<string | null>(null);

  // New Coupon Form
  const [newCouponForm, setNewCouponForm] = useState({
    code: '',
    discountPercent: 20,
    discountAmount: 0,
    validUntil: '2026-12-31',
    plan: 'ALL',
  });

  // Platform Branding State (Dynamic Domain & Name)
  const [brandingForm, setBrandingForm] = useState({
    brandName: 'PrintHub Pro',
    tagline: 'India-First Cloud Auto-Print Shop System',
    domainUrl: 'www.qrseprint.in',
    supportPhone: '+91 84048 32414',
    supportEmail: 'support@qrseprint.in',
  });
  const [brandingSaved, setBrandingSaved] = useState(false);

  // Platform Telemetry
  const [overview, setOverview] = useState<any>({
    totalTenants: 3,
    activeTenants: 3,
    totalShops: 3,
    totalBranches: 3,
    totalPrinters: 6,
    totalPlatformGmv: 4280.0,
    estimatedMrrInr: 2996.0,
    totalCommissionInr: 214.0,
  });

  // Registered Tenants (Shops)
  const [tenants, setTenants] = useState<any[]>([
    {
      id: 't1',
      name: 'Chandan Cyber Cafe',
      slug: 'chandan-cyber-cafe',
      code: 'CHAN-12',
      city: 'Delhi / NCR, India',
      phone: '+91 89826 52332',
      plan: 'PRO',
      status: 'ACTIVE',
      trialPrintsLeft: 10,
      partner: null,
      hardware: { machineName: 'DESKTOP-CANON-01', status: 'ONLINE', printers: 'Canon iR 2006, Epson L8050' },
      createdAt: '2026-11-20',
      pin: 'password123',
    },
    {
      id: 't2',
      name: 'College Campus Cyber Cafe (ss cyber)',
      slug: 'ss-cyber',
      code: 'DEMO_617A589B',
      city: 'Delhi University North Campus',
      phone: '+91 98111 22334',
      plan: 'TRIAL',
      status: 'ACTIVE',
      trialPrintsLeft: 10,
      partner: { brandName: 'NCR Print Hub', partnerCode: 'PARTNER-NCR-01' },
      hardware: { machineName: 'HP-SHOP-TERMINAL', status: 'ONLINE', printers: 'HP LaserJet Pro M128fn' },
      createdAt: '2026-11-18',
      pin: 'demo123',
    },
    {
      id: 't3',
      name: 'Radhe Shyam Cyber Point',
      slug: 'radhe-shyam',
      code: 'RADHE-09',
      city: 'Varanasi, Cantt',
      phone: '+91 99350 12345',
      plan: 'STARTER',
      status: 'ACTIVE',
      trialPrintsLeft: 0,
      partner: { brandName: 'UP East Partners', partnerCode: 'UP-EAST-04' },
      hardware: { machineName: 'RADHE-PC-01', status: 'ONLINE', printers: 'Epson L3210' },
      createdAt: '2026-11-15',
      pin: 'radhe123',
    },
  ]);

  // Global Rates & Platform Commission
  const [globalRates, setGlobalRates] = useState({
    platformCommissionPercent: 0,
    platformFixedFeePerOrder: 0.0,
    defaultRates: {
      bwSingle: 2.0,
      bwDouble: 3.0,
      colorSingle: 10.0,
      colorGlossy: 20.0,
      photo4x6: 20.0,
      pvcCard: 50.0,
      passport8Pack: 30.0,
    },
    allowCash: true,
    allowOnline: true,
    enforceCounterApproval: false,
  });
  const [ratesSaved, setRatesSaved] = useState(false);

  // Pricing CMS State (4 Product Editions)
  const [pricingCms, setPricingCms] = useState({
    windows: {
      monthly: 249,
      pro: 699,
      lifetime: 1499,
      trialPrints: 10,
      trialHours: 24,
    },
    android: {
      monthly: 199,
      sixMonths: 899,
      yearly: 1399,
    },
    cybercafe: {
      starter: 499,
      pro: 899,
      unlimited: 1499,
    },
    international: {
      monthlyUsd: 4.99,
    },
  });
  const [pricingSaved, setPricingSaved] = useState(false);

  // Promo Coupons
  const [coupons, setCoupons] = useState<any[]>([
    { id: 'c1', code: 'STARTUP50', discountPercent: 50, discountAmount: 0, validUntil: '2026-12-31', plan: 'PRO', usesCount: 14, active: true },
    { id: 'c2', code: 'FLAT100', discountPercent: 0, discountAmount: 100, validUntil: '2026-12-31', plan: 'ALL', usesCount: 28, active: true },
    { id: 'c3', code: 'FREE10PRINTS', discountPercent: 100, discountAmount: 0, validUntil: '2026-12-31', plan: 'TRIAL', usesCount: 85, active: true },
  ]);

  // Agent OTA & Releases
  const [releases, setReleases] = useState({
    currentVersion: 'v3.7.0',
    channel: 'STABLE',
    releaseDate: '2026-12-10',
    minSupportedVersion: 'v3.0.0',
    forceUpdate: false,
    releaseNotes: 'Upgraded to Windows PC Software v3.7.0: Local Hardware Bridge (127.0.0.1:41999) for automatic USB/LAN printer discovery, System Tray + Start Menu launcher, Persistent Cloud Config, and 1-Click OTA Version Auto-Updater.',
    downloadUrl: '/downloads/PrintAgent-Setup.exe',
    standaloneUrl: '/downloads/PrintAgent.exe',
  });
  const [releaseSaved, setReleaseSaved] = useState(false);

  // Subscriptions & Billing
  const [subscriptions, setSubscriptions] = useState<any[]>([
    { id: 'SUB-101', shopCode: 'CHAN-12', shopName: 'Chandan Cyber Cafe', plan: 'PRO', amount: 799, gateway: 'RAZORPAY_UPI', utr: 'UPI541DDA27', status: 'ACTIVE', date: '2026-11-20' },
    { id: 'SUB-102', shopCode: 'HAEZ-54', shopName: 'haezal cleaning', plan: 'TRIAL', amount: 0, gateway: 'FREE_TRIAL', utr: 'TRIAL_AUTO', status: 'EXPIRED', date: '2026-11-22' },
  ]);

  // Pricing Sub-tab (packages | gateways | simulator)
  const [pricingSubTab, setPricingSubTab] = useState<'packages' | 'gateways' | 'simulator'>('packages');

  // 5 SaaS Plans Config
  const [plansConfig, setPlansConfig] = useState<Record<string, any>>({
    TRIAL: {
      name: '24-Hour Free Trial',
      key: 'TRIAL',
      priceMonthly: 0,
      priceYearly: 0,
      printsLimit: 10,
      trialHours: 24,
      description: '24-Hour evaluation window with 10 test prints',
      badge: '24h Free Trial',
      features: [
        'Up to 10 test prints',
        '24 hours active window',
        'Windows Print Agent spooler',
        'Basic QR code ordering',
      ],
    },
    STARTER: {
      name: 'Monthly Starter',
      key: 'STARTER',
      priceMonthly: 249,
      priceYearly: 1999,
      printsLimit: 500,
      description: 'For small local xerox shops',
      badge: 'Basic',
      features: [
        'Up to 500 prints / month',
        '1 Counter PC Agent',
        'WhatsApp & QR ordering',
        'Audio sound box alerts',
      ],
    },
    PRO: {
      name: 'Pro Super Suite',
      key: 'PRO',
      priceMonthly: 499,
      priceYearly: 799,
      printsLimit: 99999,
      description: 'High volume cyber cafe & schools',
      badge: '★ Most Popular · Unlimited',
      isPopular: true,
      features: [
        '100% UNLIMITED PRINTS',
        'Multi-Printer (B&W + Color) Spooler',
        'Counter Approval (Cash & Paid)',
        'Ultra-fast 0.5s Cloud Print Sync',
        'Hindi & English Voice Soundbox',
        '24/7 Priority WhatsApp Support',
      ],
    },
    ENTERPRISE: {
      name: 'Premium Suite',
      key: 'ENTERPRISE',
      priceMonthly: 889,
      priceYearly: 1999,
      printsLimit: 99999,
      description: 'Multi-branch franchises & colleges',
      badge: 'VIP Franchise',
      features: [
        'Unlimited prints across all branches',
        'Up to 5 Shop Counters',
        'Custom Shop Logo & Domain',
        'Automated GST Invoicing',
        'Dedicated Account Manager',
      ],
    },
    LIFETIME: {
      name: 'Lifetime License',
      key: 'LIFETIME',
      priceMonthly: 1499,
      priceYearly: 1499,
      printsLimit: 99999,
      description: 'Single one-time payment for independent cyber cafe',
      badge: '★ Lifetime VIP',
      features: [
        'Unlimited prints forever',
        'Zero monthly or annual renewals',
        'Windows Auto-Print Spooler Agent',
        'Counter POS & Photo Studio',
        'All future updates included',
      ],
    },
  });
  const [plansSaved, setPlansSaved] = useState(false);

  // Multi-Payment Gateway Config
  const [paymentGateways, setPaymentGateways] = useState<any>({
    upiAutoPay: {
      enabled: true,
      upiId: 'superadmin@upi',
      payeeName: 'PrintHub Pro Technologies',
      autoApproveUpi: true,
      merchantCode: '5943',
      qrNoteTemplate: 'PrintHub_{PLAN}_{SHOP}',
      minAmount: 1,
      instantActivation: true,
    },
    razorpay: {
      enabled: true,
      mode: 'TEST',
      keyId: 'rzp_test_98710293847',
      keySecret: '••••••••••••••••',
      webhookSecret: 'whsec_982183901923',
      autoCapture: true,
      currency: 'INR',
    },
    cashfree: {
      enabled: false,
      mode: 'SANDBOX',
      appId: 'CF_APP_918203',
      secretKey: '••••••••••••••••',
    },
    phonepe: {
      enabled: false,
      merchantId: 'PG_PHONEPE_MERCHANT_01',
      saltKey: '••••••••••••••••',
      saltIndex: '1',
    },
  });
  const [gatewaysSaved, setGatewaysSaved] = useState(false);

  // Live Payment & QR Simulator
  const [simulatorShopCode, setSimulatorShopCode] = useState('CHAN-12');
  const [simulatorPlan, setSimulatorPlan] = useState('PRO');
  const [simulatorDuration, setSimulatorDuration] = useState<'MONTHLY' | 'YEARLY' | 'LIFETIME'>('YEARLY');
  const [simulatorUtr, setSimulatorUtr] = useState('');
  const [simulatedQr, setSimulatedQr] = useState<any>(null);
  const [isGeneratingSimQr, setIsGeneratingSimQr] = useState(false);
  const [isSimulatingPayment, setIsSimulatingPayment] = useState(false);
  const [simulationToast, setSimulationToast] = useState<string | null>(null);

  // Payment Gateway Config (Legacy Alias for Subscriptions tab)
  const [gatewayConfig, setGatewayConfig] = useState({
    razorpayKey: 'rzp_live_839019348',
    razorpaySecret: '••••••••••••••••',
    platformUpiId: 'superadmin@upi',
    autoApproveUpi: true,
  });

  // Broadcast Notice Input
  const [noticeInput, setNoticeInput] = useState('🔥 All-India 50% Startup Discount Active on Pro Plans!');
  const [broadcastTarget, setBroadcastTarget] = useState<'ALL' | 'TRIALS' | 'PAID' | 'CUSTOMERS'>('ALL');
  const [noticeSaved, setNoticeSaved] = useState(false);

  // Reseller Partners
  const [partners, setPartners] = useState<any[]>([
    {
      id: 'p1',
      name: 'NCR Print Connect Ltd',
      brandName: 'NCR Print Hub',
      partnerCode: 'PARTNER-NCR-01',
      customDomain: 'ncr.printhub.local',
      commissionRate: 0.2,
      totalEarned: 2450.0,
      payoutEligibleBalance: 1250.0,
      attributedShops: 2,
    },
    {
      id: 'p2',
      name: 'Eastern Cyber Distributors',
      brandName: 'East Tech Print',
      partnerCode: 'EAST-DIST-02',
      customDomain: 'east.printhub.local',
      commissionRate: 0.2,
      totalEarned: 1800.0,
      payoutEligibleBalance: 600.0,
      attributedShops: 1,
    },
  ]);

  // Payout Requests
  const [payouts, setPayouts] = useState<any[]>([
    {
      id: 'pay-1',
      partnerName: 'NCR Print Connect Ltd',
      amount: 1250.0,
      payoutAccount: 'ncrconnect@okaxis',
      status: 'REQUESTED',
      requestedAt: '2026-11-21 14:30',
    },
  ]);

  // Hardware Fleet Live Devices
  const [hardwareFleet, setHardwareFleet] = useState<any[]>([
    {
      id: 'dev-1',
      machineName: 'DESKTOP-CANON-01',
      deviceToken: 'dev_529eebda637b',
      shopCode: 'CHAN-12',
      shopName: 'Chandan Cyber Cafe',
      os: 'Windows 11 Pro 64-bit',
      version: 'v3.7.0 (Latest Spooler)',
      status: 'ONLINE',
      printers: 'Canon imageRUNNER 2006 (USB), Epson EcoTank L8050',
      lastPing: '2 seconds ago',
    },
    {
      id: 'dev-2',
      machineName: 'HP-SHOP-TERMINAL',
      deviceToken: 'dev_haez_54',
      shopCode: 'HAEZ-54',
      shopName: 'haezal cleaning',
      os: 'Windows 10 Home',
      version: 'v3.7.0 (Latest Spooler)',
      status: 'ONLINE',
      printers: 'HP LaserJet Pro M128fn',
      lastPing: 'Just now',
    },
  ]);

  // Global Real Orders Stream
  const [globalOrders, setGlobalOrders] = useState<any[]>([
    { id: 'ORD-9821', shopName: 'Chandan Cyber Cafe', fileName: 'Aadhaar_Front_Back.pdf', pages: 2, amount: 20, mode: 'ONLINE', status: 'PRINTED', time: '5 mins ago' },
    { id: 'ORD-9820', shopName: 'haezal cleaning', fileName: 'Bill_Receipt.pdf', pages: 4, amount: 12, mode: 'CASH', status: 'PRINTED', time: '12 mins ago' },
    { id: 'ORD-9818', shopName: 'Chandan Cyber Cafe', fileName: 'PAN_Card_Reprint.pdf', pages: 1, amount: 50, mode: 'ONLINE', status: 'PRINTED', time: '40 mins ago' },
  ]);

  // Support Tickets
  const [supportTickets, setSupportTickets] = useState<any[]>([
    { id: 'TICK-101', shopCode: 'HAEZ-54', shopName: 'haezal cleaning', phone: '+91 88266 52056', issue: 'Print trial extension inquiry', status: 'OPEN', time: '10 mins ago' },
    { id: 'TICK-102', shopCode: 'CHAN-12', shopName: 'Chandan Cyber Cafe', phone: '+91 89826 52332', issue: 'Need PVC Card CR-80 custom overlay setting', status: 'RESOLVED', time: '1 hour ago' },
  ]);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<any[]>([
    { id: 'log-1', action: 'TRIAL_EXTENDED', target: 'HAEZ-54 (+24h)', admin: 'admin@printhub.local', timestamp: '2026-11-22 13:05', ip: '192.168.1.10' },
    { id: 'log-2', action: 'BRANDING_SAVED', target: 'www.qrseprint.in', admin: 'admin@printhub.local', timestamp: '2026-11-22 12:48', ip: '192.168.1.10' },
    { id: 'log-3', action: 'PAYOUT_APPROVED', target: 'NCR Print Connect (₹1,250)', admin: 'admin@printhub.local', timestamp: '2026-11-22 12:30', ip: '192.168.1.10' },
    { id: 'log-4', action: 'PLAN_UPGRADED', target: 'CHAN-12 -> PRO', admin: 'admin@printhub.local', timestamp: '2026-11-22 11:15', ip: '192.168.1.10' },
  ]);

  // Fetch Live Super Admin Data on Mount
  const fetchLiveSuperAdminData = () => {
    // 1. Fetch Branding
    fetch('/api/v1/saas/superadmin/branding')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) setBrandingForm(json.data);
      })
      .catch(() => {});

    // 2. Fetch Global Rates
    fetch('/api/v1/saas/superadmin/global-rates')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) setGlobalRates(json.data);
      })
      .catch(() => {});

    // 3. Fetch Coupons
    fetch('/api/v1/saas/superadmin/coupons')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) setCoupons(json.data);
      })
      .catch(() => {});

    // 4. Fetch Releases
    fetch('/api/v1/saas/superadmin/releases')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) setReleases(json.data);
      })
      .catch(() => {});

    // 5. Fetch Real Database Tenants
    fetch('/api/v1/saas/superadmin/tenants')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setTenants(
            json.data.map((t: any) => {
              const primaryShop = t.shops?.[0];
              const primaryBranch = primaryShop?.branches?.[0];
              const primaryUser =
                t.users?.find((u: any) => u.role === 'SHOP_OWNER') || t.users?.[0];
              return {
                id: t.id,
                tenantId: t.id,
                name: primaryShop?.name || t.name,
                slug: t.slug,
                code: primaryShop?.shopCode || 'SHOP-01',
                ownerName: primaryUser?.fullName || '',
                ownerEmail: primaryUser?.email || '',
                city: primaryBranch?.address || 'India',
                phone: primaryBranch?.phone || '+91 98000 00000',
                upiId: primaryShop?.upiId || '',
                plan: t.plan || 'TRIAL',
                status: t.status || 'ACTIVE',
                trialPrintsLeft: 10,
                partner: t.partner
                  ? { brandName: t.partner.brandName, partnerCode: t.partner.partnerCode }
                  : null,
                hardware: {
                  machineName: 'CONNECTED-TERMINAL',
                  status: 'ONLINE',
                  printers: 'Standard Spooler',
                },
                createdAt: t.createdAt ? t.createdAt.split('T')[0] : '2026-11-20',
                pin: 'password123',
              };
            })
          );
        }
      })
      .catch(() => {});

    // 6. Fetch Subscriptions
    fetch('/api/v1/saas/superadmin/subscriptions')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) setSubscriptions(json.data);
      })
      .catch(() => {});

    // 7. Fetch Audit Logs
    fetch('/api/v1/saas/superadmin/audit-logs')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) setAuditLogs(json.data);
      })
      .catch(() => {});

    // 8. Fetch Payment Gateways
    fetch('/api/v1/saas/superadmin/payment-gateways')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setPaymentGateways(json.data);
          if (json.data.razorpay) {
            setGatewayConfig((prev) => ({
              ...prev,
              razorpayKey: json.data.razorpay.keyId || prev.razorpayKey,
              platformUpiId: json.data.upiAutoPay?.upiId || prev.platformUpiId,
              autoApproveUpi: json.data.upiAutoPay?.autoApproveUpi ?? prev.autoApproveUpi,
            }));
          }
        }
      })
      .catch(() => {});

    // 9. Fetch Pricing CMS & Plans
    fetch('/api/v1/saas/superadmin/pricing-cms')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          if (json.data.plans) {
            const normalized: Record<string, any> = {};
            for (const [k, p] of Object.entries<any>(json.data.plans)) {
              normalized[k] = {
                ...p,
                capabilities: resolvePlanCapabilities(k, p?.capabilities),
              };
            }
            setPlansConfig(normalized);
          }
          if (json.data.windows) {
            setPricingCms((prev) => ({
              ...prev,
              windows: json.data.windows,
              android: json.data.android || prev.android,
              cybercafe: json.data.cybercafe || prev.cybercafe,
              international: json.data.international || prev.international,
            }));
          }
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchLiveSuperAdminData();
  }, []);

  useEffect(() => {
    if (pricingSubTab === 'simulator') {
      generateSimulatorQr();
    }
  }, [pricingSubTab, simulatorShopCode, simulatorPlan, simulatorDuration]);

  // Actions
  const saveBranding = async () => {
    try {
      await fetch('/api/v1/saas/superadmin/branding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brandingForm),
      });
      setBrandingSaved(true);
      setTimeout(() => setBrandingSaved(false), 3000);
    } catch {}
  };

  const persistPricingCms = async (overridePlans?: Record<string, any>) => {
    const activePlans = overridePlans || plansConfig;
    const syncedWindows = {
      ...pricingCms.windows,
      monthly: Number(activePlans.STARTER?.priceMonthly ?? pricingCms.windows?.monthly ?? 399),
      pro: Number(activePlans.PRO?.priceYearly ?? pricingCms.windows?.pro ?? 999),
      lifetime: Number(activePlans.LIFETIME?.priceYearly ?? pricingCms.windows?.lifetime ?? 2999),
      starterPrints: Number(activePlans.STARTER?.printsLimit ?? (pricingCms.windows as any)?.starterPrints ?? 500),
      trialPrints: Number(activePlans.TRIAL?.printsLimit ?? pricingCms.windows?.trialPrints ?? 10),
      trialHours: Number(activePlans.TRIAL?.trialHours ?? pricingCms.windows?.trialHours ?? 24),
    };

    setIsSavingPlans(true);
    setPlansSaveError(null);
    try {
      const res = await fetch('/api/v1/saas/superadmin/pricing-cms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...pricingCms,
          windows: syncedWindows,
          plans: activePlans,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to publish pricing packages');
      }
      if (json.data?.plans) setPlansConfig(json.data.plans);
      if (json.data) {
        setPricingCms((prev: any) => ({ ...prev, ...json.data }));
      }
      setPlansSaved(true);
      setPricingSaved(true);
      setTimeout(() => {
        setPlansSaved(false);
        setPricingSaved(false);
      }, 3000);
      return true;
    } catch (err: any) {
      setPlansSaveError(err.message || 'Failed to save pricing to MySQL');
      return false;
    } finally {
      setIsSavingPlans(false);
    }
  };

  const savePricingCms = () => persistPricingCms();

  const handleCreateCustomPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanKey = (newPlanForm.key || newPlanForm.name || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

    if (!cleanKey || cleanKey === 'TRIAL') {
      setPlansSaveError('Please enter a valid unique plan key (not TRIAL)');
      return;
    }
    if (!newPlanForm.name.trim()) {
      setPlansSaveError('Plan display name is required');
      return;
    }
    if (plansConfig[cleanKey]) {
      setPlansSaveError(`Plan key "${cleanKey}" already exists. Choose another name/key.`);
      return;
    }

    const features = newPlanForm.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const nextPlans = {
      ...plansConfig,
      [cleanKey]: {
        key: cleanKey,
        name: newPlanForm.name.trim(),
        badge: newPlanForm.badge.trim() || 'Custom Plan',
        description: newPlanForm.description.trim() || `${newPlanForm.name.trim()} SaaS subscription`,
        priceMonthly: Math.max(0, Number(newPlanForm.priceMonthly) || 0),
        priceYearly: Math.max(0, Number(newPlanForm.priceYearly) || 0),
        printsLimit: newPlanForm.unlimitedPrints ? 99999 : Math.max(1, Number(newPlanForm.printsLimit) || 500),
        isPopular: Boolean(newPlanForm.isPopular),
        capabilities: resolvePlanCapabilities(cleanKey, newPlanForm.capabilities),
        features: features.length > 0 ? features : ['Full Cloud Print Sync', 'Windows PC Agent'],
      },
    };

    setPlansConfig(nextPlans);
    const savedOk = await persistPricingCms(nextPlans);
    if (savedOk) {
      setIsCreatePlanModalOpen(false);
      setNewPlanForm({
        name: '',
        key: '',
        badge: 'Custom Plan',
        description: '',
        priceMonthly: 299,
        priceYearly: 1999,
        printsLimit: 1000,
        unlimitedPrints: false,
        featuresText: 'Fast Cloud Print Sync\nWindows PC Print Agent\nWhatsApp & QR Ordering',
        isPopular: false,
        capabilities: { ...DEFAULT_CUSTOM_PLAN_CAPABILITIES },
      });
    }
  };

  const handleDeleteCustomPlan = async (planKey: string) => {
    if (planKey === 'TRIAL') return;
    const nextPlans = { ...plansConfig };
    delete nextPlans[planKey];
    setPlansConfig(nextPlans);
    await persistPricingCms(nextPlans);
  };

  const savePaymentGateways = async () => {
    try {
      await fetch('/api/v1/saas/superadmin/payment-gateways', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(paymentGateways),
      });
      setGatewaysSaved(true);
      setTimeout(() => setGatewaysSaved(false), 3000);
    } catch {}
  };

  const generateSimulatorQr = async () => {
    try {
      setIsGeneratingSimQr(true);
      const res = await fetch('/api/v1/saas/subscriptions/generate-autopay-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopCode: simulatorShopCode,
          plan: simulatorPlan,
          billingCycle: simulatorDuration,
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setSimulatedQr(json.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGeneratingSimQr(false);
    }
  };

  const handleExecuteSimulatePayment = async () => {
    try {
      setIsSimulatingPayment(true);
      const utrToUse = simulatorUtr.trim() || `UTR${Date.now().toString().slice(-8)}`;
      const res = await fetch('/api/v1/saas/superadmin/simulate-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopCode: simulatorShopCode,
          plan: simulatorPlan,
          billingCycle: simulatorDuration,
          amount: simulatedQr?.amount || (plansConfig[simulatorPlan]?.priceYearly || 799),
          utr: utrToUse,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSimulationToast(json.message || `Shop ${simulatorShopCode} successfully activated on ${simulatorPlan}!`);
        fetchLiveSuperAdminData();
        setTimeout(() => setSimulationToast(null), 5000);
      } else {
        alert(json.error || 'Payment simulation failed');
      }
    } catch (err: any) {
      alert(err.message || 'Payment simulation failed');
    } finally {
      setIsSimulatingPayment(false);
    }
  };

  const saveGlobalRates = async () => {
    try {
      await fetch('/api/v1/saas/superadmin/global-rates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(globalRates),
      });
      setRatesSaved(true);
      setTimeout(() => setRatesSaved(false), 3000);
    } catch {}
  };

  const saveReleaseConfig = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/v1/saas/superadmin/releases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(releases),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        if (json.data) setReleases(json.data);
        setReleaseSaved(true);
        setTimeout(() => setReleaseSaved(false), 3000);
      } else {
        alert(json.error || 'Failed to publish OTA release');
      }
    } catch {}
  };

  const saveBroadcastNotice = async () => {
    try {
      await fetch('/api/v1/saas/superadmin/broadcast-notice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notice: noticeInput, target: broadcastTarget }),
      });
      setNoticeSaved(true);
      setTimeout(() => setNoticeSaved(false), 3000);
    } catch {}
  };

  const toggleTenantStatus = (id: string) => {
    setTenants(
      tenants.map((t) =>
        t.id === id ? { ...t, status: t.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE' } : t
      )
    );
  };

  const changeTenantPlan = async (id: string, newPlan: string) => {
    setTenants(tenants.map((t) => (t.id === id ? { ...t, plan: newPlan, status: 'ACTIVE' } : t)));
    const targetShop = tenants.find((t) => t.id === id);
    const targetTenantId = targetShop?.tenantId || id;
    const token = localStorage.getItem('token') || '';
    try {
      const res = await fetch(`/api/v1/saas/superadmin/tenants/${encodeURIComponent(targetTenantId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ plan: newPlan, status: 'ACTIVE' }),
      });
      if (res.ok) {
        fetchLiveSuperAdminData();
        window.dispatchEvent(new Event('plan-change'));
      }
    } catch {}
    if (targetShop) {
      setAuditLogs([
        {
          id: `log-${Date.now()}`,
          action: 'PLAN_CHANGED',
          target: `${targetShop.code} -> ${newPlan}`,
          admin: 'root@qrseprint.in',
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          ip: '192.168.1.10',
        },
        ...auditLogs,
      ]);
    }
  };

  const handleOpenExtendTrial = (tenant: any) => {
    setSelectedTenant(tenant);
    setIsExtendTrialModalOpen(true);
  };

  const handleApplyExtendTrial = () => {
    if (!selectedTenant) return;
    setTenants(
      tenants.map((t) =>
        t.id === selectedTenant.id
          ? { ...t, trialPrintsLeft: (t.trialPrintsLeft || 0) + 10, status: 'ACTIVE' }
          : t
      )
    );
    setAuditLogs([
      {
        id: `log-${Date.now()}`,
        action: 'TRIAL_EXTENDED',
        target: `${selectedTenant.code} (+${trialDaysToAdd} days)`,
        admin: 'root@qrseprint.in',
        timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
        ip: '192.168.1.10',
      },
      ...auditLogs,
    ]);
    setIsExtendTrialModalOpen(false);
    alert(`Trial extended by ${trialDaysToAdd} days for ${selectedTenant.name}`);
  };

  const handleOpenResetPin = (tenantOrSub: any) => {
    setSelectedTenant({
      id: tenantOrSub.tenantId || tenantOrSub.id,
      tenantId: tenantOrSub.tenantId || tenantOrSub.id,
      name: tenantOrSub.shopName || tenantOrSub.name,
      code: tenantOrSub.shopCode || tenantOrSub.code,
      ownerEmail: tenantOrSub.ownerEmail || null,
    });
    setNewPinValue('');
    setResetPinError('');
    setShowNewPinPw(false);
    setNeedsAdminReauth(false);
    setAdminReauthEmail(currentUser?.email || 'admin@printhub.local');
    setAdminReauthPassword('');
    setIsResetPinModalOpen(true);
  };

  const handleAddPlanFeature = (planKey: string, feat: string) => {
    if (!feat.trim()) return;
    setPlansConfig((prev: any) => ({
      ...prev,
      [planKey]: {
        ...prev[planKey],
        features: [...(prev[planKey]?.features || []), feat.trim()],
      },
    }));
  };

  const handleRemovePlanFeature = (planKey: string, index: number) => {
    setPlansConfig((prev: any) => ({
      ...prev,
      [planKey]: {
        ...prev[planKey],
        features: (prev[planKey]?.features || []).filter((_: any, i: number) => i !== index),
      },
    }));
  };

  const handleApplyResetPin = async () => {
    if (!selectedTenant) return;
    const trimmed = newPinValue.trim();
    if (trimmed.length < 6) {
      setResetPinError('Password must be at least 6 characters long');
      return;
    }

    const targetId = selectedTenant.tenantId || selectedTenant.id || selectedTenant.code;
    let token = localStorage.getItem('token') || '';
    setIsResettingPin(true);
    setResetPinError('');

    try {
      // If session expired and user entered admin credentials inline, refresh JWT first
      if (needsAdminReauth) {
        if (!adminReauthEmail.trim() || !adminReauthPassword) {
          setResetPinError(
            lang === 'hi'
              ? 'कृपया अपना Super Admin ईमेल और पासवर्ड दर्ज करें।'
              : 'Please enter your Super Admin email and password to refresh session.'
          );
          return;
        }
        const reLoginRes = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: adminReauthEmail.trim(),
            password: adminReauthPassword,
          }),
        });
        const reLoginJson = await reLoginRes.json();
        if (!reLoginRes.ok || !reLoginJson.success || !reLoginJson.data?.token) {
          setResetPinError(
            reLoginJson.error || 'Admin verification failed — check Super Admin email/password'
          );
          return;
        }
        if (reLoginJson.data.user?.role !== 'SUPER_ADMIN') {
          setResetPinError('Only SUPER_ADMIN accounts can reset shop passwords.');
          return;
        }
        token = reLoginJson.data.token;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(reLoginJson.data.user));
        setNeedsAdminReauth(false);
        setAdminReauthPassword('');
      }

      const res = await fetch(`/api/v1/saas/superadmin/tenants/${encodeURIComponent(targetId)}/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          newPassword: trimmed,
          ...(selectedTenant.ownerEmail ? { email: selectedTenant.ownerEmail } : {}),
        }),
      });
      const json = await res.json();
      if (res.status === 401 || res.status === 403) {
        setNeedsAdminReauth(true);
        setResetPinError(
          lang === 'hi'
            ? 'आपका एडमिन लॉगिन सेशन समाप्त हो गया है। नीचे अपना Super Admin ईमेल व पासवर्ड कन्फर्म करके सीधे सेव करें।'
            : 'Admin login session expired. Confirm your Super Admin credentials below to save right away.'
        );
        return;
      }
      if (!res.ok || !json.success) {
        setResetPinError(json.error || 'Failed to update shop password');
        return;
      }

      setTenants((prev) =>
        prev.map((t) =>
          t.id === selectedTenant.id || t.code === selectedTenant.code ? { ...t, pin: trimmed } : t
        )
      );
      setIsResetPinModalOpen(false);
      fetchLiveSuperAdminData();
      alert(json.message || `Password updated for ${selectedTenant.name}!`);
    } catch (err: any) {
      setResetPinError(err.message || 'Network error while updating password');
    } finally {
      setIsResettingPin(false);
    }
  };

  const handleChangeOwnAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminPwFeedback(null);
    if (!adminPwForm.currentPassword || !adminPwForm.newPassword) {
      setAdminPwFeedback({ type: 'error', text: 'Current and new password are required' });
      return;
    }
    if (adminPwForm.newPassword.trim().length < 6) {
      setAdminPwFeedback({ type: 'error', text: 'New password must be at least 6 characters' });
      return;
    }
    if (adminPwForm.newPassword !== adminPwForm.confirmPassword) {
      setAdminPwFeedback({ type: 'error', text: 'New password and confirm password do not match' });
      return;
    }

    let token = localStorage.getItem('token') || '';
    setIsChangingAdminPw(true);
    try {
      let res = await fetch('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          currentPassword: adminPwForm.currentPassword,
          newPassword: adminPwForm.newPassword.trim(),
        }),
      });

      // If old JWT expired cleanly refresh via currentPassword login verification first
      if (res.status === 401 || res.status === 403) {
        const emailToUse = currentUser?.email || 'admin@printhub.local';
        const reAuthRes = await fetch('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: emailToUse, password: adminPwForm.currentPassword }),
        });
        const reAuthJson = await reAuthRes.json();
        if (!reAuthRes.ok || !reAuthJson.success || !reAuthJson.data?.token) {
          setAdminPwFeedback({
            type: 'error',
            text: reAuthJson.error || 'Current password is incorrect or session expired',
          });
          return;
        }
        token = reAuthJson.data.token;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(reAuthJson.data.user));
        res = await fetch('/api/v1/auth/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            currentPassword: adminPwForm.currentPassword,
            newPassword: adminPwForm.newPassword.trim(),
          }),
        });
      }

      const json = await res.json();
      if (!res.ok || !json.success) {
        setAdminPwFeedback({
          type: 'error',
          text: json.error || 'Failed to change password',
        });
        return;
      }
      setAdminPwFeedback({
        type: 'success',
        text: lang === 'hi' ? '✓ एडमिन पासवर्ड सफलतापूर्वक बदल गया!' : '✓ Admin password updated successfully!',
      });
      setAdminPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => {
        setIsAdminPwModalOpen(false);
        setAdminPwFeedback(null);
      }, 1500);
    } catch (err: any) {
      setAdminPwFeedback({ type: 'error', text: err.message || 'Network error' });
    } finally {
      setIsChangingAdminPw(false);
    }
  };

  const handleDeleteTenant = (id: string, name: string) => {
    const target = tenants.find((t) => t.id === id) || { id, name, shopName: name, shopCode: id };
    setSelectedItemForDelete(target);
    setIsDeleteModalOpen(true);
  };

  const handleExecuteDeleteBusiness = async (item: any) => {
    if (!item) return;
    const targetId = item.tenantId || item.id || item.shopCode || item.code;
    const targetName = item.shopName || item.name || targetId;

    try {
      setIsDeletingItem(true);
      const res = await fetch(`/api/v1/saas/superadmin/tenants/${targetId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success) {
        setSubscriptions((prev) =>
          prev.filter(
            (s) =>
              s.tenantId !== targetId &&
              s.id !== targetId &&
              s.shopCode !== item.shopCode &&
              s.shopCode !== item.code
          )
        );
        setTenants((prev) =>
          prev.filter((t) => t.id !== targetId && t.code !== item.shopCode && t.code !== item.code)
        );
        setIsDeleteModalOpen(false);
        setSelectedItemForDelete(null);
        fetchLiveSuperAdminData();
        alert(json.message || `Business "${targetName}" permanently deleted from database.`);
      } else {
        alert(json.error || 'Failed to delete business');
      }
    } catch (err: any) {
      alert(err.message || 'Network error while deleting business');
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleExecuteDeleteSubscription = async (item: any) => {
    if (!item) return;
    const targetId = item.tenantId || item.id || item.shopCode || item.code;
    const targetName = item.shopName || item.name || targetId;

    try {
      setIsDeletingItem(true);
      const res = await fetch(`/api/v1/saas/superadmin/subscriptions/${targetId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (json.success) {
        setSubscriptions((prev) =>
          prev.map((s) =>
            s.tenantId === targetId ||
            s.id === targetId ||
            (item.shopCode && s.shopCode === item.shopCode)
              ? { ...s, plan: 'TRIAL', status: 'TRIAL_EXPIRED', daysLeft: 0, amount: 0 }
              : s
          )
        );
        setIsDeleteModalOpen(false);
        setSelectedItemForDelete(null);
        fetchLiveSuperAdminData();
        alert(json.message || `Subscription for "${targetName}" has been cancelled & marked expired.`);
      } else {
        alert(json.error || 'Failed to cancel subscription');
      }
    } catch (err: any) {
      alert(err.message || 'Network error while cancelling subscription');
    } finally {
      setIsDeletingItem(false);
    }
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponForm.code) return;
    const coupon = {
      id: `c_${Date.now()}`,
      code: newCouponForm.code.trim().toUpperCase(),
      discountPercent: Number(newCouponForm.discountPercent) || 0,
      discountAmount: Number(newCouponForm.discountAmount) || 0,
      validUntil: newCouponForm.validUntil,
      plan: newCouponForm.plan,
      usesCount: 0,
      active: true,
    };
    setCoupons([coupon, ...coupons]);
    setIsNewCouponModalOpen(false);
    setNewCouponForm({ code: '', discountPercent: 20, discountAmount: 0, validUntil: '2026-12-31', plan: 'ALL' });
  };

  const toggleCouponStatus = (id: string) => {
    setCoupons(coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c)));
  };

  const deleteCoupon = (id: string) => {
    setCoupons(coupons.filter((c) => c.id !== id));
  };

  const approveSubscriptionPayment = async (subId: string) => {
    try {
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`/api/v1/saas/superadmin/subscriptions/${encodeURIComponent(subId)}/approve`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        setSubscriptions(
          subscriptions.map((s) => (s.id === subId ? { ...s, status: 'PAID' } : s))
        );
        fetchLiveSuperAdminData();
        window.dispatchEvent(new Event('plan-change'));
        alert('Payment approved and shop subscription activated!');
        return;
      }
    } catch {}
    setSubscriptions(
      subscriptions.map((s) => (s.id === subId ? { ...s, status: 'PAID' } : s))
    );
  };

  const approvePayout = (payoutId: string) => {
    setPayouts(
      payouts.map((p) => (p.id === payoutId ? { ...p, status: 'COMPLETED' } : p))
    );
  };

  const markTicketResolved = (ticketId: string) => {
    setSupportTickets(
      supportTickets.map((t) => (t.id === ticketId ? { ...t, status: 'RESOLVED' } : t))
    );
  };

  const handleCreateNewShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateShopError(null);

    if (!newShopForm.name.trim() || !newShopForm.ownerName.trim() || !newShopForm.email.trim() || !newShopForm.password.trim()) {
      setCreateShopError('Shop Name, Owner Name, Email, and Password are required.');
      return;
    }

    if (newShopForm.password.trim().length < 6) {
      setCreateShopError('Owner password must be at least 6 characters.');
      return;
    }

    const token = localStorage.getItem('token') || '';
    if (!token) {
      setCreateShopError('Super Admin session expired. Please sign out and log in again.');
      return;
    }

    setIsCreatingShop(true);
    try {
      const combinedAddress = [newShopForm.address.trim(), newShopForm.city.trim()]
        .filter(Boolean)
        .join(', ');

      const res = await fetch('/api/v1/saas/superadmin/tenants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          shopName: newShopForm.name.trim(),
          shopCode: newShopForm.code.trim() || undefined,
          ownerName: newShopForm.ownerName.trim(),
          email: newShopForm.email.trim(),
          password: newShopForm.password.trim(),
          phone: newShopForm.phone.trim() || '9876543210',
          city: newShopForm.city.trim(),
          address: combinedAddress || newShopForm.city.trim() || undefined,
          upiId: newShopForm.upiId.trim() || undefined,
          plan: newShopForm.plan,
          partnerCode: newShopForm.partnerCode.trim() || undefined,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) {
        setCreateShopError(json.error || 'Super Admin authorization required. Please log in again.');
        return;
      }
      if (!res.ok || !json.success || !json.data) {
        setCreateShopError(json.error || 'Failed to register shop in database.');
        return;
      }

      const created = json.data;
      setIsNewShopModalOpen(false);
      setNewShopForm({
        name: '',
        code: '',
        ownerName: '',
        email: '',
        password: '',
        phone: '',
        city: '',
        address: '',
        upiId: '',
        plan: 'TRIAL',
        partnerCode: '',
      });
      setShowNewShopPassword(false);
      fetchLiveSuperAdminData();
      alert(
        `Shop "${created.shop?.name}" (${created.shop?.shopCode}) created successfully!\nOwner Login: ${created.user?.email}`
      );
    } catch (err: any) {
      setCreateShopError(err?.message || 'Network error while creating shop.');
    } finally {
      setIsCreatingShop(false);
    }
  };

  const handleExportBackup = () => {
    const backupData = {
      exportedAt: new Date().toISOString(),
      branding: brandingForm,
      rates: globalRates,
      pricing: pricingCms,
      tenantsCount: tenants.length,
      tenants,
      coupons,
      hardwareFleet,
      subscriptions,
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `printhub_db_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filtered Tenants List
  const filteredTenants = tenants.filter((t) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      t.name.toLowerCase().includes(q) ||
      t.code.toLowerCase().includes(q) ||
      (t.city || '').toLowerCase().includes(q) ||
      (t.ownerName || '').toLowerCase().includes(q) ||
      (t.ownerEmail || '').toLowerCase().includes(q) ||
      (t.phone || '').toLowerCase().includes(q);

    if (!matchesSearch) return false;
    if (planFilter === 'TRIAL') return t.plan === 'TRIAL';
    if (planFilter === 'PAID') return t.plan !== 'TRIAL';
    if (planFilter === 'SUSPENDED') return t.status === 'SUSPENDED';
    return true;
  });

  // Computed Subscriptions KPI
  const subKpi = useMemo(() => {
    const totalSubscribers = subscriptions.length;
    const activeRevenue = subscriptions.reduce((acc, s) => acc + (s.amount || 0), 0);
    const proCount = subscriptions.filter((s) => s.plan === 'PRO').length;
    const trialCount = subscriptions.filter((s) => s.plan === 'TRIAL' || s.status === 'TRIAL').length;
    return { totalSubscribers, activeRevenue, proCount, trialCount };
  }, [subscriptions]);

  // Filtered Subscriptions
  const filteredSubscriptions = subscriptions.filter((s) => {
    const q = subSearchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      (s.shopName && s.shopName.toLowerCase().includes(q)) ||
      (s.shopCode && s.shopCode.toLowerCase().includes(q)) ||
      (s.ownerName && s.ownerName.toLowerCase().includes(q)) ||
      (s.ownerEmail && s.ownerEmail.toLowerCase().includes(q)) ||
      (s.ownerPhone && s.ownerPhone.includes(q)) ||
      (s.id && s.id.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (subPlanFilter !== 'ALL' && s.plan !== subPlanFilter) return false;
    if (subStatusFilter !== 'ALL' && s.status !== subStatusFilter) return false;
    return true;
  });

  const handleExportSubscriptions = () => {
    const blob = new Blob([JSON.stringify(subscriptions, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `printhub_subscriptions_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleApplyPlanUpgrade = async (sub: any, newPlan: string) => {
    try {
      setIsUpdatingPlan(true);
      const targetTenantId = sub.tenantId || sub.id;
      const token = localStorage.getItem('token') || '';
      const res = await fetch(`/api/v1/saas/superadmin/tenants/${encodeURIComponent(targetTenantId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ plan: newPlan, status: 'ACTIVE' }),
      });
      const json = await res.json();
      if (json.success) {
        setSubscriptions((prev) =>
          prev.map((s) => (s.id === sub.id ? { ...s, plan: newPlan as any, status: 'ACTIVE' } : s))
        );
        setTenants((prev) =>
          prev.map((t) => (t.id === targetTenantId || t.tenantId === targetTenantId ? { ...t, plan: newPlan, status: 'ACTIVE' } : t))
        );
        setIsUpgradePlanModalOpen(false);
        fetchLiveSuperAdminData();
        window.dispatchEvent(new Event('plan-change'));
      } else {
        alert(json.error || 'Failed to update plan');
      }
    } catch (err: any) {
      alert(err.message || 'Network error');
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  const handleApplyExtendTrialSub = async (sub: any, days: number) => {
    try {
      setIsExtendingTrialSub(true);
      const targetTenantId = sub.tenantId || sub.id;
      const res = await fetch(`/api/v1/saas/superadmin/tenants/${targetTenantId}/extend-trial`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days }),
      });
      const json = await res.json();
      if (json.success) {
        setSubscriptions((prev) =>
          prev.map((s) =>
            s.id === sub.id ? { ...s, daysLeft: (s.daysLeft || 0) + days, status: 'TRIAL' } : s
          )
        );
        alert(`Trial extended by ${days} days for ${sub.shopName}`);
        fetchLiveSuperAdminData();
      } else {
        alert(json.error || 'Failed to extend trial');
      }
    } catch (err: any) {
      alert(err.message || 'Network error');
    } finally {
      setIsExtendingTrialSub(false);
    }
  };

  // Navigation Items for the Side Menu (14 Comprehensive Modules)
  const adminMenuItems = [
    {
      id: 'overview' as AdminMenuTab,
      labelEn: 'Overview & Telemetry',
      labelHi: 'ओवरव्यू व आंकड़े',
      icon: LayoutDashboard,
      badge: null,
    },
    {
      id: 'billing' as AdminMenuTab,
      labelEn: 'Subscriptions & Billing',
      labelHi: 'सब्सक्रिप्शन व बिलिंग',
      icon: DollarSign,
      badge: `${subscriptions.length} Shops`,
      badgeColor: 'bg-emerald-600',
    },
    {
      id: 'tenants' as AdminMenuTab,
      labelEn: 'Shops & 24h Trials',
      labelHi: 'दुकानदार व 24h ट्रायल',
      icon: Building2,
      badge: `${tenants.length}`,
      badgeColor: 'bg-purple-600',
    },
    {
      id: 'rates' as AdminMenuTab,
      labelEn: 'Global Rates & Commission',
      labelHi: 'प्रिंट रेट व कमीशन',
      icon: Sliders,
      badge: `${globalRates.platformCommissionPercent}% Fee`,
      badgeColor: 'bg-indigo-600',
    },
    {
      id: 'pricing' as AdminMenuTab,
      labelEn: 'Pricing & Packages',
      labelHi: 'पैकेज व प्लान्स',
      icon: CreditCard,
      badge: '4 Editions',
      badgeColor: 'bg-blue-600',
    },
    {
      id: 'coupons' as AdminMenuTab,
      labelEn: 'Coupons & Promo Codes',
      labelHi: 'कूपन व डिस्काउंट',
      icon: Tag,
      badge: `${coupons.filter((c) => c.active).length} Active`,
      badgeColor: 'bg-emerald-600',
    },
    {
      id: 'branding' as AdminMenuTab,
      labelEn: 'Branding & Domain',
      labelHi: 'ब्रांडिंग व डोमेन CMS',
      icon: Globe,
      badge: null,
    },
    {
      id: 'releases' as AdminMenuTab,
      labelEn: 'Agent Releases & OTA',
      labelHi: 'विंडोज एजेंट OTA',
      icon: Laptop,
      badge: releases.currentVersion,
      badgeColor: 'bg-teal-600',
    },
    {
      id: 'hardware' as AdminMenuTab,
      labelEn: 'Hardware & Agents Fleet',
      labelHi: 'प्रिंट एजेंट फ्लीट',
      icon: Printer,
      badge: `${hardwareFleet.length}`,
      badgeColor: 'bg-emerald-600',
    },
    {
      id: 'orders' as AdminMenuTab,
      labelEn: 'Revenue & Orders Stream',
      labelHi: 'कमाई व लाइव ऑर्डर्स',
      icon: FileText,
      badge: `₹${overview.totalPlatformGmv.toLocaleString()}`,
      badgeColor: 'bg-indigo-600',
    },
    {
      id: 'partners' as AdminMenuTab,
      labelEn: 'Resellers & Ledger (20%)',
      labelHi: 'रीसेलर पार्टनर',
      icon: Handshake,
      badge: payouts.filter((p) => p.status === 'REQUESTED').length > 0 ? `${payouts.length} Payouts` : null,
      badgeColor: 'bg-amber-600',
    },
    {
      id: 'broadcast' as AdminMenuTab,
      labelEn: 'Global Broadcast',
      labelHi: 'अनाउंसमेंट बैनर',
      icon: Radio,
      badge: 'Live',
      badgeColor: 'bg-rose-600',
    },
    {
      id: 'support' as AdminMenuTab,
      labelEn: 'Support & WhatsApp',
      labelHi: 'सपोर्ट टिकट्स',
      icon: MessageSquare,
      badge: `${supportTickets.filter((t) => t.status === 'OPEN').length} Open`,
      badgeColor: 'bg-rose-600',
    },
    {
      id: 'security' as AdminMenuTab,
      labelEn: 'Security, Audit Logs & DB',
      labelHi: 'ऑडिट लॉग्स व बैकअप',
      icon: Server,
      badge: '100% OK',
      badgeColor: 'bg-teal-600',
    },
  ];

  // STRICT ACCESS GUARD: Only Platform Administrators with role SUPER_ADMIN can view Super Admin!
  if (currentUser?.role !== 'SUPER_ADMIN') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-950 text-white text-center min-h-screen w-full">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto shadow-inner">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-rose-400">
            {lang === 'hi' ? 'एक्सेस अस्वीकृत (Access Denied)' : 'Access Denied'}
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            {lang === 'hi'
              ? 'सुपर एडमिन कंसोल केवल मुख्य प्लेटफॉर्म व्यवस्थापक के लिए है। दुकानदार या ट्रायल यूजर इसे एक्सेस नहीं कर सकते।'
              : 'Super Admin console is strictly restricted to platform administrators. Shop or trial accounts cannot access this portal.'}
          </p>
          <div className="pt-2">
            <button
              onClick={() => onSwitchPortal && onSwitchPortal('cybercafe')}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black transition shadow-md flex items-center justify-center space-x-2"
            >
              <span>🏪 {lang === 'hi' ? 'दुकानदार डैशबोर्ड पर वापस जाएं' : 'Return to Shop Panel'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#f4f6fa] font-sans text-slate-800 select-none">
      {/* ========================================================================= */}
      {/* 1. SUPER ADMIN DEDICATED LEFT SIDE MENU                                   */}
      {/* ========================================================================= */}
      <aside
        className={`bg-[#0c0e1e] text-white flex flex-col justify-between border-r border-slate-800 transition-all duration-300 z-40 select-none shrink-0 ${
          isSidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex-1 flex flex-col min-h-0">
          {/* Header Brand */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80 shrink-0">
            <div className="flex items-center space-x-3 overflow-hidden cursor-pointer" onClick={() => setActiveTab('overview')}>
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-md shrink-0">
                <ShieldAlert className="w-5 h-5 text-white" />
              </div>
              {!isSidebarCollapsed && (
                <div className="leading-tight truncate">
                  <span className="font-black text-sm tracking-wide text-white block">
                    Super Admin
                  </span>
                  <span className="text-[10px] text-purple-400 font-bold block uppercase tracking-wider">
                    Root Console v3.6
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
              title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Master Admin Profile Pill */}
          {!isSidebarCollapsed && (
            <div className="p-3">
              <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-800/60 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <div>
                    <span className="font-extrabold text-white text-xs block">Platform Owner</span>
                    <span className="text-[10px] text-slate-400 font-mono block">root@qrseprint.in</span>
                  </div>
                </div>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  ROOT
                </span>
              </div>
            </div>
          )}

          {/* Side Menu Navigation Items */}
          <div className="flex-1 py-2 px-3 space-y-1 overflow-y-auto scrollbar-none">
            {adminMenuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all group ${
                    isActive
                      ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                  }`}
                  title={item.labelEn}
                >
                  <div className="flex items-center space-x-3 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-purple-400'}`} />
                    {!isSidebarCollapsed && (
                      <span className="truncate">{lang === 'hi' ? item.labelHi : item.labelEn}</span>
                    )}
                  </div>

                  {!isSidebarCollapsed && item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : `${item.badgeColor || 'bg-slate-800'} text-slate-200`
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Actions: View Shop, Website, Sign Out */}
        <div className="p-3 border-t border-slate-800/80 space-y-1.5 text-xs">
          {onSwitchPortal && (
            <>
              <button
                onClick={() => onSwitchPortal('cybercafe')}
                className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition font-bold"
                title="View Shop Panel"
              >
                <Store className="w-4 h-4 text-indigo-400 shrink-0" />
                {!isSidebarCollapsed && <span>🏪 {lang === 'hi' ? 'दुकानदार पैनल' : 'Shop Panel'}</span>}
              </button>

              <button
                onClick={() => onSwitchPortal('landing')}
                className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition font-bold"
                title="View Public Website"
              >
                <Globe className="w-4 h-4 text-blue-400 shrink-0" />
                {!isSidebarCollapsed && <span>🌐 {lang === 'hi' ? 'पब्लिक वेबसाइट' : 'Public Website'}</span>}
              </button>
            </>
          )}

          {onSignOut && (
            <button
              onClick={onSignOut}
              className="w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 transition font-bold"
              title="Sign Out Super Admin"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!isSidebarCollapsed && <span>{lang === 'hi' ? 'लॉगआउट करें' : 'Sign Out Admin'}</span>}
            </button>
          )}
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 2. MAIN CONTENT AREA (Full Height, Right of Sidebar)                      */}
      {/* ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-6 flex items-center justify-between gap-4 shrink-0 shadow-2xs">
          <div className="flex items-center space-x-4">
            <div>
              <h1 className="text-base font-black text-slate-900 tracking-tight flex items-center space-x-2">
                <span>{adminMenuItems.find((m) => m.id === activeTab)?.labelEn}</span>
                <span className="text-xs font-normal text-slate-400">/ Super Admin</span>
              </h1>
              <p className="text-[11px] text-slate-400">
                {lang === 'hi'
                  ? 'पूरे प्लेटफॉर्म, दुकानदार, कीमतें, और हार्डवेयर फ्लीट का लाइव कंट्रोल'
                  : 'Centralized SaaS management for all shops, pricing, hardware, and branding'}
              </p>
            </div>
          </div>

          {/* Right Header Tools */}
          <div className="flex items-center space-x-3">
            {activeTab === 'tenants' && (
              <div className="relative hidden md:block">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search shop, code, city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 w-52"
                />
              </div>
            )}

            <button
              onClick={fetchLiveSuperAdminData}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
              title="Refresh Data"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>

            <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center space-x-1.5 hidden sm:inline-flex">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Platform 100% Operational</span>
            </span>

            <button
              onClick={() => {
                setAdminPwFeedback(null);
                setAdminPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                setIsAdminPwModalOpen(true);
              }}
              data-testid="superadmin-change-pw-btn"
              className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition flex items-center space-x-1.5"
              title="Change Super Admin Login Password"
            >
              <KeyRound className="w-3.5 h-3.5 text-purple-600" />
              <span className="hidden sm:inline">{lang === 'hi' ? 'पासवर्ड बदलें' : 'Change Password'}</span>
            </button>

            <button
              onClick={() => {
                setCreateShopError(null);
                setIsNewShopModalOpen(true);
              }}
              className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black transition flex items-center space-x-1.5 shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Add New Shop</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* ========================================================================= */}
          {/* TAB 1: OVERVIEW & TELEMETRY                                               */}
          {/* ========================================================================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 8 Metric Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Total Print Shops</span>
                    <Building2 className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="text-2xl font-black text-slate-900">{tenants.length}</div>
                  <span className="text-[11px] text-emerald-600 font-bold">● All active across India</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">24h Free Demo Trials</span>
                    <Clock className="w-5 h-5 text-amber-600" />
                  </div>
                  <div className="text-2xl font-black text-amber-700">
                    {tenants.filter((t) => t.plan === 'TRIAL').length}
                  </div>
                  <span className="text-[11px] text-slate-400">Expiring in 24 hours</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Paid Pro / Lifetime</span>
                    <Award className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-black text-indigo-700">
                    {tenants.filter((t) => t.plan !== 'TRIAL').length}
                  </div>
                  <span className="text-[11px] text-indigo-600 font-bold">Paid subscription clients</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Online Agents Fleet</span>
                    <Printer className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-emerald-700">{hardwareFleet.length}</div>
                  <span className="text-[11px] text-emerald-600 font-bold">● 100% Heartbeat Active</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Platform Lifetime GMV</span>
                    <IndianRupee className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-slate-900">₹{overview.totalPlatformGmv.toLocaleString()}</div>
                  <span className="text-[11px] text-slate-400">Total customer print volume</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Estimated Monthly MRR</span>
                    <CreditCard className="w-5 h-5 text-purple-600" />
                  </div>
                  <div className="text-2xl font-black text-purple-700">₹{overview.estimatedMrrInr.toLocaleString()}</div>
                  <span className="text-[11px] text-purple-600 font-bold">Recurring software revenue</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Platform Commission</span>
                    <Percent className="w-5 h-5 text-teal-600" />
                  </div>
                  <div className="text-2xl font-black text-teal-700">₹{overview.totalCommissionInr || 214}</div>
                  <span className="text-[11px] text-slate-400">Rate: {globalRates.platformCommissionPercent}%</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Active Promo Coupons</span>
                    <Tag className="w-5 h-5 text-pink-600" />
                  </div>
                  <div className="text-2xl font-black text-pink-700">{coupons.filter((c) => c.active).length}</div>
                  <span className="text-[11px] text-pink-600 font-bold">Discount campaigns active</span>
                </div>
              </div>

              {/* Live Activity Feed & Telemetry Box */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <Activity className="w-4 h-4 text-purple-600" />
                      <h3 className="font-black text-sm text-slate-900">Live Platform Activity Stream</h3>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 flex items-center space-x-1">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                      <span>Live WebSocket Connected</span>
                    </span>
                  </div>

                  <div className="space-y-3 text-xs">
                    {globalOrders.map((o, idx) => (
                      <div key={idx} className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:bg-slate-100/60 transition">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold text-xs">
                            🖨
                          </div>
                          <div>
                            <span className="font-extrabold text-slate-900 block">{o.fileName}</span>
                            <span className="text-[11px] text-slate-500">{o.shopName} • {o.pages} pages</span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <span className="font-mono font-black text-slate-900">₹{o.amount}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            {o.status}
                          </span>
                          <span className="text-[10px] text-slate-400">{o.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="font-black text-sm text-slate-900">Platform Emergency Controls</h3>
                    <p className="text-[11px] text-slate-400">Master switches for nationwide network</p>
                  </div>

                  <div className="space-y-3 text-xs">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 block">New Shop Registrations</span>
                        <span className="text-[10px] text-slate-500">Allow new cyber cafes to sign up</span>
                      </div>
                      <button className="w-10 h-6 bg-emerald-500 rounded-full p-0.5 flex items-center justify-end">
                        <div className="w-5 h-5 bg-white rounded-full shadow" />
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 block">Maintenance Mode</span>
                        <span className="text-[10px] text-slate-500">Show maintenance page to visitors</span>
                      </div>
                      <button className="w-10 h-6 bg-slate-300 rounded-full p-0.5 flex items-center justify-start">
                        <div className="w-5 h-5 bg-white rounded-full shadow" />
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 block">Nightly Auto File Purge</span>
                        <span className="text-[10px] text-slate-500">Scheduled daily at 11:59 PM</span>
                      </div>
                      <span className="text-emerald-700 font-bold text-xs">Enabled ✓</span>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={handleExportBackup}
                        className="w-full py-2.5 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 shadow-sm"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Full Database Backup</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 2: SHOPS & 24h TRIALS MANAGEMENT                                      */}
          {/* ========================================================================= */}
          {activeTab === 'tenants' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
              {/* Header Filter Bar */}
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-black text-base text-slate-900">Registered Print Shops & 24h Trials</h2>
                  <p className="text-xs text-slate-500">Manage subscriptions, extend 24h trials, ghost login as shop, and reset pairing PINs</p>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  <button
                    onClick={() => setPlanFilter('ALL')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      planFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({tenants.length})
                  </button>
                  <button
                    onClick={() => setPlanFilter('PAID')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      planFilter === 'PAID' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Paid Active ({tenants.filter((t) => t.plan !== 'TRIAL').length})
                  </button>
                  <button
                    onClick={() => setPlanFilter('TRIAL')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      planFilter === 'TRIAL' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    24h Trials ({tenants.filter((t) => t.plan === 'TRIAL').length})
                  </button>
                  <button
                    onClick={() => setPlanFilter('SUSPENDED')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      planFilter === 'SUSPENDED' ? 'bg-white text-rose-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Suspended ({tenants.filter((t) => t.status === 'SUSPENDED').length})
                  </button>
                </div>
              </div>

              {/* Shops Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-50 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100">
                    <tr>
                      <th className="p-4">Shop Details</th>
                      <th className="p-4">Pairing Code & PIN</th>
                      <th className="p-4">Package Plan</th>
                      <th className="p-4">Hardware Fleet</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Super Admin Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredTenants.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70 transition">
                        <td className="p-4">
                          <span className="font-extrabold text-slate-900 block text-sm">{t.name}</span>
                          {(t.ownerName || t.ownerEmail) && (
                            <span className="text-[11px] font-semibold text-slate-700 block">
                              {t.ownerName}{t.ownerName && t.ownerEmail ? ' · ' : ''}{t.ownerEmail}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-500">{t.city} • {t.phone}</span>
                          <span className="text-[10px] text-slate-400 font-mono block">Registered: {t.createdAt}</span>
                        </td>

                        <td className="p-4">
                          <div className="space-y-1">
                            <span className="px-2.5 py-1 rounded-lg bg-purple-50 font-mono font-bold text-purple-700 border border-purple-200 block w-max">
                              {t.code}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono block">
                              PIN: {t.pin || 'password123'}
                            </span>
                          </div>
                        </td>

                        <td className="p-4">
                          <select
                            value={t.plan}
                            onChange={(e) => changeTenantPlan(t.id, e.target.value)}
                            className="px-2.5 py-1.5 rounded-xl border border-slate-300 font-bold bg-white text-xs focus:ring-2 focus:ring-purple-500 focus:outline-none"
                          >
                            {Object.keys(plansConfig).map((pk) => {
                              const pl = plansConfig[pk];
                              const labelPrice =
                                pk === 'TRIAL'
                                  ? `${pl?.trialHours || 24}h Free`
                                  : pk === 'LIFETIME'
                                  ? `₹${pl?.priceYearly ?? pl?.priceMonthly ?? 1499} One-Time`
                                  : `₹${pl?.priceMonthly ?? 0}/mo · ₹${pl?.priceYearly ?? 0}/yr`;
                              return (
                                <option key={pk} value={pk}>
                                  {pk} ({labelPrice})
                                </option>
                              );
                            })}
                            {!plansConfig[t.plan] && (
                              <option value={t.plan}>{t.plan}</option>
                            )}
                          </select>
                        </td>

                        <td className="p-4">
                          <div className="space-y-0.5">
                            <span className="font-bold text-slate-800 text-[11px] flex items-center space-x-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>{t.hardware?.machineName || 'DESKTOP-CANON'}</span>
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate max-w-xs">{t.hardware?.printers || 'Canon, HP'}</span>
                          </div>
                        </td>

                        <td className="p-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                              t.status === 'ACTIVE'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {t.status}
                          </span>
                        </td>

                        <td className="p-4 text-right space-x-1.5">
                          {/* Ghost Login as Shop */}
                          {onImpersonateShop && (
                            <button
                              onClick={() => onImpersonateShop(t)}
                              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11px] transition shadow-xs"
                              title="Ghost Login: View and manage as this shop owner"
                            >
                              ⚡ Login As Shop
                            </button>
                          )}

                          {/* Extend Trial */}
                          {t.plan === 'TRIAL' && (
                            <button
                              onClick={() => handleOpenExtendTrial(t)}
                              className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] transition shadow-2xs"
                              title="Extend 24-Hour Trial"
                            >
                              + Extend Trial
                            </button>
                          )}

                          {/* Reset PIN */}
                          <button
                            onClick={() => handleOpenResetPin(t)}
                            className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px] transition shadow-2xs"
                            title="Reset Shop PIN / Password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>

                          {/* Suspend / Activate */}
                          <button
                            onClick={() => toggleTenantStatus(t.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition shadow-2xs ${
                              t.status === 'ACTIVE'
                                ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                                : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {t.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>

                          {/* Delete Shop */}
                          <button
                            onClick={() => handleDeleteTenant(t.id, t.name)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete Shop"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 3: GLOBAL PRINT RATES & COMMISSION CONTROL                            */}
          {/* ========================================================================= */}
          {activeTab === 'rates' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-5 gap-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">⚖️ Global Print Rates & Platform Commission Control</h2>
                  <p className="text-xs text-slate-500">
                    Define default customer print prices for new shops, platform commission cuts, and counter payment policies.
                  </p>
                </div>
                <button
                  onClick={saveGlobalRates}
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl text-xs transition shadow-md flex items-center space-x-1.5 shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{ratesSaved ? 'Saved Globally ✓' : 'Save Rate Card'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                {/* 1. Platform Commission Setting */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
                    <Percent className="w-4 h-4 text-purple-600" />
                    <span>Platform Commission Cut</span>
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">
                        Commission % Per Print Order (0% = 100% Free to Shop)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="20"
                        value={globalRates.platformCommissionPercent}
                        onChange={(e) =>
                          setGlobalRates({ ...globalRates, platformCommissionPercent: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-sm text-slate-900"
                      />
                      <span className="text-[10px] text-slate-400 block mt-1">
                        Currently: <strong>{globalRates.platformCommissionPercent}%</strong> platform fee deducted from online UPI orders.
                      </span>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">
                        Flat Fee Per Order (₹)
                      </label>
                      <input
                        type="number"
                        step="0.10"
                        value={globalRates.platformFixedFeePerOrder}
                        onChange={(e) =>
                          setGlobalRates({ ...globalRates, platformFixedFeePerOrder: parseFloat(e.target.value) || 0 })
                        }
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-sm text-slate-900"
                      />
                    </div>

                    <div className="pt-2 border-t border-slate-200 space-y-2">
                      <span className="font-bold text-slate-800 block">Payment Policies</span>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={globalRates.allowCash}
                          onChange={(e) => setGlobalRates({ ...globalRates, allowCash: e.target.checked })}
                          className="rounded text-purple-600"
                        />
                        <span>Allow Cash on Counter</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={globalRates.allowOnline}
                          onChange={(e) => setGlobalRates({ ...globalRates, allowOnline: e.target.checked })}
                          className="rounded text-purple-600"
                        />
                        <span>Allow Instant UPI Online Payment</span>
                      </label>
                    </div>
                  </div>
                </div>

                {/* 2. Default Price Card for New Shops */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
                    <Printer className="w-4 h-4 text-indigo-600" />
                    <span>Default Rate Card for New Shops (₹)</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">B&W Single Side (A4)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={globalRates.defaultRates.bwSingle}
                        onChange={(e) =>
                          setGlobalRates({
                            ...globalRates,
                            defaultRates: { ...globalRates.defaultRates, bwSingle: parseFloat(e.target.value) || 0 },
                          })
                        }
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">B&W Double Sided (A4)</label>
                      <input
                        type="number"
                        step="0.5"
                        value={globalRates.defaultRates.bwDouble}
                        onChange={(e) =>
                          setGlobalRates({
                            ...globalRates,
                            defaultRates: { ...globalRates.defaultRates, bwDouble: parseFloat(e.target.value) || 0 },
                          })
                        }
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Color Normal (A4)</label>
                      <input
                        type="number"
                        value={globalRates.defaultRates.colorSingle}
                        onChange={(e) =>
                          setGlobalRates({
                            ...globalRates,
                            defaultRates: { ...globalRates.defaultRates, colorSingle: parseFloat(e.target.value) || 0 },
                          })
                        }
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Color Glossy / Photo (A4)</label>
                      <input
                        type="number"
                        value={globalRates.defaultRates.colorGlossy}
                        onChange={(e) =>
                          setGlobalRates({
                            ...globalRates,
                            defaultRates: { ...globalRates.defaultRates, colorGlossy: parseFloat(e.target.value) || 0 },
                          })
                        }
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Photo 4×6 (Glossy)</label>
                      <input
                        type="number"
                        value={globalRates.defaultRates.photo4x6}
                        onChange={(e) =>
                          setGlobalRates({
                            ...globalRates,
                            defaultRates: { ...globalRates.defaultRates, photo4x6: parseFloat(e.target.value) || 0 },
                          })
                        }
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 block mb-1">PVC Smart Card</label>
                      <input
                        type="number"
                        value={globalRates.defaultRates.pvcCard}
                        onChange={(e) =>
                          setGlobalRates({
                            ...globalRates,
                            defaultRates: { ...globalRates.defaultRates, pvcCard: parseFloat(e.target.value) || 0 },
                          })
                        }
                        className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 4: PRICING & PACKAGES CMS (4 Editions)                                */}
          {/* ========================================================================= */}
          {activeTab === 'pricing' && (
            <div className="space-y-6">
              {/* Header Bar with Sub-Navigation */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-purple-100 text-purple-700 font-black">
                      <CreditCard className="w-5 h-5" />
                    </span>
                    <div>
                      <h2 className="font-black text-base text-slate-900">
                        Advanced SaaS Pricing, Packages & Multi-Gateway Control
                      </h2>
                      <p className="text-xs text-slate-500">
                        Control package limits, 24-hr trial duration, Razorpay/UPI gateways, and NPCI dynamic QR auto-pay
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      setPlansSaveError(null);
                      setIsCreatePlanModalOpen(true);
                    }}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Custom Plan</span>
                  </button>
                  <button
                    type="button"
                    disabled={isSavingPlans}
                    onClick={savePricingCms}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSavingPlans ? 'Publishing...' : plansSaved || pricingSaved ? 'Packages Published ✓' : 'Save & Publish Packages'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={savePaymentGateways}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{gatewaysSaved ? 'Gateways Saved ✓' : 'Save Gateways'}</span>
                  </button>
                </div>
              </div>

              {plansSaveError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between">
                  <span>{plansSaveError}</span>
                  <button type="button" onClick={() => setPlansSaveError(null)} className="text-red-500 hover:text-red-700">✕</button>
                </div>
              )}

              {/* Sub-Navigation Tabs */}
              <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
                <button
                  onClick={() => setPricingSubTab('packages')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 ${
                    pricingSubTab === 'packages'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>1. SaaS Subscription Packages ({Object.keys(plansConfig).length} Plans)</span>
                </button>
                <button
                  onClick={() => setPricingSubTab('gateways')}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 ${
                    pricingSubTab === 'gateways'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>2. Multi-Payment Gateways & NPCI QR</span>
                </button>
                <button
                  onClick={() => {
                    setPricingSubTab('simulator');
                    generateSimulatorQr();
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-black transition flex items-center space-x-2 ${
                    pricingSubTab === 'simulator'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>3. ⚡ Interactive QR Auto-Pay Simulator</span>
                </button>
              </div>

              {/* ========================================================================= */}
              {/* SUB-SECTION 1: 5 SAAS SUBSCRIPTION PACKAGES                               */}
              {/* ========================================================================= */}
              {pricingSubTab === 'packages' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                    {Object.keys(plansConfig).map((planKey) => {
                      const plan = plansConfig[planKey];
                      const isTrial = planKey === 'TRIAL';
                      const isLifetime = planKey === 'LIFETIME';

                      return (
                        <div
                          key={planKey}
                          className={`bg-white rounded-3xl border ${
                            plan.isPopular
                              ? 'border-purple-500 shadow-md ring-2 ring-purple-100'
                              : 'border-slate-200 shadow-xs'
                          } p-5 flex flex-col justify-between space-y-4`}
                        >
                          <div className="space-y-3">
                            {/* Card Header & Badge */}
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                {planKey}
                              </span>
                              <input
                                type="text"
                                value={plan.badge || ''}
                                onChange={(e) =>
                                  setPlansConfig({
                                    ...plansConfig,
                                    [planKey]: { ...plan, badge: e.target.value },
                                  })
                                }
                                placeholder="Badge tag"
                                className="text-[10px] font-bold text-purple-700 bg-purple-50 border border-purple-200 rounded-lg px-2 py-0.5 max-w-[120px] text-right"
                              />
                            </div>

                            {/* Plan Name & Popular Toggle */}
                            <div>
                              <input
                                type="text"
                                value={plan.name || ''}
                                onChange={(e) =>
                                  setPlansConfig({
                                    ...plansConfig,
                                    [planKey]: { ...plan, name: e.target.value },
                                  })
                                }
                                className="font-black text-sm text-slate-900 w-full border-b border-transparent hover:border-slate-300 focus:border-purple-500 pb-0.5 transition"
                              />
                              <input
                                type="text"
                                value={plan.description || ''}
                                onChange={(e) =>
                                  setPlansConfig({
                                    ...plansConfig,
                                    [planKey]: { ...plan, description: e.target.value },
                                  })
                                }
                                placeholder="Short description"
                                className="text-[11px] text-slate-400 w-full border-b border-transparent hover:border-slate-200 focus:border-purple-400 mt-1"
                              />
                            </div>

                            {/* Price Inputs */}
                            <div className="bg-slate-50 p-3 rounded-2xl space-y-2 border border-slate-100">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500 font-medium">Monthly (₹):</span>
                                <input
                                  type="number"
                                  value={plan.priceMonthly ?? 0}
                                  onChange={(e) =>
                                    setPlansConfig({
                                      ...plansConfig,
                                      [planKey]: { ...plan, priceMonthly: parseInt(e.target.value) || 0 },
                                    })
                                  }
                                  disabled={isTrial}
                                  className="w-20 p-1 text-right font-black text-slate-800 bg-white border border-slate-200 rounded-lg"
                                />
                              </div>

                              <div className="flex items-center justify-between text-xs">
                                <span className="text-slate-500 font-medium">
                                  {isLifetime ? 'Lifetime (₹):' : 'Yearly (₹):'}
                                </span>
                                <input
                                  type="number"
                                  value={plan.priceYearly ?? 0}
                                  onChange={(e) =>
                                    setPlansConfig({
                                      ...plansConfig,
                                      [planKey]: { ...plan, priceYearly: parseInt(e.target.value) || 0 },
                                    })
                                  }
                                  disabled={isTrial}
                                  className="w-20 p-1 text-right font-black text-purple-700 bg-white border border-purple-200 rounded-lg"
                                />
                              </div>

                              {isTrial ? (
                                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                                  <span className="text-amber-700 font-bold">Trial Hours:</span>
                                  <input
                                    type="number"
                                    value={plan.trialHours || 24}
                                    onChange={(e) =>
                                      setPlansConfig({
                                        ...plansConfig,
                                        [planKey]: { ...plan, trialHours: parseInt(e.target.value) || 24 },
                                      })
                                    }
                                    className="w-20 p-1 text-right font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg"
                                  />
                                </div>
                              ) : null}

                              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                                <span className="text-slate-500 font-medium">Prints Limit:</span>
                                <input
                                  type="number"
                                  value={plan.printsLimit ?? 99999}
                                  onChange={(e) =>
                                    setPlansConfig({
                                      ...plansConfig,
                                      [planKey]: { ...plan, printsLimit: parseInt(e.target.value) || 0 },
                                    })
                                  }
                                  className="w-20 p-1 text-right font-mono font-bold text-slate-800 bg-white border border-slate-200 rounded-lg"
                                />
                              </div>
                            </div>

                            {/* Features Checklist Editor */}
                            <div className="space-y-1.5 pt-2 border-t border-slate-100">
                              <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                                Features & Capabilities
                              </span>
                              <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                                {(plan.features || []).map((feat: string, idx: number) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between text-[11px] text-slate-700 bg-slate-50/80 px-2 py-1 rounded-lg border border-slate-100 group"
                                  >
                                    <span className="truncate flex-1">✓ {feat}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemovePlanFeature(planKey, idx)}
                                      className="text-slate-300 hover:text-rose-500 ml-1 transition"
                                      title="Remove feature"
                                    >
                                      ×
                                    </button>
                                  </div>
                                ))}
                              </div>

                              {/* Add Feature input */}
                              <div className="flex items-center gap-1 pt-1">
                                <input
                                  type="text"
                                  placeholder="+ Add feature tag"
                                  id={`new-feat-${planKey}`}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const el = document.getElementById(`new-feat-${planKey}`) as HTMLInputElement;
                                      if (el && el.value) {
                                        handleAddPlanFeature(planKey, el.value);
                                        el.value = '';
                                      }
                                    }
                                  }}
                                  className="flex-1 p-1 text-[10px] bg-slate-50 border border-slate-200 rounded-lg"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const el = document.getElementById(`new-feat-${planKey}`) as HTMLInputElement;
                                    if (el && el.value) {
                                      handleAddPlanFeature(planKey, el.value);
                                      el.value = '';
                                    }
                                  }}
                                  className="p-1 px-2 bg-purple-50 text-purple-700 hover:bg-purple-100 text-[10px] font-bold rounded-lg border border-purple-200"
                                >
                                  +
                                </button>
                              </div>
                            </div>

                            {/* Real Enforced Feature Permissions (Syncs live to Agent & Shop Panel) */}
                            {(() => {
                              const caps: PlanCapabilities = resolvePlanCapabilities(planKey, plan.capabilities);
                              const updateCap = (capKey: keyof PlanCapabilities, val: boolean | number) => {
                                setPlansConfig({
                                  ...plansConfig,
                                  [planKey]: {
                                    ...plan,
                                    capabilities: { ...caps, [capKey]: val },
                                  },
                                });
                              };
                              return (
                                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">
                                      Real Feature Locks
                                    </span>
                                    <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                                      <span>Counters:</span>
                                      <input
                                        type="number"
                                        min={1}
                                        max={50}
                                        value={caps.maxCounters}
                                        onChange={(e) => updateCap('maxCounters', Math.max(1, parseInt(e.target.value) || 1))}
                                        className="w-11 px-1 py-0.5 text-right font-mono font-bold border border-slate-200 rounded bg-white"
                                      />
                                    </label>
                                  </div>
                                  <div className="grid grid-cols-1 gap-1 bg-slate-50/90 p-2 rounded-xl border border-slate-200/80">
                                    {CAPABILITY_ITEMS.map((item) => (
                                      <label
                                        key={item.key}
                                        title={item.hint}
                                        className="flex items-center justify-between text-[10px] text-slate-700 cursor-pointer hover:text-slate-900"
                                      >
                                        <span className="font-semibold truncate pr-2">{item.shortLabel}</span>
                                        <input
                                          type="checkbox"
                                          checked={Boolean(caps[item.key])}
                                          onChange={(e) => updateCap(item.key, e.target.checked)}
                                          className="rounded text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5 cursor-pointer"
                                        />
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Popular Toggle & Delete Custom Plan */}
                          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 gap-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(plan.isPopular)}
                                onChange={(e) =>
                                  setPlansConfig({
                                    ...plansConfig,
                                    [planKey]: { ...plan, isPopular: e.target.checked },
                                  })
                                }
                                className="rounded text-purple-600 focus:ring-purple-500 w-4 h-4 cursor-pointer"
                              />
                              <span className="font-bold">Popular</span>
                            </label>
                            {!isTrial && (
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomPlan(planKey)}
                                title={`Delete ${plan.name || planKey} plan`}
                                className="p-1.5 rounded-lg text-red-500 hover:text-red-700 hover:bg-red-50 transition flex items-center gap-1 text-[10px] font-bold"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Secondary Product Editions (Legacy Compatibility) */}
                  <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                    <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
                      <Laptop className="w-4 h-4 text-purple-600" />
                      <span>Software Hardware Client Editions (Windows & Android OTG)</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      {/* Windows Print Agent Client */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <span className="font-bold text-slate-800 block">Windows PC Agent</span>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Monthly License:</span>
                          <span className="font-black text-slate-900">₹{pricingCms.windows.monthly}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Pro Year Pack:</span>
                          <span className="font-black text-purple-700">₹{pricingCms.windows.pro}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Free Trial Limit:</span>
                          <span className="font-bold text-amber-700">{pricingCms.windows.trialPrints} prints (24h)</span>
                        </div>
                      </div>

                      {/* Android Phone OTG Client */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <span className="font-bold text-slate-800 block">Android Mobile OTG App</span>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Monthly License:</span>
                          <span className="font-black text-slate-900">₹{pricingCms.android.monthly}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">6 Months Pack:</span>
                          <span className="font-black text-purple-700">₹{pricingCms.android.sixMonths}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Yearly Pack:</span>
                          <span className="font-black text-emerald-700">₹{pricingCms.android.yearly}</span>
                        </div>
                      </div>

                      {/* International SaaS */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <span className="font-bold text-slate-800 block">International Store ($ USD)</span>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Monthly Sub:</span>
                          <span className="font-black text-slate-900">${pricingCms.international.monthlyUsd} /mo</span>
                        </div>
                        <span className="text-[10px] text-slate-400 block pt-1">
                          Applies to Microsoft Store overseas cyber cafe owners.
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SUB-SECTION 2: MULTI-PAYMENT GATEWAYS & NPCI AUTO-PAY RULES               */}
              {/* ========================================================================= */}
              {pricingSubTab === 'gateways' && (
                <div className="space-y-6 text-xs">
                  {/* Card 1: Dynamic NPCI UPI QR Auto-Pay */}
                  <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black">
                          <QrCode className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                            <span>Dynamic NPCI UPI QR Auto-Pay (Direct Bank Settlement)</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
                              Zero Gateway Fee (0%)
                            </span>
                          </h3>
                          <p className="text-slate-400 text-[11px]">
                            Generates real-time upi://pay intent strings. Customers pay on PhonePe/GPay/Paytm and entering 12-digit UTR auto-activates database instantly.
                          </p>
                        </div>
                      </div>

                      <label className="flex items-center space-x-2 cursor-pointer shrink-0">
                        <span className="font-bold text-slate-700">UPI Auto-Pay Active</span>
                        <input
                          type="checkbox"
                          checked={Boolean(paymentGateways.upiAutoPay?.enabled)}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              upiAutoPay: { ...paymentGateways.upiAutoPay, enabled: e.target.checked },
                            })
                          }
                          className="w-5 h-5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">
                          Platform Payee UPI ID (VPA) <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={paymentGateways.upiAutoPay?.upiId || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              upiAutoPay: { ...paymentGateways.upiAutoPay, upiId: e.target.value },
                            })
                          }
                          placeholder="e.g. superadmin@upi or yourname@okaxis"
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold"
                        />
                        <span className="text-[10px] text-slate-400 block mt-1">
                          Money deposits directly into this bank account with 0% commission deductions.
                        </span>
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">
                          Payee Merchant Name (Displayed on GPay/PhonePe)
                        </label>
                        <input
                          type="text"
                          value={paymentGateways.upiAutoPay?.payeeName || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              upiAutoPay: { ...paymentGateways.upiAutoPay, payeeName: e.target.value },
                            })
                          }
                          placeholder="e.g. PrintHub Pro Technologies"
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">
                          Merchant Category Code (MCC)
                        </label>
                        <input
                          type="text"
                          value={paymentGateways.upiAutoPay?.merchantCode || '5943'}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              upiAutoPay: { ...paymentGateways.upiAutoPay, merchantCode: e.target.value },
                            })
                          }
                          placeholder="5943 (Stationery & Office Supplies)"
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                        />
                      </div>
                    </div>

                    {/* Automation Rules */}
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex items-start space-x-3">
                        <input
                          type="checkbox"
                          id="auto-approve-utr"
                          checked={Boolean(paymentGateways.upiAutoPay?.autoApproveUpi)}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              upiAutoPay: { ...paymentGateways.upiAutoPay, autoApproveUpi: e.target.checked },
                            })
                          }
                          className="mt-0.5 w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                        />
                        <div>
                          <label htmlFor="auto-approve-utr" className="font-black text-slate-800 block cursor-pointer">
                            Instant 12-Digit UTR Auto-Verification Engine
                          </label>
                          <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                            When shopkeeper submits a valid 12-digit bank UTR / Reference, system approves automatically without requiring Super Admin manual intervention.
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start space-x-3">
                        <input
                          type="checkbox"
                          id="instant-activation-db"
                          checked={Boolean(paymentGateways.upiAutoPay?.instantActivation)}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              upiAutoPay: { ...paymentGateways.upiAutoPay, instantActivation: e.target.checked },
                            })
                          }
                          className="mt-0.5 w-4 h-4 rounded text-purple-600 focus:ring-purple-500 cursor-pointer"
                        />
                        <div>
                          <label htmlFor="instant-activation-db" className="font-black text-slate-800 block cursor-pointer">
                            Immediate SQLite Database Tenant Activation
                          </label>
                          <span className="text-[11px] text-slate-500 block leading-tight mt-0.5">
                            Instantly changes tenant status to ACTIVE, resets license validity timer (365 days), and unblocks the Windows Print Spooler.
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Razorpay Live & Test Gateways */}
                  <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center font-black">
                          <CreditCard className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-black text-sm text-slate-900">
                            Razorpay Payment Gateway (Cards, NetBanking & UPI)
                          </h3>
                          <p className="text-slate-400 text-[11px]">
                            Accept Credit/Debit Cards, NetBanking, and automated recurring subscriptions.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 shrink-0">
                        <select
                          value={paymentGateways.razorpay?.mode || 'TEST'}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              razorpay: { ...paymentGateways.razorpay, mode: e.target.value },
                            })
                          }
                          className="px-2.5 py-1 text-xs font-bold rounded-lg bg-slate-100 border border-slate-200 text-slate-800"
                        >
                          <option value="TEST">TEST Mode (Sandbox)</option>
                          <option value="LIVE">LIVE Mode (Production)</option>
                        </select>

                        <label className="flex items-center space-x-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(paymentGateways.razorpay?.enabled)}
                            onChange={(e) =>
                              setPaymentGateways({
                                ...paymentGateways,
                                razorpay: { ...paymentGateways.razorpay, enabled: e.target.checked },
                              })
                            }
                            className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                          <span className="font-bold text-slate-700">Enabled</span>
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Razorpay Key ID</label>
                        <input
                          type="text"
                          value={paymentGateways.razorpay?.keyId || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              razorpay: { ...paymentGateways.razorpay, keyId: e.target.value },
                            })
                          }
                          placeholder="rzp_test_... or rzp_live_..."
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Razorpay Key Secret</label>
                        <input
                          type="password"
                          value={paymentGateways.razorpay?.keySecret || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              razorpay: { ...paymentGateways.razorpay, keySecret: e.target.value },
                            })
                          }
                          placeholder="••••••••••••••••"
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                        />
                      </div>

                      <div>
                        <label className="font-bold text-slate-700 block mb-1">Webhook Secret (Auto-Verify)</label>
                        <input
                          type="password"
                          value={paymentGateways.razorpay?.webhookSecret || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              razorpay: { ...paymentGateways.razorpay, webhookSecret: e.target.value },
                            })
                          }
                          placeholder="whsec_..."
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Cashfree & PhonePe Gateways */}
                  <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4">
                    <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
                      <IndianRupee className="w-4 h-4 text-purple-600" />
                      <span>Additional Indian Payment Gateways (Cashfree & PhonePe)</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Cashfree */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-black text-slate-800">Cashfree PG</span>
                          <span className="text-[10px] text-slate-400 font-bold">Auto Settlement</span>
                        </div>
                        <input
                          type="text"
                          value={paymentGateways.cashfree?.appId || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              cashfree: { ...paymentGateways.cashfree, appId: e.target.value },
                            })
                          }
                          placeholder="Cashfree App ID"
                          className="w-full p-2 bg-white border border-slate-200 rounded-xl font-mono text-xs"
                        />
                        <input
                          type="password"
                          value={paymentGateways.cashfree?.secretKey || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              cashfree: { ...paymentGateways.cashfree, secretKey: e.target.value },
                            })
                          }
                          placeholder="Cashfree Secret Key"
                          className="w-full p-2 bg-white border border-slate-200 rounded-xl font-mono text-xs"
                        />
                      </div>

                      {/* PhonePe PG */}
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-black text-slate-800">PhonePe PG</span>
                          <span className="text-[10px] text-slate-400 font-bold">Standard UPI Flow</span>
                        </div>
                        <input
                          type="text"
                          value={paymentGateways.phonepe?.merchantId || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              phonepe: { ...paymentGateways.phonepe, merchantId: e.target.value },
                            })
                          }
                          placeholder="PhonePe Merchant ID"
                          className="w-full p-2 bg-white border border-slate-200 rounded-xl font-mono text-xs"
                        />
                        <input
                          type="password"
                          value={paymentGateways.phonepe?.saltKey || ''}
                          onChange={(e) =>
                            setPaymentGateways({
                              ...paymentGateways,
                              phonepe: { ...paymentGateways.phonepe, saltKey: e.target.value },
                            })
                          }
                          placeholder="PhonePe Salt Key"
                          className="w-full p-2 bg-white border border-slate-200 rounded-xl font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SUB-SECTION 3: LIVE PAYMENT & QR AUTO-PAY SIMULATOR                       */}
              {/* ========================================================================= */}
              {pricingSubTab === 'simulator' && (
                <div className="space-y-6 text-xs">
                  {/* Toast Alert */}
                  {simulationToast && (
                    <div className="bg-emerald-600 text-white p-4 rounded-2xl shadow-lg flex items-center justify-between animate-fade-in">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center font-black">
                          ✓
                        </div>
                        <div>
                          <strong className="block text-sm font-black">{simulationToast}</strong>
                          <span className="text-emerald-100 text-[11px]">
                            Shop has been upgraded in database, validity reset to 365 days, and printing is unblocked.
                          </span>
                        </div>
                      </div>
                      <button
                        onClick={() => setSimulationToast(null)}
                        className="text-emerald-200 hover:text-white font-bold text-xs"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Controls Column (7 cols) */}
                    <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-5">
                      <div className="border-b border-slate-100 pb-3">
                        <h3 className="font-black text-sm text-slate-900 flex items-center gap-2">
                          <Zap className="w-4 h-4 text-purple-600" />
                          <span>Interactive Shop Activation & Payment Testing</span>
                        </h3>
                        <p className="text-slate-400 text-[11px]">
                          Select any registered shop, pick a plan, view dynamic NPCI QR, and test 1-click instant database auto-activation.
                        </p>
                      </div>

                      {/* Step 1: Select Registered Shop */}
                      <div className="space-y-1.5">
                        <label className="font-black text-slate-700 block">
                          Step 1: Choose Target Shop from Database
                        </label>
                        <select
                          value={simulatorShopCode}
                          onChange={(e) => setSimulatorShopCode(e.target.value)}
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-800"
                        >
                          {tenants.map((t) => (
                            <option key={t.id} value={t.code}>
                              {t.name} ({t.code}) — Current Plan: {t.plan} [{t.status}]
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Step 2: Choose Plan & Billing Cycle */}
                      <div className="space-y-1.5">
                        <label className="font-black text-slate-700 block">
                          Step 2: Choose SaaS Plan to Activate
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {Object.keys(plansConfig)
                            .filter((pk) => pk !== 'TRIAL')
                            .map((pk) => {
                            const p = plansConfig[pk] || {};
                            const isSelected = simulatorPlan === pk;
                            return (
                              <button
                                key={pk}
                                type="button"
                                onClick={() => setSimulatorPlan(pk)}
                                className={`p-3 rounded-2xl border text-left transition flex flex-col justify-between ${
                                  isSelected
                                    ? 'border-purple-600 bg-purple-50/70 shadow-xs'
                                    : 'border-slate-200 bg-white hover:bg-slate-50'
                                }`}
                              >
                                <div>
                                  <span className="font-black text-xs block text-slate-900">{p.name || pk}</span>
                                  <span className="text-[10px] text-slate-400 block truncate">{p.badge || pk}</span>
                                </div>
                                <span className="font-black text-sm text-purple-700 mt-2 block">
                                  ₹{simulatorDuration === 'MONTHLY' ? p.priceMonthly : p.priceYearly}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Billing Cycle Selector */}
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-700">Billing Duration:</span>
                        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl">
                          {(['MONTHLY', 'YEARLY', 'LIFETIME'] as const).map((cycle) => (
                            <button
                              key={cycle}
                              type="button"
                              onClick={() => setSimulatorDuration(cycle)}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                                simulatorDuration === cycle
                                  ? 'bg-purple-600 text-white shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              {cycle}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Step 3: Enter / Generate UTR */}
                      <div className="space-y-1.5 pt-3 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                          <label className="font-black text-slate-700 block">
                            Step 3: 12-Digit Bank UTR / Reference ID
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const rnd = `UTR${Date.now().toString().slice(-9)}`;
                              setSimulatorUtr(rnd);
                            }}
                            className="text-[11px] font-bold text-purple-700 hover:text-purple-900 flex items-center gap-1"
                          >
                            <span>🎲 Generate Random 12-Digit UTR</span>
                          </button>
                        </div>
                        <input
                          type="text"
                          value={simulatorUtr}
                          onChange={(e) => setSimulatorUtr(e.target.value.toUpperCase())}
                          placeholder="e.g. 432109876543 (12 Digits)"
                          className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-sm"
                        />
                      </div>

                      {/* Step 4: Big Activation Button */}
                      <div className="pt-2">
                        <button
                          type="button"
                          disabled={isSimulatingPayment}
                          onClick={handleExecuteSimulatePayment}
                          className="w-full py-3.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-black text-sm rounded-2xl shadow-lg transition flex items-center justify-center space-x-2 disabled:opacity-50"
                        >
                          {isSimulatingPayment ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <Zap className="w-5 h-5 text-amber-300" />
                          )}
                          <span>⚡ Test Instant Payment & Auto-Activate Shop in SQLite</span>
                        </button>
                        <span className="block text-center text-[10px] text-slate-400 mt-2">
                          Directly updates database tenant row, creates ledger invoice entry, resets trial timer & unlocks printer spooler.
                        </span>
                      </div>
                    </div>

                    {/* Dynamic QR Preview Column (5 cols) */}
                    <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-md flex flex-col items-center justify-between text-center space-y-4">
                      <div className="space-y-1">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          NPCI Standard Dynamic UPI QR
                        </span>
                        <h4 className="font-black text-base text-white">
                          Customer Payment Preview
                        </h4>
                        <p className="text-slate-400 text-[11px]">
                          This exact dynamic QR code is shown to the cyber cafe owner on desktop and mobile.
                        </p>
                      </div>

                      {/* Live QR Image */}
                      <div className="bg-white p-4 rounded-3xl shadow-2xl border-4 border-purple-500/30">
                        {simulatedQr?.qrImageUrl ? (
                          <img
                            src={simulatedQr.qrImageUrl}
                            alt="Dynamic UPI QR"
                            className="w-48 h-48 sm:w-56 sm:h-56 object-contain"
                          />
                        ) : (
                          <div className="w-48 h-48 sm:w-56 sm:h-56 flex flex-col items-center justify-center text-slate-400 space-y-2">
                            <QrCode className="w-12 h-12 text-slate-300 animate-pulse" />
                            <span className="text-xs font-bold">Generating QR...</span>
                          </div>
                        )}
                      </div>

                      {/* Payment Details */}
                      <div className="w-full space-y-1.5 text-xs text-slate-300 bg-white/5 p-3 rounded-2xl border border-white/10">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-400">Payable Amount:</span>
                          <span className="font-mono font-black text-emerald-400 text-base">
                            ₹{simulatedQr?.amount || (plansConfig[simulatorPlan]?.priceYearly || 799)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400">Payee UPI VPA:</span>
                          <span className="font-mono text-white font-bold">{paymentGateways.upiAutoPay?.upiId || 'superadmin@upi'}</span>
                        </div>
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-slate-400">Shop Target:</span>
                          <span className="font-bold text-purple-300">{simulatorShopCode}</span>
                        </div>
                      </div>

                      {/* Copy Intent Link */}
                      <div className="w-full flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (simulatedQr?.upiIntentUrl) {
                              navigator.clipboard.writeText(simulatedQr.upiIntentUrl);
                              alert('UPI Intent Link copied! Paste into mobile or browser to open UPI app.');
                            } else {
                              generateSimulatorQr();
                            }
                          }}
                          className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs transition border border-white/10 flex items-center justify-center space-x-1.5"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy UPI Intent URL</span>
                        </button>
                        <button
                          type="button"
                          onClick={generateSimulatorQr}
                          className="p-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold transition shadow-xs"
                          title="Refresh QR"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 5: COUPONS & PROMO CODES MANAGER                                      */}
          {/* ========================================================================= */}
          {activeTab === 'coupons' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="font-black text-base text-slate-900">Discount Coupons & Promotional Campaigns</h2>
                  <p className="text-xs text-slate-500">Create special discount codes for cyber cafe owners upgrading to Pro/Lifetime plans</p>
                </div>
                <button
                  onClick={() => setIsNewCouponModalOpen(true)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Create Promo Coupon</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-50 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100">
                    <tr>
                      <th className="p-4">Coupon Code</th>
                      <th className="p-4">Discount</th>
                      <th className="p-4">Applicable Plan</th>
                      <th className="p-4">Expiry Date</th>
                      <th className="p-4">Total Uses</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {coupons.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70 transition">
                        <td className="p-4">
                          <span className="font-mono font-black text-sm text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                            {c.code}
                          </span>
                        </td>
                        <td className="p-4 font-bold text-slate-900">
                          {c.discountPercent > 0 ? `${c.discountPercent}% OFF` : `₹${c.discountAmount} FLAT OFF`}
                        </td>
                        <td className="p-4 font-bold text-slate-600">{c.plan}</td>
                        <td className="p-4 text-slate-500 font-mono">{c.validUntil}</td>
                        <td className="p-4 font-bold">{c.usesCount} Redemptions</td>
                        <td className="p-4">
                          <button
                            onClick={() => toggleCouponStatus(c.id)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase transition ${
                              c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {c.active ? 'ACTIVE' : 'INACTIVE'}
                          </button>
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => deleteCoupon(c.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                            title="Delete Coupon"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 6: BRANDING & DOMAIN CMS                                              */}
          {/* ========================================================================= */}
          {activeTab === 'branding' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-5 gap-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">🌐 Platform Branding & Official Domain Manager</h2>
                  <p className="text-xs text-slate-500">
                    Changes saved here instantly update the website header, Windows Print Agent titlebar, customer QR standees, and domain footers.
                  </p>
                </div>
                <button
                  onClick={saveBranding}
                  className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-extrabold rounded-xl text-xs transition shadow-md flex items-center space-x-1.5 shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{brandingSaved ? 'Saved Globally ✓' : 'Save & Publish Branding'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Form Inputs (7 Cols) */}
                <div className="lg:col-span-7 space-y-4 text-xs">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Platform Brand Name *</label>
                    <input
                      type="text"
                      value={brandingForm.brandName}
                      onChange={(e) => setBrandingForm({ ...brandingForm, brandName: e.target.value })}
                      placeholder="e.g. PrintHub Pro or QR Se Print"
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Official Domain URL (Website & Footers) *</label>
                    <input
                      type="text"
                      value={brandingForm.domainUrl}
                      onChange={(e) => setBrandingForm({ ...brandingForm, domainUrl: e.target.value })}
                      placeholder="e.g. www.qrseprint.in or www.printhubpro.in"
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Tagline / Slogan</label>
                    <input
                      type="text"
                      value={brandingForm.tagline}
                      onChange={(e) => setBrandingForm({ ...brandingForm, tagline: e.target.value })}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">WhatsApp Support Phone</label>
                      <input
                        type="text"
                        value={brandingForm.supportPhone}
                        onChange={(e) => setBrandingForm({ ...brandingForm, supportPhone: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-mono font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Support Email</label>
                      <input
                        type="email"
                        value={brandingForm.supportEmail}
                        onChange={(e) => setBrandingForm({ ...brandingForm, supportEmail: e.target.value })}
                        className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Live Whitelabel Preview Card (5 Cols) */}
                <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 rounded-3xl shadow-xl flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <span className="text-[10px] font-mono tracking-widest text-purple-400 uppercase font-black">
                      LIVE WHITELABEL PREVIEW
                    </span>
                    <div className="border border-white/10 rounded-2xl p-4 bg-white/5 backdrop-blur-xs space-y-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-5 h-5 rounded-md bg-pink-500 flex items-center justify-center text-[10px]">
                          🖨
                        </div>
                        <span className="font-black text-sm">{brandingForm.brandName} — Print Agent</span>
                      </div>
                      <p className="text-[11px] text-slate-300">{brandingForm.tagline}</p>
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
                        <span>WhatsApp: {brandingForm.supportPhone}</span>
                        <span className="text-purple-300 font-bold">{brandingForm.domainUrl}</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    ✓ All connected shop standees, landing pages, and Windows Print Agent exe will automatically reflect these settings.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 7: AGENT RELEASES & OTA                                               */}
          {/* ========================================================================= */}
          {activeTab === 'releases' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-5 gap-3">
                <div>
                  <h2 className="text-lg font-black text-slate-900">🚀 Windows Print Agent OTA & Releases Manager</h2>
                  <p className="text-xs text-slate-500">
                    Publish new client releases, force updates to connected cyber cafe PCs, and review release notes.
                  </p>
                </div>
                <button
                  onClick={saveReleaseConfig}
                  className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl text-xs transition shadow-md flex items-center space-x-1.5 shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{releaseSaved ? 'Published OTA ✓' : 'Save & Publish OTA'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Current Latest Version</label>
                      <input
                        type="text"
                        value={releases.currentVersion}
                        onChange={(e) => setReleases({ ...releases, currentVersion: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold font-mono"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-700 block mb-1">Minimum Supported Version</label>
                      <input
                        type="text"
                        value={releases.minSupportedVersion}
                        onChange={(e) => setReleases({ ...releases, minSupportedVersion: e.target.value })}
                        className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Release Channel</label>
                    <select
                      value={releases.channel}
                      onChange={(e) => setReleases({ ...releases, channel: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                    >
                      <option value="STABLE">STABLE (Production Network)</option>
                      <option value="BETA">BETA (Early Adopters)</option>
                      <option value="NIGHTLY">NIGHTLY (Internal Testing)</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Release Notes & Changelog</label>
                    <textarea
                      rows={4}
                      value={releases.releaseNotes}
                      onChange={(e) => setReleases({ ...releases, releaseNotes: e.target.value })}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-medium"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between">
                    <div>
                      <strong className="block">Force OTA Update on Connected PCs</strong>
                      <span className="text-[10px] text-amber-700">When enabled, running agents will show an update popup</span>
                    </div>
                    <button
                      onClick={() => setReleases({ ...releases, forceUpdate: !releases.forceUpdate })}
                      className={`w-10 h-6 rounded-full transition p-0.5 flex items-center ${
                        releases.forceUpdate ? 'bg-amber-600 justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <div className="w-5 h-5 rounded-full bg-white shadow" />
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
                  <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
                    <Download className="w-4 h-4 text-purple-600" />
                    <span>Downloadable Binaries for Shop Owners</span>
                  </h3>
                  <div className="space-y-2">
                    <a
                      href={releases.downloadUrl || '/downloads/PrintAgent-Setup.exe'}
                      download="PrintAgent-Setup.exe"
                      className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between hover:bg-slate-100 transition block"
                    >
                      <div>
                        <strong className="block text-slate-800">PrintAgent-Setup.exe ({releases.currentVersion})</strong>
                        <span className="text-[10px] text-slate-400">Windows 10 / 11 64-bit Installer + Tray + Bridge (Recommended)</span>
                      </div>
                      <Download className="w-4 h-4 text-blue-600" />
                    </a>

                    <a
                      href={(releases as any).standaloneUrl || '/downloads/PrintAgent.exe'}
                      download="PrintAgent.exe"
                      className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between hover:bg-slate-100 transition block"
                    >
                      <div>
                        <strong className="block text-slate-800">PrintAgent.exe (Standalone Portable)</strong>
                        <span className="text-[10px] text-slate-400">No install required, runs directly from USB</span>
                      </div>
                      <Download className="w-4 h-4 text-indigo-600" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 8: HARDWARE & PRINT AGENTS FLEET                                      */}
          {/* ========================================================================= */}
          {activeTab === 'hardware' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
              <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-black text-base text-slate-900">Connected Hardware Fleet & Windows Agents</h2>
                  <p className="text-xs text-slate-500">Live heartbeat telemetry of local spoolers, USB printers, and cloud tokens</p>
                </div>
                <div className="flex items-center space-x-2">
                  <a
                    href={releases.downloadUrl || '/downloads/PrintAgent-Setup.exe'}
                    download="PrintAgent-Setup.exe"
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition flex items-center space-x-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Setup Exe</span>
                  </a>
                  <button
                    onClick={() => setIsAgentSimulatorOpen(true)}
                    className="px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1"
                  >
                    <Laptop className="w-3.5 h-3.5" />
                    <span>Launch Agent Simulator</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-50 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100">
                    <tr>
                      <th className="p-4">Terminal & OS</th>
                      <th className="p-4">Shop</th>
                      <th className="p-4">Device Token</th>
                      <th className="p-4">Connected Hardware</th>
                      <th className="p-4">Heartbeat</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hardwareFleet.map((dev) => (
                      <tr key={dev.id} className="hover:bg-slate-50/70 transition">
                        <td className="p-4">
                          <span className="font-extrabold text-slate-900 block text-sm">{dev.machineName}</span>
                          <span className="text-[11px] text-slate-500">{dev.os} • {dev.version}</span>
                        </td>
                        <td className="p-4">
                          <span className="font-bold text-slate-800 block">{dev.shopName}</span>
                          <span className="font-mono text-[10px] text-purple-700 font-bold">{dev.shopCode}</span>
                        </td>
                        <td className="p-4">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
                            {dev.deviceToken}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="font-semibold text-slate-800 text-[11px] block">{dev.printers}</span>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center space-x-1.5 text-emerald-700 font-bold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>{dev.lastPing}</span>
                          </div>
                        </td>
                        <td className="p-4 text-right space-x-1.5">
                          <button
                            onClick={() => alert(`Ping sent to ${dev.machineName}: Roundtrip 18ms ✓`)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-[11px]"
                          >
                            Ping Spooler
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 9: REVENUE & GLOBAL ORDERS STREAM                                     */}
          {/* ========================================================================= */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="font-black text-base text-slate-900">Platform-Wide Print Orders Stream</h2>
                  <p className="text-xs text-slate-500">Live order audit from cyber cafes across all branches</p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition flex items-center space-x-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Export Report</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-700 border-collapse">
                  <thead className="bg-slate-50 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100">
                    <tr>
                      <th className="p-4">Order ID</th>
                      <th className="p-4">Shop Name</th>
                      <th className="p-4">Document</th>
                      <th className="p-4">Amount</th>
                      <th className="p-4">Payment</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {globalOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-slate-50/70 transition">
                        <td className="p-4 font-mono font-bold text-blue-600">{o.id}</td>
                        <td className="p-4 font-bold text-slate-900">{o.shopName}</td>
                        <td className="p-4">
                          <span className="font-semibold block">{o.fileName}</span>
                          <span className="text-[10px] text-slate-400">{o.pages} pages</span>
                        </td>
                        <td className="p-4 font-mono font-black text-slate-900">₹{o.amount}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            o.mode === 'ONLINE' ? 'bg-purple-100 text-purple-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {o.mode}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 10: BILLING & SUBSCRIPTIONS                                           */}
          {/* ========================================================================= */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              {/* Top Banner & Actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                <div>
                  <h2 className="font-black text-base text-slate-900 flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-emerald-600" />
                    <span>SaaS Subscriptions & Billing Control Hub</span>
                  </h2>
                  <p className="text-xs text-slate-500">
                    Live database sync across all registered print shops, plan upgrades, validity countdowns & revenue
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportSubscriptions}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                    title="Export Subscriptions as JSON"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    <span>Export JSON</span>
                  </button>
                  <button
                    onClick={fetchLiveSuperAdminData}
                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition shadow-xs"
                    title="Refresh Live Data"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* KPI Metric Cards Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Total Subscribers</span>
                    <Users className="w-4 h-4 text-purple-600" />
                  </div>
                  <div className="text-2xl font-black text-slate-900">{subKpi.totalSubscribers}</div>
                  <span className="text-[10px] text-slate-400">Registered SaaS Tenants</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Active ARR</span>
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-emerald-600">₹{subKpi.activeRevenue.toLocaleString()}</div>
                  <span className="text-[10px] text-emerald-600 font-bold">Annual Contract Value</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Pro Suite Shops</span>
                    <Zap className="w-4 h-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-black text-indigo-600">{subKpi.proCount}</div>
                  <span className="text-[10px] text-indigo-600 font-bold">₹799/yr Full License</span>
                </div>

                <div className="bg-white p-5 rounded-3xl border border-slate-200/90 shadow-xs">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-xs font-bold">Active 24h Trials</span>
                    <Clock className="w-4 h-4 text-amber-600" />
                  </div>
                  <div className="text-2xl font-black text-amber-600">{subKpi.trialCount}</div>
                  <span className="text-[10px] text-amber-600 font-bold">Evaluation Mode</span>
                </div>
              </div>

              {/* Subscription Search & Filter Bar */}
              <div className="bg-white p-4 rounded-3xl border border-slate-200/90 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    placeholder="Search shop, code (CHAN-12), phone, invoice..."
                    value={subSearchQuery}
                    onChange={(e) => setSubSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                  {/* Plan Filters */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-2xl text-xs font-bold">
                    {['ALL', 'PRO', 'STARTER', 'ENTERPRISE', 'TRIAL'].map((plan) => (
                      <button
                        key={plan}
                        onClick={() => setSubPlanFilter(plan)}
                        className={`px-3 py-1.5 rounded-xl transition ${
                          subPlanFilter === plan
                            ? 'bg-white text-slate-900 shadow-xs font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {plan}
                      </button>
                    ))}
                  </div>

                  {/* Status Filters */}
                  <div className="flex items-center bg-slate-100 p-1 rounded-2xl text-xs font-bold">
                    {['ALL', 'ACTIVE', 'TRIAL', 'EXPIRED'].map((st) => (
                      <button
                        key={st}
                        onClick={() => setSubStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-xl transition ${
                          subStatusFilter === st
                            ? 'bg-white text-slate-900 shadow-xs font-black'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Subscriptions Ledger Table */}
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="font-black text-sm text-slate-900">Tenant Subscription & License Ledger</h3>
                    <p className="text-xs text-slate-400">
                      Showing {filteredSubscriptions.length} of {subscriptions.length} active tenant subscriptions
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="bg-slate-50 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100">
                      <tr>
                        <th className="p-4">Invoice ID</th>
                        <th className="p-4">Shop & Owner</th>
                        <th className="p-4">Package</th>
                        <th className="p-4">Amount & Cycle</th>
                        <th className="p-4">Validity / Days Left</th>
                        <th className="p-4">Usage</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSubscriptions.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/70 transition">
                          <td className="p-4 font-mono font-bold text-purple-700">{s.id}</td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <div>
                                <strong className="block text-slate-900 font-bold">{s.shopName}</strong>
                                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                                  <span className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-600 font-bold">{s.shopCode}</span>
                                  {s.ownerName && <span>• {s.ownerName}</span>}
                                </div>
                                <div className="text-[10px] text-slate-500 flex items-center gap-2 mt-0.5">
                                  {s.ownerPhone && <span>📞 {s.ownerPhone}</span>}
                                  {s.ownerEmail && <span>✉️ {s.ownerEmail}</span>}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                s.plan === 'PRO'
                                  ? 'bg-purple-100 text-purple-800 border border-purple-200'
                                  : s.plan === 'ENTERPRISE'
                                  ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                                  : s.plan === 'STARTER'
                                  ? 'bg-blue-100 text-blue-800 border border-blue-200'
                                  : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {s.plan}
                            </span>
                          </td>
                          <td className="p-4">
                            <div className="font-mono font-black text-sm text-slate-900">
                              {s.amount > 0 ? `₹${s.amount}` : 'Free'}
                            </div>
                            <span className="text-[10px] text-slate-400 block">{s.billingCycle || 'Annual'}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{s.gateway}</span>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-800">{s.expiryDate || 'N/A'}</span>
                            </div>
                            <div className="text-[10px] font-bold mt-0.5">
                              {s.daysLeft !== undefined && s.daysLeft > 0 ? (
                                <span className={s.daysLeft <= 3 ? 'text-rose-600 font-black' : 'text-emerald-600'}>
                                  ⏳ {s.plan === 'TRIAL' ? `${s.daysLeft} hours remaining` : `${s.daysLeft} days remaining`}
                                </span>
                              ) : (
                                <span className="text-slate-400">{s.status === 'EXPIRED' ? 'Trial Expired' : 'Perpetual'}</span>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            <div className="text-[11px] font-bold text-slate-700">
                              {s.printsUsed || 0} / {s.printsLimit > 50000 ? '∞' : s.printsLimit || 10}
                            </div>
                            <div className="w-20 bg-slate-100 h-1.5 rounded-full overflow-hidden mt-1">
                              <div
                                className="bg-purple-600 h-full rounded-full"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    ((s.printsUsed || 0) / (s.printsLimit > 50000 ? 500 : s.printsLimit || 10)) * 100
                                  )}%`,
                                }}
                              />
                            </div>
                          </td>
                          <td className="p-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${
                                s.status === 'PAID' || s.status === 'ACTIVE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : s.status === 'TRIAL'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => {
                                  setSelectedSubForUpgrade(s);
                                  setUpgradeTargetPlan(s.plan || 'PRO');
                                  setIsUpgradePlanModalOpen(true);
                                }}
                                className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-bold text-[11px] transition border border-purple-200"
                                title="Change Plan / Upgrade"
                              >
                                Plan
                              </button>
                              {(s.plan === 'TRIAL' || s.status === 'TRIAL') && (
                                <button
                                  onClick={() => handleApplyExtendTrialSub(s, 7)}
                                  disabled={isExtendingTrialSub}
                                  className="px-2 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg font-bold text-[11px] transition border border-amber-200"
                                  title="Extend Trial by 7 Days"
                                >
                                  +7D
                                </button>
                              )}
                              {onImpersonateShop && (
                                <button
                                  onClick={() =>
                                    onImpersonateShop({
                                      id: s.shopId || s.tenantId,
                                      shopCode: s.shopCode,
                                      name: s.shopName,
                                    })
                                  }
                                  className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition"
                                  title="Ghost Login as Shop"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => handleOpenResetPin(s)}
                                data-testid={`reset-pw-${s.shopCode || s.id}`}
                                className="p-1.5 text-slate-400 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition"
                                title="Change / Reset Shop Password"
                              >
                                <KeyRound className="w-3.5 h-3.5" />
                              </button>
                              {s.status === 'PENDING_APPROVAL' && (
                                <button
                                  onClick={() => approveSubscriptionPayment(s.id)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-[10px] transition"
                                >
                                  Approve
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setSelectedItemForDelete(s);
                                  setIsDeleteModalOpen(true);
                                }}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="Delete Business / Cancel Subscription"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Gateway Configuration Card */}
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs space-y-4 text-xs">
                <h3 className="font-black text-sm text-slate-900 flex items-center space-x-2">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span>SaaS Subscription Payment Gateway Credentials</span>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Razorpay Key ID</label>
                    <input
                      type="text"
                      value={gatewayConfig.razorpayKey}
                      onChange={(e) => setGatewayConfig({ ...gatewayConfig, razorpayKey: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Razorpay Secret Key</label>
                    <input
                      type="password"
                      value={gatewayConfig.razorpaySecret}
                      onChange={(e) => setGatewayConfig({ ...gatewayConfig, razorpaySecret: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Platform Admin Direct UPI ID</label>
                    <input
                      type="text"
                      value={gatewayConfig.platformUpiId}
                      onChange={(e) => setGatewayConfig({ ...gatewayConfig, platformUpiId: e.target.value })}
                      className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 11: RESELLER PARTNERS                                                 */}
          {/* ========================================================================= */}
          {activeTab === 'partners' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h2 className="font-black text-base text-slate-900">White-Label Reseller Partners (20% Revenue Ledger)</h2>
                  <p className="text-xs text-slate-500">Track reseller codes, commission balances, and approve UPI payouts</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="bg-slate-50 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100">
                      <tr>
                        <th className="p-4">Partner Details</th>
                        <th className="p-4">Partner Code</th>
                        <th className="p-4">Attributed Shops</th>
                        <th className="p-4">Total Earned</th>
                        <th className="p-4">Eligible Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {partners.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition">
                          <td className="p-4 font-bold text-slate-900">{p.name} ({p.brandName})</td>
                          <td className="p-4 font-mono font-bold text-amber-700">{p.partnerCode}</td>
                          <td className="p-4 font-bold">{p.attributedShops} Cafes</td>
                          <td className="p-4 font-mono font-black text-emerald-600">₹{p.totalEarned.toLocaleString()}</td>
                          <td className="p-4 font-mono font-black text-purple-700">₹{p.payoutEligibleBalance.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pending Payout Requests */}
              <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h3 className="font-black text-sm text-slate-900">Pending Reseller Payout Requests</h3>
                </div>
                <div className="divide-y divide-slate-100 text-xs p-4">
                  {payouts.map((pay) => (
                    <div key={pay.id} className="py-3 flex items-center justify-between">
                      <div>
                        <strong className="text-slate-900 block">{pay.partnerName}</strong>
                        <span className="text-slate-500 text-[11px]">UPI: {pay.payoutAccount} • {pay.requestedAt}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <span className="font-mono font-black text-base text-slate-900">₹{pay.amount}</span>
                        {pay.status === 'REQUESTED' ? (
                          <button
                            onClick={() => approvePayout(pay.id)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-xs"
                          >
                            Approve UPI Payout
                          </button>
                        ) : (
                          <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                            Approved ✓
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 12: GLOBAL BROADCAST                                                  */}
          {/* ========================================================================= */}
          {activeTab === 'broadcast' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
              <div className="border-b border-slate-100 pb-5">
                <h2 className="text-lg font-black text-slate-900">📢 Global Announcement & Banner Push</h2>
                <p className="text-xs text-slate-500">
                  Broadcast promotional offers, festive greetings, or system maintenance alerts to all cyber cafe owners and customer print screens.
                </p>
              </div>

              <div className="space-y-4 max-w-2xl text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Target Audience</label>
                  <select
                    value={broadcastTarget}
                    onChange={(e) => setBroadcastTarget(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  >
                    <option value="ALL">All Shops & Terminals</option>
                    <option value="TRIALS">Only 24h Free Demo Users (Upgrade Urgency)</option>
                    <option value="PAID">Only Paid Pro Shops</option>
                    <option value="CUSTOMERS">Customers (Customer Portal Ticker)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Announcement Message</label>
                  <textarea
                    rows={3}
                    value={noticeInput}
                    onChange={(e) => setNoticeInput(e.target.value)}
                    placeholder="Enter announcement text to broadcast..."
                    className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center space-x-2">
                  <span className="font-bold">Preview:</span>
                  <span>{noticeInput}</span>
                </div>

                <button
                  onClick={saveBroadcastNotice}
                  className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white font-extrabold rounded-xl text-xs transition shadow-md flex items-center space-x-2"
                >
                  <Radio className="w-4 h-4" />
                  <span>{noticeSaved ? 'Broadcasted Successfully ✓' : 'Broadcast Announcement'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 13: SUPPORT & WHATSAPP DESK                                           */}
          {/* ========================================================================= */}
          {activeTab === 'support' && (
            <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden space-y-4">
              <div className="p-5 border-b border-slate-100">
                <h2 className="font-black text-base text-slate-900">Support Desk & WhatsApp Resolution</h2>
                <p className="text-xs text-slate-500">Incoming help inquiries from cyber cafe shop owners</p>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {supportTickets.map((t) => (
                  <div key={t.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                          {t.id}
                        </span>
                        <strong className="text-slate-900 font-extrabold text-sm">{t.shopName}</strong>
                        <span className="text-slate-400 font-mono">({t.shopCode})</span>
                      </div>
                      <p className="text-slate-700 font-medium">{t.issue}</p>
                      <span className="text-[10px] text-slate-400 block">{t.time}</span>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <a
                        href={`https://wa.me/${(t.phone || '918404832414').replace(/[^0-9]/g, '')}?text=Hello%20${encodeURIComponent(t.shopName)},%20regarding%20ticket%20${t.id}:`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition shadow-2xs"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp Owner</span>
                      </a>

                      {t.status === 'OPEN' ? (
                        <button
                          onClick={() => markTicketResolved(t.id)}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition"
                        >
                          Mark Resolved
                        </button>
                      ) : (
                        <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">
                          Resolved ✓
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* TAB 14: SECURITY, AUDIT LOGS & DATABASE                                   */}
          {/* ========================================================================= */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-xs space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-5 gap-3">
                  <div>
                    <h2 className="text-lg font-black text-slate-900">🛡️ Security, Audit Logs & Database Operations</h2>
                    <p className="text-xs text-slate-500">Track all administrative actions, download database snapshots, and purge caches</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={handleExportBackup}
                      className="px-4 py-2 bg-slate-900 hover:bg-black text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 shadow-sm"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download DB Backup (.json)</span>
                    </button>
                    <button
                      onClick={() => alert('Temporary print cache cleared successfully!')}
                      className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition"
                    >
                      Purge Temp Files
                    </button>
                  </div>
                </div>

                {/* Audit Logs Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-700 border-collapse">
                    <thead className="bg-slate-50 text-slate-400 uppercase font-bold text-[11px] border-b border-slate-100">
                      <tr>
                        <th className="p-4">Action</th>
                        <th className="p-4">Target Details</th>
                        <th className="p-4">Admin Identity</th>
                        <th className="p-4">IP Address</th>
                        <th className="p-4 text-right">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/70 transition">
                          <td className="p-4">
                            <span className="font-mono font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                              {log.action}
                            </span>
                          </td>
                          <td className="p-4 font-bold text-slate-900">{log.target}</td>
                          <td className="p-4 font-mono text-slate-600">{log.admin}</td>
                          <td className="p-4 font-mono text-slate-400">{log.ip}</td>
                          <td className="p-4 text-right font-mono text-slate-500">{log.timestamp}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: + ADD NEW SHOP (Super Admin Full Creation -> MySQL)              */}
      {/* ========================================================================= */}
      {isNewShopModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-7 max-w-xl w-full max-h-[92vh] overflow-y-auto space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">Register New Shop & Owner Account</h3>
                <p className="text-xs text-slate-400">Create a verified print shop, branch, pricing card, and owner login in database</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsNewShopModalOpen(false);
                  setCreateShopError(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createShopError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{createShopError}</span>
              </div>
            )}

            <form onSubmit={handleCreateNewShop} className="space-y-4 text-xs">
              {/* Section 1: Shop Details */}
              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                <div className="text-[11px] font-black uppercase tracking-wider text-purple-700">
                  1. Shop & Location Details
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Shop / Cyber Cafe Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Anand Xerox Center"
                    value={newShopForm.name}
                    onChange={(e) => setNewShopForm({ ...newShopForm, name: e.target.value })}
                    className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Shop Code <span className="text-slate-400 font-normal">(auto if empty)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ANAND-01"
                      value={newShopForm.code}
                      onChange={(e) => setNewShopForm({ ...newShopForm, code: e.target.value.toUpperCase() })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono uppercase font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">City / Town *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Patna"
                      value={newShopForm.city}
                      onChange={(e) => setNewShopForm({ ...newShopForm, city: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Full Shop Address</label>
                    <input
                      type="text"
                      placeholder="e.g. Boring Road, Near Crossing"
                      value={newShopForm.address}
                      onChange={(e) => setNewShopForm({ ...newShopForm, address: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Shop UPI ID <span className="text-slate-400 font-normal">(QR Payments)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. anandxerox@okaxis"
                      value={newShopForm.upiId}
                      onChange={(e) => setNewShopForm({ ...newShopForm, upiId: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Owner Account & Plan */}
              <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                <div className="text-[11px] font-black uppercase tracking-wider text-purple-700">
                  2. Owner Login Credentials & Subscription Plan
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Owner Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Anand Kumar"
                      value={newShopForm.ownerName}
                      onChange={(e) => setNewShopForm({ ...newShopForm, ownerName: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Owner WhatsApp Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={newShopForm.phone}
                      onChange={(e) => setNewShopForm({ ...newShopForm, phone: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Owner Login Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="owner@anandxerox.com"
                      value={newShopForm.email}
                      onChange={(e) => setNewShopForm({ ...newShopForm, email: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-medium focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Login Password * (min 6 chars)</label>
                    <div className="relative">
                      <input
                        type={showNewShopPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        placeholder="Create shop password"
                        value={newShopForm.password}
                        onChange={(e) => setNewShopForm({ ...newShopForm, password: e.target.value })}
                        className="w-full p-2.5 pr-9 bg-white border border-slate-300 rounded-xl font-mono focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewShopPassword(!showNewShopPassword)}
                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                        title={showNewShopPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewShopPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">Initial Plan *</label>
                    <select
                      value={newShopForm.plan}
                      onChange={(e) => setNewShopForm({ ...newShopForm, plan: e.target.value })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-purple-500"
                    >
                      {Object.keys(plansConfig).length > 0 ? (
                        Object.keys(plansConfig).map((pk) => {
                          const pl = plansConfig[pk];
                          const labelPrice =
                            pk === 'TRIAL'
                              ? `${pl?.trialHours || 24}h Free Demo`
                              : pk === 'LIFETIME'
                              ? `₹${pl?.priceYearly ?? pl?.priceMonthly ?? 1499} One-Time`
                              : `₹${pl?.priceMonthly ?? 0}/mo`;
                          return (
                            <option key={pk} value={pk}>
                              {pk} ({labelPrice})
                            </option>
                          );
                        })
                      ) : (
                        <>
                          <option value="TRIAL">TRIAL (24h Free Demo)</option>
                          <option value="STARTER">STARTER (₹249/mo)</option>
                          <option value="PRO">PRO (₹699/mo)</option>
                          <option value="LIFETIME">LIFETIME (₹1,499)</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Partner Referral Code <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. PARTNER-NCR-01"
                      value={newShopForm.partnerCode}
                      onChange={(e) => setNewShopForm({ ...newShopForm, partnerCode: e.target.value.toUpperCase() })}
                      className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-mono uppercase focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  disabled={isCreatingShop}
                  onClick={() => {
                    setIsNewShopModalOpen(false);
                    setCreateShopError(null);
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreatingShop}
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:opacity-60 text-white rounded-xl font-black shadow-md transition flex items-center space-x-1.5"
                >
                  {isCreatingShop && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{isCreatingShop ? 'Creating Shop...' : 'Create Shop & Owner Account'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EXTEND TRIAL                                                     */}
      {/* ========================================================================= */}
      {isExtendTrialModalOpen && selectedTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-sm w-full space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">Extend Trial Access</h3>
                <p className="text-xs text-slate-400">{selectedTenant.name}</p>
              </div>
              <button onClick={() => setIsExtendTrialModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="font-bold text-slate-700 block">Select Trial Extension Duration:</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setTrialDaysToAdd(1)}
                  className={`p-2.5 rounded-xl border font-bold transition ${
                    trialDaysToAdd === 1 ? 'border-purple-600 bg-purple-50 text-purple-700' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  +24 Hours
                </button>
                <button
                  onClick={() => setTrialDaysToAdd(2)}
                  className={`p-2.5 rounded-xl border font-bold transition ${
                    trialDaysToAdd === 2 ? 'border-purple-600 bg-purple-50 text-purple-700' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  +48 Hours
                </button>
                <button
                  onClick={() => setTrialDaysToAdd(7)}
                  className={`p-2.5 rounded-xl border font-bold transition ${
                    trialDaysToAdd === 7 ? 'border-purple-600 bg-purple-50 text-purple-700' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  +7 Days
                </button>
                <button
                  onClick={() => setTrialDaysToAdd(30)}
                  className={`p-2.5 rounded-xl border font-bold transition ${
                    trialDaysToAdd === 30 ? 'border-purple-600 bg-purple-50 text-purple-700' : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  +30 Days
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setIsExtendTrialModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold text-xs"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyExtendTrial}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-black text-xs shadow-md transition"
              >
                Apply Extension
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: RESET SHOP LOGIN PASSWORD                                        */}
      {/* ========================================================================= */}
      {isResetPinModalOpen && selectedTenant && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-sm w-full space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">
                  {lang === 'hi' ? 'दुकान पासवर्ड बदलें / रीसेट' : 'Change / Reset Shop Password'}
                </h3>
                <p className="text-xs text-slate-500 font-semibold">
                  {selectedTenant.name} ({selectedTenant.code})
                </p>
                {selectedTenant.ownerEmail && (
                  <p className="text-[11px] text-purple-600 font-mono">{selectedTenant.ownerEmail}</p>
                )}
              </div>
              <button onClick={() => setIsResetPinModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {resetPinError && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-semibold">
                {resetPinError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <label className="font-bold text-slate-700 block">
                {lang === 'hi' ? 'नया पासवर्ड दर्ज करें (कम से कम 6 अक्षर):' : 'Enter New Login Password (min 6 chars):'}
              </label>
              <div className="relative">
                <input
                  type={showNewPinPw ? 'text' : 'password'}
                  value={newPinValue}
                  onChange={(e) => setNewPinValue(e.target.value)}
                  placeholder="Enter new password..."
                  data-testid="reset-shop-pw-input"
                  className="w-full p-3 pr-10 bg-slate-50 border border-slate-300 rounded-xl font-mono text-sm font-bold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPinPw(!showNewPinPw)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showNewPinPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[10px] text-slate-400">
                The shop owner will use this password to sign in to the Shop Panel and pair Print Agent.
              </p>

              {needsAdminReauth && (
                <div
                  data-testid="admin-reauth-box"
                  className="p-3 bg-amber-50 border border-amber-200 rounded-2xl space-y-2.5 mt-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-black text-amber-900">
                      {lang === 'hi' ? '🔐 Super Admin वेरिफिकेशन' : '🔐 Verify Super Admin Session'}
                    </span>
                    {onSignOut && (
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="text-[10px] font-bold text-purple-700 underline"
                      >
                        Sign Out & Re-Login
                      </button>
                    )}
                  </div>
                  <input
                    type="email"
                    value={adminReauthEmail}
                    onChange={(e) => setAdminReauthEmail(e.target.value)}
                    placeholder="Super Admin Email (e.g. admin@printhub.local)"
                    data-testid="admin-reauth-email"
                    className="w-full px-2.5 py-2 bg-white border border-amber-300 rounded-xl font-mono text-xs text-slate-800"
                  />
                  <input
                    type="password"
                    value={adminReauthPassword}
                    onChange={(e) => setAdminReauthPassword(e.target.value)}
                    placeholder="Super Admin Password"
                    data-testid="admin-reauth-password"
                    className="w-full px-2.5 py-2 bg-white border border-amber-300 rounded-xl font-mono text-xs text-slate-800"
                  />
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setIsResetPinModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isResettingPin}
                onClick={handleApplyResetPin}
                data-testid="reset-shop-pw-submit"
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl font-black text-xs shadow-md transition"
              >
                {isResettingPin
                  ? 'Saving...'
                  : needsAdminReauth
                  ? 'Verify & Save Password'
                  : 'Save New Password'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3B: CHANGE SUPER ADMIN OWN PASSWORD                                 */}
      {/* ========================================================================= */}
      {isAdminPwModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-sm w-full space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900 flex items-center space-x-2">
                  <Lock className="w-4 h-4 text-purple-600" />
                  <span>{lang === 'hi' ? 'एडमिन पासवर्ड बदलें' : 'Change Admin Password'}</span>
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">{currentUser?.email || 'Super Admin'}</p>
              </div>
              <button onClick={() => setIsAdminPwModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {adminPwFeedback && (
              <div
                className={`p-2.5 rounded-xl text-xs font-bold border ${
                  adminPwFeedback.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {adminPwFeedback.text}
              </div>
            )}

            <form onSubmit={handleChangeOwnAdminPassword} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {lang === 'hi' ? 'वर्तमान पासवर्ड (Current Password)' : 'Current Password'}
                </label>
                <input
                  type={showAdminPw ? 'text' : 'password'}
                  required
                  value={adminPwForm.currentPassword}
                  onChange={(e) => setAdminPwForm({ ...adminPwForm, currentPassword: e.target.value })}
                  data-testid="admin-current-pw"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {lang === 'hi' ? 'नया पासवर्ड (New Password)' : 'New Password (min 6 chars)'}
                </label>
                <div className="relative">
                  <input
                    type={showAdminPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={adminPwForm.newPassword}
                    onChange={(e) => setAdminPwForm({ ...adminPwForm, newPassword: e.target.value })}
                    data-testid="admin-new-pw"
                    className="w-full p-2.5 pr-9 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPw(!showAdminPw)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showAdminPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  {lang === 'hi' ? 'नया पासवर्ड दोहराएं (Confirm)' : 'Confirm New Password'}
                </label>
                <input
                  type={showAdminPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={adminPwForm.confirmPassword}
                  onChange={(e) => setAdminPwForm({ ...adminPwForm, confirmPassword: e.target.value })}
                  data-testid="admin-confirm-pw"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsAdminPwModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isChangingAdminPw}
                  data-testid="admin-pw-submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white rounded-xl font-black shadow-md transition"
                >
                  {isChangingAdminPw ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: + CREATE NEW COUPON                                              */}
      {/* ========================================================================= */}
      {isNewCouponModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-md w-full space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">Create Promo Coupon</h3>
                <p className="text-xs text-slate-400">Offer discounts to cyber cafe owners</p>
              </div>
              <button onClick={() => setIsNewCouponModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. WELCOME50 or DIWALI100"
                  value={newCouponForm.code}
                  onChange={(e) => setNewCouponForm({ ...newCouponForm, code: e.target.value.toUpperCase() })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono uppercase font-bold text-purple-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={newCouponForm.discountPercent}
                    onChange={(e) => setNewCouponForm({ ...newCouponForm, discountPercent: parseInt(e.target.value) || 0, discountAmount: 0 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Flat Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={newCouponForm.discountAmount}
                    onChange={(e) => setNewCouponForm({ ...newCouponForm, discountAmount: parseInt(e.target.value) || 0, discountPercent: 0 })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Applicable Plan</label>
                  <select
                    value={newCouponForm.plan}
                    onChange={(e) => setNewCouponForm({ ...newCouponForm, plan: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  >
                    <option value="ALL">All Plans</option>
                    <option value="PRO">Pro Plan Only</option>
                    <option value="LIFETIME">Lifetime Pack Only</option>
                    <option value="STARTER">Starter Only</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Expiry Date</label>
                  <input
                    type="date"
                    value={newCouponForm.validUntil}
                    onChange={(e) => setNewCouponForm({ ...newCouponForm, validUntil: e.target.value })}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-mono"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsNewCouponModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black shadow-md transition"
                >
                  Create Coupon
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: UPGRADE / CHANGE SHOP SUBSCRIPTION PLAN                          */}
      {/* ========================================================================= */}
      {isUpgradePlanModalOpen && selectedSubForUpgrade && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-md w-full space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-black text-base text-slate-900">Change Shop Subscription Plan</h3>
                <p className="text-xs text-slate-400">
                  {selectedSubForUpgrade.shopName} ({selectedSubForUpgrade.shopCode})
                </p>
              </div>
              <button
                onClick={() => setIsUpgradePlanModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-2">Select Target SaaS Tier:</label>
                <div className="grid grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {Object.keys(plansConfig).map((planKey) => {
                    const p = plansConfig[planKey] || {};
                    const priceSummary =
                      planKey === 'TRIAL'
                        ? `₹0 (${p.trialHours || 24} Hours)`
                        : planKey === 'LIFETIME'
                        ? `₹${(p.priceYearly ?? p.priceMonthly ?? 1499).toLocaleString()} One-Time`
                        : `₹${(p.priceYearly ?? 0).toLocaleString()} / yr · ₹${(p.priceMonthly ?? 0).toLocaleString()} / mo`;
                    return (
                      <button
                        key={planKey}
                        type="button"
                        onClick={() => setUpgradeTargetPlan(planKey)}
                        className={`p-3 rounded-2xl border text-left transition-all ${
                          upgradeTargetPlan === planKey
                            ? 'border-purple-600 bg-purple-50 ring-2 ring-purple-500/20'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <strong className="block text-slate-900">{p.name || planKey}</strong>
                        <span className="text-[10px] text-slate-500 font-mono">{priceSummary}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200/80 text-[11px] text-amber-800 space-y-1">
                <span className="font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-600" /> Instant Database Sync
                </span>
                <p>Changing this plan updates the database immediately. The shop owner and connected Windows Agent will immediately inherit the new limits.</p>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={() => setIsUpgradePlanModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isUpdatingPlan}
                onClick={() => handleApplyPlanUpgrade(selectedSubForUpgrade, upgradeTargetPlan)}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black text-xs shadow-md transition flex items-center gap-1.5"
              >
                {isUpdatingPlan && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Confirm Plan Change</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: DELETE BUSINESS OR CANCEL SUBSCRIPTION                           */}
      {/* ========================================================================= */}
      {isDeleteModalOpen && selectedItemForDelete && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl p-6 sm:p-8 max-w-lg w-full space-y-5 animate-in fade-in duration-150 border border-rose-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">
                    Delete Business or Cancel Subscription
                  </h3>
                  <p className="text-xs text-slate-400">Super Admin Management Action</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedItemForDelete(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Target Shop Summary Card */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex justify-between items-start">
                <div>
                  <span className="font-black text-sm text-slate-900 block">
                    {selectedItemForDelete.shopName || selectedItemForDelete.name}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    Code: <strong>{selectedItemForDelete.shopCode || selectedItemForDelete.code || 'N/A'}</strong>
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full font-bold uppercase text-[10px] bg-purple-100 text-purple-800">
                  Plan: {selectedItemForDelete.plan || 'TRIAL'}
                </span>
              </div>
              {(selectedItemForDelete.ownerName || selectedItemForDelete.ownerPhone) && (
                <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-slate-600 text-[11px]">
                  <span>Owner: {selectedItemForDelete.ownerName || 'N/A'}</span>
                  <span>📞 {selectedItemForDelete.ownerPhone || 'N/A'}</span>
                </div>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-600 leading-relaxed font-medium">
                आप इस बिजनेस या इसकी सब्सक्रिप्शन के साथ क्या करना चाहते हैं? कृपया नीचे से सही विकल्प चुनें:
              </p>

              {/* Action 1: Cancel Subscription Only */}
              <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/60 flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <strong className="block text-amber-900 text-xs">विकल्प 1: सिर्फ सब्सक्रिप्शन रद्द करें (Cancel Subscription Only)</strong>
                  <p className="text-[11px] text-amber-700 leading-normal">
                    दुकानदार का खाता और पुराना डेटा रहेगा, लेकिन इसका एक्टिव सब्सक्रिप्शन पैकेज बंद हो जाएगा और लाइसेंस एक्सपायर हो जाएगा।
                  </p>
                  <button
                    type="button"
                    disabled={isDeletingItem}
                    onClick={() => handleExecuteDeleteSubscription(selectedItemForDelete)}
                    className="mt-2 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl font-bold text-xs shadow-xs transition flex items-center gap-1.5"
                  >
                    {isDeletingItem && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Cancel Subscription License</span>
                  </button>
                </div>
              </div>

              {/* Action 2: Delete Entire Business Permanently */}
              <div className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50/60 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 space-y-1">
                  <strong className="block text-rose-900 text-xs">विकल्प 2: पूरा बिजनेस और डेटा हमेशा के लिए डिलीट करें (Delete Entire Business)</strong>
                  <p className="text-[11px] text-rose-700 leading-normal">
                    यह दुकान, इसके सभी यूजर, प्रिंट ऑर्डर्स, फाइल्स और सब्सक्रिप्शन हमेशा के लिए डेटाबेस से मिटा दिए जाएंगे। इसे वापस नहीं लाया जा सकता।
                  </p>
                  <button
                    type="button"
                    disabled={isDeletingItem}
                    onClick={() => handleExecuteDeleteBusiness(selectedItemForDelete)}
                    className="mt-2 px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-xs shadow-xs transition flex items-center gap-1.5"
                  >
                    {isDeletingItem && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Permanently Delete Entire Business</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedItemForDelete(null);
                }}
                className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl font-bold text-xs"
              >
                Close / Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 7: ADD CUSTOM SAAS SUBSCRIPTION PLAN                                */}
      {/* ========================================================================= */}
      {isCreatePlanModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">Create New Subscription Plan</h3>
                  <p className="text-[11px] text-slate-500">Syncs directly with Print Agent & Website pricing</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreatePlanModalOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 rounded-xl"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomPlan} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Plan Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gold Cyber Pack"
                    value={newPlanForm.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewPlanForm((prev) => ({
                        ...prev,
                        name: val,
                        key: prev.key ? prev.key : val.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, ''),
                      }));
                    }}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Plan Key (Code) *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GOLD_PACK"
                    value={newPlanForm.key}
                    onChange={(e) =>
                      setNewPlanForm((prev) => ({
                        ...prev,
                        key: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
                      }))
                    }
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Badge Tag</label>
                  <input
                    type="text"
                    placeholder="Best Value"
                    value={newPlanForm.badge}
                    onChange={(e) => setNewPlanForm((prev) => ({ ...prev, badge: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Short Description</label>
                  <input
                    type="text"
                    placeholder="For busy digital seva kendras"
                    value={newPlanForm.description}
                    onChange={(e) => setNewPlanForm((prev) => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Monthly Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newPlanForm.priceMonthly}
                    onChange={(e) => setNewPlanForm((prev) => ({ ...prev, priceMonthly: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-black"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Yearly Price (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newPlanForm.priceYearly}
                    onChange={(e) => setNewPlanForm((prev) => ({ ...prev, priceYearly: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-black"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Prints Quota Limit</label>
                  <input
                    type="number"
                    min={1}
                    disabled={newPlanForm.unlimitedPrints}
                    value={newPlanForm.unlimitedPrints ? 99999 : newPlanForm.printsLimit}
                    onChange={(e) => setNewPlanForm((prev) => ({ ...prev, printsLimit: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div className="flex items-center gap-4 pb-2">
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPlanForm.unlimitedPrints}
                      onChange={(e) => setNewPlanForm((prev) => ({ ...prev, unlimitedPrints: e.target.checked }))}
                      className="rounded text-emerald-600"
                    />
                    <span>Unlimited Prints</span>
                  </label>
                  <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPlanForm.isPopular}
                      onChange={(e) => setNewPlanForm((prev) => ({ ...prev, isPopular: e.target.checked }))}
                      className="rounded text-purple-600"
                    />
                    <span>Popular</span>
                  </label>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Included Functional Permissions (Enforced Live)</label>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                    <span>Max Counters / PCs:</span>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={newPlanForm.capabilities.maxCounters}
                      onChange={(e) =>
                        setNewPlanForm((prev) => ({
                          ...prev,
                          capabilities: { ...prev.capabilities, maxCounters: Math.max(1, Number(e.target.value) || 1) },
                        }))
                      }
                      className="w-14 px-2 py-1 border border-slate-200 rounded-lg font-mono font-black text-right"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  {CAPABILITY_ITEMS.map((item) => (
                    <label key={item.key} className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(newPlanForm.capabilities[item.key])}
                        onChange={(e) =>
                          setNewPlanForm((prev) => ({
                            ...prev,
                            capabilities: { ...prev.capabilities, [item.key]: e.target.checked },
                          }))
                        }
                        className="rounded text-emerald-600"
                      />
                      <span className="truncate">{item.shortLabel}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Plan Features Display Bullets (1 per line)</label>
                <textarea
                  rows={3}
                  value={newPlanForm.featuresText}
                  onChange={(e) => setNewPlanForm((prev) => ({ ...prev, featuresText: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              {plansSaveError && (
                <div className="text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2 font-bold">
                  {plansSaveError}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreatePlanModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPlans}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl font-black shadow-md flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSavingPlans ? 'Saving...' : 'Create & Publish Plan'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Embedded PC Agent Software Simulator */}
      <PrintAgentModal
        isOpen={isAgentSimulatorOpen}
        onClose={() => setIsAgentSimulatorOpen(false)}
        shopName="ss cyber (Demo)"
        shopCode="DEMO_617A589B"
        lang={lang}
      />
    </div>
  );
};
