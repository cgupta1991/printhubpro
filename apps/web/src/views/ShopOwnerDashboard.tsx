import React, { useState, useEffect } from 'react';
import {
  Play,
  Check,
  RefreshCw,
  Layers,
  Cpu,
  Clock,
  History,
  X,
  Laptop,
  AlertTriangle,
  MessageSquare,
  FileText,
  Volume2,
  VolumeX,
  Sparkles,
  Printer,
  QrCode,
  ShieldCheck,
  Camera,
  CreditCard,
  Landmark,
  BookOpen,
  Gauge,
  Palette,
  Calculator,
} from 'lucide-react';
import { CounterStandeeModal } from '../components/CounterStandeeModal';
import { PrintAgentModal } from '../components/PrintAgentModal';
import { PlanCapabilities, resolvePlanCapabilities } from '../utils/planCapabilities';

interface ShopOwnerDashboardProps {
  lang: 'en' | 'hi';
  capabilities?: PlanCapabilities;
  currentPlan?: string;
  onOpenUpgrade?: () => void;
}

export const ShopOwnerDashboard: React.FC<ShopOwnerDashboardProps> = ({
  lang,
  capabilities,
  currentPlan = 'TRIAL',
  onOpenUpgrade,
}) => {
  const effectiveCaps = capabilities || resolvePlanCapabilities(currentPlan);
  const [orders, setOrders] = useState<any[]>([]);
  const [summary, setSummary] = useState({
    totalOrdersToday: 0,
    totalRevenueToday: 0,
    queuedCount: 0,
    processingCount: 0,
    completedCount: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isAgentRunning, setIsAgentRunning] = useState(false);
  const [selectedTimelineOrder, setSelectedTimelineOrder] = useState<any | null>(null);

  // Print Agent Modal state (Screenshots 1 & 2 simulator)
  const [isPrintAgentModalOpen, setIsPrintAgentModalOpen] = useState(false);
  const [printAgentInitialMode, setPrintAgentInitialMode] = useState<'wizard' | 'dashboard'>('dashboard');

  // Pairing Modal state
  const [pairingModalOpen, setPairingModalOpen] = useState(false);
  const [activePairingCode, setActivePairingCode] = useState<string | null>(null);
  const [pairingExpiresIn, setPairingExpiresIn] = useState(600);

  // Advanced features state: Sound, GST, Live Stream, Standee
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedGstOrder, setSelectedGstOrder] = useState<any | null>(null);
  const [isGstModalOpen, setIsGstModalOpen] = useState(false);
  const [customerGstinInput, setCustomerGstinInput] = useState('');
  const [isStandeeModalOpen, setIsStandeeModalOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);

  const token = localStorage.getItem('token') || '';
  const currentUser = (() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  })();

  const announceOrder = (name: string, amt: number) => {
    if (!soundEnabled || !effectiveCaps.voiceSoundbox) return;
    try {
      if ('speechSynthesis' in window) {
        const text = lang === 'hi'
          ? `नया प्रिंट ऑर्डर प्राप्त हुआ, राशि ${amt} रुपये`
          : `New print order received for rupees ${amt}`;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
        window.speechSynthesis.speak(utterance);
      }
    } catch (_) {}
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch live orders
      const ordersRes = await fetch('/api/v1/orders', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const ordersData = await ordersRes.json();
      if (ordersData.success && Array.isArray(ordersData.data)) {
        setOrders(ordersData.data);
      }

      // 2. Fetch today summary
      const summaryRes = await fetch('/api/v1/orders/summary/today', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const summaryData = await summaryRes.json();
      if (summaryData.success && summaryData.data) {
        setSummary(summaryData.data);
      }
    } catch (_) {
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Real-time Server-Sent Events (SSE) Stream
    let eventSource: EventSource | null = null;
    if (token) {
      try {
        eventSource = new EventSource(`/api/v1/orders/live-stream?token=${token}`);
        eventSource.onopen = () => setIsStreaming(true);
        eventSource.onerror = () => setIsStreaming(false);

        eventSource.addEventListener('NEW_ORDER', (e: any) => {
          try {
            const data = JSON.parse(e.data);
            announceOrder(data.customerName || 'Customer', data.grandTotal);
          } catch (_) {}
          fetchData();
        });

        eventSource.addEventListener('ORDER_UPDATED', () => {
          fetchData();
        });
      } catch (_) {
        setIsStreaming(false);
      }
    }

    const interval = setInterval(fetchData, 8000);
    return () => {
      clearInterval(interval);
      if (eventSource) eventSource.close();
    };
  }, [token, soundEnabled, lang]);

  const sendWhatsApp = async (orderId: string) => {
    if (!effectiveCaps.whatsappAlerts) {
      alert(lang === 'hi' ? 'WhatsApp अलर्ट के लिए प्लान अपग्रेड करें।' : `WhatsApp alerts are locked on "${currentPlan}" plan.`);
      onOpenUpgrade?.();
      return;
    }
    try {
      const res = await fetch(`/api/v1/orders/${orderId}/whatsapp-link`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.status === 403 && data?.upgradeRequired) {
        alert(data.error);
        onOpenUpgrade?.();
        return;
      }
      if (data.success && data.data?.waLink) {
        window.open(data.data.waLink, '_blank');
      }
    } catch (err: any) {
      alert('Could not open WhatsApp: ' + err.message);
    }
  };

  const openGstInvoice = async (orderId: string, gstin?: string) => {
    if (!effectiveCaps.gstInvoicing) {
      alert(
        lang === 'hi'
          ? `ऑटोमैटिक GST Tax Invoice आपके वर्तमान "${currentPlan}" प्लान में लॉक है। अनलॉक करने के लिए अपग्रेड करें।`
          : `Automated GST Tax Invoicing is locked on "${currentPlan}" plan. Upgrade plan to unlock.`
      );
      onOpenUpgrade?.();
      return;
    }
    try {
      const query = gstin ? `?customerGstin=${encodeURIComponent(gstin)}` : '';
      const res = await fetch(`/api/v1/orders/${orderId}/gst-invoice${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.status === 403 && data?.upgradeRequired) {
        alert(data.error);
        onOpenUpgrade?.();
        return;
      }
      if (data.success) {
        setSelectedGstOrder(data.data);
        setIsGstModalOpen(true);
      }
    } catch (err: any) {
      alert('Could not generate GST invoice: ' + err.message);
    }
  };

  const updateStatus = async (id: string, status: string, paymentStatus?: string) => {
    try {
      const res = await fetch(`/api/v1/orders/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, paymentStatus }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        alert(json?.error || 'Cannot update order status right now');
        return;
      }
      fetchData();
    } catch (_) {}
  };

  const dispatchToPrinter = async (orderItemId: string) => {
    try {
      const res = await fetch(`/api/v1/orders/items/${orderItemId}/print`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        alert(json?.error || 'Cannot dispatch to printer before payment');
        return;
      }
      fetchData();
    } catch (_) {}
  };

  const triggerMockAgentCycle = async () => {
    setIsAgentRunning(true);
    try {
      const res = await fetch('/api/v1/orders/mock-agent/cycle', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        fetchData();
      }
    } catch (_) {
    } finally {
      setIsAgentRunning(false);
    }
  };

  const generatePairingCode = async () => {
    try {
      const res = await fetch('/api/v1/agent/generate-pairing-code', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setActivePairingCode(data.data.pairingCode);
        setPairingExpiresIn(600);
        setPairingModalOpen(true);
      }
    } catch (err) {
      alert('Failed to generate pairing code');
    }
  };

  const openTimeline = async (orderId: string) => {
    try {
      const res = await fetch(`/api/v1/orders/${orderId}/timeline`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setSelectedTimelineOrder(data.data);
      }
    } catch (_) {}
  };

  const reconcileJob = async (jobId: string, resolution: 'MARK_COMPLETED' | 'RE_SPOOL') => {
    try {
      await fetch(`/api/v1/agent/jobs/${jobId}/reconcile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          resolution,
          notes: 'Reconciled via Shop Owner Dashboard',
        }),
      });
      fetchData();
    } catch (_) {}
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner & Windows Agent Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 text-white p-6 rounded-2xl shadow-md">
        <div>
          <span className="text-xs uppercase font-bold text-blue-400 tracking-wider block">
            {lang === 'hi' ? 'दुकानदार कमांड सेंटर' : 'Shop Command Center'}
          </span>
          <h1 className="text-2xl font-black mt-1">
            {lang === 'hi' ? 'लाइव ऑर्डर्स एवं प्रिंटर प्रबंधन' : 'Live Orders & Print Queue'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live SSE Pulse */}
          <div className="flex items-center space-x-1.5 px-3 py-2 bg-slate-800 rounded-xl border border-slate-700 text-xs font-semibold">
            <span className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <span className="text-slate-300">{isStreaming ? 'Live Push' : 'Polling'}</span>
          </div>

          {/* Sound Alert Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2.5 rounded-xl border transition ${
              soundEnabled
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-600/30'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
            }`}
            title={soundEnabled ? 'Voice & Sound Alerts ON' : 'Voice & Sound Alerts MUTED'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          {/* Windows Print Agent Desktop App GUI Button */}
          <button
            onClick={() => {
              setPrintAgentInitialMode('dashboard');
              setIsPrintAgentModalOpen(true);
            }}
            className="px-4 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-md transition"
            title="Open Windows Print Agent PC Software"
          >
            <Printer className="w-4 h-4" />
            <span>{lang === 'hi' ? '💻 Windows प्रिंट एजेंट' : '💻 Windows Print Agent'}</span>
          </button>

          <button
            onClick={generatePairingCode}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow transition"
          >
            <Laptop className="w-4 h-4" />
            <span>{lang === 'hi' ? 'Windows PC पेयर करें' : 'Pair Windows PC'}</span>
          </button>

          <button
            onClick={triggerMockAgentCycle}
            disabled={isAgentRunning}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow transition"
          >
            <Cpu className={`w-4 h-4 ${isAgentRunning ? 'animate-spin' : ''}`} />
            <span>
              {isAgentRunning
                ? 'Spooling...'
                : lang === 'hi'
                ? 'ऑटो-प्रिंट चलाएं'
                : 'Run Print Agent Cycle'}
            </span>
          </button>

          {/* Counter QR Standee Button */}
          <button
            onClick={() => setIsStandeeModalOpen(true)}
            className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow transition"
            title="Generate Printable Counter Standee"
          >
            <QrCode className="w-4 h-4" />
            <span>{lang === 'hi' ? 'काउंटर QR स्टैंडी' : 'Counter Standee'}</span>
          </button>

          <button
            onClick={fetchData}
            className="p-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700"
            title="Refresh Orders"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 20-in-1 Cyber Cafe Super Suite Dock */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600">
              <Sparkles className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-sm text-slate-900 tracking-tight">
              {lang === 'hi' ? '20-इन-1 साइबर कैफे एवं ज़ेरॉक्स टूलकिट' : '20-in-1 Cyber Cafe & Print Super Suite'}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800">
              All 20 Active
            </span>
          </div>
          <div className="flex items-center space-x-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Zero File Retention Active • Auto-wiped upon print</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-2 text-center text-xs">
          {[
            { label: 'Fast Queue', icon: '⚡', color: 'bg-blue-50 text-blue-700' },
            { label: 'Counter POS', icon: '🧾', color: 'bg-emerald-50 text-emerald-700' },
            { label: 'Passport Lab', icon: '📷', color: 'bg-indigo-50 text-indigo-700' },
            { label: 'Smart PVC', icon: '💳', color: 'bg-teal-50 text-teal-700' },
            { label: 'Sarkari Hub', icon: '🏛️', color: 'bg-amber-50 text-amber-700' },
            { label: 'PDF Merge', icon: '📑', color: 'bg-purple-50 text-purple-700' },
            { label: 'Resume Maker', icon: '📝', color: 'bg-rose-50 text-rose-700' },
            { label: 'Visiting Cards', icon: '🎨', color: 'bg-pink-50 text-pink-700' },
            { label: 'Udhar Khata', icon: '📖', color: 'bg-yellow-50 text-yellow-700' },
            { label: 'Fleet Health', icon: '⚙️', color: 'bg-slate-100 text-slate-700' },
            { label: 'QR Standee', icon: '🖨️', color: 'bg-cyan-50 text-cyan-700' },
            { label: 'GST Invoices', icon: '💼', color: 'bg-emerald-50 text-emerald-700' },
            { label: 'WhatsApp UPI', icon: '💬', color: 'bg-green-50 text-green-700' },
            { label: 'Zero Retention', icon: '🔒', color: 'bg-teal-50 text-teal-700' },
            { label: 'A3/A4 Duplex', icon: '📐', color: 'bg-blue-50 text-blue-700' },
            { label: 'Rotate 90°', icon: '🔄', color: 'bg-indigo-50 text-indigo-700' },
            { label: 'Img to PDF', icon: '🖼️', color: 'bg-purple-50 text-purple-700' },
            { label: 'Shift Drawer', icon: '💰', color: 'bg-amber-50 text-amber-700' },
            { label: 'P&L Reports', icon: '📊', color: 'bg-emerald-50 text-emerald-700' },
            { label: 'Auto Spooler', icon: '🤖', color: 'bg-slate-100 text-slate-700' },
          ].map((tool, idx) => (
            <div
              key={idx}
              className={`p-2 rounded-xl border border-slate-100 hover:shadow-xs transition ${tool.color} flex flex-col items-center justify-center`}
            >
              <span className="text-base mb-0.5">{tool.icon}</span>
              <span className="font-bold text-[9px] truncate max-w-full">{tool.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-medium block">
            {lang === 'hi' ? 'आज की कुल बिक्री' : "Today's Sales"}
          </span>
          <span className="text-3xl font-extrabold text-slate-900 mt-1 block">
            ₹ {summary.totalRevenueToday.toFixed(2)}
          </span>
          <span className="text-xs text-emerald-600 font-semibold mt-1 block">
            {summary.totalOrdersToday} {lang === 'hi' ? 'ऑर्डर्स कुल' : 'Orders total'}
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-medium block">
            {lang === 'hi' ? 'लाइव कतार में' : 'Active Queue'}
          </span>
          <span className="text-3xl font-extrabold text-amber-600 mt-1 block">
            {summary.queuedCount} Jobs
          </span>
          <span className="text-xs text-slate-400 mt-1 block">Waiting for spool</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-medium block">
            {lang === 'hi' ? 'प्रिंट हो रहा है' : 'Printing in Progress'}
          </span>
          <span className="text-3xl font-extrabold text-blue-600 mt-1 block">
            {summary.processingCount} Jobs
          </span>
          <span className="text-xs text-blue-600 font-semibold mt-1 block">
            Spooling to hardware
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-medium block">
            {lang === 'hi' ? 'तैयार / डिलीवर' : 'Completed / Ready'}
          </span>
          <span className="text-3xl font-extrabold text-emerald-600 mt-1 block">
            {summary.completedCount} Jobs
          </span>
          <span className="text-xs text-slate-400 mt-1 block">Handed over</span>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-800 flex items-center space-x-2">
            <Layers className="w-5 h-5 text-blue-600" />
            <span>{lang === 'hi' ? 'आए हुए ऑर्डर्स की सूची' : 'Incoming Order Pipeline'}</span>
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            {orders.length} {lang === 'hi' ? 'कुल ऑर्डर्स' : 'total orders'}
          </span>
        </div>

        <div className="space-y-3">
          {orders.map((order) => {
            const isUnpaidUpi =
              order.paymentMethod === 'UPI_ONLINE' && order.paymentStatus !== 'PAID';
            return (
            <div
              key={order.id}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-300 transition"
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-base text-slate-900 font-mono">
                    {order.orderNumber}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 font-mono">
                    Token: {order.pickupCode}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      isUnpaidUpi || order.status === 'PENDING_PAYMENT'
                        ? 'bg-rose-100 text-rose-800'
                        : order.status === 'QUEUED'
                        ? 'bg-amber-100 text-amber-800'
                        : order.status === 'PRINTING' || order.status === 'PROCESSING'
                        ? 'bg-blue-100 text-blue-800 animate-pulse'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {isUnpaidUpi || order.status === 'PENDING_PAYMENT' ? '🔒 UPI PENDING' : order.status}
                  </span>
                </div>
                <p className="text-sm font-semibold text-slate-800">
                  {order.customerName} {order.customerPhone ? `(${order.customerPhone})` : ''}
                </p>
                <div className="text-xs text-slate-500 space-y-1">
                  {order.items?.map((item: any) => (
                    <div key={item.id} className="flex items-center space-x-2">
                      <span>• {item.fileName}</span>
                      <span className="text-slate-400">
                        ({item.pageCount}p, {item.copies}x, {item.colorMode}, {item.paperSize})
                      </span>
                      {!isUnpaidUpi && item.printJobs?.length === 0 && order.status === 'QUEUED' && (
                        <button
                          onClick={() => dispatchToPrinter(item.id)}
                          className="text-xs text-blue-600 hover:underline font-bold"
                        >
                          [Dispatch Print]
                        </button>
                      )}
                      {item.printJobs?.[0]?.status === 'UNCERTAIN' && (
                        <div className="flex items-center space-x-1.5 text-amber-600 font-bold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Uncertain Spooler State</span>
                          <button
                            onClick={() => reconcileJob(item.printJobs[0].id, 'MARK_COMPLETED')}
                            className="text-xs text-emerald-600 underline ml-2"
                          >
                            Mark Completed
                          </button>
                          <button
                            onClick={() => reconcileJob(item.printJobs[0].id, 'RE_SPOOL')}
                            className="text-xs text-blue-600 underline ml-1"
                          >
                            Re-Spool
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-4">
                <div className="text-right">
                  <span className="font-bold text-base text-slate-900 block">
                    ₹{order.grandTotal?.toFixed(2)}
                  </span>
                  <span
                    className={`text-xs font-semibold block ${
                      order.paymentStatus === 'PAID'
                        ? 'text-emerald-600'
                        : isUnpaidUpi
                        ? 'text-rose-600'
                        : 'text-amber-600'
                    }`}
                  >
                    {order.paymentStatus === 'PAID'
                      ? '✓ Paid'
                      : isUnpaidUpi
                      ? '🔒 UPI Unpaid (Print Locked)'
                      : '⏳ Cash Due'}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => sendWhatsApp(order.id)}
                    className="p-2 text-emerald-600 hover:text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl text-xs font-semibold flex items-center space-x-1 border border-emerald-200"
                    title="Send WhatsApp Pickup Alert"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">WA</span>
                  </button>

                  <button
                    onClick={() => openGstInvoice(order.id)}
                    className={`p-2 rounded-xl text-xs font-semibold flex items-center space-x-1 border ${
                      effectiveCaps.gstInvoicing
                        ? 'text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 border-purple-200'
                        : 'text-slate-400 bg-slate-100 border-slate-200 hover:bg-amber-50 hover:text-amber-800'
                    }`}
                    title={effectiveCaps.gstInvoicing ? 'Generate GST Tax Invoice' : `GST Invoicing locked on ${currentPlan} (Click to Upgrade)`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{effectiveCaps.gstInvoicing ? 'GST' : '🔒 GST'}</span>
                  </button>

                  <button
                    onClick={() => openTimeline(order.id)}
                    className="p-2 text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs"
                    title="Audit Timeline"
                  >
                    <History className="w-3.5 h-3.5" />
                  </button>

                  {isUnpaidUpi ? (
                    <button
                      onClick={() => updateStatus(order.id, 'QUEUED', 'PAID')}
                      className="px-3 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow"
                      title="Only click after verifying UPI received on your phone / SoundBox"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'UPI कन्फर्म' : 'Confirm UPI Paid'}</span>
                    </button>
                  ) : order.status === 'QUEUED' && (
                    <button
                      onClick={() => updateStatus(order.id, 'PRINTING')}
                      className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'प्रिंट' : 'Print'}</span>
                    </button>
                  )}

                  {!isUnpaidUpi && order.status === 'PRINTING' && (
                    <button
                      onClick={() => updateStatus(order.id, 'READY_FOR_PICKUP')}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow"
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'तैयार' : 'Ready'}</span>
                    </button>
                  )}

                  {!isUnpaidUpi && order.status === 'READY_FOR_PICKUP' && (
                    <button
                      onClick={() => updateStatus(order.id, 'COMPLETED', 'PAID')}
                      className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{lang === 'hi' ? 'हैंड ओवर' : 'Hand Over'}</span>
                    </button>
                  )}

                  {order.status === 'COMPLETED' && (
                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
                      ✓ Done
                    </span>
                  )}
                </div>
              </div>
            </div>
            );
          })}
        </div>
      </div>

      {/* Pairing Modal */}
      {pairingModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
              <Laptop className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900">
              {lang === 'hi' ? 'Windows Print Agent पेयर करें' : 'Pair Windows Print Agent'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'दुकान के Windows PC पर कमांड लाइन में यह 6-अंकों का कोड दर्ज करें:'
                : 'Enter this 6-digit code in the Windows Agent terminal on your print computer:'}
            </p>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-4xl font-extrabold tracking-widest text-indigo-600 font-mono">
                {activePairingCode}
              </span>
              <span className="text-[11px] text-slate-400 block mt-1">
                Valid for 10 minutes (One-time secure code)
              </span>
            </div>

            <div className="text-left bg-slate-900 text-slate-200 p-3 rounded-lg text-xs font-mono">
              <span className="text-slate-400"># Windows Command:</span>
              <br />
              npm run pair {activePairingCode}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setPairingModalOpen(false);
                  setPrintAgentInitialMode('wizard');
                  setIsPrintAgentModalOpen(true);
                }}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1"
              >
                <span>{lang === 'hi' ? '🖥️ एजेंट सेटअप विज़ार्ड खोलें' : '🖥️ Launch Setup Wizard'}</span>
              </button>
              <button
                onClick={() => setPairingModalOpen(false)}
                className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Timeline Modal */}
      {selectedTimelineOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-base text-slate-900">
                  Order Timeline & Audit History
                </h3>
                <span className="text-xs text-slate-500 font-mono">
                  {selectedTimelineOrder.order?.orderNumber}
                </span>
              </div>
              <button
                onClick={() => setSelectedTimelineOrder(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {selectedTimelineOrder.timeline?.length === 0 ? (
                <p className="text-xs text-slate-400">No audit events recorded yet.</p>
              ) : (
                selectedTimelineOrder.timeline?.map((event: any, i: number) => (
                  <div key={i} className="flex items-start space-x-3 text-xs">
                    <div className="w-2 h-2 rounded-full bg-blue-600 mt-1.5" />
                    <div>
                      <span className="font-bold text-slate-800 block">
                        {event.action}
                      </span>
                      <span className="text-slate-600 block">{event.details}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(event.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* GST Tax Invoice Modal */}
      {isGstModalOpen && selectedGstOrder && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[11px] font-bold text-purple-600 uppercase tracking-wider block">
                  Original Tax Invoice (SAC 9989)
                </span>
                <h3 className="font-black text-lg text-slate-900">
                  {selectedGstOrder.invoiceNumber}
                </h3>
              </div>
              <button
                onClick={() => setIsGstModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Seller & Buyer Info */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="font-bold text-slate-700 block">Supplier / Shop:</span>
                <span className="font-extrabold text-slate-900 block">{selectedGstOrder.seller?.shopName}</span>
                <span className="text-slate-500 block">{selectedGstOrder.seller?.address}</span>
                <span className="font-mono text-purple-700 font-bold block mt-1">GSTIN: {selectedGstOrder.seller?.gstin}</span>
              </div>
              <div>
                <span className="font-bold text-slate-700 block">Billed To (Buyer):</span>
                <span className="font-extrabold text-slate-900 block">{selectedGstOrder.buyer?.name}</span>
                <div className="mt-1 flex items-center space-x-1">
                  <input
                    type="text"
                    placeholder="Enter Buyer GSTIN"
                    value={customerGstinInput}
                    onChange={(e) => setCustomerGstinInput(e.target.value)}
                    className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-[11px]"
                  />
                  <button
                    onClick={() => openGstInvoice(selectedGstOrder.invoiceNumber, customerGstinInput)}
                    className="px-2 py-1 bg-purple-600 text-white rounded text-[10px] font-bold"
                  >
                    Set
                  </button>
                </div>
                <span className="font-mono text-slate-600 text-[11px] block mt-1">Status: {selectedGstOrder.buyer?.gstin}</span>
              </div>
            </div>

            {/* Line Items Table */}
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-slate-700 font-bold">
                  <th className="py-2 px-2.5">Item Description</th>
                  <th className="py-2 px-2 text-center">SAC</th>
                  <th className="py-2 px-2 text-right">Qty</th>
                  <th className="py-2 px-2 text-right">Taxable</th>
                  <th className="py-2 px-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {selectedGstOrder.lineItems?.map((item: any, idx: number) => (
                  <tr key={idx} className="border-b border-slate-100 text-slate-800">
                    <td className="py-2 px-2.5">{item.description}</td>
                    <td className="py-2 px-2 text-center font-mono">{item.sacCode}</td>
                    <td className="py-2 px-2 text-right">{item.quantity}</td>
                    <td className="py-2 px-2 text-right font-mono">₹{item.taxableValue.toFixed(2)}</td>
                    <td className="py-2 px-2.5 text-right font-bold font-mono">₹{item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Tax Summary Breakdown */}
            <div className="bg-purple-50/70 p-3.5 rounded-xl border border-purple-100 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Amount (Excl. Tax):</span>
                <span className="font-mono font-bold">₹{selectedGstOrder.taxSummary?.taxableAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>CGST (9%):</span>
                <span className="font-mono">₹{selectedGstOrder.taxSummary?.cgstAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>SGST (9%):</span>
                <span className="font-mono">₹{selectedGstOrder.taxSummary?.sgstAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-900 font-black text-sm pt-1.5 border-t border-purple-200">
                <span>Total Invoice Value (Incl. Tax):</span>
                <span className="text-purple-700 font-mono">₹{selectedGstOrder.taxSummary?.grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Print & Action Buttons */}
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setIsGstModalOpen(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Counter Standee Modal */}
      <CounterStandeeModal
        isOpen={isStandeeModalOpen}
        onClose={() => setIsStandeeModalOpen(false)}
        shopName={currentUser?.shopName || 'Chandan Cyber Cafe'}
        shopCode={currentUser?.shopCode || 'CHAN-12'}
        upiId={currentUser?.upiId || 'chan-12@upi'}
        lang={lang}
      />

      {/* Windows Print Agent Simulation Modal (Matches Uploaded Screenshots) */}
      <PrintAgentModal
        isOpen={isPrintAgentModalOpen}
        onClose={() => setIsPrintAgentModalOpen(false)}
        shopName={currentUser?.shopName || 'Chandan Cyber Cafe'}
        shopCode={activePairingCode || currentUser?.shopCode || 'CHAN-12'}
        initialMode={printAgentInitialMode}
        lang={lang}
      />
    </div>
  );
};
