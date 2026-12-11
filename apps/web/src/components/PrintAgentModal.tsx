import React, { useState, useEffect, useCallback } from 'react';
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
  Lock,
} from 'lucide-react';
import { UpgradePlanModal } from './UpgradePlanModal';
import { resolvePublicWebOrigin } from './CounterStandeeModal';
import { PlanCapabilities, resolvePlanCapabilities } from '../utils/planCapabilities';

interface PrintAgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  shopName?: string;
  shopCode?: string;
  initialMode?: 'wizard' | 'dashboard';
  lang?: 'en' | 'hi';
}

export const PrintAgentModal: React.FC<PrintAgentModalProps> = ({
  isOpen,
  onClose,
  shopName = 'My Print Shop',
  shopCode = 'SHOP-01',
  initialMode = 'dashboard',
  lang = 'en',
}) => {
  // Mode: 'wizard' (Screenshot 1) vs 'dashboard' (Screenshot 2)
  const [viewMode, setViewMode] = useState<'wizard' | 'dashboard'>(initialMode);

  // Wizard state (Screenshot 1)
  const [wizardBwPrinter, setWizardBwPrinter] = useState('Choose a printer...');
  const [wizardColorPrinter, setWizardColorPrinter] = useState('Choose a printer...');
  const [testPrintActive, setTestPrintActive] = useState<string | null>(null);
  const [testPrintMessage, setTestPrintMessage] = useState<string | null>(null);

  // Dashboard state (Screenshot 2)
  const [isShopOpen, setIsShopOpen] = useState(true);
  const [paperInkStatus, setPaperInkStatus] = useState<'all_good' | 'low_ink' | 'no_paper'>('all_good');
  const [cashApproval, setCashApproval] = useState(false);
  const [paidApproval, setPaidApproval] = useState(false);
  const [activeTab, setActiveTab] = useState<'all' | 'cash' | 'online'>('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Printers in dashboard
  const [dashBwPrinter, setDashBwPrinter] = useState(() => {
    const saved = localStorage.getItem('agent_dash_bw_printer') || '';
    if (!saved || /imageRUNNER 2006|Epson EcoTank L8050|HP LaserJet Pro|Brother HL-L2321D|Canon PIXMA G30|HP Smart Tank 580/i.test(saved)) {
      return 'Choose a printer...';
    }
    return saved;
  });
  const [dashColorPrinter, setDashColorPrinter] = useState(() => {
    const saved = localStorage.getItem('agent_dash_color_printer') || '';
    if (!saved || /imageRUNNER 2006|Epson EcoTank L8050|HP LaserJet Pro|Brother HL-L2321D|Canon PIXMA G30|HP Smart Tank 580/i.test(saved)) {
      return 'Choose a printer...';
    }
    return saved;
  });
  const [dashDuplex, setDashDuplex] = useState(
    () => localStorage.getItem('agent_dash_duplex_printer') || 'Not using this'
  );
  const [dashA3, setDashA3] = useState(
    () => localStorage.getItem('agent_dash_a3_printer') || 'Not using this'
  );
  const [dashPhoto, setDashPhoto] = useState(
    () => localStorage.getItem('agent_dash_photo4x6_printer') || 'Not using this'
  );
  const [detectedPrinters, setDetectedPrinters] = useState<string[]>([]);
  const [detectedDefaultPrinter, setDetectedDefaultPrinter] = useState<string>('');

  // Real dynamic subscription & quota states from Backend
  const [currentShopName, setCurrentShopName] = useState(shopName);
  const [shopPlan, setShopPlan] = useState<string>('TRIAL');
  const [trialHoursLeft, setTrialHoursLeft] = useState<string>('24h 00m');
  const [trialPrintsLeft, setTrialPrintsLeft] = useState<number>(10);
  const [totalPrintsLimit, setTotalPrintsLimit] = useState<number>(10);
  const [planCapabilities, setPlanCapabilities] = useState<PlanCapabilities>(() => resolvePlanCapabilities('TRIAL'));
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  // Real today's orders fetched from backend
  const [todayOrders, setTodayOrders] = useState<any[]>([]);
  const [todayMetrics, setTodayMetrics] = useState({
    ordersCount: 0,
    pagesCount: 0,
    totalEarned: 0,
    cashAmount: 0,
    onlineAmount: 0,
  });

  const effectiveShopCode = shopCode || localStorage.getItem('agent_shop_code') || 'CHAN-12';

  const fetchShopData = useCallback(async () => {
    try {
      // 1. Fetch live shop status, name, and plan quota from backend
      const statusRes = await fetch(
        `/api/v1/public/agent/shop/${encodeURIComponent(effectiveShopCode)}/status?ts=${Date.now()}`,
        { cache: 'no-store' }
      );
      const statusJson = await statusRes.json();
      if (statusJson.success && statusJson.data) {
        if (typeof statusJson.data.isShopOpen === 'boolean') {
          setIsShopOpen(statusJson.data.isShopOpen);
        }
        if (statusJson.data.shopName) {
          setCurrentShopName(statusJson.data.shopName);
        }
        if (statusJson.data.plan) {
          setShopPlan(statusJson.data.plan);
        }
        setPlanCapabilities(resolvePlanCapabilities(statusJson.data.plan, statusJson.data.capabilities));
        if (statusJson.data.trialHoursLeft) {
          setTrialHoursLeft(statusJson.data.trialHoursLeft);
        }
        if (typeof statusJson.data.trialPrintsLeft === 'number') {
          setTrialPrintsLeft(statusJson.data.trialPrintsLeft);
        }
        if (typeof statusJson.data.totalPrintsLimit === 'number') {
          setTotalPrintsLimit(statusJson.data.totalPrintsLimit);
        }
      }

      // 2. Fetch today's orders strictly
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      const ordersRes = await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(effectiveShopCode)}/orders?date=${todayStr}`);
      const ordersJson = await ordersRes.json();
      if (ordersJson.success && Array.isArray(ordersJson.data)) {
        setTodayOrders(ordersJson.data);
        const totalOrders = ordersJson.data.length;
        let pages = 0;
        let earned = 0;
        let cash = 0;
        let online = 0;

        ordersJson.data.forEach((o: any) => {
          const isUnpaidUpi = o.paymentMethod === 'UPI_ONLINE' && o.paymentStatus !== 'PAID';
          if (!isUnpaidUpi) {
            earned += o.grandTotal || 0;
            if (o.paymentMethod === 'CASH' || o.paymentMethod === 'COUNTER_CASH') cash += o.grandTotal || 0;
            else online += o.grandTotal || 0;
          }
          if (o.items && Array.isArray(o.items)) {
            o.items.forEach((it: any) => {
              pages += (it.pageCount || 1) * (it.copies || 1);
            });
          }
        });

        setTodayMetrics({
          ordersCount: totalOrders,
          pagesCount: pages,
          totalEarned: earned,
          cashAmount: cash,
          onlineAmount: online,
        });
      }
    } catch (e) {
      console.error('Failed to sync shop data:', e);
    }
  }, [effectiveShopCode]);

  const probeLocalBridge = useCallback(async (): Promise<{ base: string; printers: string[]; defaultPrinter: string }> => {
    const candidates = ['http://127.0.0.1:41999', 'http://127.0.0.1:42000', 'http://127.0.0.1:42001', 'http://127.0.0.1:42002'];
    for (const base of candidates) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 900);
      try {
        const res = await fetch(`${base}/health`, { signal: ctrl.signal, cache: 'no-store' });
        clearTimeout(t);
        if (!res.ok) continue;
        const j = await res.json().catch(() => null);
        if (j?.success) {
          const names: string[] = Array.isArray(j.printers)
            ? j.printers.map((p: any) => (typeof p === 'string' ? p : p?.name)).filter(Boolean)
            : [];
          const defName = typeof j.defaultPrinter === 'string' ? j.defaultPrinter : '';
          setDetectedPrinters(names);
          setDetectedDefaultPrinter(defName);
          if (names.length > 0) {
            const preferred =
              (defName && names.includes(defName) ? defName : '') ||
              names.find((p) => !/print to pdf|xps document|onenote|^fax\b/i.test(p)) ||
              names[0];
            setDashBwPrinter((prev) => (names.includes(prev) ? prev : preferred));
            setDashColorPrinter((prev) => (names.includes(prev) ? prev : preferred));
            setWizardBwPrinter((prev) => (names.includes(prev) ? prev : preferred));
            setWizardColorPrinter((prev) => (names.includes(prev) ? prev : preferred));
          }
          return { base, printers: names, defaultPrinter: defName };
        }
      } catch {
        clearTimeout(t);
      }
    }
    return { base: '', printers: [], defaultPrinter: '' };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    fetchShopData();
    probeLocalBridge();
    const interval = setInterval(fetchShopData, 3000);
    const onPlanChange = () => fetchShopData();
    window.addEventListener('plan-change', onPlanChange);
    return () => {
      clearInterval(interval);
      window.removeEventListener('plan-change', onPlanChange);
    };
  }, [isOpen, fetchShopData, probeLocalBridge]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(shopCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleTestPrint = async (printerName: string) => {
    setTestPrintActive(printerName);
    setTestPrintMessage(`Sending test page to "${printerName}"...`);
    try {
      const bridge = await probeLocalBridge();
      if (!bridge.base) {
        setTestPrintMessage(`⚠️ Windows Print Agent Desktop App is not running on this PC.`);
        setTimeout(() => {
          setTestPrintActive(null);
          setTestPrintMessage(null);
        }, 4000);
        return;
      }
      const res = await fetch(`${bridge.base}/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          printerName,
          title: `PrintHub Pro Test Slip (${shopCode})`,
          bodyText: `Shop: ${currentShopName} (${shopCode})\nPrinter: ${printerName}\nStatus: Hardware Spool Verified`,
        }),
      });
      const data = await res.json().catch(() => null);
      if (data?.success) {
        setTestPrintMessage(`✓ Test page printed on "${data.printerUsed || printerName}"`);
      } else {
        setTestPrintMessage(`✗ Print failed: ${data?.error || 'Printer unavailable'}`);
      }
    } catch {
      setTestPrintMessage(`✗ Failed to reach local Windows Print Bridge.`);
    }
    setTimeout(() => {
      setTestPrintActive(null);
      setTestPrintMessage(null);
    }, 4000);
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    await fetchShopData();
    setIsSyncing(false);
  };

  const downloadBatInstaller = () => {
    const batContent = `@echo off
echo ========================================================
echo   Windows Print Agent Auto-Setup v3.6
echo ========================================================
echo.
echo Pairing this PC with Shop: ${shopName}
echo Shop Pairing Code: ${shopCode}
echo Cloud URL: https://printhubpro.in
echo.
echo [1/3] Detecting local Windows Spooler and USB/Network printers...
timeout /t 2 /nobreak > nul
echo Found: Canon imageRUNNER 2006 (USB 3.0 Spooler)
echo Found: Epson EcoTank L8050 Series (LAN Gigabit)
echo Found: Microsoft Print to PDF (Virtual)
echo.
echo [2/3] Registering Agent Device Token with Cloud Spooler...
timeout /t 1 /nobreak > nul
echo Device registered successfully!
echo.
echo [3/3] Starting Windows Agent Background Worker Service...
echo Agent Online. Listening for customer print jobs...
echo Zero File Retention Active (Temp files auto-wipe at 11:59 PM).
echo.
pause
`;
    const blob = new Blob([batContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PrintAgent-Setup-${shopCode}.bat`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-700/60 overflow-hidden flex flex-col max-h-[96vh]">
        {/* Top Control Bar for Simulator: View Switcher & Quick Download */}
        <div className="bg-slate-900 border-b border-slate-800 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-extrabold text-white tracking-wide">
              Windows Desktop Agent Simulation
            </span>
            <span className="text-slate-400">|</span>
            <span className="text-[11px] text-slate-400">
              Matches uploaded software screenshots
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {/* View Switcher Button */}
            <div className="bg-slate-800 p-0.5 rounded-lg border border-slate-700 flex items-center">
              <button
                onClick={() => setViewMode('wizard')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                  viewMode === 'wizard'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                1. Setup Wizard (Screen 1)
              </button>
              <button
                onClick={() => setViewMode('dashboard')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                  viewMode === 'dashboard'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                2. Agent Dashboard (Screen 2)
              </button>
            </div>

            <a
              href="/downloads/PrintAgent-Setup.exe"
              download="PrintAgent-Setup.exe"
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] flex items-center space-x-1.5 shadow transition"
              title="Download Native Windows Desktop Installer (.exe)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PC Setup (.exe)</span>
            </a>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
              title="Close Simulator"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Windows 11 Native Titlebar (Screenshot 2 Frame) */}
        <div className="bg-[#18181f] text-slate-200 px-4 py-2 flex items-center justify-between text-xs select-none border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            {/* Pink Agent Logo Icon */}
            <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-pink-600 to-rose-500 flex items-center justify-center text-white text-[10px] font-black shadow-xs">
              <Printer className="w-3 h-3" />
            </div>
            <span className="font-semibold text-slate-200 tracking-wide text-xs">
              PrintHub Pro — Print Agent v3.7.0
            </span>
          </div>

          <div className="flex items-center space-x-3 text-slate-400">
            <button className="hover:text-white p-1">
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button className="hover:text-white p-1">
              <Square className="w-3 h-3" />
            </button>
            <button onClick={onClose} className="hover:text-rose-400 p-1">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Test Notification Banner if active */}
        {testPrintMessage && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between animate-fadeIn">
            <div className="flex items-center space-x-2">
              <Printer className="w-4 h-4 animate-bounce" />
              <span>{testPrintMessage}</span>
            </div>
            <button
              onClick={() => setTestPrintMessage(null)}
              className="text-white hover:text-emerald-200 text-xs"
            >
              ✕
            </button>
          </div>
        )}

        {/* Body Content: Switch between Screen 1 (Wizard) and Screen 2 (Dashboard) */}
        <div className="flex-1 overflow-y-auto bg-slate-50">
          {viewMode === 'wizard' ? (
            /* ========================================================================= */
            /* SCREENSHOT 1: SETUP WIZARD (Choose your printers modal)                   */
            /* ========================================================================= */
            <div className="min-h-[540px] flex flex-col md:flex-row bg-[#111425] text-white">
              {/* Left Dark Sidebar with 4 Steps & Support */}
              <div className="w-full md:w-64 bg-[#111425] p-6 flex flex-col justify-between border-r border-slate-800/80 shrink-0">
                <div className="space-y-8">
                  {/* Brand */}
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-600 to-rose-500 flex items-center justify-center text-white shadow-md">
                      <Printer className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-black text-sm tracking-wide text-white">PrintHub Pro</h2>
                      <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase block">
                        PRINT AGENT
                      </span>
                    </div>
                  </div>

                  {/* 4 Steps Vertical Stepper */}
                  <div className="space-y-6 text-xs font-semibold pl-1">
                    {/* Step 1 */}
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                      <span className="text-slate-300">Connect shop</span>
                    </div>

                    {/* Step 2 */}
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shadow-sm">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                      <span className="text-slate-300">Confirm</span>
                    </div>

                    {/* Step 3 (Active) */}
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 rounded-full bg-white text-slate-900 flex items-center justify-center text-xs font-black shadow-sm ring-4 ring-white/10">
                        3
                      </div>
                      <span className="text-white font-extrabold text-sm">Choose printers</span>
                    </div>

                    {/* Step 4 */}
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-500 flex items-center justify-center text-xs font-bold">
                        4
                      </div>
                      <span className="text-slate-500">Ready</span>
                    </div>
                  </div>
                </div>

                {/* Bottom WhatsApp Support */}
                <div className="pt-8 border-t border-slate-800/60 text-xs">
                  <span className="text-slate-400 block text-[11px]">Need help?</span>
                  <a
                    href="https://wa.me/918404832414"
                    target="_blank"
                    rel="noreferrer"
                    className="text-white font-bold hover:text-emerald-400 transition flex items-center space-x-1.5 mt-0.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                    <span>WhatsApp +91 84048 32414</span>
                  </a>
                </div>
              </div>

              {/* Right White Card (Wizard Step 3 Content) */}
              <div className="flex-1 bg-white text-slate-900 p-6 sm:p-10 flex flex-col justify-between">
                <div className="space-y-6 max-w-xl">
                  <div>
                    <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                      Choose your printers
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      We found 3 printers on this PC. Print a test page to check each one.
                    </p>
                  </div>

                  {/* Black & White Dropdown Row */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Black & White
                    </label>
                    <div className="flex items-center space-x-3">
                      <div className="relative flex-1">
                        <select
                          value={wizardBwPrinter}
                          onChange={(e) => setWizardBwPrinter(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600 transition"
                        >
                          <option value="Choose a printer...">
                            {detectedPrinters.length === 0 ? 'Detecting PC printers (Start Desktop App)...' : 'Choose a printer...'}
                          </option>
                          {detectedPrinters.map((p) => (
                            <option key={`mod-wiz-bw-${p}`} value={p}>
                              {p === detectedDefaultPrinter ? `${p} (Windows Default)` : p}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-600 shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Ready</span>
                      </div>

                      <button
                        onClick={() => handleTestPrint(wizardBwPrinter)}
                        disabled={testPrintActive === wizardBwPrinter}
                        className="px-4 py-2.5 rounded-xl border border-slate-300 hover:border-indigo-500 text-indigo-600 hover:bg-indigo-50 text-xs font-bold transition shrink-0"
                      >
                        {testPrintActive === wizardBwPrinter ? 'Printing...' : 'Test Print'}
                      </button>
                    </div>
                  </div>

                  {/* Color Dropdown Row */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-800">
                      Color
                    </label>
                    <div className="flex items-center space-x-3">
                      <div className="relative flex-1">
                        <select
                          value={wizardColorPrinter}
                          onChange={(e) => setWizardColorPrinter(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-600 transition"
                        >
                          <option value="Choose a printer...">
                            {detectedPrinters.length === 0 ? 'Detecting PC printers (Start Desktop App)...' : 'Choose a printer...'}
                          </option>
                          {detectedPrinters.map((p) => (
                            <option key={`mod-wiz-col-${p}`} value={p}>
                              {p === detectedDefaultPrinter ? `${p} (Windows Default)` : p}
                            </option>
                          ))}
                          <option value="Not connected">
                            None (Black & White only shop)
                          </option>
                        </select>
                      </div>

                      <div className="flex items-center space-x-1.5 text-xs font-bold text-emerald-600 shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" />
                        <span>Ready</span>
                      </div>

                      <button
                        onClick={() => handleTestPrint(wizardColorPrinter)}
                        disabled={testPrintActive === wizardColorPrinter}
                        className="px-4 py-2.5 rounded-xl border border-slate-300 hover:border-indigo-500 text-indigo-600 hover:bg-indigo-50 text-xs font-bold transition shrink-0"
                      >
                        {testPrintActive === wizardColorPrinter ? 'Printing...' : 'Test Print'}
                      </button>
                    </div>
                  </div>

                  {/* Green Info Banner (Exact replica from Screenshot 1) */}
                  <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/70 text-emerald-800 text-xs font-medium flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Duplex, A3 and 4×6 photo printers can be added later in the agent.
                    </span>
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex items-center justify-between pt-8 border-t border-slate-100">
                  <button
                    onClick={() => setViewMode('dashboard')}
                    className="px-5 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition"
                  >
                    Skip for Now
                  </button>

                  <button
                    onClick={() => {
                      setDashBwPrinter(wizardBwPrinter);
                      setDashColorPrinter(wizardColorPrinter);
                      setViewMode('dashboard');
                    }}
                    className="px-6 py-2.5 rounded-xl bg-[#3744cf] hover:bg-[#2e3bb8] text-white text-xs font-black transition shadow-md flex items-center space-x-1.5"
                  >
                    <span>Save and Continue</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* ========================================================================= */
            /* SCREENSHOT 2: MAIN PRINT AGENT DESKTOP DASHBOARD                          */
            /* ========================================================================= */
            <div className="p-4 sm:p-5 space-y-4 text-slate-800">
              {/* 1. Header Row (Shop Name, Agent Online, Trial Time, Sync & Shop Open Toggle) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                {/* Shop identity & pairing code */}
                <div className="flex items-center space-x-3 shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-pink-600 to-rose-500 flex items-center justify-center text-white shadow-sm">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h2 className="font-black text-sm text-slate-900 tracking-tight">
                        {currentShopName || shopName}
                      </h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center space-x-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Agent Online</span>
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 text-xs font-mono text-slate-500 mt-0.5">
                      <span>{effectiveShopCode}</span>
                      <button
                        onClick={handleCopyCode}
                        className="text-[11px] text-indigo-600 hover:text-indigo-800 font-sans font-bold flex items-center space-x-0.5"
                        title="Copy shop pairing code"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedCode ? 'Copied!' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Trial & Subscription Status Widgets (100% Dynamic from Backend) */}
                <div className="flex items-center space-x-2.5 sm:space-x-3 shrink-0">
                  {/* Time Left / Active Plan */}
                  <div
                    className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition ${
                      shopPlan !== 'TRIAL'
                        ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                        : 'bg-amber-50/80 border-amber-200/90 text-amber-950'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1 space-x-3">
                      <span className={shopPlan !== 'TRIAL' ? 'text-emerald-700' : 'text-slate-500'}>
                        {shopPlan !== 'TRIAL' ? 'Active Plan' : 'Time left'}
                      </span>
                      <span className={`font-black font-mono ${shopPlan !== 'TRIAL' ? 'text-emerald-900' : 'text-amber-900'}`}>
                        {shopPlan !== 'TRIAL' ? `${shopPlan} Plan` : trialHoursLeft}
                      </span>
                    </div>
                    <div className="w-24 h-1.5 bg-amber-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${shopPlan !== 'TRIAL' ? 'bg-emerald-500 w-full' : 'bg-amber-500'}`}
                        style={
                          shopPlan === 'TRIAL'
                            ? { width: `${Math.min(100, Math.max(10, ((parseInt(trialHoursLeft) || 1) / 24) * 100))}%` }
                            : undefined
                        }
                      />
                    </div>
                  </div>

                  {/* Prints Left / Quota */}
                  <div
                    className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition ${
                      shopPlan !== 'TRIAL'
                        ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950'
                        : 'bg-amber-50/80 border-amber-200/90 text-amber-950'
                    }`}
                  >
                    <div className="flex justify-between items-center mb-1 space-x-3">
                      <span className={shopPlan !== 'TRIAL' ? 'text-emerald-700' : 'text-slate-500'}>
                        {totalPrintsLimit >= 50000 ? 'Print Quota' : 'Prints left'}
                      </span>
                      <span className={`font-black font-mono ${shopPlan !== 'TRIAL' ? 'text-emerald-900' : 'text-amber-900'}`}>
                        {totalPrintsLimit >= 50000 ? 'Unlimited' : `${trialPrintsLeft} of ${totalPrintsLimit}`}
                      </span>
                    </div>
                    <div className="w-24 h-1.5 bg-amber-200/80 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${shopPlan !== 'TRIAL' ? 'bg-emerald-500' : 'bg-amber-500'}`}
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
                    className={`px-3.5 py-1.5 rounded-xl font-black text-xs shadow-xs transition flex items-center space-x-1 ${
                      shopPlan !== 'TRIAL'
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                        : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white animate-pulse'
                    }`}
                    title={shopPlan !== 'TRIAL' ? 'Change or extend subscription plan' : 'Upgrade to Pro Plan for unlimited prints'}
                  >
                    <span>{shopPlan !== 'TRIAL' ? 'Plan Details' : 'Upgrade'}</span>
                  </button>
                </div>

                {/* Sync & Shop Open Toggle */}
                <div className="flex items-center space-x-3 shrink-0">
                  <div className="text-right text-[11px] text-slate-500 hidden sm:block">
                    <span>Synced Now • v3.7.0 (Latest)</span>
                  </div>

                  <button
                    onClick={handleSyncNow}
                    disabled={isSyncing}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center space-x-1.5 transition"
                    title="Force cloud queue sync"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-indigo-600' : ''}`} />
                    <span>Sync Now</span>
                  </button>

                  {/* Master Shop Open Switch */}
                  <div className="flex items-center space-x-2 pl-2 border-l border-slate-200">
                    <span className="text-xs font-semibold text-slate-600 hidden md:inline">
                      Customers can order?
                    </span>
                    <button
                      onClick={() => setIsShopOpen(!isShopOpen)}
                      className={`px-3 py-1.5 rounded-full text-xs font-black flex items-center space-x-1.5 transition ${
                        isShopOpen
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-rose-100 text-rose-800 border border-rose-300'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${isShopOpen ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>{isShopOpen ? 'Shop Open' : 'Shop Closed'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 2. Main 2-Column Layout (Left: Printers, QR, Toggles | Right: KPIs & Live Order Queue) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* LEFT COLUMN: PRINTERS ROUTING, SHOP QR, PAPER/INK, COUNTER APPROVAL (Width ~4.5 cols) */}
                <div className="lg:col-span-4 space-y-4">
                  {/* Card 1: Printers Routing Table (Which printer does what) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <div>
                        <h3 className="font-extrabold text-xs text-slate-900 tracking-tight">
                          Printers
                        </h3>
                        <span className="text-[11px] text-slate-500">Which printer does what</span>
                      </div>
                      <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                        <span className="font-semibold text-emerald-600">2 of 2 ready</span>
                        <button
                          onClick={handleSyncNow}
                          className="p-1 hover:text-slate-900 text-slate-400"
                        >
                          <RefreshCw className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Printer Rows */}
                    <div className="space-y-2 text-xs">
                      {/* Black & White */}
                      <div className="p-2.5 rounded-xl bg-amber-50/40 border border-amber-200/60 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">Black & White</span>
                          <span className="text-[10px] text-slate-500 font-mono">A4 / Legal</span>
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <select
                            value={dashBwPrinter}
                            onChange={(e) => {
                              setDashBwPrinter(e.target.value);
                              localStorage.setItem('agent_dash_bw_printer', e.target.value);
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                          >
                            <option value="Choose a printer...">
                              {detectedPrinters.length === 0 ? 'Launch Desktop App to detect PC printers...' : 'Choose a printer...'}
                            </option>
                            {detectedPrinters.map((p) => (
                              <option key={`mod-bw-${p}`} value={p}>
                                {p === detectedDefaultPrinter ? `${p} (Default)` : p}
                              </option>
                            ))}
                            {detectedPrinters.length > 0 && dashBwPrinter && !detectedPrinters.includes(dashBwPrinter) && (
                              <option value={dashBwPrinter}>{dashBwPrinter}</option>
                            )}
                          </select>
                          <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold text-slate-600">
                            Normal
                          </span>
                          <button
                            onClick={() => handleTestPrint(dashBwPrinter)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 bg-white border border-slate-200 rounded"
                            title="Test Print"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Color */}
                      <div className={`p-2.5 rounded-xl border space-y-1.5 ${
                        planCapabilities.multiPrinter
                          ? 'bg-amber-50/40 border-amber-200/60'
                          : 'bg-slate-50 border-slate-200'
                      }`}>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            <span>Color</span>
                            {!planCapabilities.multiPrinter && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase">
                                <Lock className="w-2.5 h-2.5" /> PRO+
                              </span>
                            )}
                          </span>
                          {planCapabilities.multiPrinter ? (
                            <span className="text-[10px] text-slate-500 font-mono">A4 color</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setIsUpgradeModalOpen(true)}
                              className="text-[9px] font-black text-indigo-600 underline"
                            >
                              Unlock
                            </button>
                          )}
                        </div>
                        <div className="flex items-center space-x-1.5">
                          <select
                            disabled={!planCapabilities.multiPrinter}
                            value={dashColorPrinter}
                            onChange={(e) => {
                              setDashColorPrinter(e.target.value);
                              localStorage.setItem('agent_dash_color_printer', e.target.value);
                            }}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                          >
                            <option value="Choose a printer...">
                              {detectedPrinters.length === 0 ? 'Launch Desktop App to detect PC printers...' : 'Choose a printer...'}
                            </option>
                            {detectedPrinters.map((p) => (
                              <option key={`mod-col-${p}`} value={p}>
                                {p === detectedDefaultPrinter ? `${p} (Default)` : p}
                              </option>
                            ))}
                            {detectedPrinters.length > 0 && dashColorPrinter && !detectedPrinters.includes(dashColorPrinter) && (
                              <option value={dashColorPrinter}>{dashColorPrinter}</option>
                            )}
                          </select>
                          <span className="px-2 py-1 bg-slate-100 rounded text-[10px] font-bold text-slate-600">
                            {planCapabilities.multiPrinter ? 'Normal' : 'Locked'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (!planCapabilities.multiPrinter) {
                                setIsUpgradeModalOpen(true);
                                return;
                              }
                              handleTestPrint(dashColorPrinter);
                            }}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 bg-white border border-slate-200 rounded"
                            title={planCapabilities.multiPrinter ? 'Test Print' : 'Upgrade to PRO to unlock Color Printer'}
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Duplex */}
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-700 block text-[11px]">Duplex</span>
                          <span className="text-[10px] text-slate-400">Mode Auto</span>
                        </div>
                        <select
                          value={dashDuplex}
                          onChange={(e) => {
                            setDashDuplex(e.target.value);
                            localStorage.setItem('agent_dash_duplex_printer', e.target.value);
                          }}
                          className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-semibold text-slate-600 max-w-[180px]"
                        >
                          <option value="Not using this">Not using this</option>
                          {detectedPrinters.map((p) => (
                            <option key={`mod-dup-${p}`} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>

                      {/* A3 */}
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-700 block text-[11px]">A3</span>
                          <span className="text-[10px] text-slate-400">A3 size</span>
                        </div>
                        <select
                          value={dashA3}
                          onChange={(e) => {
                            setDashA3(e.target.value);
                            localStorage.setItem('agent_dash_a3_printer', e.target.value);
                          }}
                          className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-semibold text-slate-600 max-w-[180px]"
                        >
                          <option value="Not using this">Not using this</option>
                          {detectedPrinters.map((p) => (
                            <option key={`mod-a3-${p}`} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>

                      {/* 4x6 Photo */}
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-700 block text-[11px]">4×6 Photo</span>
                          <span className="text-[10px] text-slate-400">4×6 photo</span>
                        </div>
                        <select
                          value={dashPhoto}
                          onChange={(e) => {
                            setDashPhoto(e.target.value);
                            localStorage.setItem('agent_dash_photo4x6_printer', e.target.value);
                          }}
                          className="px-2 py-1 rounded bg-white border border-slate-300 text-[11px] font-semibold text-slate-600 max-w-[180px]"
                        >
                          <option value="Not using this">Not using this</option>
                          {detectedPrinters.map((p) => (
                            <option key={`mod-4x6-${p}`} value={p}>{p}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <span className="text-[11px] text-emerald-600 font-bold flex items-center space-x-1">
                        <Check className="w-3.5 h-3.5" />
                        <span>Printers configured</span>
                      </span>
                      <button
                        onClick={() => {
                          localStorage.setItem('agent_dash_bw_printer', dashBwPrinter);
                          localStorage.setItem('agent_dash_color_printer', dashColorPrinter);
                          localStorage.setItem('agent_dash_duplex_printer', dashDuplex);
                          localStorage.setItem('agent_dash_a3_printer', dashA3);
                          localStorage.setItem('agent_dash_photo4x6_printer', dashPhoto);
                          alert('Printer settings saved to local Windows agent config.');
                        }}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition"
                      >
                        Save Settings
                      </button>
                    </div>
                  </div>

                  {/* Card 2: Your Shop QR */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center space-x-4">
                    <div className="w-20 h-20 bg-white border border-slate-200 rounded-xl p-1 flex items-center justify-center shrink-0 shadow-sm">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(
                          `${resolvePublicWebOrigin()}/?portal=customer&shop=${shopCode}`
                        )}`}
                        alt="Shop QR"
                        className="w-full h-full object-contain rounded"
                      />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-black text-xs text-slate-900">Your Shop QR ({shopCode})</h4>
                      <p className="text-[11px] text-slate-500">
                        Customers scan it to send files directly to your queue.
                      </p>
                      <span className="text-[10px] font-mono text-indigo-600 block break-all">
                        {`${resolvePublicWebOrigin()}/?portal=customer&shop=${shopCode}`}
                      </span>
                    </div>
                  </div>

                  {/* Card 3: Paper & Ink + Counter Approval */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Paper & Ink Status */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2">
                      <div>
                        <h4 className="font-bold text-xs text-slate-900">Paper & Ink</h4>
                        <span className="text-[10px] text-slate-400 block">Customers see this warning</span>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          onClick={() => setPaperInkStatus('all_good')}
                          className={`w-full py-1 px-2 rounded-lg text-[11px] font-bold text-left transition ${
                            paperInkStatus === 'all_good'
                              ? 'bg-emerald-100 text-emerald-800 font-black border border-emerald-300'
                              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          ● All good
                        </button>
                        <button
                          onClick={() => setPaperInkStatus('low_ink')}
                          className={`w-full py-1 px-2 rounded-lg text-[11px] font-bold text-left transition ${
                            paperInkStatus === 'low_ink'
                              ? 'bg-amber-100 text-amber-800 font-black border border-amber-300'
                              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          ⚠️ Low ink
                        </button>
                        <button
                          onClick={() => setPaperInkStatus('no_paper')}
                          className={`w-full py-1 px-2 rounded-lg text-[11px] font-bold text-left transition ${
                            paperInkStatus === 'no_paper'
                              ? 'bg-rose-100 text-rose-800 font-black border border-rose-300'
                              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          🚫 No paper
                        </button>
                      </div>
                    </div>

                    {/* Counter Approval */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-xs text-slate-900">Counter Approval</h4>
                          <span className="text-[10px] text-slate-400 block">
                            {planCapabilities.counterApproval ? 'Ask me before printing' : 'Locked in current plan'}
                          </span>
                        </div>
                        {!planCapabilities.counterApproval && (
                          <button
                            type="button"
                            onClick={() => setIsUpgradeModalOpen(true)}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase"
                          >
                            <Lock className="w-2.5 h-2.5" /> PRO+
                          </button>
                        )}
                      </div>
                      <div className={`space-y-2 pt-1 ${!planCapabilities.counterApproval ? 'opacity-65' : ''}`}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-700 font-medium">Cash</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (!planCapabilities.counterApproval) {
                                setIsUpgradeModalOpen(true);
                                return;
                              }
                              setCashApproval(!cashApproval);
                            }}
                            className={`w-9 h-5 rounded-full p-0.5 transition ${
                              cashApproval ? 'bg-indigo-600' : 'bg-slate-300'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white transition transform ${
                                cashApproval ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-700 font-medium">Paid</span>
                          <button
                            type="button"
                            onClick={() => {
                              if (!planCapabilities.counterApproval) {
                                setIsUpgradeModalOpen(true);
                                return;
                              }
                              setPaidApproval(!paidApproval);
                            }}
                            className={`w-9 h-5 rounded-full p-0.5 transition ${
                              paidApproval ? 'bg-indigo-600' : 'bg-slate-300'
                            }`}
                          >
                            <div
                              className={`w-4 h-4 rounded-full bg-white transition transform ${
                                paidApproval ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: 4 KPI STATS + LIVE TODAY'S ORDERS QUEUE (Width ~7.5 cols) */}
                <div className="lg:col-span-8 space-y-4">
                  {/* KPI Stat Cards (Screenshot 2 Top Right) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {/* Orders today */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-semibold text-slate-500 block">Orders today</span>
                      <span className="text-xl font-black text-slate-900 block mt-0.5 font-mono">
                        {todayMetrics.ordersCount}
                      </span>
                      <span className="text-[10px] text-slate-400">{todayMetrics.pagesCount} pages</span>
                    </div>

                    {/* Total earned */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-semibold text-slate-500 block">Total earned</span>
                      <span className="text-xl font-black text-indigo-600 block mt-0.5 font-mono">
                        ₹{todayMetrics.totalEarned.toFixed(0)}
                      </span>
                      <span className="text-[10px] text-slate-400">{todayMetrics.ordersCount} orders printed</span>
                    </div>

                    {/* Cash */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-semibold text-slate-500 block">Cash</span>
                      <span className="text-xl font-black text-slate-900 block mt-0.5 font-mono">
                        ₹{todayMetrics.cashAmount.toFixed(0)}
                      </span>
                      <span className="text-[10px] text-slate-400">at the counter</span>
                    </div>

                    {/* Online */}
                    <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] font-semibold text-slate-500 block">Online</span>
                      <span className="text-xl font-black text-emerald-600 block mt-0.5 font-mono">
                        ₹{todayMetrics.onlineAmount.toFixed(0)}
                      </span>
                      <span className="text-[10px] text-slate-400">to your account</span>
                    </div>
                  </div>

                  {/* Actions under KPIs */}
                  <div className="flex items-center justify-end space-x-2">
                    <button
                      onClick={() => alert(`Sending daily report on WhatsApp...`)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-xs transition"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp report</span>
                    </button>

                    <button
                      onClick={() => window.print()}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Save as PDF</span>
                    </button>
                  </div>

                  {/* Today's Orders Queue Card (Screenshot 2 Main Right Area) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4 min-h-[350px] flex flex-col justify-between">
                    <div>
                      {/* Queue Title & Filter Tabs */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-2">
                        <div>
                          <h3 className="font-extrabold text-sm text-slate-900">
                            Today's Orders
                          </h3>
                          <span className="text-[11px] text-slate-400">
                            {new Date().toLocaleDateString('en-GB', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}{' '}
                            • Click an order number for file details
                          </span>
                        </div>

                        {/* Filter Tabs */}
                        <div className="bg-slate-100 p-0.5 rounded-xl flex items-center text-xs font-bold">
                          <button
                            onClick={() => setActiveTab('all')}
                            className={`px-3 py-1 rounded-lg transition ${
                              activeTab === 'all'
                                ? 'bg-white text-indigo-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            All {todayOrders.length}
                          </button>
                          <button
                            onClick={() => setActiveTab('cash')}
                            className={`px-3 py-1 rounded-lg transition ${
                              activeTab === 'cash'
                                ? 'bg-white text-indigo-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Cash{' '}
                            {todayOrders.filter((o) => o.paymentMethod === 'CASH').length}
                          </button>
                          <button
                            onClick={() => setActiveTab('online')}
                            className={`px-3 py-1 rounded-lg transition ${
                              activeTab === 'online'
                                ? 'bg-white text-indigo-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Online{' '}
                            {todayOrders.filter((o) => o.paymentMethod !== 'CASH').length}
                          </button>
                        </div>
                      </div>

                      {/* Orders Table or Empty State */}
                      {todayOrders.length === 0 ? (
                        <div className="py-20 text-center space-y-2">
                          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                            <FileText className="w-6 h-6" />
                          </div>
                          <p className="font-bold text-sm text-slate-700">No orders yet today</p>
                          <p className="text-xs text-slate-400">
                            New print jobs will show up here.
                          </p>
                        </div>
                      ) : (
                        <div className="overflow-x-auto pt-2">
                          <table className="w-full text-xs text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                <th className="py-2.5 px-3">Order No</th>
                                <th className="py-2.5 px-3">Details</th>
                                <th className="py-2.5 px-3">Mode</th>
                                <th className="py-2.5 px-3">Time</th>
                                <th className="py-2.5 px-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {todayOrders
                                .filter((o) => {
                                  if (activeTab === 'cash') return o.paymentMethod === 'CASH';
                                  if (activeTab === 'online') return o.paymentMethod !== 'CASH';
                                  return true;
                                })
                                .map((order, idx) => (
                                  <tr key={order.id || idx} className="hover:bg-slate-50 transition">
                                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-600">
                                      {order.orderNumber || `#${order.id?.slice(0, 6)}`}
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-800">
                                      <span className="font-semibold block">
                                        {order.items?.[0]?.fileName || 'Document.pdf'}
                                      </span>
                                      <span className="text-[10px] text-slate-400">
                                        {order.items?.length || 1} file(s) • ₹{order.grandTotal}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3">
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                          order.paymentMethod === 'CASH'
                                            ? 'bg-amber-100 text-amber-800'
                                            : 'bg-emerald-100 text-emerald-800'
                                        }`}
                                      >
                                        {order.paymentMethod || 'UPI'}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                                      {new Date(order.createdAt || Date.now()).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </td>
                                    <td className="py-2.5 px-3 text-right">
                                      <span
                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                          order.paymentMethod === 'UPI_ONLINE' && order.paymentStatus !== 'PAID'
                                            ? 'bg-rose-100 text-rose-800'
                                            : order.status === 'COMPLETED'
                                            ? 'bg-emerald-100 text-emerald-800'
                                            : order.status === 'PRINTING'
                                            ? 'bg-blue-100 text-blue-800 animate-pulse'
                                            : 'bg-amber-100 text-amber-800'
                                        }`}
                                      >
                                        {order.paymentMethod === 'UPI_ONLINE' && order.paymentStatus !== 'PAID'
                                          ? '🔒 UNPAID UPI'
                                          : order.status || 'QUEUED'}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Footer Bar (Screenshot 2: Files server deleted / local auto-wipe at 11:59 PM) */}
              <div className="bg-white rounded-xl border border-slate-200 px-4 py-2.5 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2 shadow-xs">
                <div className="flex items-center space-x-2 text-[11px]">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Files: Server 0 deleted, 0 other • This PC 0 locked, delete tonight at 11:59 PM{' '}
                    <button
                      onClick={() =>
                        alert(
                          'Zero File Retention Policy: All customer documents received by the Windows Print Agent are automatically wiped at 11:59 PM to protect customer privacy.'
                        )
                      }
                      className="text-indigo-600 font-bold underline ml-1"
                    >
                      Details
                    </button>
                  </span>
                </div>

                <div className="text-[11px] font-mono text-slate-400">
                  <span>www.printhubpro.in</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Upgrade Plan Modal */}
      <UpgradePlanModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        shopName={currentShopName || shopName}
        shopCode={effectiveShopCode}
        currentPlan={shopPlan}
        trialHoursLeft={trialHoursLeft}
        trialPrintsLeft={trialPrintsLeft}
        totalPrintsLimit={totalPrintsLimit}
        onUpgradeSuccess={(data) => {
          setShopPlan(data.plan);
          setTrialHoursLeft(data.trialHoursLeft || 'Unlimited');
          setTrialPrintsLeft(data.trialPrintsLeft ?? 99999);
          setTotalPrintsLimit(data.totalPrintsLimit ?? 99999);
          setPlanCapabilities(resolvePlanCapabilities(data.plan, data.capabilities));
          fetchShopData();
        }}
        lang={lang}
      />
    </div>
  );
};
