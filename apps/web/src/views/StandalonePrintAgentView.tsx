import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Printer,
  X,
  Minus,
  Square,
  CheckCircle2,
  Copy,
  RefreshCw,
  QrCode,
  FileText,
  MessageSquare,
  Download,
  Check,
  AlertCircle,
  HelpCircle,
  Laptop,
  ArrowRight,
  ShieldCheck,
  Zap,
  Settings,
  Lock,
  KeyRound,
  Store,
  LogOut,
  Volume2,
  VolumeX,
  Play,
  Trash2,
  Sparkles,
  Pencil,
} from 'lucide-react';
import { CounterStandeeModal, resolvePublicWebOrigin } from '../components/CounterStandeeModal';
import { UpgradePlanModal } from '../components/UpgradePlanModal';
import { PlanCapabilities, resolvePlanCapabilities } from '../utils/planCapabilities';

interface StandalonePrintAgentViewProps {
  lang?: 'en' | 'hi';
}

export const StandalonePrintAgentView: React.FC<StandalonePrintAgentViewProps> = ({
  lang = 'en',
}) => {
  // Wizard Stepper State: 1 (Connect Shop), 2 (Confirm), 3 (Choose Printers), 4 (Ready)
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [isActivated, setIsActivated] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('desktop') === '1' && params.get('shop')) return true;
    return localStorage.getItem('agent_paired') === 'true';
  });

  // Modal open state: true if not paired, or if manually opened
  const [isWizardOpen, setIsWizardOpen] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('desktop') === '1' && params.get('shop')) return false;
    return localStorage.getItem('agent_paired') !== 'true';
  });

  // Standee Modal State
  const [isStandeeModalOpen, setIsStandeeModalOpen] = useState(false);

  // Shop & Plan State (100% Dynamic from Backend)
  const [shopName, setShopName] = useState<string>(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      return localStorage.getItem('agent_shop_name') || u?.shopName || 'My Print Shop';
    } catch {
      return localStorage.getItem('agent_shop_name') || 'My Print Shop';
    }
  });
  const [shopCode, setShopCode] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const qShop = params.get('shop');
      if (qShop) {
        const clean = qShop.trim().toUpperCase();
        localStorage.setItem('agent_shop_code', clean);
        localStorage.setItem('agent_paired', 'true');
        return clean;
      }
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      return localStorage.getItem('agent_shop_code') || u?.shopCode || '';
    } catch {
      return localStorage.getItem('agent_shop_code') || '';
    }
  });
  const [shopPlan, setShopPlan] = useState<string>(() => {
    return localStorage.getItem('agent_shop_plan') || 'TRIAL';
  });
  const [trialExpired, setTrialExpired] = useState<boolean>(() => {
    return localStorage.getItem('agent_trial_expired') === 'true';
  });
  const [trialHoursLeft, setTrialHoursLeft] = useState<string>(() => {
    return localStorage.getItem('agent_trial_hours') || '24h 00m';
  });
  const [trialPrintsLeft, setTrialPrintsLeft] = useState<number>(() => {
    return parseInt(localStorage.getItem('agent_trial_prints') || '10');
  });
  const [totalPrintsLimit, setTotalPrintsLimit] = useState<number>(() => {
    return parseInt(localStorage.getItem('agent_prints_limit') || '10');
  });
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [selectedUpgradePlan, setSelectedUpgradePlan] = useState<string>('PRO');
  const [planCapabilities, setPlanCapabilities] = useState<PlanCapabilities>(() => {
    try {
      const saved = localStorage.getItem('agent_plan_capabilities');
      if (saved) return resolvePlanCapabilities(localStorage.getItem('agent_shop_plan'), JSON.parse(saved));
    } catch {}
    return resolvePlanCapabilities(localStorage.getItem('agent_shop_plan') || 'TRIAL');
  });
  const [isEditingShopName, setIsEditingShopName] = useState(false);
  const [tempShopName, setTempShopName] = useState('');

  // Platform Branding State (Dynamic from Super Admin)
  const [branding, setBranding] = useState({
    brandName: 'PrintHub Pro',
    domainUrl: 'www.printhubpro.in',
    supportPhone: '+91 84048 32414',
  });

  // Connect Shop Form Inputs (Step 1)
  const [inputShopCode, setInputShopCode] = useState('');
  const [inputPin, setInputPin] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [activationError, setActivationError] = useState<string | null>(null);

  // Printer Selection in Wizard (Step 3)
  const [wizardBwPrinter, setWizardBwPrinter] = useState('Choose a printer...');
  const [wizardColorPrinter, setWizardColorPrinter] = useState('Choose a printer...');
  const [testPrintActive, setTestPrintActive] = useState<string | null>(null);
  const [testPrintMessage, setTestPrintMessage] = useState<string | null>(null);

  // Printers in dashboard
  const [dashBwPrinter, setDashBwPrinter] = useState<string>(() => {
    const saved = localStorage.getItem('agent_dash_bw_printer') || '';
    if (!saved || /imageRUNNER 2006|Epson EcoTank L8050|HP LaserJet Pro|Canon PIXMA G30|HP Smart Tank 580/i.test(saved)) {
      localStorage.removeItem('agent_dash_bw_printer');
      return 'Choose a printer...';
    }
    return saved;
  });
  const [dashColorPrinter, setDashColorPrinter] = useState<string>(() => {
    const saved = localStorage.getItem('agent_dash_color_printer') || '';
    if (!saved || /imageRUNNER 2006|Epson EcoTank L8050|HP LaserJet Pro|Canon PIXMA G30|HP Smart Tank 580/i.test(saved)) {
      localStorage.removeItem('agent_dash_color_printer');
      return 'Choose a printer...';
    }
    return saved;
  });
  const [dashDuplexPrinter, setDashDuplexPrinter] = useState<string>(() => {
    return localStorage.getItem('agent_dash_duplex_printer') || 'Not using this';
  });
  const [dashA3Printer, setDashA3Printer] = useState<string>(() => {
    return localStorage.getItem('agent_dash_a3_printer') || 'Not using this';
  });
  const [dashPhoto4x6Printer, setDashPhoto4x6Printer] = useState<string>(() => {
    return localStorage.getItem('agent_dash_photo4x6_printer') || 'Not using this';
  });

  // Dashboard Controls
  const [isShopOpen, setIsShopOpen] = useState<boolean>(() => {
    const stored = localStorage.getItem('agent_shop_open');
    return stored !== null ? stored === 'true' : true;
  });
  const [paperInkStatus, setPaperInkStatus] = useState<'all_good' | 'low_ink' | 'no_paper'>(() => {
    return (localStorage.getItem('agent_paper_ink_status') as any) || 'all_good';
  });
  const [cashApproval, setCashApproval] = useState<boolean>(() => {
    const stored = localStorage.getItem('agent_cash_approval');
    return stored !== null ? stored === 'true' : false;
  });
  const [paidApproval, setPaidApproval] = useState<boolean>(() => {
    const stored = localStorage.getItem('agent_paid_approval');
    return stored !== null ? stored === 'true' : true;
  });
  const [saveSuccessMsg, setSaveSuccessMsg] = useState(false);

  // Desktop Software Bridge & Live OTA Version Updater State
  const [installedAgentVersion, setInstalledAgentVersion] = useState<string>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('agentVersion') || params.get('version') || 'v3.8.0';
    } catch {
      return 'v3.8.0';
    }
  });
  const [desktopBridgeConnected, setDesktopBridgeConnected] = useState(false);
  const [publicWebUrl, setPublicWebUrl] = useState<string>(() => resolvePublicWebOrigin());
  const [detectedHardwarePrinters, setDetectedHardwarePrinters] = useState<string[]>([]);
  const [detectedDefaultPrinter, setDetectedDefaultPrinter] = useState<string>('');
  const [otaInfo, setOtaInfo] = useState<{
    currentVersion: string;
    minSupportedVersion: string;
    channel: string;
    releaseDate: string;
    releaseNotes: string;
    downloadUrl: string;
    standaloneUrl?: string;
    forceUpdate: boolean;
    hasUpdate: boolean;
    isBelowMinimum: boolean;
    mustUpdate: boolean;
  } | null>(null);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [isInstallingUpdate, setIsInstallingUpdate] = useState(false);
  const [otaStatusMessage, setOtaStatusMessage] = useState<string | null>(null);

  // Refs to prevent closure staleness in polling loop
  const cashApprovalRef = useRef(cashApproval);
  cashApprovalRef.current = cashApproval;
  const paidApprovalRef = useRef(paidApproval);
  paidApprovalRef.current = paidApproval;
  const shopPlanRef = useRef(shopPlan);
  shopPlanRef.current = shopPlan;
  const trialExpiredRef = useRef(trialExpired);
  trialExpiredRef.current = trialExpired;
  const trialPrintsLeftRef = useRef(trialPrintsLeft);
  trialPrintsLeftRef.current = trialPrintsLeft;
  const totalPrintsLimitRef = useRef(totalPrintsLimit);
  totalPrintsLimitRef.current = totalPrintsLimit;
  const knownOrderStatesRef = useRef<Map<string, string>>(new Map());
  const autoPrintedIdsRef = useRef<Set<string>>(new Set());
  const offlinePendingPrintOrdersRef = useRef<Map<string, any>>(new Map());
  const printingInFlightRef = useRef<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'all' | 'cash' | 'online'>('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [soundBoxEnabled, setSoundBoxEnabled] = useState<boolean>(() => {
    return localStorage.getItem('agent_sound_enabled') !== 'false';
  });

  // Sound Synthesizer Bell Chime
  const playChimeBell = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, t); // D5
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.14); // A5
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.7);
    } catch (_) {}
  };

  // Voice Announcement via Web Speech Synthesis (Gated by voiceSoundbox plan capability)
  const announceVoiceAlert = (message: string) => {
    if (!soundBoxEnabled || typeof window === 'undefined') return;
    try {
      playChimeBell();
      if (!planCapabilities.voiceSoundbox || !window.speechSynthesis) return;
      setTimeout(() => {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.rate = 1.05;
        const voices = window.speechSynthesis.getVoices();
        const inVoice = voices.find((v) => v.lang.includes('IN') || v.lang.includes('hi'));
        if (inVoice) utterance.voice = inVoice;
        window.speechSynthesis.speak(utterance);
      }, 200);
    } catch (_) {}
  };

  // Live Orders fetched from backend
  const [todayOrders, setTodayOrders] = useState<any[]>([]);
  const prevOrderCountRef = useRef<number>(0);
  const hasLoadedOrdersRef = useRef<boolean>(false);
  const [todayMetrics, setTodayMetrics] = useState({
    ordersCount: 0,
    pagesCount: 0,
    totalEarned: 0,
    cashAmount: 0,
    onlineAmount: 0,
  });

  // Helper: pick best physical fallback printer when saved value is a fake placeholder or missing
  const FAKE_PLACEHOLDER_PRINTERS = useRef(
    new Set([
      'Canon imageRUNNER 2006 (A4/Legal)',
      'HP LaserJet Pro M128fn (A4)',
      'Epson EcoTank L8050 Series',
      'Canon PIXMA G3000 Series',
      'HP Smart Tank 580',
      'Choose a printer...',
      'Not using this',
    ])
  );

  const pickPreferredPhysicalPrinter = useCallback(
    (printers: string[], defaultName: string): string => {
      if (!printers || printers.length === 0) return '';
      const isVirtual = (n: string) => /print to pdf|xps document|onenote|^fax\b/i.test(n);
      if (defaultName && printers.includes(defaultName) && !isVirtual(defaultName)) {
        return defaultName;
      }
      const firstPhysical = printers.find((p) => !isVirtual(p));
      if (firstPhysical) return firstPhysical;
      if (defaultName && printers.includes(defaultName)) return defaultName;
      return printers[0] || '';
    },
    []
  );

  const getDesktopBridgeBase = useCallback(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('desktop') === '1' && window.location.hostname === '127.0.0.1') {
        return window.location.origin;
      }
    } catch {}
    return 'http://127.0.0.1:41999';
  }, []);

  const activeBridgeBaseRef = useRef<string>(getDesktopBridgeBase());

  const probeDesktopBridge = useCallback(async (): Promise<{
    connected: boolean;
    base: string;
    printers: string[];
    defaultPrinter: string;
  }> => {
    const candidates = Array.from(
      new Set([
        activeBridgeBaseRef.current,
        getDesktopBridgeBase(),
        'http://127.0.0.1:41999',
        'http://127.0.0.1:42000',
        'http://127.0.0.1:42001',
        'http://127.0.0.1:42002',
      ])
    ).filter(Boolean);

    for (const candidate of candidates) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1400);
      try {
        const res = await fetch(`${candidate}/health`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const data = await res.json();
        if (data?.success) {
          activeBridgeBaseRef.current = candidate;
          setDesktopBridgeConnected(true);
          const params = new URLSearchParams(window.location.search);
          const forcedTestVer = params.get('agentVersion');
          if (!forcedTestVer && data.version) {
            setInstalledAgentVersion(String(data.version));
          }
          const names: string[] = Array.isArray(data.printers)
            ? data.printers
                .map((p: any) => (typeof p === 'string' ? p : p?.name))
                .filter(Boolean)
            : [];
          const defName = typeof data.defaultPrinter === 'string' ? data.defaultPrinter : '';
          setDetectedHardwarePrinters(names);
          setDetectedDefaultPrinter(defName);
          const candidateOrigin = data.webUrl || data.apiUrl || '';
          if (candidateOrigin && !/localhost|127\.0\.0\.1/i.test(String(candidateOrigin))) {
            const cleanOrigin = String(candidateOrigin).trim().replace(/\/+$/, '');
            localStorage.setItem('agent_public_web_url', cleanOrigin);
            setPublicWebUrl(cleanOrigin);
          }
          return { connected: true, base: candidate, printers: names, defaultPrinter: defName };
        }
      } catch {
        clearTimeout(timer);
      }
    }

    setDesktopBridgeConnected(false);
    return { connected: false, base: '', printers: [], defaultPrinter: '' };
  }, [getDesktopBridgeBase]);

  // Interactive Order Actions
  const handlePrintNow = useCallback(
    async (order: any, isManual: boolean = true): Promise<boolean> => {
      if (!order) return false;
      if (order.paymentMethod === 'UPI_ONLINE' && order.paymentStatus !== 'PAID') {
        if (isManual) {
          alert('UPI पेमेंट अभी बाकी है! पेमेंट सफल हुए बिना प्रिंट नहीं जाएगा। (UPI Payment Pending: Printing blocked)');
        }
        return false;
      }

      const plan = shopPlanRef.current;
      const printsLeft = trialPrintsLeftRef.current;
      const expired = trialExpiredRef.current;
      const limit = totalPrintsLimitRef.current;

      if ((plan === 'TRIAL' && (printsLeft <= 0 || expired)) || (limit < 50000 && printsLeft <= 0)) {
        announceVoiceAlert('Plan print quota reached. Printing stopped. Please upgrade your subscription plan.');
        if (isManual) {
          alert('दुकान की प्रिंट सीमा / डेमो समाप्त हो चुका है। प्रिंटिंग रोक दी गई है। कृपया प्लान अपग्रेड करें। (Plan Quota Reached. Printing Stopped.)');
          setIsUpgradeModalOpen(true);
        }
        return false;
      }

      const orderId = String(order.orderId || order.id);
      if (printingInFlightRef.current.has(orderId)) return false;
      printingInFlightRef.current.add(orderId);

      try {
        // Resolve simulated demo orders locally
        if (orderId.startsWith('sim-')) {
          setTodayOrders((prev) =>
            prev.map((o) => (o.id === order.id || o.orderId === orderId ? { ...o, status: 'PRINTED' } : o))
          );
          return true;
        }

        // Probe native Windows spooler bridge so even early clicks or non-default ports connect cleanly
        const bridge = await probeDesktopBridge();
        if (!bridge.connected || !bridge.base) {
          if (!isManual) {
            offlinePendingPrintOrdersRef.current.set(orderId, order);
          } else {
            alert(
              'Windows Print Bridge (Desktop Software) अभी चालू नहीं है!\n\n' +
                'कृपया अपने PC पर PrintHub Pro Desktop Software चालू करें (या ऊपर "Download PC Setup" से इंस्टॉल करें) ताकि फाइल सीधे प्रिंटर पर जाए।'
            );
          }
          return false;
        }

        offlinePendingPrintOrdersRef.current.delete(orderId);

        const resolvedBw =
          bridge.printers.length > 0 && !bridge.printers.includes(dashBwPrinter)
            ? pickPreferredPhysicalPrinter(bridge.printers, bridge.defaultPrinter)
            : dashBwPrinter;
        const resolvedColor =
          bridge.printers.length > 0 && !bridge.printers.includes(dashColorPrinter)
            ? resolvedBw
            : dashColorPrinter;

        const targetPrinter =
          order.colorMode === 'COLOR' && planCapabilities.multiPrinter ? resolvedColor : resolvedBw;

        const spoolRes = await fetch(`${bridge.base}/spool-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            orderNumber: order.id,
            customerName: order.customerName,
            customerPhone: order.customerPhone,
            grandTotal: order.grandTotal,
            paymentMethod: order.paymentMethod,
            bwPrinter: resolvedBw,
            colorPrinter: resolvedColor,
            duplexPrinter: dashDuplexPrinter,
            a3Printer: dashA3Printer,
            photo4x6Printer: dashPhoto4x6Printer,
            multiPrinter: planCapabilities.multiPrinter,
            items: order.items || [],
          }),
        });

        const spoolJson = await spoolRes.json().catch(() => null);
        if (!spoolRes.ok || !spoolJson?.success) {
          const errMsg = spoolJson?.error || `Windows Spooler returned HTTP ${spoolRes.status}`;
          if (isManual) {
            alert(`प्रिंट फेल हुआ (Print Failed): ${errMsg}`);
          }
          return false;
        }

        const usedPrinter = spoolJson.printerUsed || targetPrinter || bridge.defaultPrinter || 'Windows Printer';
        setTodayOrders((prev) =>
          prev.map((o) => (o.id === order.id || o.orderId === orderId ? { ...o, status: 'PRINTED' } : o))
        );
        if (plan === 'TRIAL') {
          setTrialPrintsLeft((prev) => {
            const next = Math.max(0, prev - 1);
            localStorage.setItem('agent_trial_prints', String(next));
            return next;
          });
        }
        announceVoiceAlert(`Printing ${order.customerName || 'customer file'} on ${usedPrinter}`);

        await fetch(`/api/v1/public/agent/orders/${orderId}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'PRINTED' }),
        }).catch(() => {});

        return true;
      } catch (err: any) {
        if (isManual) {
          alert(`प्रिंट स्पूल करने में समस्या आई: ${err?.message || 'Bridge communication error'}`);
        }
        return false;
      } finally {
        printingInFlightRef.current.delete(orderId);
      }
    },
    [
      probeDesktopBridge,
      pickPreferredPhysicalPrinter,
      dashBwPrinter,
      dashColorPrinter,
      dashDuplexPrinter,
      dashA3Printer,
      dashPhoto4x6Printer,
      planCapabilities.multiPrinter,
    ]
  );

  const latestHandlePrintNowRef = useRef(handlePrintNow);
  latestHandlePrintNowRef.current = handlePrintNow;

  const handleCancelOrder = async (orderId: string) => {
    setTodayOrders((prev) => prev.filter((o) => o.id !== orderId && o.orderId !== orderId));
    announceVoiceAlert(`Order cancelled and removed from spooler`);
    try {
      await fetch(`/api/v1/public/agent/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'CANCELLED' }),
      });
    } catch (_) {}
  };

  const handleApproveCash = async (orderId: string) => {
    const matchedOrder = todayOrders.find((o) => o.id === orderId || o.orderId === orderId);
    let targetStatus = matchedOrder?.status === 'PRINTED' ? 'PRINTED' : 'QUEUED';

    if (matchedOrder && matchedOrder.status === 'QUEUED') {
      const printedOk = await latestHandlePrintNowRef.current({ ...matchedOrder, paymentStatus: 'PAID' }, true);
      if (printedOk) {
        targetStatus = 'PRINTED';
      }
    }

    setTodayOrders((prev) =>
      prev.map((o) => (o.id === orderId || o.orderId === orderId ? { ...o, paymentStatus: 'PAID', status: targetStatus } : o))
    );
    announceVoiceAlert(targetStatus === 'PRINTED' ? 'Cash payment approved. Job printed.' : 'Cash payment approved.');
    try {
      await fetch(`/api/v1/public/agent/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: 'PAID', status: targetStatus }),
      });
    } catch (_) {}
  };

  const handleSimulateQrOrder = () => {
    const fakeTokens = ['TK-08', 'TK-09', 'TK-10', 'TK-11', 'TK-12'];
    const fakeNames = ['Rahul Sharma', 'Pooja Verma', 'Amit Kumar', 'Sunita Devi'];
    const fakeDocs = ['Aadhaar_Update_Form.pdf', 'College_Assignment_Final.pdf', 'Salary_Slip_Nov.pdf', 'Passport_Photo_8.jpg'];
    const randToken = fakeTokens[Math.floor(Math.random() * fakeTokens.length)];
    const randName = fakeNames[Math.floor(Math.random() * fakeNames.length)];
    const randDoc = fakeDocs[Math.floor(Math.random() * fakeDocs.length)];
    const isColor = Math.random() > 0.6;
    const pages = Math.floor(Math.random() * 4) + 1;
    const amount = pages * (isColor ? 10 : 2);

    const newSimOrder = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      orderId: `sim-${Date.now()}`,
      pickupCode: randToken,
      customerName: randName,
      fileName: randDoc,
      pageCount: pages,
      colorMode: isColor ? 'COLOR' : 'BW',
      paymentMethod: Math.random() > 0.4 ? 'UPI_ONLINE' : 'CASH',
      paymentStatus: 'PAID',
      status: 'QUEUED',
      grandTotal: amount,
      createdAt: new Date().toISOString(),
    };

    setTodayOrders((prev) => [newSimOrder, ...prev]);
    setTodayMetrics((prev) => ({
      ...prev,
      ordersCount: prev.ordersCount + 1,
      pagesCount: prev.pagesCount + pages,
      totalEarned: prev.totalEarned + amount,
      onlineAmount: prev.onlineAmount + amount,
    }));

    announceVoiceAlert(`New QR print order received. Token ${randToken}, ${pages} pages from ${randName}`);
  };

  const getResolvedShopCode = useCallback(() => {
    try {
      const u = JSON.parse(localStorage.getItem('user') || '{}');
      return localStorage.getItem('agent_shop_code') || shopCode || u?.shopCode || '';
    } catch {
      return localStorage.getItem('agent_shop_code') || shopCode || '';
    }
  }, [shopCode]);

  // Live Orders Fetcher
  const fetchOrders = useCallback(async () => {
    try {
      const activeShopCode = getResolvedShopCode();
      const deviceToken = localStorage.getItem('agent_device_token') || '';
      const token = localStorage.getItem('token') || (JSON.parse(localStorage.getItem('user') || '{}')?.token);
      if (!activeShopCode && !token && !deviceToken) return;
      const headers: any = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      if (deviceToken) headers['x-device-token'] = deviceToken;

      const clientDate = new Date().toLocaleDateString('en-CA'); // Local YYYY-MM-DD
      const endpoint = activeShopCode
        ? `/api/v1/public/agent/orders/${encodeURIComponent(activeShopCode)}?date=${encodeURIComponent(clientDate)}`
        : `/api/v1/agent/orders?date=${encodeURIComponent(clientDate)}`;

      const res = await fetch(endpoint, { headers });
      const data = await res.json();

      if (data.success && Array.isArray(data.data)) {
        // Double-guard: filter strictly to today's orders
        const todayOnlyOrders = data.data.filter((o: any) => {
          if (!o.createdAt) return true;
          return new Date(o.createdAt).toLocaleDateString('en-CA') === clientDate;
        });

        const formatted = todayOnlyOrders.map((o: any, idx: number) => {
          const firstItem = o.items?.[0];
          let totalPages = 0;
          let detectedColorMode: 'COLOR' | 'BW' = 'BW';

          if (o.items && Array.isArray(o.items)) {
            o.items.forEach((it: any) => {
              const pCount = (it.pageCount || 1) * (it.copies || 1);
              totalPages += pCount;
              if (it.colorMode === 'COLOR') detectedColorMode = 'COLOR';
            });
          }

          const docName = firstItem?.fileName || firstItem?.originalName || o.customerName || 'Customer_Print.pdf';

          return {
            id: o.orderNumber || o.id,
            orderId: o.id,
            pickupCode: o.pickupCode || (o.orderNumber ? o.orderNumber.slice(-4) : `TK-${String(idx + 1).padStart(2, '0')}`),
            customerName: o.customerName || 'Walk-in Customer',
            customerPhone: o.customerPhone,
            fileName: docName,
            pageCount: totalPages || firstItem?.pageCount || 1,
            colorMode: detectedColorMode,
            paymentMethod: o.paymentMethod || 'COUNTER_CASH',
            paymentStatus: o.paymentStatus || 'PENDING',
            status: o.status || 'QUEUED',
            grandTotal: o.grandTotal || 0,
            createdAt: o.createdAt,
            items: o.items || [],
          };
        });

        setTodayOrders(formatted);

        const totalOrders = formatted.length;
        let pages = 0;
        let earned = 0;
        let cash = 0;
        let online = 0;

        formatted.forEach((o: any) => {
          const isUnpaidUpi = o.paymentMethod === 'UPI_ONLINE' && o.paymentStatus !== 'PAID';
          if (!isUnpaidUpi) {
            earned += o.grandTotal || 0;
            if (o.paymentMethod === 'CASH' || o.paymentMethod === 'COUNTER_CASH') {
              cash += o.grandTotal || 0;
            } else {
              online += o.grandTotal || 0;
            }
          }
          pages += o.pageCount || 1;
        });

        const isFirstSnapshot = !hasLoadedOrdersRef.current;
        const ordersToAnnounce: any[] = [];
        const ordersToAutoPrint: any[] = [];

        formatted.forEach((o: any) => {
          const oid = String(o.orderId || o.id);
          const sig = `${o.status}|${o.paymentStatus}`;
          const prevSig = knownOrderStatesRef.current.get(oid);

          const isCash = o.paymentMethod === 'CASH' || o.paymentMethod === 'COUNTER_CASH';
          const shouldAutoPrint =
            o.status === 'QUEUED' &&
            ((!isCash && !paidApprovalRef.current && o.paymentStatus === 'PAID') ||
              (isCash && !cashApprovalRef.current));

          if (!isFirstSnapshot) {
            if (!prevSig) {
              ordersToAnnounce.push(o);
              if (shouldAutoPrint && !autoPrintedIdsRef.current.has(oid)) {
                ordersToAutoPrint.push(o);
              }
            } else if (prevSig !== sig && shouldAutoPrint && !autoPrintedIdsRef.current.has(oid)) {
              ordersToAnnounce.push(o);
              ordersToAutoPrint.push(o);
            }
          }

          knownOrderStatesRef.current.set(oid, sig);
        });

        if (ordersToAnnounce.length > 0) {
          const latest = ordersToAnnounce[0];
          announceVoiceAlert(
            `New QR print order received. Token ${latest?.pickupCode || ''}, ${latest?.pageCount || 1} pages from ${latest?.customerName || 'Customer'}`
          );
        }

        if (ordersToAutoPrint.length > 0) {
          const quotaBlocked =
            (shopPlanRef.current === 'TRIAL' && (trialPrintsLeftRef.current <= 0 || trialExpiredRef.current)) ||
            (totalPrintsLimitRef.current < 50000 && trialPrintsLeftRef.current <= 0);
          if (!quotaBlocked) {
            ordersToAutoPrint.forEach((o: any) => {
              const oid = String(o.orderId || o.id);
              autoPrintedIdsRef.current.add(oid);
              latestHandlePrintNowRef.current(o, false);
            });
          }
        }

        hasLoadedOrdersRef.current = true;
        prevOrderCountRef.current = totalOrders;

        setTodayMetrics({
          ordersCount: totalOrders,
          pagesCount: pages,
          totalEarned: earned,
          cashAmount: cash,
          onlineAmount: online,
        });
      }
    } catch (_) {}
  }, [getResolvedShopCode, soundBoxEnabled]);

  const refreshShopStatus = useCallback(async () => {
    try {
      const activeShopCode = getResolvedShopCode();
      if (!activeShopCode) return;
      const res = await fetch(
        `/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/status?ts=${Date.now()}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (json.success && json.data) {
        const d = json.data;
        if (typeof d.isShopOpen === 'boolean') {
          setIsShopOpen(d.isShopOpen);
          localStorage.setItem('agent_shop_open', String(d.isShopOpen));
        }
        if (d.shopName) {
          setShopName(d.shopName);
          localStorage.setItem('agent_shop_name', d.shopName);
        }
        if (d.shopCode) {
          setShopCode(d.shopCode);
          localStorage.setItem('agent_shop_code', d.shopCode);
        }
        if (d.plan) {
          setShopPlan(d.plan);
          localStorage.setItem('agent_shop_plan', d.plan);
        }
        const resolvedCaps = resolvePlanCapabilities(d.plan, d.capabilities);
        setPlanCapabilities(resolvedCaps);
        localStorage.setItem('agent_plan_capabilities', JSON.stringify(resolvedCaps));
        if (d.trialHoursLeft) {
          setTrialHoursLeft(d.trialHoursLeft);
          localStorage.setItem('agent_trial_hours', d.trialHoursLeft);
        }
        if (typeof d.trialPrintsLeft === 'number') {
          setTrialPrintsLeft(d.trialPrintsLeft);
          localStorage.setItem('agent_trial_prints', String(d.trialPrintsLeft));
        }
        if (typeof d.totalPrintsLimit === 'number') {
          setTotalPrintsLimit(d.totalPrintsLimit);
          localStorage.setItem('agent_prints_limit', String(d.totalPrintsLimit));
        }
        const expiredFlag = Boolean(d.trialExpired ?? d.isExpired);
        setTrialExpired(expiredFlag);
        localStorage.setItem('agent_trial_expired', String(expiredFlag));
      }
    } catch {}
  }, [getResolvedShopCode]);

  // Detect native Windows Desktop Software Bridge (127.0.0.1:41999 or native desktop origin)
  const checkDesktopBridge = useCallback(async () => {
    await probeDesktopBridge();
  }, [probeDesktopBridge]);

  // Auto-heal placeholder / uninstalled printer names whenever live Windows printers load
  useEffect(() => {
    if (detectedHardwarePrinters.length === 0) return;
    const preferred = pickPreferredPhysicalPrinter(detectedHardwarePrinters, detectedDefaultPrinter);
    if (!preferred) return;

    if (!detectedHardwarePrinters.includes(dashBwPrinter)) {
      setDashBwPrinter(preferred);
      localStorage.setItem('agent_dash_bw_printer', preferred);
    }
    if (!detectedHardwarePrinters.includes(wizardBwPrinter)) {
      setWizardBwPrinter(preferred);
    }
    if (!detectedHardwarePrinters.includes(dashColorPrinter)) {
      const preferredColor =
        detectedHardwarePrinters.find((p) => /epson|pixma|smart tank|color|ink|g\d{4}|l\d{4}/i.test(p)) || preferred;
      setDashColorPrinter(preferredColor);
      localStorage.setItem('agent_dash_color_printer', preferredColor);
    }
    if (!detectedHardwarePrinters.includes(wizardColorPrinter)) {
      const preferredColor =
        detectedHardwarePrinters.find((p) => /epson|pixma|smart tank|color|ink|g\d{4}|l\d{4}/i.test(p)) || preferred;
      setWizardColorPrinter(preferredColor);
    }
  }, [
    detectedHardwarePrinters,
    detectedDefaultPrinter,
    dashBwPrinter,
    dashColorPrinter,
    wizardBwPrinter,
    wizardColorPrinter,
    pickPreferredPhysicalPrinter,
  ]);

  // When Desktop Bridge transitions online, automatically dispatch any queued orders that waited for bridge
  useEffect(() => {
    if (!desktopBridgeConnected || offlinePendingPrintOrdersRef.current.size === 0) return;
    const pending = Array.from(offlinePendingPrintOrdersRef.current.values());
    offlinePendingPrintOrdersRef.current.clear();
    pending.forEach((order) => {
      latestHandlePrintNowRef.current(order, false);
    });
  }, [desktopBridgeConnected]);

  // Poll Cloud OTA Release API & Compare Versions
  const checkForSoftwareUpdates = useCallback(async (manual = false) => {
    if (manual) setIsCheckingUpdate(true);
    try {
      const activeShopCode = getResolvedShopCode();
      const shopParam = activeShopCode ? `&shopCode=${encodeURIComponent(activeShopCode)}` : '';
      const res = await fetch(
        `/api/v1/public/agent/update-check?currentVersion=${encodeURIComponent(installedAgentVersion)}${shopParam}&ts=${Date.now()}`,
        { cache: 'no-store' }
      );
      const json = await res.json();
      if (json.success && json.data) {
        setOtaInfo(json.data);
        if (manual && !json.data.hasUpdate && !json.data.isBelowMinimum) {
          setOtaStatusMessage(`✓ Latest PC Software ${json.data.currentVersion} (${json.data.channel}) up to date.`);
          setTimeout(() => setOtaStatusMessage(null), 4000);
        }
      }
    } catch {
      if (manual) {
        setOtaStatusMessage('Could not reach OTA update server.');
        setTimeout(() => setOtaStatusMessage(null), 3500);
      }
    } finally {
      if (manual) setIsCheckingUpdate(false);
    }
  }, [installedAgentVersion, getResolvedShopCode]);

  const handleInstallSoftwareUpdate = async () => {
    const dlUrl = otaInfo?.downloadUrl || '/downloads/PrintAgent-Setup.exe';
    const inPlaceUrl = otaInfo?.standaloneUrl || otaInfo?.downloadUrl || '/downloads/PrintAgent.exe';
    if (desktopBridgeConnected) {
      setIsInstallingUpdate(true);
      setOtaStatusMessage(`Downloading & auto-installing ${otaInfo?.currentVersion || 'latest update'}...`);
      try {
        const res = await fetch(`${getDesktopBridgeBase()}/update/install`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ downloadUrl: inPlaceUrl }),
        });
        const data = await res.json();
        if (data?.success) {
          setOtaStatusMessage(`✓ Update ${otaInfo?.currentVersion} installing seamlessly! Software will relaunch automatically.`);
          return;
        }
      } catch {
        // Fallback to browser download if bridge refuses/restarts
      } finally {
        setIsInstallingUpdate(false);
      }
    }

    const a = document.createElement('a');
    a.href = dlUrl;
    a.download = dlUrl.split('/').pop() || 'PrintAgent-Setup.exe';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setOtaStatusMessage(`Downloaded ${a.download} (${otaInfo?.currentVersion || 'Latest'}). Run installer to upgrade PC Agent.`);
    setTimeout(() => setOtaStatusMessage(null), 6000);
  };

  // Fetch Super Admin Branding, Initial Shop Status, Settings & Live Orders
  useEffect(() => {
    const activeShopCode = getResolvedShopCode();

    // 1. Fetch Dynamic Branding from Super Admin
    fetch(`/api/v1/saas/superadmin/branding?ts=${Date.now()}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setBranding(json.data);
        }
      })
      .catch(() => {});

    // 2. Fetch Shop Plan & Status immediately + keep synced every 3s & on window focus
    refreshShopStatus();
    checkDesktopBridge();
    checkForSoftwareUpdates(false);
    const statusInterval = setInterval(refreshShopStatus, 3000);
    const otaInterval = setInterval(() => {
      checkDesktopBridge();
      checkForSoftwareUpdates(false);
    }, 10000);
    const onFocusOrPlanChange = () => {
      refreshShopStatus();
      checkForSoftwareUpdates(false);
    };
    window.addEventListener('focus', onFocusOrPlanChange);
    window.addEventListener('plan-change', onFocusOrPlanChange);

    // 3. Fetch Initial Shop Operational Settings from Backend
    if (activeShopCode) {
      fetch(`/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/settings?ts=${Date.now()}`, { cache: 'no-store' })
        .then((res) => res.json())
        .then((json) => {
          if (json.success && json.data) {
            if (json.data.paperInkStatus) {
              setPaperInkStatus(json.data.paperInkStatus);
              localStorage.setItem('agent_paper_ink_status', json.data.paperInkStatus);
            }
            if (typeof json.data.cashApproval === 'boolean') {
              setCashApproval(json.data.cashApproval);
              cashApprovalRef.current = json.data.cashApproval;
              localStorage.setItem('agent_cash_approval', String(json.data.cashApproval));
            }
            if (typeof json.data.paidApproval === 'boolean') {
              setPaidApproval(json.data.paidApproval);
              paidApprovalRef.current = json.data.paidApproval;
              localStorage.setItem('agent_paid_approval', String(json.data.paidApproval));
            }
            if (json.data.bwPrinter && !FAKE_PLACEHOLDER_PRINTERS.current.has(json.data.bwPrinter)) {
              setDashBwPrinter(json.data.bwPrinter);
              localStorage.setItem('agent_dash_bw_printer', json.data.bwPrinter);
            }
            if (json.data.colorPrinter && !FAKE_PLACEHOLDER_PRINTERS.current.has(json.data.colorPrinter)) {
              setDashColorPrinter(json.data.colorPrinter);
              localStorage.setItem('agent_dash_color_printer', json.data.colorPrinter);
            }
            if (json.data.duplexPrinter) {
              setDashDuplexPrinter(json.data.duplexPrinter);
              localStorage.setItem('agent_dash_duplex_printer', json.data.duplexPrinter);
            }
            if (json.data.a3Printer) {
              setDashA3Printer(json.data.a3Printer);
              localStorage.setItem('agent_dash_a3_printer', json.data.a3Printer);
            }
            if (json.data.photo4x6Printer) {
              setDashPhoto4x6Printer(json.data.photo4x6Printer);
              localStorage.setItem('agent_dash_photo4x6_printer', json.data.photo4x6Printer);
            }
          }
        })
        .catch(() => {});
    }

    // 4. Fetch Live Orders immediately & poll at plan-configured interval (0.5s Fast Sync vs 3s Standard)
    const syncMs = planCapabilities.fastSync ? 500 : 3000;
    fetchOrders();
    const ordersInterval = setInterval(fetchOrders, syncMs);
    return () => {
      clearInterval(statusInterval);
      clearInterval(otaInterval);
      clearInterval(ordersInterval);
      window.removeEventListener('focus', onFocusOrPlanChange);
      window.removeEventListener('plan-change', onFocusOrPlanChange);
    };
  }, [fetchOrders, refreshShopStatus, checkDesktopBridge, checkForSoftwareUpdates, getResolvedShopCode, planCapabilities.fastSync, shopCode]);

  // Toggle Shop Open / Closed Status (Manual Shopkeeper Control)
  const handleToggleShopOpen = async () => {
    const nextState = !isShopOpen;
    setIsShopOpen(nextState);
    localStorage.setItem('agent_shop_open', String(nextState));

    announceVoiceAlert(
      nextState
        ? 'Shop opened. Customers can now upload files and place orders.'
        : 'Shop closed. Customer QR uploads are paused.'
    );

    try {
      const activeShopCode = getResolvedShopCode();
      if (!activeShopCode) return;
      await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isShopOpen: nextState }),
      });
    } catch (err) {
      console.error('Failed to update shop open status:', err);
    }
  };

  // Paper & Ink Status Handler
  const handleSetPaperInk = async (status: 'all_good' | 'low_ink' | 'no_paper') => {
    setPaperInkStatus(status);
    localStorage.setItem('agent_paper_ink_status', status);

    const voiceMessages = {
      all_good: 'Paper and ink status set to all good.',
      low_ink: 'Warning: Low ink status activated. Customers will be alerted.',
      no_paper: 'Alert: Out of paper status activated. Customer warnings enabled.',
    };
    announceVoiceAlert(voiceMessages[status]);

    try {
      const activeShopCode = getResolvedShopCode();
      if (!activeShopCode) return;
      await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paperInkStatus: status }),
      });
    } catch (err) {
      console.error('Failed to update paper & ink status:', err);
    }
  };

  // Toggle Counter Approval for Cash (Plan-gated by counterApproval)
  const handleToggleCashApproval = async () => {
    if (!planCapabilities.counterApproval) {
      alert(`Counter Approval is locked on "${shopPlan}" plan. Upgrade to PRO to control manual Cash/Paid approvals.`);
      setIsUpgradeModalOpen(true);
      return;
    }
    const nextVal = !cashApproval;
    setCashApproval(nextVal);
    cashApprovalRef.current = nextVal;
    localStorage.setItem('agent_cash_approval', String(nextVal));

    announceVoiceAlert(
      nextVal
        ? 'Counter approval enabled for cash orders. Manual approval required before printing.'
        : 'Counter approval disabled for cash. Cash orders will auto-print.'
    );

    try {
      const activeShopCode = getResolvedShopCode();
      if (!activeShopCode) return;
      const res = await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cashApproval: nextVal }),
      });
      if (res.status === 403) {
        const json = await res.json().catch(() => null);
        setCashApproval(!nextVal);
        cashApprovalRef.current = !nextVal;
        alert(json?.error || 'Counter Approval requires a higher plan.');
        setIsUpgradeModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to update cash approval:', err);
    }
  };

  // Toggle Counter Approval for Paid (Plan-gated by counterApproval)
  const handleTogglePaidApproval = async () => {
    if (!planCapabilities.counterApproval) {
      alert(`Counter Approval is locked on "${shopPlan}" plan. Upgrade to PRO to control manual Cash/Paid approvals.`);
      setIsUpgradeModalOpen(true);
      return;
    }
    const nextVal = !paidApproval;
    setPaidApproval(nextVal);
    paidApprovalRef.current = nextVal;
    localStorage.setItem('agent_paid_approval', String(nextVal));

    announceVoiceAlert(
      nextVal
        ? 'Counter approval enabled for paid orders. Confirmation required before printing.'
        : 'Zero-click auto-print enabled for online paid orders.'
    );

    try {
      const activeShopCode = getResolvedShopCode();
      if (!activeShopCode) return;
      const res = await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paidApproval: nextVal }),
      });
      if (res.status === 403) {
        const json = await res.json().catch(() => null);
        setPaidApproval(!nextVal);
        paidApprovalRef.current = !nextVal;
        alert(json?.error || 'Counter Approval requires a higher plan.');
        setIsUpgradeModalOpen(true);
      }
    } catch (err) {
      console.error('Failed to update paid approval:', err);
    }
  };

  // Save Settings Button Handler
  const handleSavePrinterSettings = async () => {
    localStorage.setItem('agent_dash_bw_printer', dashBwPrinter);
    localStorage.setItem('agent_dash_color_printer', dashColorPrinter);
    localStorage.setItem('agent_dash_duplex_printer', dashDuplexPrinter);
    localStorage.setItem('agent_dash_a3_printer', dashA3Printer);
    localStorage.setItem('agent_dash_photo4x6_printer', dashPhoto4x6Printer);
    setSaveSuccessMsg(true);
    setTimeout(() => setSaveSuccessMsg(false), 2500);

    announceVoiceAlert('Printer and operational settings saved successfully.');

    try {
      const activeShopCode = getResolvedShopCode();
      if (!activeShopCode) return;
      await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bwPrinter: dashBwPrinter,
          duplexPrinter: dashDuplexPrinter,
          a3Printer: dashA3Printer,
          photo4x6Printer: dashPhoto4x6Printer,
          paperInkStatus,
          ...(planCapabilities.multiPrinter ? { colorPrinter: dashColorPrinter } : {}),
          ...(planCapabilities.counterApproval ? { cashApproval, paidApproval } : {}),
        }),
      });
    } catch (err) {
      console.error('Failed to save printer settings:', err);
    }
  };

  // STEP 1 ACTION: Verify Shop Subscription & Connect
  const handleVerifyAndConnect = async () => {
    setIsVerifying(true);
    setActivationError(null);

    try {
      const res = await fetch('/api/v1/agent/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopCode: inputShopCode.trim(),
          password: inputPin.trim(),
          machineName: 'Windows Counter Spooler',
        }),
      });

      const json = await res.json();
      if (json.success && json.data) {
        // Save authenticated shop details to local persistence
        setShopName(json.data.shopName);
        setShopCode(json.data.shopCode);
        setShopPlan(json.data.plan);
        setTrialHoursLeft(json.data.trialHoursLeft || '24h 00m');
        setTrialPrintsLeft(json.data.trialPrintsLeft ?? 10);
        if (json.data.totalPrintsLimit) setTotalPrintsLimit(json.data.totalPrintsLimit);
        const caps = resolvePlanCapabilities(json.data.plan, json.data.capabilities);
        setPlanCapabilities(caps);
        localStorage.setItem('agent_plan_capabilities', JSON.stringify(caps));
        setTrialExpired(false);
        localStorage.setItem('agent_trial_expired', 'false');
        if (json.data.branding) setBranding(json.data.branding);

        localStorage.setItem('agent_paired', 'true');
        localStorage.setItem('agent_shop_name', json.data.shopName);
        localStorage.setItem('agent_shop_code', json.data.shopCode);
        localStorage.setItem('agent_shop_plan', json.data.plan);
        localStorage.setItem('agent_device_token', json.data.deviceToken);
        localStorage.setItem('agent_trial_hours', json.data.trialHoursLeft || '24h 00m');
        localStorage.setItem('agent_trial_prints', String(json.data.trialPrintsLeft ?? 10));
        localStorage.setItem('agent_prints_limit', String(json.data.totalPrintsLimit || 10));

        setIsActivated(true);
        setWizardStep(2); // Advance to Step 2: Confirm
      } else {
        setActivationError(json.error || 'Failed to connect. Only active shops or 24h trial accounts can use this agent.');
      }
    } catch (err: any) {
      setActivationError('Network error connecting to cloud server. Please ensure backend is running.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDisconnectShop = () => {
    if (confirm('Disconnect this PC from the current shop? You will need to pair again with a valid shop subscription.')) {
      localStorage.removeItem('agent_paired');
      localStorage.removeItem('agent_shop_code');
      localStorage.removeItem('agent_device_token');
      setShopCode('');
      setInputShopCode('');
      setInputPin('');
      setIsActivated(false);
      setWizardStep(1);
      setIsWizardOpen(true);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(shopCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleTestPrint = async (printerName: string) => {
    if (!printerName || printerName === 'Choose a printer...' || printerName === 'Not using this') {
      alert('Please select a printer from the dropdown first.');
      return;
    }
    setTestPrintActive(printerName);
    setTestPrintMessage(`Sending test page to "${printerName}" via Windows Spooler...`);
    try {
      const bridge = await probeDesktopBridge();
      if (!bridge.connected || !bridge.base) {
        setTestPrintMessage(`⚠️ Windows Print Bridge offline! Launch PrintHub Pro Desktop Software to print.`);
        setTimeout(() => {
          setTestPrintActive(null);
          setTestPrintMessage(null);
        }, 4500);
        return;
      }

      const res = await fetch(`${bridge.base}/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          printerName,
          title: `PrintHub Pro Test Slip (${shopCode || 'SHOP'})`,
          bodyText: `PrintHub Pro PC Agent ${installedAgentVersion}\nShop: ${shopName} (${shopCode})\nSelected Printer: ${printerName}\nStatus: Hardware Spool Verified`,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.success) {
        setTestPrintMessage(`✓ Test page spooled to "${data.printerUsed || printerName}"`);
      } else {
        setTestPrintMessage(`✗ Test print failed: ${data?.error || 'Printer unavailable or offline'}`);
      }
    } catch (err: any) {
      setTestPrintMessage(`✗ Could not connect to Windows Spooler (${err?.message || 'Error'})`);
    }
    setTimeout(() => {
      setTestPrintActive(null);
      setTestPrintMessage(null);
    }, 4500);
  };

  const handleSavePrinters = () => {
    if (wizardBwPrinter !== 'Choose a printer...') {
      setDashBwPrinter(wizardBwPrinter);
    }
    if (wizardColorPrinter !== 'Choose a printer...') {
      setDashColorPrinter(wizardColorPrinter);
    }
    setWizardStep(4);
  };

  const handleFinishWizard = () => {
    setIsWizardOpen(false);
  };

  const handleSaveShopName = async () => {
    if (!tempShopName.trim()) {
      setIsEditingShopName(false);
      return;
    }
    const newName = tempShopName.trim();
    setShopName(newName);
    localStorage.setItem('agent_shop_name', newName);
    setIsEditingShopName(false);

    try {
      const activeShopCode = getResolvedShopCode();
      if (!activeShopCode) return;
      await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(activeShopCode)}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopName: newName }),
      });
      announceVoiceAlert(`Shop name updated to ${newName}`);
    } catch (_) {}
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      await Promise.all([fetchOrders(), refreshShopStatus(), checkDesktopBridge(), checkForSoftwareUpdates(false)]);
      await fetch('/api/v1/health').catch(() => {});
    } finally {
      setTimeout(() => setIsSyncing(false), 600);
    }
  };

  const handleUpgradePlan = () => {
    setIsUpgradeModalOpen(true);
  };

  // Filter orders for tab
  const filteredOrders = todayOrders.filter((o) => {
    const isCash = o.paymentMethod === 'CASH' || o.paymentMethod === 'COUNTER_CASH';
    if (activeTab === 'cash') return isCash;
    if (activeTab === 'online') return !isCash;
    return true;
  });

  return (
    <div className="w-screen h-screen flex flex-col bg-[#f4f5f8] overflow-hidden select-none font-sans text-slate-800 relative">
      {/* ========================================================================= */}
      {/* 1. WINDOWS TITLEBAR (Dark #18181f - Matches Screenshot 2)                 */}
      {/* ========================================================================= */}
      <div
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
        className="bg-[#18181f] text-slate-200 px-3.5 py-1.5 flex items-center justify-between text-xs border-b border-slate-800 shrink-0 select-none cursor-default"
      >
        <div className="flex items-center space-x-2">
          {/* Pink square icon */}
          <div className="w-4 h-4 rounded-[4px] bg-gradient-to-tr from-[#f43f5e] to-[#ec4899] flex items-center justify-center text-white text-[9px] shadow-xs">
            <Printer className="w-2.5 h-2.5" />
          </div>
          <span className="font-semibold text-slate-200 text-xs tracking-wide">
            {branding.brandName} — Print Agent
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-indigo-300 font-mono text-[10px] font-bold">
            {installedAgentVersion}
          </span>
          {desktopBridgeConnected ? (
            <span
              className="hidden sm:inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-700/70 text-emerald-300 text-[10px] font-bold"
              title="Native Windows PC Service running on 127.0.0.1:41999"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>PC Bridge Active</span>
            </span>
          ) : (
          <a
            style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
            href={otaInfo?.downloadUrl || '/downloads/PrintAgent-Setup.exe'}
              download="PrintAgent-Setup.exe"
              className="hidden sm:inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-indigo-600/90 hover:bg-indigo-500 text-white text-[10px] font-bold transition"
              title="Install Windows Desktop Software (.exe) for System Tray, Auto-Start & Direct USB Printing"
            >
              <Download className="w-2.5 h-2.5" />
              <span>Download PC Setup ({otaInfo?.currentVersion || 'v3.8.0'})</span>
            </a>
          )}
        </div>

        {/* Window Action Buttons */}
        <div style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties} className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => checkForSoftwareUpdates(true)}
            disabled={isCheckingUpdate}
            className={`px-2.5 py-0.5 rounded text-[11px] font-bold transition border flex items-center space-x-1 ${
              otaInfo?.hasUpdate || otaInfo?.isBelowMinimum
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-400 animate-pulse'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
            title="Check for newer PrintHub Pro Desktop Software releases"
          >
            <RefreshCw className={`w-3 h-3 ${isCheckingUpdate ? 'animate-spin' : ''}`} />
            <span>
              {isCheckingUpdate
                ? 'Checking...'
                : otaInfo?.hasUpdate
                ? `Update ${otaInfo.currentVersion}!`
                : 'Check Updates'}
            </span>
          </button>

          <button
            onClick={() => {
              setWizardStep(1);
              setIsWizardOpen(true);
            }}
            className="px-2.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition border border-slate-700"
          >
            ⚙️ Printer Setup Wizard
          </button>

          <div className="flex items-center space-x-1.5 text-slate-400 pl-2 border-l border-slate-700">
            <button
              onClick={() => {
                try {
                  if ((window as any).chrome?.webview?.postMessage) {
                    (window as any).chrome.webview.postMessage({ type: 'window', action: 'minimize' });
                    return;
                  }
                } catch {}
                if (desktopBridgeConnected) {
                  fetch('http://127.0.0.1:41999/window/minimize', { method: 'POST' }).catch(() => {});
                } else {
                  alert('Print Agent running in background in System Tray.');
                }
              }}
              className="hover:text-white p-1 hover:bg-slate-800 rounded"
              title="Minimize Window"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                try {
                  if ((window as any).chrome?.webview?.postMessage) {
                    (window as any).chrome.webview.postMessage({ type: 'window', action: 'maximize' });
                    return;
                  }
                } catch {}
                if (desktopBridgeConnected) {
                  fetch('http://127.0.0.1:41999/window/maximize', { method: 'POST' }).catch(() => {});
                }
              }}
              className="hover:text-white p-1 hover:bg-slate-800 rounded"
              title="Maximize / Restore"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                try {
                  if ((window as any).chrome?.webview?.postMessage) {
                    (window as any).chrome.webview.postMessage({ type: 'window', action: 'hide' });
                    return;
                  }
                } catch {}
                if (desktopBridgeConnected) {
                  fetch('http://127.0.0.1:41999/window/hide', { method: 'POST' }).catch(() => {});
                } else {
                  alert('Print Agent minimized to Windows System Tray.\nIt will continue running 24/7 in background to auto-print customer jobs.');
                }
              }}
              className="hover:text-rose-400 p-1 hover:bg-rose-950/40 rounded"
              title="Minimize to System Tray"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Live OTA Software Update Banner */}
      {otaInfo && (otaInfo.hasUpdate || otaInfo.isBelowMinimum) && (
        <div
          className={`px-4 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shrink-0 z-40 border-b ${
            otaInfo.mustUpdate
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 border-amber-600'
          }`}
        >
          <div className="flex items-center space-x-2.5 min-w-0">
            <Sparkles className="w-4 h-4 shrink-0" />
            <div className="min-w-0">
              <span className="font-black">
                {otaInfo.mustUpdate ? 'MANDATORY SOFTWARE UPDATE: ' : 'New Desktop Software Update Available: '}
                {installedAgentVersion} → {otaInfo.currentVersion} ({otaInfo.channel})
              </span>
              {otaInfo.releaseNotes && (
                <p className={`text-[11px] font-semibold truncate ${otaInfo.mustUpdate ? 'text-rose-100' : 'text-slate-900/90'}`}>
                  {otaInfo.releaseNotes}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2 shrink-0">
            <button
              type="button"
              onClick={handleInstallSoftwareUpdate}
              disabled={isInstallingUpdate}
              className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-xs flex items-center space-x-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {isInstallingUpdate
                  ? 'Updating...'
                  : desktopBridgeConnected
                  ? `Auto-Update to ${otaInfo.currentVersion}`
                  : `Download ${otaInfo.currentVersion} (.exe)`}
              </span>
            </button>
            <a
              href={otaInfo.standaloneUrl || '/downloads/PrintAgent.exe'}
              download="PrintAgent.exe"
              className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] border transition ${
                otaInfo.mustUpdate
                  ? 'border-white/40 text-white hover:bg-white/10'
                  : 'border-slate-900/30 text-slate-900 hover:bg-black/10'
              }`}
            >
              Portable .exe
            </a>
          </div>
        </div>
      )}

      {otaStatusMessage && (
        <div className="bg-indigo-600 text-white px-4 py-1.5 text-xs font-bold flex items-center justify-between shrink-0 z-40">
          <span>{otaStatusMessage}</span>
          <button onClick={() => setOtaStatusMessage(null)} className="text-indigo-200 hover:text-white text-xs">
            ✕
          </button>
        </div>
      )}

      {/* Test Notification Banner if active */}
      {testPrintMessage && (
        <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between shrink-0 z-40">
          <div className="flex items-center space-x-2">
            <Printer className="w-4 h-4 animate-bounce" />
            <span>{testPrintMessage}</span>
          </div>
          <button onClick={() => setTestPrintMessage(null)} className="text-white hover:text-emerald-200 text-xs">
            ✕
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. MAIN RUNNING AGENT DASHBOARD (Matches Screenshot 2 Exactly)            */}
      {/* ========================================================================= */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5 flex flex-col justify-between">
        <div className="space-y-3.5">
          {/* TOP HEADER BAR */}
          <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            {/* Left: Shop Logo, Shop Name & Online Badge */}
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f43f5e] to-[#ec4899] flex items-center justify-center text-white shadow-xs shrink-0">
                <Printer className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  {isEditingShopName ? (
                    <div className="flex items-center space-x-1.5">
                      <input
                        type="text"
                        value={tempShopName}
                        onChange={(e) => setTempShopName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleSaveShopName();
                          if (e.key === 'Escape') setIsEditingShopName(false);
                        }}
                        className="px-2 py-0.5 text-xs font-bold border border-indigo-400 rounded-md focus:outline-none focus:ring-1 focus:ring-indigo-500 bg-white"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={handleSaveShopName}
                        className="p-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold"
                        title="Save Shop Name"
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingShopName(false)}
                        className="p-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px]"
                        title="Cancel"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="font-black text-sm text-slate-900 tracking-tight">{shopName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setTempShopName(shopName);
                          setIsEditingShopName(true);
                        }}
                        className="text-slate-400 hover:text-indigo-600 transition p-0.5 rounded hover:bg-slate-100"
                        title="Edit Shop Name"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                    </>
                  )}
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold border border-emerald-200 flex items-center space-x-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Agent Online</span>
                  </span>
                </div>
                <div className="flex items-center space-x-1.5 mt-0.5">
                  <span className="font-mono text-xs font-bold text-slate-400">{shopCode}</span>
                  <button
                    onClick={handleCopyCode}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-bold underline"
                  >
                    {copiedCode ? 'Copied ✓' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>

            {/* Center: Dynamic Countdown Quota Badges (100% Backend Connected) */}
            <div className="flex items-center space-x-2.5">
              {/* Plan / Time left pill */}
              <div
                className={`border px-3.5 py-1 rounded-xl text-left min-w-[105px] transition ${
                  shopPlan !== 'TRIAL'
                    ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                    : 'bg-[#fff9ed] border-amber-200/90 text-amber-950'
                }`}
              >
                <span
                  className={`text-[10px] font-semibold block leading-tight ${
                    shopPlan !== 'TRIAL' ? 'text-emerald-800' : 'text-amber-800'
                  }`}
                >
                  {shopPlan !== 'TRIAL' ? 'Active Plan' : 'Time left'}
                </span>
                <span className="text-xs font-black font-mono">
                  {shopPlan !== 'TRIAL' ? `${shopPlan} Plan` : trialHoursLeft}
                </span>
                <div className="w-full h-1 bg-amber-200 rounded-full mt-0.5 overflow-hidden">
                  <div
                    className={`h-full ${shopPlan !== 'TRIAL' ? 'bg-emerald-500 w-full' : 'bg-amber-500'}`}
                    style={
                      shopPlan === 'TRIAL'
                        ? { width: `${Math.min(100, Math.max(10, ((parseInt(trialHoursLeft) || 1) / 24) * 100))}%` }
                        : undefined
                    }
                  />
                </div>
              </div>

              {/* Prints left / Quota pill */}
              <div
                className={`border px-3.5 py-1 rounded-xl text-left min-w-[105px] transition ${
                  shopPlan !== 'TRIAL'
                    ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950'
                    : 'bg-[#fff9ed] border-amber-200/90 text-amber-950'
                }`}
              >
                <span
                  className={`text-[10px] font-semibold block leading-tight ${
                    shopPlan !== 'TRIAL' ? 'text-emerald-800' : 'text-amber-800'
                  }`}
                >
                  {totalPrintsLimit >= 50000 ? 'Print Quota' : 'Prints left'}
                </span>
                <span className="text-xs font-black font-mono">
                  {totalPrintsLimit >= 50000 ? 'Unlimited' : `${trialPrintsLeft} of ${totalPrintsLimit || 10}`}
                </span>
                <div className="w-full h-1 bg-amber-200 rounded-full mt-0.5 overflow-hidden">
                  <div
                    className={`h-full ${shopPlan !== 'TRIAL' ? 'bg-emerald-500' : 'bg-amber-500'}`}
                    style={
                      totalPrintsLimit < 50000
                        ? { width: `${Math.min(100, Math.max(8, (trialPrintsLeft / (totalPrintsLimit || 10)) * 100))}%` }
                        : { width: '100%' }
                    }
                  />
                </div>
              </div>

              {/* Upgrade Button */}
              <button
                type="button"
                onClick={() => setIsUpgradeModalOpen(true)}
                className={`px-4 py-2 font-black text-xs rounded-xl shadow-xs transition flex items-center space-x-1.5 ${
                  shopPlan !== 'TRIAL'
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                    : 'bg-[#df8a1a] hover:bg-[#c9780e] text-white animate-pulse'
                }`}
                title={shopPlan !== 'TRIAL' ? 'Change or extend subscription plan' : 'Upgrade to Pro Plan for unlimited prints'}
              >
                <span>{shopPlan !== 'TRIAL' ? 'Plan Details' : 'Upgrade'}</span>
                <Sparkles className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Right: Sync Status, Voice Box, Sync Now & Shop Open Toggle */}
            <div className="flex items-center space-x-2.5 sm:space-x-3.5">
              <span
                className={`text-xs font-bold hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border ${
                  planCapabilities.fastSync
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
                title={planCapabilities.fastSync ? 'Ultra-fast 0.5s (500ms) cloud sync active' : 'Standard 3s sync · Upgrade to PRO for 0.5s instant sync'}
              >
                <Zap className={`w-3 h-3 ${planCapabilities.fastSync ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>{planCapabilities.fastSync ? '0.5s Fast Sync' : '3s Sync'}</span>
              </span>

              {/* Sound Box Voice Announcement Toggle */}
              <button
                type="button"
                onClick={() => {
                  const next = !soundBoxEnabled;
                  setSoundBoxEnabled(next);
                  localStorage.setItem('agent_sound_enabled', String(next));
                  if (next) announceVoiceAlert('Sound Box Active. Voice alerts enabled.');
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center space-x-1.5 transition shadow-2xs ${
                  soundBoxEnabled
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200'
                }`}
                title={
                  planCapabilities.voiceSoundbox
                    ? 'Hindi & English Spoken Voice Soundbox active'
                    : 'Bell Chime alerts active (Upgrade to PRO for Hindi & English Spoken Voice)'
                }
              >
                {soundBoxEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span>
                  {!soundBoxEnabled
                    ? 'Sound Muted'
                    : planCapabilities.voiceSoundbox
                    ? 'Voice Box ON'
                    : 'Chime ON'}
                </span>
                {!planCapabilities.voiceSoundbox && (
                  <span className="px-1 py-0.2 bg-amber-200/80 text-amber-900 text-[8px] font-black rounded uppercase">
                    Beepy
                  </span>
                )}
              </button>

              <button
                onClick={handleSyncNow}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition shadow-2xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-blue-600' : 'text-slate-500'}`} />
                <span>Sync Now</span>
              </button>

              {/* Shop Open Switch (Green Toggle) */}
              <div className="flex items-center space-x-2 pl-3 border-l border-slate-200">
                <div className="text-right select-none">
                  <span className="text-[10px] text-slate-400 block leading-tight">Customers can order?</span>
                  <span className={`text-xs font-black transition-colors ${isShopOpen ? 'text-emerald-700' : 'text-slate-600'}`}>
                    {isShopOpen ? 'Shop Open' : 'Shop Closed'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleToggleShopOpen}
                  className={`w-12 h-6 rounded-full transition-colors duration-200 p-0.5 flex items-center cursor-pointer shadow-inner ${
                    isShopOpen ? 'bg-emerald-500 justify-end' : 'bg-slate-300 justify-start'
                  }`}
                  title={isShopOpen ? 'Shop is Open (Click to pause customer orders)' : 'Shop is Closed (Click to open)'}
                >
                  <div className="w-5 h-5 rounded-full bg-white shadow-md transform transition-transform" />
                </button>
              </div>

              {/* Disconnect Shop */}
              <button
                onClick={handleDisconnectShop}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                title="Disconnect / Switch Shop"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

        {/* TWO COLUMN WORKSPACE (Left: Hardware & Settings, Right: Stats & Orders) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3.5">
          {/* ========================================================================= */}
          {/* LEFT COLUMN (5 Cols): Printers Mapping + QR + Paper/Ink                   */}
          {/* ========================================================================= */}
          <div className="lg:col-span-5 flex flex-col gap-3.5 lg:overflow-y-auto pr-0.5">
              {/* Printers Card */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <h3 className="font-black text-sm text-slate-900">Printers</h3>
                    <p className="text-[11px] text-slate-400">Which printer does what</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-slate-500">
                      {dashBwPrinter !== 'Choose a printer...' && dashColorPrinter !== 'Choose a printer...'
                        ? '2 of 2 ready'
                        : '0 of 2 ready'}
                    </span>
                    <button
                      onClick={handleSyncNow}
                      className="p-1 rounded-lg hover:bg-slate-100 text-slate-400"
                      title="Rescan Local Printers"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Black & White Row */}
                <div className="p-3 rounded-xl border border-amber-200/90 bg-[#fffdfa] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2 font-bold text-slate-800">
                      <Printer className="w-4 h-4 text-slate-600" />
                      <div>
                        <span>Black & White</span>
                        <span className="text-[10px] text-slate-400 block font-normal">A4 / Legal</span>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                      Normal
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      value={dashBwPrinter}
                      onChange={(e) => {
                        setDashBwPrinter(e.target.value);
                        localStorage.setItem('agent_dash_bw_printer', e.target.value);
                      }}
                      className="flex-1 p-2 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-400"
                    >
                      <option value="Choose a printer...">
                        {detectedHardwarePrinters.length === 0
                          ? 'Detecting PC printers (Start Desktop App)...'
                          : 'Choose a printer...'}
                      </option>
                      {detectedHardwarePrinters.map((p) => (
                        <option key={`hw-bw-${p}`} value={p}>
                          {p === detectedDefaultPrinter ? `${p} (Windows Default)` : p}
                        </option>
                      ))}
                      {dashBwPrinter !== 'Choose a printer...' &&
                        detectedHardwarePrinters.length > 0 &&
                        !detectedHardwarePrinters.includes(dashBwPrinter) && (
                          <option value={dashBwPrinter}>{dashBwPrinter}</option>
                        )}
                    </select>
                    <button
                      onClick={() => handleTestPrint(dashBwPrinter)}
                      className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-indigo-700 shadow-2xs"
                      title="Print Test Page"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setWizardStep(3);
                        setIsWizardOpen(true);
                      }}
                      className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 shadow-2xs"
                      title="Printer Wizard"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Color Row */}
                <div className={`p-3 rounded-xl border space-y-2 ${
                  planCapabilities.multiPrinter
                    ? 'border-amber-200/90 bg-[#fffdfa]'
                    : 'border-slate-200 bg-slate-50/90'
                }`}>
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2 font-bold text-slate-800">
                      <Printer className={`w-4 h-4 ${planCapabilities.multiPrinter ? 'text-[#ec4899]' : 'text-slate-400'}`} />
                      <div>
                        <span className="flex items-center gap-1.5">
                          <span>Color</span>
                          {!planCapabilities.multiPrinter && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase">
                              <Lock className="w-2.5 h-2.5" /> PRO+
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] text-slate-400 block font-normal">A4 color</span>
                      </div>
                    </div>
                    {planCapabilities.multiPrinter ? (
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                        Normal
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setIsUpgradeModalOpen(true)}
                        className="px-2 py-0.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black transition"
                      >
                        Unlock Multi-Printer
                      </button>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <select
                      disabled={!planCapabilities.multiPrinter}
                      value={dashColorPrinter}
                      onChange={(e) => {
                        setDashColorPrinter(e.target.value);
                        localStorage.setItem('agent_dash_color_printer', e.target.value);
                      }}
                      className="flex-1 p-2 rounded-lg border border-amber-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-400 disabled:bg-slate-100 disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed"
                    >
                      <option value="Choose a printer...">
                        {detectedHardwarePrinters.length === 0
                          ? 'Detecting PC printers (Start Desktop App)...'
                          : 'Choose a printer...'}
                      </option>
                      {detectedHardwarePrinters.map((p) => (
                        <option key={`hw-col-${p}`} value={p}>
                          {p === detectedDefaultPrinter ? `${p} (Windows Default)` : p}
                        </option>
                      ))}
                      {dashColorPrinter !== 'Choose a printer...' &&
                        detectedHardwarePrinters.length > 0 &&
                        !detectedHardwarePrinters.includes(dashColorPrinter) && (
                          <option value={dashColorPrinter}>{dashColorPrinter}</option>
                        )}
                    </select>
                    <button
                      type="button"
                      disabled={!planCapabilities.multiPrinter}
                      onClick={() => handleTestPrint(dashColorPrinter)}
                      className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-indigo-700 shadow-2xs disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Print Test Page"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!planCapabilities.multiPrinter) {
                          setIsUpgradeModalOpen(true);
                          return;
                        }
                        setWizardStep(3);
                        setIsWizardOpen(true);
                      }}
                      className="p-2 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 shadow-2xs"
                      title="Printer Wizard"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Active Specialty Printer Slots: Duplex, A3, 4x6 Photo */}
                <div className="space-y-2 pt-1 text-xs">
                  {[
                    {
                      key: 'duplex',
                      label: 'Duplex',
                      sub: 'Mode Auto',
                      value: dashDuplexPrinter,
                      storageKey: 'agent_dash_duplex_printer',
                      setter: setDashDuplexPrinter,
                    },
                    {
                      key: 'a3',
                      label: 'A3',
                      sub: 'A3 size',
                      value: dashA3Printer,
                      storageKey: 'agent_dash_a3_printer',
                      setter: setDashA3Printer,
                    },
                    {
                      key: 'photo4x6',
                      label: '4×6 Photo',
                      sub: '4×6 photo',
                      value: dashPhoto4x6Printer,
                      storageKey: 'agent_dash_photo4x6_printer',
                      setter: setDashPhoto4x6Printer,
                    },
                  ].map((slot) => (
                    <div
                      key={slot.key}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-slate-700 font-semibold">
                          {slot.label} <span className="text-slate-400 font-normal">{slot.sub}</span>
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            slot.value && slot.value !== 'Not using this'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-200/70 text-slate-500'
                          }`}
                        >
                          {slot.value && slot.value !== 'Not using this' ? 'Active' : 'Optional'}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1.5">
                        <select
                          value={slot.value}
                          onChange={(e) => {
                            slot.setter(e.target.value);
                            localStorage.setItem(slot.storageKey, e.target.value);
                          }}
                          className="flex-1 p-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                        >
                          <option value="Not using this">Not using this</option>
                          {detectedHardwarePrinters.map((p) => (
                            <option key={`${slot.key}-${p}`} value={p}>
                              {p} (Detected)
                            </option>
                          ))}
                          {slot.value !== 'Not using this' &&
                            !detectedHardwarePrinters.includes(slot.value) && (
                              <option value={slot.value}>{slot.value}</option>
                            )}
                        </select>
                        <button
                          type="button"
                          disabled={!slot.value || slot.value === 'Not using this'}
                          onClick={() => handleTestPrint(slot.value)}
                          className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
                          title={`Test ${slot.label} Printer`}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Footer Save Settings */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">
                    {saveSuccessMsg ? (
                      <span className="text-emerald-600 font-bold flex items-center space-x-1">
                        <span>✓ Settings Saved to Cloud & Agent</span>
                      </span>
                    ) : dashBwPrinter === 'Choose a printer...' ? (
                      'Black & White needs a printer'
                    ) : (
                      'Printers configured and ready'
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={handleSavePrinterSettings}
                    className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition shadow-xs flex items-center space-x-1"
                  >
                    <span>Save Settings</span>
                  </button>
                </div>
              </div>

              {/* Bottom Row of Left: Your Shop QR + Paper & Ink Warnings */}
              <div className="grid grid-cols-2 gap-3.5">
                {/* Your Shop QR Card */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="w-16 h-16 bg-white rounded-xl p-1 border border-slate-200 mb-2 overflow-hidden">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(
                          `${resolvePublicWebOrigin(publicWebUrl)}/?portal=customer&shop=${encodeURIComponent(
                            getResolvedShopCode() || shopCode || 'SHOP'
                          )}`
                        )}`}
                        alt="Shop QR"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <h4 className="font-bold text-xs text-slate-900">Your Shop QR</h4>
                    <p className="text-[10px] text-slate-400 leading-tight mt-0.5">
                      Customers scan it to send files
                    </p>
                    <p className="text-[9px] font-mono text-indigo-600 truncate mt-1" title={`${resolvePublicWebOrigin(publicWebUrl)}/?portal=customer&shop=${getResolvedShopCode() || shopCode}`}>
                      {`${resolvePublicWebOrigin(publicWebUrl).replace(/^https?:\/\//i, '')}/?portal=customer&shop=${getResolvedShopCode() || shopCode}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsStandeeModalOpen(true)}
                    className="text-blue-600 hover:text-blue-800 text-[11px] font-bold underline mt-2 block text-left"
                  >
                    Download Poster
                  </button>
                </div>

                {/* Paper & Ink Status Card */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900">Paper & Ink</h4>
                    <p className="text-[10px] text-slate-400 leading-tight mb-2">
                      Customers see this warning
                    </p>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        type="button"
                        onClick={() => handleSetPaperInk('all_good')}
                        className={`px-1 py-1 rounded-lg text-[10px] font-bold text-center transition flex flex-col items-center justify-center ${
                          paperInkStatus === 'all_good'
                            ? 'bg-emerald-100 text-emerald-900 border-2 border-emerald-500 shadow-xs ring-1 ring-emerald-300'
                            : 'text-slate-600 hover:bg-slate-50 border border-slate-200'
                        }`}
                        title="Everything normal: customers can print without warnings"
                      >
                        <span>All good</span>
                        {paperInkStatus === 'all_good' && <span className="text-[8px] font-extrabold text-emerald-700">✓ Active</span>}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetPaperInk('low_ink')}
                        className={`px-1 py-1 rounded-lg text-[10px] font-bold text-center transition flex flex-col items-center justify-center ${
                          paperInkStatus === 'low_ink'
                            ? 'bg-amber-100 text-amber-900 border-2 border-amber-500 shadow-xs ring-1 ring-amber-300'
                            : 'text-slate-600 hover:bg-slate-50 border border-slate-200'
                        }`}
                        title="Alert customers: color or photo prints might be slower"
                      >
                        <span>Low ink</span>
                        {paperInkStatus === 'low_ink' && <span className="text-[8px] font-extrabold text-amber-700">⚠️ Active</span>}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetPaperInk('no_paper')}
                        className={`px-1 py-1 rounded-lg text-[10px] font-bold text-center transition flex flex-col items-center justify-center ${
                          paperInkStatus === 'no_paper'
                            ? 'bg-rose-100 text-rose-900 border-2 border-rose-500 shadow-xs ring-1 ring-rose-300'
                            : 'text-slate-600 hover:bg-slate-50 border border-slate-200'
                        }`}
                        title="Alert customers: printer out of paper"
                      >
                        <span>No paper</span>
                        {paperInkStatus === 'no_paper' && <span className="text-[8px] font-extrabold text-rose-700">🚫 Alert</span>}
                      </button>
                    </div>
                  </div>

                  {/* Counter Approval */}
                  <div className="pt-2 border-t border-slate-100 mt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-800 block">
                        Counter Approval
                      </span>
                      {!planCapabilities.counterApproval && (
                        <button
                          type="button"
                          onClick={() => setIsUpgradeModalOpen(true)}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-800 text-[8px] font-black uppercase"
                        >
                          <Lock className="w-2.5 h-2.5" /> PRO+
                        </button>
                      )}
                    </div>
                    <span className="text-[9px] text-slate-400 block mb-1.5">
                      {planCapabilities.counterApproval ? 'Ask me before printing' : 'Locked in current plan — upgrade to toggle'}
                    </span>
                    <div className={`flex items-center space-x-4 text-[11px] font-semibold ${planCapabilities.counterApproval ? 'text-slate-700' : 'text-slate-400 opacity-75'}`}>
                      <div
                        className="flex items-center space-x-1.5 cursor-pointer select-none"
                        onClick={handleToggleCashApproval}
                        title={cashApproval ? "Cash approval ON: Cash orders require approval" : "Cash approval OFF: Cash orders auto-spool"}
                      >
                        <span className={cashApproval ? 'font-bold text-indigo-700' : 'text-slate-600'}>Cash</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleCashApproval();
                          }}
                          className={`w-8 h-4.5 rounded-full transition p-0.5 flex items-center ${
                            cashApproval ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
                          }`}
                        >
                          <div className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                        </button>
                      </div>
                      <div
                        className="flex items-center space-x-1.5 cursor-pointer select-none"
                        onClick={handleTogglePaidApproval}
                        title={paidApproval ? "Paid approval ON: Paid orders require click to print" : "Paid approval OFF: Online paid orders auto-print immediately"}
                      >
                        <span className={paidApproval ? 'font-bold text-indigo-700' : 'text-slate-600'}>Paid</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTogglePaidApproval();
                          }}
                          className={`w-8 h-4.5 rounded-full transition p-0.5 flex items-center ${
                            paidApproval ? 'bg-indigo-600 justify-end' : 'bg-slate-300 justify-start'
                          }`}
                        >
                          <div className="w-3.5 h-3.5 rounded-full bg-white shadow-xs" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* RIGHT COLUMN (7 Cols): 4 KPIs + Action Buttons + Today's Orders           */}
            {/* ========================================================================= */}
            <div className="lg:col-span-7 flex flex-col gap-3 min-h-0">
              {/* Top 4 KPI Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
                <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold block">Orders today</span>
                  <span className="text-xl font-black text-slate-900 font-mono mt-0.5 block">
                    {todayMetrics.ordersCount}
                  </span>
                  <span className="text-[10px] text-slate-400">{todayMetrics.pagesCount} pages</span>
                </div>

                <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold block">Total earned</span>
                  <span className="text-xl font-black text-blue-700 font-mono mt-0.5 block">
                    ₹{todayMetrics.totalEarned}
                  </span>
                  <span className="text-[10px] text-slate-400">{todayMetrics.ordersCount} orders printed</span>
                </div>

                <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold block">Cash</span>
                  <span className="text-xl font-black text-slate-900 font-mono mt-0.5 block">
                    ₹{todayMetrics.cashAmount}
                  </span>
                  <span className="text-[10px] text-slate-400">at the counter</span>
                </div>

                <div className="bg-white p-3 rounded-2xl border border-slate-200/90 shadow-xs">
                  <span className="text-[10px] text-slate-400 font-bold block">Online</span>
                  <span className="text-xl font-black text-slate-900 font-mono mt-0.5 block">
                    ₹{todayMetrics.onlineAmount}
                  </span>
                  <span className="text-[10px] text-slate-400">to your account</span>
                </div>
              </div>

              {/* Action Buttons: WhatsApp Report + Save PDF + Simulate QR */}
              <div className="flex items-center justify-end space-x-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSimulateQrOrder}
                  className="px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 shadow-xs transition"
                  title="Simulate incoming customer QR order to test voice alert & queue"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>+ Test QR Order</span>
                </button>
                <button
                  onClick={() => {
                    const text = `Shop: ${shopName}\nToday's Orders: ${todayMetrics.ordersCount}\nTotal Earned: ₹${todayMetrics.totalEarned}`;
                    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                  }}
                  className="px-4 py-2 bg-[#128c7e] hover:bg-[#075e54] text-white font-bold text-xs rounded-xl flex items-center space-x-1.5 shadow-xs transition"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp report</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-white border border-slate-200/90 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl flex items-center space-x-1.5 shadow-2xs transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Save as PDF</span>
                </button>
              </div>

              {/* Today's Orders Queue Section */}
              <div className="flex-1 min-h-[260px] bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col min-h-0">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5 shrink-0">
                  <div className="text-xs">
                    <strong className="text-slate-900 font-black">Today's Orders</strong>
                    <span className="text-slate-400 text-[11px] ml-2">
                      {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })} · Click an order number for file details
                    </span>
                  </div>

                  {/* Filter Tabs matching Screenshot 2 */}
                  <div className="flex items-center space-x-1.5 text-xs font-semibold">
                    <button
                      onClick={() => setActiveTab('all')}
                      className={`px-3 py-1 rounded-full transition ${
                        activeTab === 'all'
                          ? 'bg-[#ede9fe] text-[#6d28d9] font-bold'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      All {todayOrders.length}
                    </button>
                    <button
                      onClick={() => setActiveTab('cash')}
                      className={`px-3 py-1 rounded-full transition ${
                        activeTab === 'cash'
                          ? 'bg-[#ede9fe] text-[#6d28d9] font-bold'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      Cash {todayOrders.filter((o) => o.paymentMethod === 'CASH' || o.paymentMethod === 'COUNTER_CASH').length}
                    </button>
                    <button
                      onClick={() => setActiveTab('online')}
                      className={`px-3 py-1 rounded-full transition ${
                        activeTab === 'online'
                          ? 'bg-[#ede9fe] text-[#6d28d9] font-bold'
                          : 'text-slate-500 hover:bg-slate-100'
                      }`}
                    >
                      Online {todayOrders.filter((o) => o.paymentMethod !== 'CASH' && o.paymentMethod !== 'COUNTER_CASH').length}
                    </button>
                  </div>
                </div>

                {/* Orders Table Column Headers (Always visible like Screenshot 2) */}
                <div className="overflow-x-auto flex-1 min-h-0 flex flex-col mt-1">
                  <div className="min-w-[540px] flex-1 min-h-0 flex flex-col">
                    <div className="grid grid-cols-12 text-[11px] font-bold text-slate-500 border-b border-slate-100 py-2.5 px-2 shrink-0">
                      <div className="col-span-3">Token & Order</div>
                      <div className="col-span-4">Document & Pages</div>
                      <div className="col-span-2">Mode & Amt</div>
                      <div className="col-span-1">Time</div>
                      <div className="col-span-2 text-right">Actions</div>
                    </div>

                    {/* Orders List or Empty State */}
                    {filteredOrders.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center py-6 space-y-1.5 text-center min-h-[140px]">
                        <h4 className="font-bold text-slate-700 text-sm">No orders yet today</h4>
                        <p className="text-xs text-slate-400">Customer jobs uploaded via QR code will show up and announce here automatically.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-100 text-xs overflow-y-auto flex-1 min-h-0">
                        {filteredOrders.map((o, idx) => (
                          <div key={idx} className="py-2.5 grid grid-cols-12 items-center hover:bg-slate-50 px-2 rounded-lg transition">
                            <div className="col-span-3">
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-mono font-black text-[10px] mr-1.5 border border-blue-200">
                                {o.pickupCode || `TK-${String(idx + 1).padStart(2, '0')}`}
                              </span>
                              <span className="font-mono font-bold text-slate-700 text-[11px]">
                                {o.id || `ORD-${idx + 1}`}
                              </span>
                            </div>
                            <div className="col-span-4">
                              <span className="font-bold text-slate-800 block truncate">
                                {o.fileName || o.customerName || 'Customer_Print.pdf'}
                              </span>
                              <span className="text-[10px] text-slate-400 flex items-center space-x-1">
                                <span>{o.pageCount || 1} pgs · A4</span>
                                <span>•</span>
                                <span className={o.colorMode === 'COLOR' ? 'text-pink-600 font-bold' : 'text-slate-500 font-bold'}>
                                  {o.colorMode === 'COLOR' ? 'Color' : 'B&W'}
                                </span>
                              </span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-slate-800 font-black block">
                                ₹{o.grandTotal || 2}
                              </span>
                              <span className={`text-[10px] font-bold ${o.paymentStatus === 'PAID' ? 'text-emerald-600' : o.paymentMethod === 'UPI_ONLINE' ? 'text-rose-600' : 'text-amber-600'}`}>
                                {o.paymentMethod === 'CASH' || o.paymentMethod === 'COUNTER_CASH'
                                  ? 'Cash'
                                  : o.paymentStatus === 'PAID'
                                  ? 'UPI Paid ✓'
                                  : 'UPI Unpaid 🔒'}
                              </span>
                            </div>
                            <div className="col-span-1 text-slate-400 text-[10px]">
                              {o.createdAt ? new Date(o.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Now'}
                            </div>
                            <div className="col-span-2 text-right flex items-center justify-end space-x-1.5">
                              {o.paymentMethod === 'UPI_ONLINE' && o.paymentStatus !== 'PAID' ? (
                                <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 text-[10px] font-bold border border-rose-200">
                                  🔒 Unpaid
                                </span>
                              ) : o.status === 'PRINTED' ? (
                                <button
                                  type="button"
                                  onClick={() => handlePrintNow(o)}
                                  className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200 transition"
                                  title="Reprint this file"
                                >
                                  Reprint ↺
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handlePrintNow(o)}
                                  className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold shadow-xs transition"
                                  title="Send directly to printer"
                                >
                                  Print ⚡
                                </button>
                              )}
                              {(o.paymentMethod === 'CASH' || o.paymentMethod === 'COUNTER_CASH') && o.paymentStatus !== 'PAID' && (
                                <button
                                  type="button"
                                  onClick={() => handleApproveCash(o.orderId || o.id)}
                                  className="px-1.5 py-0.5 rounded bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold"
                                  title="Approve Cash Collection"
                                >
                                  ₹
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleCancelOrder(o.orderId || o.id)}
                                className="p-1 rounded text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition"
                                title="Abort / Remove"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM FOOTER BAR (Dynamic Domain from Super Admin) */}
        <div className="border-t border-slate-200/90 pt-2 pb-1 flex flex-wrap items-center justify-between text-xs text-slate-500 shrink-0 gap-2">
          <div className="flex items-center space-x-1.5">
            <span>Files: Server 0 deleted, 0 other ·</span>
            <strong className="text-slate-700 font-semibold">
              This PC 0 locked, delete tonight at 11:59 PM
            </strong>
            <button
              onClick={() => alert('Files are automatically wiped every night at 11:59 PM to guarantee customer privacy.')}
              className="text-blue-600 hover:text-blue-800 font-bold underline ml-1"
            >
              Details
            </button>
          </div>

          <a
            href={`https://${branding.domainUrl}`}
            target="_blank"
            rel="noreferrer"
            className="font-bold text-blue-600 hover:text-blue-800 underline"
          >
            {branding.domainUrl}
          </a>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. 4-STEP POPUP SETUP WIZARD MODAL (Matches Screenshot 1 Exactly!)        */}
      {/* ========================================================================= */}
      {isWizardOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="relative bg-white rounded-3xl shadow-2xl overflow-hidden max-w-4xl w-full flex flex-col md:flex-row border border-slate-200/60 max-h-[92vh]">
            {/* Close Button (only if already activated) */}
            {isActivated && (
              <button
                onClick={() => setIsWizardOpen(false)}
                className="absolute top-4 right-4 z-20 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition"
                title="Close Wizard"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            {/* LEFT DARK NAVY COLUMN (Exact match to Screenshot 1) */}
            <div className="w-full md:w-72 bg-[#121528] text-white p-8 flex flex-col justify-between shrink-0 select-none">
              <div className="space-y-8">
                {/* Brand */}
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f43f5e] to-[#ec4899] flex items-center justify-center text-white shadow-md">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-black text-sm tracking-wide text-white">{branding.brandName}</h2>
                    <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                      PRINT AGENT
                    </span>
                  </div>
                </div>

                {/* 4 Steps Stepper with Vertical Connecting Line Segments */}
                <div className="relative pl-2 space-y-7 text-xs font-semibold">
                  {/* Segment 1: Step 1 to Step 2 */}
                  <div
                    className={`absolute left-[19px] top-[14px] h-[36px] w-[2px] transition-colors ${
                      wizardStep > 1 ? 'bg-[#10b981]' : 'bg-slate-700/60'
                    }`}
                  />
                  {/* Segment 2: Step 2 to Step 3 */}
                  <div
                    className={`absolute left-[19px] top-[56px] h-[36px] w-[2px] transition-colors ${
                      wizardStep > 2 ? 'bg-[#10b981]' : 'bg-slate-700/60'
                    }`}
                  />
                  {/* Segment 3: Step 3 to Step 4 */}
                  <div
                    className={`absolute left-[19px] top-[98px] h-[36px] w-[2px] transition-colors ${
                      wizardStep > 3 ? 'bg-[#10b981]' : 'bg-slate-700/60'
                    }`}
                  />

                  {/* Step 1: Connect shop */}
                  <div className="relative z-10 flex items-center space-x-3.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 shadow-sm ${
                        wizardStep > 1
                          ? 'bg-[#10b981] text-white'
                          : wizardStep === 1
                          ? 'bg-white text-slate-900 ring-2 ring-blue-500'
                          : 'border border-slate-600 bg-[#121528] text-slate-400'
                      }`}
                    >
                      {wizardStep > 1 ? '✓' : '1'}
                    </div>
                    <span className={wizardStep === 1 ? 'text-white font-bold text-sm' : 'text-slate-300'}>
                      Connect shop
                    </span>
                  </div>

                  {/* Step 2: Confirm */}
                  <div className="relative z-10 flex items-center space-x-3.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 shadow-sm ${
                        wizardStep > 2
                          ? 'bg-[#10b981] text-white'
                          : wizardStep === 2
                          ? 'bg-white text-slate-900 ring-2 ring-blue-500'
                          : 'border border-slate-600 bg-[#121528] text-slate-400'
                      }`}
                    >
                      {wizardStep > 2 ? '✓' : '2'}
                    </div>
                    <span className={wizardStep === 2 ? 'text-white font-bold text-sm' : 'text-slate-300'}>
                      Confirm
                    </span>
                  </div>

                  {/* Step 3: Choose printers */}
                  <div className="relative z-10 flex items-center space-x-3.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 shadow-sm ${
                        wizardStep > 3
                          ? 'bg-[#10b981] text-white'
                          : wizardStep === 3
                          ? 'bg-white text-slate-900 ring-2 ring-blue-500'
                          : 'border border-slate-600 bg-[#121528] text-slate-400'
                      }`}
                    >
                      {wizardStep > 3 ? '✓' : '3'}
                    </div>
                    <span className={wizardStep === 3 ? 'text-white font-bold text-sm' : 'text-slate-400'}>
                      Choose printers
                    </span>
                  </div>

                  {/* Step 4: Ready */}
                  <div className="relative z-10 flex items-center space-x-3.5">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 shadow-sm ${
                        wizardStep === 4
                          ? 'bg-[#10b981] text-white'
                          : 'border border-slate-600 bg-[#121528] text-slate-500'
                      }`}
                    >
                      4
                    </div>
                    <span className={wizardStep === 4 ? 'text-white font-bold text-sm' : 'text-slate-500'}>
                      Ready
                    </span>
                  </div>
                </div>
              </div>

              {/* Need Help WhatsApp Support (Screenshot 1 Bottom Left) */}
              <div className="pt-8 border-t border-slate-800 text-xs">
                <span className="text-slate-400 block mb-1">Need help?</span>
                <a
                  href={`https://wa.me/${branding.supportPhone.replace(/[^0-9]/g, '')}?text=Help%20with%20Printer%20Setup`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-black text-white hover:text-emerald-400 transition block text-sm"
                >
                  WhatsApp {branding.supportPhone}
                </a>
              </div>
            </div>

            {/* RIGHT WHITE CONTENT AREA (Dynamic per Step) */}
            <div className="flex-1 bg-white text-slate-900 p-8 sm:p-10 flex flex-col justify-between overflow-y-auto">
              {/* ------------------------------------------------------------- */}
              {/* STEP 1: CONNECT SHOP (Requires Valid Package or 24h Trial)   */}
              {/* ------------------------------------------------------------- */}
              {wizardStep === 1 && (
                <div className="space-y-5 max-w-xl">
                  <div>
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-800 text-xs font-bold mb-2 border border-blue-200">
                      <Lock className="w-3.5 h-3.5 text-blue-600" />
                      <span>Security & Subscription Guard</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      Connect your print shop
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Enter your Shop Code & Password. Only shops with an active paid package or 24-hour demo can activate this Windows Print Agent.
                    </p>
                  </div>

                  {activationError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center space-x-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{activationError}</span>
                    </div>
                  )}

                  <div className="space-y-3.5">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Shop Code / Shop ID
                      </label>
                      <input
                        type="text"
                        value={inputShopCode}
                        onChange={(e) => setInputShopCode(e.target.value.toUpperCase())}
                        placeholder="e.g. SHIV-01 or DEMO_617A589B"
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono font-bold text-sm uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        Shop Password / 6-Digit PIN
                      </label>
                      <input
                        type="password"
                        value={inputPin}
                        onChange={(e) => setInputPin(e.target.value)}
                        placeholder="Enter shop password"
                        className="w-full px-4 py-3 rounded-xl border border-slate-300 font-mono text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    {/* Quick Demo Pre-fill Accounts */}
                    <div className="pt-1">
                      <span className="text-[11px] font-bold text-slate-400 block mb-1.5">Quick Test Accounts:</span>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setInputShopCode('SHIV-01');
                            setInputPin('password123');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200"
                        >
                          ⚡ Shiv Xerox (Active Pro Plan)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setInputShopCode('DEMO_617A589B');
                            setInputPin('demo123');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold border border-amber-200"
                        >
                          ⚡ 24h Free Demo
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-100">
                    <button
                      onClick={handleVerifyAndConnect}
                      disabled={isVerifying || !inputShopCode}
                      className="w-full py-3.5 px-6 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-black text-sm shadow-md transition flex items-center justify-center space-x-2"
                    >
                      <KeyRound className="w-4 h-4" />
                      <span>{isVerifying ? 'Verifying with Cloud...' : 'Verify & Connect Shop'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* STEP 2: CONFIRM SUBSCRIPTION                                  */}
              {/* ------------------------------------------------------------- */}
              {wizardStep === 2 && (
                <div className="space-y-6 max-w-xl">
                  <div>
                    <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold mb-2 border border-emerald-200">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Subscription Authorized</span>
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      Confirm Shop Details
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Shop details and plan privileges retrieved dynamically from the cloud database.
                    </p>
                  </div>

                  <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-3.5">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div>
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Shop Name</span>
                        <strong className="text-base text-slate-900 font-extrabold">{shopName}</strong>
                      </div>
                      <span className="font-mono text-xs font-black px-2.5 py-1 bg-white rounded-lg border border-slate-200 text-slate-700">
                        {shopCode}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-400 block">Active Plan:</span>
                        <strong className="text-indigo-700 font-bold">{shopPlan} Package</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Trial / Access:</span>
                        <strong className="text-emerald-700 font-bold">{trialHoursLeft} remaining</strong>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => setWizardStep(1)}
                      className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900"
                    >
                      ← Change Shop Code
                    </button>

                    <button
                      onClick={() => setWizardStep(3)}
                      className="px-6 py-3 rounded-xl bg-indigo-700 hover:bg-indigo-800 text-white font-extrabold text-xs sm:text-sm shadow-md transition flex items-center space-x-2"
                    >
                      <span>Proceed to Choose Printers</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* STEP 3: CHOOSE PRINTERS (EXACT MATCH TO SCREENSHOT 1!)        */}
              {/* ------------------------------------------------------------- */}
              {wizardStep === 3 && (
                <div className="space-y-6 max-w-xl">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                      Choose your printers
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      {detectedHardwarePrinters.length > 0
                        ? `Detected ${detectedHardwarePrinters.length} Windows printer(s) via Local PC Bridge. Print a test page to check each one.`
                        : 'Select your Windows printers (or connect PC Software for automatic USB/LAN printer detection).'}
                    </p>
                  </div>

                  {/* Black & White Input Row */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">Black & White</label>
                    <div className="flex items-center space-x-3">
                      <select
                        value={wizardBwPrinter}
                        onChange={(e) => setWizardBwPrinter(e.target.value)}
                        className="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-xs sm:text-sm shadow-2xs focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      >
                        <option value="Choose a printer...">
                          {detectedHardwarePrinters.length === 0
                            ? 'Detecting PC printers (Start Desktop App)...'
                            : 'Choose a printer...'}
                        </option>
                        {detectedHardwarePrinters.map((p) => (
                          <option key={`wiz-bw-${p}`} value={p}>
                            {p === detectedDefaultPrinter ? `${p} (Windows Default)` : p}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center space-x-1.5 shrink-0 text-xs font-bold text-emerald-600">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Ready</span>
                      </div>
                      <button
                        onClick={() => handleTestPrint(wizardBwPrinter)}
                        disabled={testPrintActive === wizardBwPrinter}
                        className="px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-indigo-700 font-bold text-xs sm:text-sm transition shadow-2xs shrink-0"
                      >
                        {testPrintActive === wizardBwPrinter ? 'Printing...' : 'Test Print'}
                      </button>
                    </div>
                  </div>

                  {/* Color Input Row */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 block">Color Printer</label>
                      {!planCapabilities.multiPrinter && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                          <Lock className="w-3 h-3" /> Upgrade to PRO for Color Spooler
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-3">
                      <select
                        disabled={!planCapabilities.multiPrinter}
                        value={wizardColorPrinter}
                        onChange={(e) => setWizardColorPrinter(e.target.value)}
                        className="flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-xs sm:text-sm shadow-2xs focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                      >
                        <option value="Choose a printer...">
                          {detectedHardwarePrinters.length === 0
                            ? 'Detecting PC printers (Start Desktop App)...'
                            : 'Choose a printer...'}
                        </option>
                        {detectedHardwarePrinters.map((p) => (
                          <option key={`wiz-col-${p}`} value={p}>
                            {p === detectedDefaultPrinter ? `${p} (Windows Default)` : p}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center space-x-1.5 shrink-0 text-xs font-bold text-emerald-600">
                        <span className={`w-2 h-2 rounded-full ${planCapabilities.multiPrinter ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        <span>{planCapabilities.multiPrinter ? 'Ready' : 'Locked'}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!planCapabilities.multiPrinter) {
                            setIsUpgradeModalOpen(true);
                            return;
                          }
                          handleTestPrint(wizardColorPrinter);
                        }}
                        disabled={testPrintActive === wizardColorPrinter}
                        className="px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-indigo-700 font-bold text-xs sm:text-sm transition shadow-2xs shrink-0"
                      >
                        {!planCapabilities.multiPrinter ? 'Unlock Color' : testPrintActive === wizardColorPrinter ? 'Printing...' : 'Test Print'}
                      </button>
                    </div>
                  </div>

                  {/* Green Info Note Box */}
                  <div className="p-3.5 rounded-xl bg-[#ecfdf5] border border-emerald-100 text-emerald-900 text-xs font-medium">
                    <span>Duplex, A3 and 4×6 photo printers can be added later in the agent.</span>
                  </div>

                  {/* Bottom Action Row (Skip for Now + Save and Continue) */}
                  <div className="pt-6 flex items-center justify-between border-t border-slate-100">
                    <button
                      onClick={() => setWizardStep(4)}
                      className="px-6 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs sm:text-sm hover:bg-slate-50 transition"
                    >
                      Skip for Now
                    </button>

                    <button
                      onClick={handleSavePrinters}
                      className="px-7 py-3 rounded-xl bg-[#3730a3] hover:bg-[#312e81] text-white font-extrabold text-xs sm:text-sm shadow-md transition"
                    >
                      Save and Continue
                    </button>
                  </div>
                </div>
              )}

              {/* ------------------------------------------------------------- */}
              {/* STEP 4: READY                                                 */}
              {/* ------------------------------------------------------------- */}
              {wizardStep === 4 && (
                <div className="space-y-6 max-w-xl text-center py-6">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>

                  <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
                      You're all set!
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-2">
                      This PC is now paired with <strong className="text-slate-900">{shopName}</strong>. All customer print jobs will now spool automatically.
                    </p>
                  </div>

                  <div className="pt-6">
                    <button
                      onClick={handleFinishWizard}
                      className="px-8 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg transition"
                    >
                      Launch Agent Dashboard →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* 4. Upgrade Plan Modal (100% Dynamic SaaS Plan Switcher) */}
      <UpgradePlanModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        shopName={shopName}
        shopCode={shopCode}
        currentPlan={shopPlan}
        trialHoursLeft={trialHoursLeft}
        trialPrintsLeft={trialPrintsLeft}
        totalPrintsLimit={totalPrintsLimit}
        onUpgradeSuccess={(data) => {
          setShopPlan(data.plan);
          setTrialHoursLeft(data.trialHoursLeft || 'Unlimited');
          setTrialPrintsLeft(data.trialPrintsLeft ?? 99999);
          setTotalPrintsLimit(data.totalPrintsLimit ?? 99999);
          const nextCaps = resolvePlanCapabilities(data.plan, data.capabilities);
          setPlanCapabilities(nextCaps);

          localStorage.setItem('agent_shop_plan', data.plan);
          localStorage.setItem('agent_trial_hours', data.trialHoursLeft || 'Unlimited');
          localStorage.setItem('agent_trial_prints', String(data.trialPrintsLeft ?? 99999));
          localStorage.setItem('agent_prints_limit', String(data.totalPrintsLimit ?? 99999));
          localStorage.setItem('agent_plan_capabilities', JSON.stringify(nextCaps));

          playChimeBell();
          announceVoiceAlert(`Plan updated to ${data.planName || data.plan}. Features unlocked.`);
        }}
        lang={lang}
      />

      {/* 5. Counter Standee Modal (Print Ready Standee matching Screenshot 3!) */}
      <CounterStandeeModal
        isOpen={isStandeeModalOpen}
        onClose={() => setIsStandeeModalOpen(false)}
        shopName={shopName}
        shopCode={shopCode}
        upiId={`${shopCode.toLowerCase()}@upi`}
        publicPortalBaseUrl={publicWebUrl}
        lang={lang}
      />
    </div>
  );
};
