import React, { useState, useEffect } from 'react';
import {
  Printer,
  Download,
  QrCode,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MessageSquare,
  HelpCircle,
  ExternalLink,
  Copy,
  Check,
  Calendar,
  DollarSign,
  TrendingUp,
  Smile,
  Frown,
  Meh,
  Sparkles,
  ShieldCheck,
  Zap,
  Gift,
  Star,
  ChevronRight,
  Info,
  Radio,
  FileText,
  Laptop,
  Camera,
  CreditCard,
  Landmark,
  Calculator,
  BookOpen,
  Palette,
  Gauge,
} from 'lucide-react';
import { PrintAgentModal } from '../components/PrintAgentModal';
import { CounterStandeeModal, resolvePublicWebOrigin } from '../components/CounterStandeeModal';
import { UpgradePlanModal } from '../components/UpgradePlanModal';

interface ShopPanelOverviewProps {
  lang: 'en' | 'hi';
  shopName?: string;
  shopCode?: string;
  currentUser?: any;
  onNavigateTab?: (tab: string) => void;
}

export const ShopPanelOverview: React.FC<ShopPanelOverviewProps> = ({
  lang,
  shopName = 'Chandan Cyber Cafe',
  shopCode = 'CHAN-12',
  currentUser,
  onNavigateTab,
}) => {
  const effectiveShopName = currentUser?.shopName || shopName;
  const effectiveShopCode = currentUser?.shopCode || shopCode;
  const effectiveUpiId = currentUser?.upiId || `${effectiveShopCode.toLowerCase()}@upi`;
  // Modal states
  const [isAgentModalOpen, setIsAgentModalOpen] = useState(false);
  const [agentInitialMode, setAgentInitialMode] = useState<'wizard' | 'dashboard'>('dashboard');
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  // Real Subscription Status
  const [subStatus, setSubStatus] = useState<any>(null);

  const downloadAgentExe = () => {
    const link = document.createElement('a');
    link.href = '/downloads/PrintAgent-Setup.exe';
    link.download = 'PrintAgent-Setup.exe';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  const [isStandeeModalOpen, setIsStandeeModalOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Shop settings & toggles (Exact from screenshot)
  const [isShopOpen, setIsShopOpen] = useState(true);
  const [paperInkStatus, setPaperInkStatus] = useState<'all_good' | 'low_ink' | 'no_paper'>('all_good');
  const [customerMessage, setCustomerMessage] = useState('');
  const [savedCustomerMessage, setSavedCustomerMessage] = useState('');
  const [supportMessage, setSupportMessage] = useState('');

  // Countdown timer for demo (e.g. decrementing from real remainingSeconds)
  const [demoSecondsLeft, setDemoSecondsLeft] = useState(24 * 3600);

  // Fetch real subscription & demo status from backend
  const fetchSubscriptionStatus = async () => {
    try {
      const res = await fetch(`/api/v1/agent/shop-status/${encodeURIComponent(effectiveShopCode)}`);
      const json = await res.json();
      if (json.success && json.data) {
        setSubStatus(json.data);
        if (typeof json.data.remainingSeconds === 'number') {
          setDemoSecondsLeft(json.data.remainingSeconds);
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSubscriptionStatus();
  }, [effectiveShopCode]);

  // Live order metrics from backend
  const [metrics, setMetrics] = useState({
    todayPrints: 0,
    todayEarnings: 0,
    thisWeekOrders: 0,
    thisWeekEarnings: 0,
    lastWeekEarnings: 0,
  });

  const [weeklyOrders, setWeeklyOrders] = useState<any[]>([]);

  useEffect(() => {
    const timer = setInterval(() => {
      setDemoSecondsLeft((prev) => {
        if (prev <= 1) {
          setSubStatus((s: any) => (s ? { ...s, trialExpired: true, isExpired: true } : s));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const token = localStorage.getItem('token') || '';
        const res = await fetch('/api/v1/orders', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          let prints = 0;
          let todayEarn = 0;
          let weekEarn = 0;
          const weekList = data.data.slice(0, 7);

          data.data.forEach((o: any) => {
            todayEarn += o.grandTotal || 0;
            weekEarn += o.grandTotal || 0;
            if (o.items && Array.isArray(o.items)) {
              o.items.forEach((it: any) => {
                prints += (it.pageCount || 1) * (it.copies || 1);
              });
            }
          });

          setMetrics({
            todayPrints: prints,
            todayEarnings: todayEarn,
            thisWeekOrders: data.data.length,
            thisWeekEarnings: weekEarn,
            lastWeekEarnings: 0,
          });
          setWeeklyOrders(weekList);
        }
      } catch (_) {}
    };
    fetchStats();
  }, []);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(effectiveShopCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleSendWhatsAppSupport = () => {
    const text = encodeURIComponent(
      `Hello Cloud Print Support,\nShop ID: ${effectiveShopCode}\nShop: ${effectiveShopName}\nIssue: ${supportMessage || 'Need help with setup'}`
    );
    window.open(`https://wa.me/918404832414?text=${text}`, '_blank');
  };

  const handleSaveCustomerNotice = () => {
    if (!customerMessage.trim()) return;
    setSavedCustomerMessage(customerMessage.trim());
    alert('Notice set! Customers scanning your QR code will now see this message.');
  };

  const handleRemoveCustomerNotice = () => {
    setCustomerMessage('');
    setSavedCustomerMessage('');
  };

  return (
    <div className="min-h-screen bg-[#f3f4f8] text-slate-800 pb-16">
      {/* 1. Top Bar / Breadcrumb (Exact from Screenshot) */}
      <div className="bg-white border-b border-slate-200/80 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <h1 className="text-base font-black text-slate-900 tracking-tight">Overview</h1>
          <span className="text-slate-300">|</span>
          <span className="text-xs text-slate-400 font-medium">Home › Overview</span>
        </div>

        <div className="flex items-center space-x-3">
          {/* Agent Installed Pill (Exact from Screenshot) */}
          <div className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Agent is installed on the shop PC and working</span>
          </div>

          <button
            onClick={() => {
              setAgentInitialMode('dashboard');
              setIsAgentModalOpen(true);
            }}
            className="w-7 h-7 rounded-full bg-pink-500 hover:bg-pink-600 text-white flex items-center justify-center font-bold text-xs shadow-xs transition"
            title="Help & Windows Agent Guide"
          >
            ?
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* 2. Top Welcome Cards (Row of 2) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Good Morning Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
              👋
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Good Morning! 👋</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage your shop, serve your customers, grow with PrintHub Pro.
              </p>
            </div>
          </div>

          {/* Shop Profile ID Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-black text-xl shadow-xs shrink-0">
              {effectiveShopName ? effectiveShopName.charAt(0).toUpperCase() : 'S'}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-base font-extrabold text-slate-900 truncate">{effectiveShopName}</h2>
              <div className="flex items-center space-x-2 text-xs text-slate-500 font-mono mt-0.5">
                <span>Shop ID : {effectiveShopCode}</span>
                <button
                  onClick={handleCopyCode}
                  className="text-purple-600 hover:text-purple-800 text-[11px] font-sans font-bold flex items-center space-x-0.5"
                  title="Copy Shop ID"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedCode ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3. PrintHub Pro Agent Software v3.7.0 Card */}
        <div className="bg-[#f0fbf7] border border-emerald-200/80 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row items-center justify-between gap-5">
          {/* Left: Info & Badges */}
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0 mt-0.5">
              <Download className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-black text-slate-900">
                  PrintHub Pro PC Software v3.7.0
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                Always keep the latest version installed — new features + bug fixes
              </p>
              <div className="flex items-center space-x-1.5 text-xs text-slate-700 font-semibold pt-0.5">
                <span>🪟 Supported OS: Windows 10 and above</span>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-emerald-800 pt-1">
                <span className="flex items-center space-x-1">
                  <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                  <span>Auto Print</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                  <span>Secure</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                  <span>Regular updates</span>
                </span>
                <span className="flex items-center space-x-1">
                  <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />
                  <span>Better speed</span>
                </span>
              </div>
              <div className="pt-1">
                <button
                  onClick={() => {
                    setAgentInitialMode('dashboard');
                    setIsAgentModalOpen(true);
                  }}
                  className="text-xs font-bold text-slate-600 underline hover:text-slate-900"
                >
                  What's in Update
                </button>
              </div>
            </div>
          </div>

          {/* Center: Action Buttons */}
          <div className="flex flex-col items-center sm:items-start space-y-2 shrink-0">
            <button
              onClick={() => {
                downloadAgentExe();
                setAgentInitialMode('wizard');
                setIsAgentModalOpen(true);
              }}
              className="w-full sm:w-56 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-2"
              title="Download Windows Executable (.exe) and open setup wizard"
            >
              <Download className="w-4 h-4" />
              <span>Download Agent (.exe)</span>
            </button>

            {/* Microsoft Store Button */}
            <button
              onClick={() => {
                setAgentInitialMode('dashboard');
                setIsAgentModalOpen(true);
              }}
              className="w-full sm:w-56 py-2 px-3 bg-[#111] hover:bg-black text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center justify-center space-x-2 border border-slate-800"
            >
              <div className="grid grid-cols-2 gap-0.5 w-3 h-3">
                <span className="bg-red-500 w-1.5 h-1.5" />
                <span className="bg-green-500 w-1.5 h-1.5" />
                <span className="bg-blue-500 w-1.5 h-1.5" />
                <span className="bg-yellow-500 w-1.5 h-1.5" />
              </div>
              <div className="text-left leading-tight">
                <span className="text-[9px] text-slate-400 block">Get it from</span>
                <span className="font-bold text-[11px] block">Microsoft Store</span>
              </div>
            </button>

            <span className="text-[10px] text-slate-500 text-center sm:text-left max-w-56">
              Download in one click — then open the file. It installs on its own
            </span>

            <button
              onClick={() => setIsStandeeModalOpen(true)}
              className="w-full sm:w-56 py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download QR Poster</span>
            </button>
          </div>

          {/* Right: Live QR Code Box */}
          <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col items-center justify-center shrink-0">
            <div className="w-24 h-24 bg-white border border-slate-200 rounded-xl p-1 flex items-center justify-center shadow-xs overflow-hidden">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                  `${resolvePublicWebOrigin()}/?portal=customer&shop=${effectiveShopCode}`
                )}`}
                alt="Shop QR"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-bold text-xs text-slate-900 mt-1.5 block">Your Shop QR Code</span>
            <span className="text-[10px] text-slate-400">Scan to upload</span>
          </div>
        </div>

        {/* Demo / Subscription Expired Sticky Warning Alert */}
        {Boolean(
          subStatus?.isExpired ||
          subStatus?.trialExpired ||
          subStatus?.status === 'TRIAL_EXPIRED' ||
          subStatus?.status === 'EXPIRED' ||
          (subStatus?.isTrial && demoSecondsLeft <= 0) ||
          (subStatus?.trialPrintsLeft !== undefined && subStatus?.trialPrintsLeft <= 0)
        ) && (
          <div className="bg-gradient-to-r from-rose-600 to-red-700 text-white p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl border-2 border-rose-300">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-amber-300 animate-pulse" />
              </div>
              <div>
                <span className="text-xs sm:text-sm font-black block">
                  ⚠️ सब्सक्रिप्शन समाप्त! प्रिंटिंग और कस्टमर QR रोक दिए गए हैं (Printing Stopped)
                </span>
                <span className="text-[11px] text-rose-100">
                  {subStatus?.plan === 'TRIAL' || subStatus?.isTrial
                    ? '24 घंटे की डेमो अवधि पूरी हो चुकी है। तुरंत प्रिंटिंग चालू करने के लिए कोई भी प्लान एक्टिवेट करें।'
                    : 'आपका सब्सक्रिप्शन पैकेज समाप्त या निरस्त हो चुका है। प्रिंटिंग जारी रखने हेतु रिन्यू करें।'}
                </span>
              </div>
            </div>
            <button
              onClick={() => setIsUpgradeModalOpen(true)}
              className="px-5 py-2.5 bg-white text-rose-700 hover:bg-rose-50 font-black text-xs rounded-xl shadow transition shrink-0 flex items-center space-x-1.5"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>प्लान चुनें व शुरू करें 🚀</span>
            </button>
          </div>
        )}

        {/* 4. Subscription / Demo Status Banner */}
        {subStatus?.plan && subStatus.plan !== 'TRIAL' && !subStatus.isExpired && subStatus.status !== 'EXPIRED' ? (
          /* Active Paid Subscription Banner */
          <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white rounded-3xl p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-400 text-slate-900 px-3 py-1 rounded-full shadow-xs">
                  ACTIVE {subStatus.plan} SUBSCRIPTION
                </span>
                <span className="text-xs text-blue-200">Zero-Click Spooler Connected</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">{effectiveShopName} — Full Suite Active</h2>
              <p className="text-xs text-blue-100 max-w-xl">
                Unlimited Customer QR Ordering, Windows Zero-Click Automatic Printing, Photo Studio & POS billing active. Your shop will never stop.
              </p>
            </div>
            <button
              onClick={() => setIsUpgradeModalOpen(true)}
              className="px-6 py-3 rounded-2xl bg-white hover:bg-blue-50 text-slate-900 font-black text-xs shadow-md transition flex items-center justify-center space-x-2 shrink-0"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Subscription Details</span>
            </button>
          </div>
        ) : (
          /* Trial / Demo Container (Exact from Screenshot) */
          (() => {
            const isExpired = Boolean(
              subStatus?.isExpired ||
              subStatus?.trialExpired ||
              subStatus?.status === 'TRIAL_EXPIRED' ||
              subStatus?.status === 'EXPIRED' ||
              (subStatus?.isTrial && demoSecondsLeft <= 0) ||
              (subStatus?.trialPrintsLeft !== undefined && subStatus?.trialPrintsLeft <= 0)
            );

            return (
              <div className={`${isExpired ? 'bg-gradient-to-br from-[#7f1d1d] via-[#991b1b] to-[#450a0a] border-2 border-rose-500/50' : 'bg-gradient-to-br from-[#df2e4e] via-[#d62646] to-[#b81836]'} text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-6 transition-all duration-300`}>
                <div className="text-center space-y-1.5">
                  <div className="w-8 h-8 mx-auto flex items-center justify-center text-white/90">
                    {isExpired ? <AlertTriangle className="w-7 h-7 text-amber-300 animate-pulse" /> : <Clock className="w-7 h-7" />}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                    {isExpired ? 'Your Demo has Expired!' : 'Your Demo is Running'}
                  </h2>
                  <div className="py-1">
                    <span className={`text-3xl sm:text-4xl font-black font-mono tracking-widest ${isExpired ? 'text-amber-200' : 'text-white'} drop-shadow-sm`}>
                      {isExpired ? '00 : 00 : 00' : formatTimer(demoSecondsLeft)}
                    </span>
                  </div>
                  <p className="text-xs text-white/90 font-medium">
                    {isExpired
                      ? '⛔ Demo samapt ho gaya hai — As promised, printing has stopped.'
                      : `Demo khatam hone me itna time · ${subStatus?.trialPrintsLeft ?? 10} / 10 prints left`}
                  </p>
                  <p className="text-xs text-white/80 max-w-lg mx-auto">
                    {isExpired
                      ? 'Printing & Customer QR are locked. Choose a plan below to resume your shop instantly.'
                      : 'As soon as the demo ends, printing will stop. Get a plan now — your shop will never stop.'}
                  </p>
                </div>

                {/* 4 Subscription Plans Grid (Exact Prices and Layout from Screenshot) */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-slate-900">
                  {/* Plan 1: Monthly */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="bg-white rounded-2xl p-4 text-center shadow-md border border-white/40 flex flex-col justify-between hover:scale-[1.02] hover:shadow-lg transition cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Monthly</span>
                      <div className="flex items-center justify-center space-x-1 mt-1">
                        <span className="text-xs text-slate-400 line-through">₹499</span>
                        <span className="text-xl font-black text-slate-900 font-mono">₹249</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 mt-2 text-[11px] text-slate-500">
                      <span>Every month</span>
                      <span className="block text-[10px] text-slate-400">Starter features</span>
                    </div>
                  </div>

                  {/* Plan 2: Pro (POPULAR - Highlighted) */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="bg-white rounded-2xl p-4 text-center shadow-lg border-2 border-amber-400 relative flex flex-col justify-between hover:scale-[1.02] hover:shadow-xl transition cursor-pointer"
                  >
                    <div className="absolute -top-2.5 left-1/2 transform -translate-x-1/2">
                      <span className="bg-amber-400 text-slate-900 text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                        POPULAR
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-bold text-purple-700 block mt-1">Pro</span>
                      <div className="flex items-center justify-center space-x-1 mt-1">
                        <span className="text-xs text-slate-400 line-through">₹1499</span>
                        <span className="text-xl font-black text-purple-800 font-mono">₹699</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 mt-2 text-[11px] text-slate-500">
                      <span>Per year</span>
                      <span className="block text-[10px] text-emerald-600 font-semibold">Advance unlocked</span>
                    </div>
                  </div>

                  {/* Plan 3: Premium */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="bg-white rounded-2xl p-4 text-center shadow-md border border-white/40 flex flex-col justify-between hover:scale-[1.02] hover:shadow-lg transition cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Premium</span>
                      <div className="flex items-center justify-center space-x-1 mt-1">
                        <span className="text-xs text-slate-400 line-through">₹1999</span>
                        <span className="text-xl font-black text-slate-900 font-mono">₹889</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 mt-2 text-[11px] text-slate-500">
                      <span>Per year</span>
                      <span className="block text-[10px] text-slate-400">All features free</span>
                    </div>
                  </div>

                  {/* Plan 4: Lifetime */}
                  <div
                    onClick={() => setIsUpgradeModalOpen(true)}
                    className="bg-white rounded-2xl p-4 text-center shadow-md border border-white/40 flex flex-col justify-between hover:scale-[1.02] hover:shadow-lg transition cursor-pointer"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-700 block">Lifetime</span>
                      <div className="flex items-center justify-center space-x-1 mt-1">
                        <span className="text-xs text-slate-400 line-through">₹3999</span>
                        <span className="text-xl font-black text-emerald-700 font-mono">₹1499</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 mt-2 text-[11px] text-slate-500">
                      <span>One time</span>
                      <span className="block text-[10px] text-emerald-600 font-semibold">Premium, forever</span>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-white/80 text-center max-w-xl mx-auto leading-relaxed">
                  Click any plan above to activate instantly with zero downtime. Your shop will immediately resume printing.
                </p>
              </div>
            );
          })()
        )}

        {/* 5. "Any Problem in Setup?" (Green Container / WhatsApp Support - Exact from Screenshot) */}
        <div className="bg-emerald-600 text-white rounded-3xl p-6 sm:p-7 shadow-md space-y-4">
          <div className="text-center space-y-1">
            <div className="w-7 h-7 mx-auto text-white/90">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-black">Any Problem in Setup?</h3>
            <p className="text-xs text-emerald-100">
              Or is the print not coming out? — Write a message now, get help on WhatsApp
            </p>
          </div>

          <div className="max-w-xl mx-auto space-y-3">
            {/* Shop ID Display */}
            <div>
              <label className="block text-[11px] font-bold text-emerald-100 uppercase tracking-wider mb-1">
                # YOUR SHOP ID
              </label>
              <div className="flex items-center bg-white rounded-xl px-3 py-2 text-slate-900 text-xs font-mono font-bold justify-between shadow-xs">
                <span>{effectiveShopCode}</span>
                <button
                  onClick={handleCopyCode}
                  className="text-emerald-700 hover:text-emerald-900"
                  title="Copy"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Write Problem */}
            <div>
              <label className="block text-[11px] font-bold text-emerald-100 uppercase tracking-wider mb-1">
                ✍ WRITE YOUR PROBLEM
              </label>
              <textarea
                rows={2}
                value={supportMessage}
                onChange={(e) => setSupportMessage(e.target.value)}
                placeholder="e.g., Print not coming out / Printer list not showing / Setup problem..."
                className="w-full bg-white rounded-xl p-3 text-slate-900 text-xs placeholder:text-slate-400 focus:outline-none shadow-xs"
              />
            </div>

            <button
              onClick={handleSendWhatsAppSupport}
              className="w-full py-3 bg-[#0d8258] hover:bg-[#0a6d49] text-white font-black text-xs rounded-xl shadow-md transition flex items-center justify-center space-x-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Send on WhatsApp</span>
            </button>

            <div className="text-center pt-1 text-xs font-bold text-emerald-100">
              <span>📞 84048 32414</span>
            </div>
          </div>
        </div>

        {/* 6. Shop Status & Ink/Paper Status (Row of 2 Cards - Exact from Screenshot) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Shop Status Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <span className={`w-2.5 h-2.5 rounded-full ${isShopOpen ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                <h4 className="font-black text-xs text-slate-900">
                  {isShopOpen ? 'Shop is Open' : 'Shop is Closed'}
                </h4>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {isShopOpen
                  ? 'When closed, customers can’t place orders.'
                  : 'Shop is currently closed. New orders blocked.'}
              </p>
            </div>

            <button
              onClick={() => setIsShopOpen(!isShopOpen)}
              className={`px-4 py-1.5 rounded-xl text-xs font-bold transition border ${
                isShopOpen
                  ? 'bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
              }`}
            >
              {isShopOpen ? 'Close Shop' : 'Open Shop'}
            </button>
          </div>

          {/* Ink / Paper Status Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-2">
            <div>
              <h4 className="font-black text-xs text-slate-900">Ink/Paper Status</h4>
              <p className="text-[11px] text-slate-500">Customers will see this on the QR page</p>
            </div>

            <div className="flex items-center gap-2 pt-0.5">
              <button
                onClick={() => setPaperInkStatus('all_good')}
                className={`flex-1 py-1 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 border ${
                  paperInkStatus === 'all_good'
                    ? 'bg-purple-50 text-purple-700 border-purple-400 font-black'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>All Good</span>
              </button>

              <button
                onClick={() => setPaperInkStatus('low_ink')}
                className={`flex-1 py-1 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 border ${
                  paperInkStatus === 'low_ink'
                    ? 'bg-amber-50 text-amber-800 border-amber-400 font-black'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                <span>Low on Ink</span>
              </button>

              <button
                onClick={() => setPaperInkStatus('no_paper')}
                className={`flex-1 py-1 px-2 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 border ${
                  paperInkStatus === 'no_paper'
                    ? 'bg-rose-50 text-rose-800 border-rose-400 font-black'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <span>Out of Paper</span>
              </button>
            </div>
          </div>
        </div>

        {/* 6b. Cyber Cafe Daily Studios & Quick Tools Launcher */}
        {onNavigateTab && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center space-x-1.5">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>{lang === 'hi' ? 'साइबर कैफे पावर टूल्स (1-क्लिक लॉन्च)' : 'Cyber Cafe Daily Studios & Tools'}</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  {lang === 'hi'
                    ? 'पासपोर्ट फोटो, PVC आधार कार्ड, सरकारी फॉर्म रीसाइज़र, PDF टूल्स, POS बिलिंग व उधार खाता'
                    : 'Most-used cyber cafe tools ready on your counter: Photo Lab, PVC Cards, Sarkari Resizer, PDF Studio & POS'}
                </p>
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200 w-max">
                8 Active Tools
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  tab: 'photo-studio',
                  title: lang === 'hi' ? 'पासपोर्ट फोटो लैब' : 'Passport Photo Lab',
                  sub: '35×45mm, Visa & 4×6/A4 Sheet',
                  icon: Camera,
                  accent: 'bg-pink-50 text-pink-600 border-pink-200/80',
                },
                {
                  tab: 'pvc-card',
                  title: lang === 'hi' ? 'PVC आधार/पैन कार्ड' : 'PVC Card Studio',
                  sub: 'CR-80 Aadhaar, PAN & Voter Print',
                  icon: CreditCard,
                  accent: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
                },
                {
                  tab: 'sarkari-hub',
                  title: lang === 'hi' ? 'सरकारी फॉर्म हब' : 'Sarkari Form Resizer',
                  sub: 'SSC, UPSC, RRB Exact px & KB',
                  icon: Landmark,
                  accent: 'bg-amber-50 text-amber-700 border-amber-200/80',
                },
                {
                  tab: 'docs-studio',
                  title: lang === 'hi' ? 'PDF व रिज़्यूमे टूल्स' : 'PDF & Resume Studio',
                  sub: 'Merge, Image-to-PDF & Biodata',
                  icon: FileText,
                  accent: 'bg-teal-50 text-teal-700 border-teal-200/80',
                },
                {
                  tab: 'pos',
                  title: lang === 'hi' ? 'काउंटर POS बिलिंग' : 'Counter POS Billing',
                  sub: 'Walk-in Cash + UPI Split Bill',
                  icon: Calculator,
                  accent: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
                },
                {
                  tab: 'crm',
                  title: lang === 'hi' ? 'डिजिटल उधार खाता' : 'Udhar Khata CRM',
                  sub: 'Credit Ledger & WhatsApp Alert',
                  icon: BookOpen,
                  accent: 'bg-blue-50 text-blue-700 border-blue-200/80',
                },
                {
                  tab: 'commercial',
                  title: lang === 'hi' ? 'कार्ड व बिल बुक' : 'Card & Bill Book',
                  sub: 'Visiting Card, Memo & Handbill',
                  icon: Palette,
                  accent: 'bg-purple-50 text-purple-700 border-purple-200/80',
                },
                {
                  tab: 'hardware',
                  title: lang === 'hi' ? 'हार्डवेयर व मुनाफा' : 'Hardware & Profit',
                  sub: 'Toner Health & Margin Calc',
                  icon: Gauge,
                  accent: 'bg-slate-100 text-slate-700 border-slate-200',
                },
              ].map((tool) => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.tab}
                    type="button"
                    onClick={() => onNavigateTab(tool.tab)}
                    className="p-3 rounded-2xl border border-slate-200/90 hover:border-purple-400 hover:shadow-sm bg-slate-50/50 hover:bg-white text-left transition flex flex-col justify-between gap-2 group"
                  >
                    <div className={`w-8 h-8 rounded-xl border flex items-center justify-center ${tool.accent}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-extrabold text-xs text-slate-900 group-hover:text-purple-700 block">
                        {tool.title}
                      </span>
                      <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                        {tool.sub}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 7. Daily & Weekly 4 KPI Stat Cards (Exact from Screenshot) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Card 1: Today's Prints */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-1">
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center text-sm mb-2">
              <Printer className="w-4 h-4" />
            </div>
            <span className="text-2xl font-black text-slate-900 font-mono block">
              {metrics.todayPrints}
            </span>
            <span className="text-xs text-slate-500 font-medium block">Today's Prints</span>
          </div>

          {/* Card 2: Today's Earnings */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-1">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center text-sm mb-2">
              <span className="font-black text-sm">₹</span>
            </div>
            <span className="text-2xl font-black text-emerald-600 font-mono block">
              ₹{metrics.todayEarnings.toFixed(0)}
            </span>
            <span className="text-xs text-slate-500 font-medium block">Today's Earnings</span>
          </div>

          {/* Card 3: This Week's Orders */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-1">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-sm mb-2">
              <FileText className="w-4 h-4" />
            </div>
            <span className="text-2xl font-black text-slate-900 font-mono block">
              {metrics.thisWeekOrders}
            </span>
            <span className="text-xs text-slate-500 font-medium block">This Week's Orders</span>
            <span className="text-[10px] text-slate-400 block pt-0.5">
              Marks a page when the file prints completely
            </span>
          </div>

          {/* Card 4: This Week's Earnings */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-1">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center text-sm mb-2">
              <TrendingUp className="w-4 h-4" />
            </div>
            <span className="text-2xl font-black text-slate-900 font-mono block">
              ₹{metrics.thisWeekEarnings.toFixed(0)}
            </span>
            <span className="text-xs text-slate-500 font-medium block">This Week's Earnings</span>
            <span className="text-[10px] text-slate-400 block pt-0.5">
              Marks a page when the file prints completely
            </span>
          </div>
        </div>

        {/* 8. "Message to Customer" Card (Yellow Banner - Exact from Screenshot) */}
        <div className="bg-[#fff9eb] border border-amber-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
          <div>
            <h4 className="font-black text-xs text-slate-900 flex items-center space-x-1.5">
              <span>📢 Message to Customer</span>
            </h4>
            <p className="text-[11px] text-slate-600 mt-0.5">
              This shows to the customer on the QR page — an offer, "no color today", a holiday, anything
            </p>
          </div>

          <div className="space-y-2">
            <input
              type="text"
              value={customerMessage}
              onChange={(e) => setCustomerMessage(e.target.value)}
              placeholder='e.g., "Aaj sirf B&W" ya "Holi offer: sab ₹2"'
              className="w-full bg-white border border-amber-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />

            <div className="flex items-center space-x-2">
              <button
                onClick={handleSaveCustomerNotice}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-900 font-black text-xs rounded-xl shadow-xs transition flex items-center space-x-1"
              >
                <span>📢 Show Message</span>
              </button>

              <button
                onClick={handleRemoveCustomerNotice}
                className="px-3 py-2 text-slate-500 hover:text-slate-800 text-xs font-semibold flex items-center space-x-1"
              >
                <span>✕ Remove</span>
              </button>

              {savedCustomerMessage && (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  Active Notice: "{savedCustomerMessage}"
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 9. Feedback / Customer Sentiment (Row of 3 Pills - Exact from Screenshot) */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 text-center shadow-xs">
            <div className="w-6 h-6 mx-auto text-slate-400 mb-1">
              <Meh className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-700 block">Not enough data yet</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Customer Rating</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 text-center shadow-xs">
            <div className="w-6 h-6 mx-auto text-emerald-500 mb-1">
              <Smile className="w-5 h-5" />
            </div>
            <span className="text-base font-black text-slate-900 font-mono block">0</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Customer Khush</span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 text-center shadow-xs">
            <div className="w-6 h-6 mx-auto text-rose-500 mb-1">
              <Frown className="w-5 h-5" />
            </div>
            <span className="text-base font-black text-slate-900 font-mono block">0</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Complaints</span>
          </div>
        </div>

        {/* 10. "Last 7 Days" Table Section (Exact from Screenshot) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h4 className="font-black text-sm text-slate-900 flex items-center space-x-1.5">
              <span>📊 Last 7 Days</span>
            </h4>
          </div>

          {/* This Week vs Last Week */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-xl border border-slate-100">
            <div>
              <span className="text-[11px] text-slate-400 block">This Week</span>
              <span className="text-lg font-black text-slate-900 font-mono">
                ₹{metrics.thisWeekEarnings.toFixed(0)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Last Week</span>
              <span className="text-lg font-black text-slate-900 font-mono">
                ₹{metrics.lastWeekEarnings.toFixed(0)}
              </span>
            </div>
          </div>

          {/* Table Headers */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-bold">
                  <th className="py-2 px-3">Day</th>
                  <th className="py-2 px-3">Orders</th>
                  <th className="py-2 px-3">Prints</th>
                  <th className="py-2 px-3 text-right">Earnings</th>
                </tr>
              </thead>
              <tbody>
                {weeklyOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 text-xs">
                      Is hafte koi paid order nahi
                    </td>
                  </tr>
                ) : (
                  weeklyOrders.map((ord, idx) => (
                    <tr key={ord.id || idx} className="border-b border-slate-100 text-slate-700">
                      <td className="py-2 px-3 font-semibold">
                        {new Date(ord.createdAt).toLocaleDateString('en-IN', { weekday: 'short' })}
                      </td>
                      <td className="py-2 px-3 font-mono">{ord.orderNumber}</td>
                      <td className="py-2 px-3">{ord.items?.length || 1} pgs</td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">
                        ₹{ord.grandTotal}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Windows Print Agent Simulation Modal */}
      <PrintAgentModal
        isOpen={isAgentModalOpen}
        onClose={() => setIsAgentModalOpen(false)}
        shopName={effectiveShopName}
        shopCode={effectiveShopCode}
        initialMode={agentInitialMode}
        lang={lang}
      />

      {/* Printable Counter Standee Modal */}
      <CounterStandeeModal
        isOpen={isStandeeModalOpen}
        onClose={() => setIsStandeeModalOpen(false)}
        shopName={effectiveShopName}
        shopCode={effectiveShopCode}
        upiId={effectiveUpiId}
        lang={lang}
      />

      {/* Plan Upgrade & Activation Modal */}
      <UpgradePlanModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        shopName={effectiveShopName}
        shopCode={effectiveShopCode}
        currentPlan={subStatus?.plan || 'TRIAL'}
        trialHoursLeft={subStatus?.trialHoursLeft || '0h 00m'}
        trialPrintsLeft={subStatus?.trialPrintsLeft ?? 0}
        totalPrintsLimit={subStatus?.totalPrintsLimit ?? 10}
        onUpgradeSuccess={() => {
          setIsUpgradeModalOpen(false);
          fetchSubscriptionStatus();
          window.dispatchEvent(new Event('plan-change'));
        }}
        lang={lang}
      />
    </div>
  );
};
