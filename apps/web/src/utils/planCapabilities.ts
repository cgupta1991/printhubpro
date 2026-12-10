export interface PlanCapabilities {
  multiPrinter: boolean;
  counterApproval: boolean;
  fastSync: boolean;
  voiceSoundbox: boolean;
  counterPos: boolean;
  photoStudio: boolean;
  gstInvoicing: boolean;
  customBranding: boolean;
  whatsappAlerts: boolean;
  maxCounters: number;
}

export const CAPABILITY_ITEMS: {
  key: Exclude<keyof PlanCapabilities, 'maxCounters'>;
  label: string;
  shortLabel: string;
  hint: string;
}[] = [
  { key: 'multiPrinter', label: 'Multi-Printer (B&W + Color)', shortLabel: 'Multi-Printer', hint: 'Allow dual B&W + Color printer routing' },
  { key: 'counterApproval', label: 'Counter Approval (Cash/Paid)', shortLabel: 'Counter Approval', hint: 'Manual approval switches before spooling' },
  { key: 'fastSync', label: '0.5s Ultra-Fast Cloud Sync', shortLabel: '0.5s Fast Sync', hint: '500ms polling vs 3s standard polling' },
  { key: 'voiceSoundbox', label: 'Hindi & English Voice Soundbox', shortLabel: 'Voice Soundbox', hint: 'Full Hindi/English voice speech alerts' },
  { key: 'counterPos', label: 'Counter POS Billing', shortLabel: 'Counter POS', hint: 'Counter walk-in billing & cash shifts' },
  { key: 'photoStudio', label: '1-Click Photo Studio', shortLabel: 'Photo Studio', hint: 'Passport & sheet packing lab' },
  { key: 'gstInvoicing', label: 'Automated GST Invoicing', shortLabel: 'GST Invoices', hint: 'SAC 9989 B2B GST tax invoice generation' },
  { key: 'customBranding', label: 'Custom Logo, Theme & Domain', shortLabel: 'Custom Branding', hint: 'Shop logo, accent color & custom domain' },
  { key: 'whatsappAlerts', label: 'WhatsApp & QR Alerts', shortLabel: 'WhatsApp Alerts', hint: 'WhatsApp customer notifications' },
];

export const DEFAULT_PLAN_CAPABILITIES: Record<string, PlanCapabilities> = {
  STANDARD: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: false,
    whatsappAlerts: true,
    maxCounters: 3,
  },
  TRIAL: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: true,
    whatsappAlerts: true,
    maxCounters: 1,
  },
  STARTER: {
    multiPrinter: false,
    counterApproval: false,
    fastSync: false,
    voiceSoundbox: false,
    counterPos: false,
    photoStudio: false,
    gstInvoicing: false,
    customBranding: false,
    whatsappAlerts: true,
    maxCounters: 1,
  },
  PRO: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: false,
    customBranding: false,
    whatsappAlerts: true,
    maxCounters: 3,
  },
  ENTERPRISE: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: true,
    whatsappAlerts: true,
    maxCounters: 5,
  },
  LIFETIME: {
    multiPrinter: true,
    counterApproval: true,
    fastSync: true,
    voiceSoundbox: true,
    counterPos: true,
    photoStudio: true,
    gstInvoicing: true,
    customBranding: true,
    whatsappAlerts: true,
    maxCounters: 5,
  },
};

export const DEFAULT_CUSTOM_PLAN_CAPABILITIES: PlanCapabilities = {
  multiPrinter: true,
  counterApproval: true,
  fastSync: true,
  voiceSoundbox: true,
  counterPos: true,
  photoStudio: true,
  gstInvoicing: false,
  customBranding: false,
  whatsappAlerts: true,
  maxCounters: 2,
};

export function resolvePlanCapabilities(
  planKey?: string | null,
  rawCaps?: Partial<PlanCapabilities> | null
): PlanCapabilities {
  const key = (planKey || 'TRIAL').toUpperCase();
  const base = DEFAULT_PLAN_CAPABILITIES[key] || DEFAULT_CUSTOM_PLAN_CAPABILITIES;

  if (!rawCaps || typeof rawCaps !== 'object') {
    return { ...base };
  }

  return {
    multiPrinter: rawCaps.multiPrinter !== undefined ? Boolean(rawCaps.multiPrinter) : base.multiPrinter,
    counterApproval: rawCaps.counterApproval !== undefined ? Boolean(rawCaps.counterApproval) : base.counterApproval,
    fastSync: rawCaps.fastSync !== undefined ? Boolean(rawCaps.fastSync) : base.fastSync,
    voiceSoundbox: rawCaps.voiceSoundbox !== undefined ? Boolean(rawCaps.voiceSoundbox) : base.voiceSoundbox,
    counterPos: rawCaps.counterPos !== undefined ? Boolean(rawCaps.counterPos) : base.counterPos,
    photoStudio: rawCaps.photoStudio !== undefined ? Boolean(rawCaps.photoStudio) : base.photoStudio,
    gstInvoicing: rawCaps.gstInvoicing !== undefined ? Boolean(rawCaps.gstInvoicing) : base.gstInvoicing,
    customBranding: rawCaps.customBranding !== undefined ? Boolean(rawCaps.customBranding) : base.customBranding,
    whatsappAlerts: rawCaps.whatsappAlerts !== undefined ? Boolean(rawCaps.whatsappAlerts) : base.whatsappAlerts,
    maxCounters: Math.max(1, Number(rawCaps.maxCounters ?? base.maxCounters) || 1),
  };
}
