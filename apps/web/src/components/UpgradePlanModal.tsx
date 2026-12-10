import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Zap,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Printer,
  ChevronRight,
  ArrowLeft,
  QrCode,
  Copy,
  Smartphone,
  Loader2,
} from 'lucide-react';
import { CAPABILITY_ITEMS, PlanCapabilities, resolvePlanCapabilities } from '../utils/planCapabilities';

export type PlanType = string;

interface UpgradePlanModalProps {
  isOpen: boolean;
  onClose: () => void;
  shopName: string;
  shopCode: string;
  currentPlan?: string;
  trialHoursLeft?: string;
  trialPrintsLeft?: number;
  totalPrintsLimit?: number;
  onUpgradeSuccess?: (data: {
    plan: string;
    planName?: string;
    trialHoursLeft: string;
    trialPrintsLeft: number;
    totalPrintsLimit: number;
    capabilities?: PlanCapabilities;
    syncIntervalMs?: number;
  }) => void;
  lang?: 'en' | 'hi';
}

export const UpgradePlanModal: React.FC<UpgradePlanModalProps> = ({
  isOpen,
  onClose,
  shopName,
  shopCode,
  currentPlan = 'TRIAL',
  trialHoursLeft = '24h 00m',
  trialPrintsLeft = 10,
  totalPrintsLimit = 10,
  onUpgradeSuccess,
  lang = 'en',
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanType>('PRO');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [upgradeSuccessMsg, setUpgradeSuccessMsg] = useState<string | null>(null);
  const [pendingApprovalMsg, setPendingApprovalMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pricingCmsData, setPricingCmsData] = useState<any>(null);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);

  // Payment Checkout Step State (Required before paid plan activation)
  const [checkoutPlan, setCheckoutPlan] = useState<any | null>(null);
  const [checkoutQr, setCheckoutQr] = useState<any | null>(null);
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Fetch live packages and rates configured by Super Admin (no-cache so edits appear immediately)
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsLoadingPlans(true);
    setCheckoutPlan(null);
    setCheckoutQr(null);
    setUtrInput('');
    setErrorMsg(null);
    setUpgradeSuccessMsg(null);
    setPendingApprovalMsg(null);
    fetch(`/api/v1/saas/superadmin/pricing-cms?ts=${Date.now()}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (active && json.success && json.data) {
          setPricingCmsData(json.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoadingPlans(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const effectiveCurrentPlan = (currentPlan || 'TRIAL').toUpperCase();
  const isTrialActive = effectiveCurrentPlan === 'TRIAL';

  const fallbackPlans: Record<string, any> = {
    STARTER: {
      key: 'STARTER',
      name: 'Monthly Starter',
      priceMonthly: 249,
      priceYearly: 1999,
      printsLimit: 500,
      description: 'For small local xerox shops',
      badge: 'Basic',
      features: ['Up to 500 prints / month', '1 Counter PC Agent', 'WhatsApp & QR ordering', 'Audio sound box alerts'],
    },
    PRO: {
      key: 'PRO',
      name: 'Pro Super Suite',
      priceMonthly: 499,
      priceYearly: 799,
      printsLimit: 99999,
      description: 'High volume cyber cafe & schools',
      badge: '★ Most Popular · Unlimited',
      isPopular: true,
      features: ['100% UNLIMITED PRINTS', 'Multi-Printer (B&W + Color) Spooler', 'Counter Approval (Cash & Paid)', 'Ultra-fast 0.5s Cloud Print Sync'],
    },
    ENTERPRISE: {
      key: 'ENTERPRISE',
      name: 'Premium Suite',
      priceMonthly: 889,
      priceYearly: 1999,
      printsLimit: 99999,
      description: 'Multi-branch franchises & colleges',
      badge: 'VIP Franchise',
      features: ['Unlimited prints across all branches', 'Up to 5 Shop Counters', 'Custom Shop Logo & Domain', 'Automated GST Invoicing'],
    },
    LIFETIME: {
      key: 'LIFETIME',
      name: 'Lifetime License',
      priceMonthly: 1499,
      priceYearly: 1499,
      printsLimit: 99999,
      description: 'Single one-time payment forever',
      badge: '★ Lifetime VIP',
      features: ['Unlimited prints forever', 'Zero monthly or annual renewals', 'Windows Auto-Print Spooler Agent', 'All future updates included'],
    },
  };

  const plansMap: Record<string, any> = pricingCmsData?.plans || fallbackPlans;
  const upgradePlans = Object.entries(plansMap)
    .filter(([key]) => key.toUpperCase() !== 'TRIAL')
    .map(([key, val]: [string, any]) => ({
      ...val,
      key: (val?.key || key).toUpperCase(),
      name: val?.name || key,
      description: val?.description || '',
      badge: val?.badge || '',
      priceMonthly: Number(val?.priceMonthly ?? 0),
      priceYearly: Number(val?.priceYearly ?? val?.priceMonthly ?? 0),
      printsLimit: Number(val?.printsLimit ?? 99999),
      isPopular: Boolean(val?.isPopular),
      features: Array.isArray(val?.features) ? val.features : [],
    }));

  const handleStartCheckout = async (planObj: any) => {
    const cleanTarget = String(planObj?.key || planObj).toUpperCase();
    if (cleanTarget === effectiveCurrentPlan) return;

    setSelectedPlan(cleanTarget);
    setErrorMsg(null);
    setUpgradeSuccessMsg(null);
    setPendingApprovalMsg(null);
    setUtrInput('');

    const isLifetime = cleanTarget === 'LIFETIME';
    const cycleToSend = isLifetime ? 'lifetime' : billingCycle;
    const expectedAmount = isLifetime
      ? Number(planObj.priceYearly ?? planObj.priceMonthly ?? 1499)
      : cycleToSend === 'monthly'
      ? Number(planObj.priceMonthly ?? 0)
      : Number(planObj.priceYearly ?? planObj.priceMonthly ?? 0);

    // Zero-price plans should never be self-activated over paid tiers unless ₹0 custom plan explicitly
    if (expectedAmount <= 0) {
      setErrorMsg('Paid plan price must be configured above ₹0 before activation.');
      return;
    }

    setCheckoutPlan({ ...planObj, expectedAmount, cycleToSend });
    setCheckoutQr(null);
    setIsGeneratingQr(true);

    try {
      const activeCode = shopCode || localStorage.getItem('agent_shop_code') || 'CHAN-12';
      const qrRes = await fetch('/api/v1/saas/subscriptions/generate-autopay-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopCode: activeCode,
          plan: cleanTarget,
          billingCycle: cycleToSend,
        }),
      });
      const qrJson = await qrRes.json();
      if (qrRes.ok && qrJson.success && qrJson.data) {
        setCheckoutQr(qrJson.data);
      } else {
        setErrorMsg(qrJson.error || 'Could not generate UPI payment QR.');
      }
    } catch {
      setErrorMsg('Network error loading payment QR.');
    } finally {
      setIsGeneratingQr(false);
    }
  };

  const handleVerifyPaymentAndActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;

    const cleanUtr = utrInput.trim().replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z0-9]{10,30}$/.test(cleanUtr)) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया पेमेंट के बाद 12-अंकों का सही UPI UTR / Reference नंबर दर्ज करें।'
          : 'Please enter a valid 12-digit UPI UTR / Transaction Reference number after paying.'
      );
      return;
    }

    setIsUpgrading(true);
    setErrorMsg(null);
    setUpgradeSuccessMsg(null);
    setPendingApprovalMsg(null);

    try {
      const activeCode = shopCode || localStorage.getItem('agent_shop_code') || 'CHAN-12';
      const verifyRes = await fetch('/api/v1/saas/subscriptions/verify-utr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shopCode: activeCode,
          plan: checkoutPlan.key,
          billingCycle: checkoutPlan.cycleToSend,
          amount: checkoutQr?.amount ?? checkoutPlan.expectedAmount,
          utr: cleanUtr,
          gateway: 'UPI_AUTOPAY',
        }),
      });

      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.success) {
        setErrorMsg(verifyJson.error || 'Payment verification failed. Check your UTR number.');
        return;
      }

      if (verifyJson.isInstantActive) {
        setUpgradeSuccessMsg(
          verifyJson.message || `Payment verified! ${checkoutPlan.name} (${checkoutPlan.key}) is now ACTIVE!`
        );
        if (onUpgradeSuccess && verifyJson.data) {
          onUpgradeSuccess({
            plan: verifyJson.data.plan,
            planName: verifyJson.data.planName || checkoutPlan.name,
            trialHoursLeft: verifyJson.data.trialHoursLeft || 'Unlimited',
            trialPrintsLeft: verifyJson.data.trialPrintsLeft ?? 99999,
            totalPrintsLimit: verifyJson.data.totalPrintsLimit ?? checkoutPlan.printsLimit ?? 99999,
            capabilities: verifyJson.data.capabilities,
            syncIntervalMs: verifyJson.data.syncIntervalMs,
          });
        }
        setTimeout(() => {
          onClose();
          setCheckoutPlan(null);
          setUpgradeSuccessMsg(null);
        }, 1200);
      } else {
        setPendingApprovalMsg(
          verifyJson.message ||
            'Payment UTR submitted! Plan will automatically unlock in Print Agent once Super Admin approves.'
        );
      }
    } catch {
      setErrorMsg('Network error verifying payment with server.');
    } finally {
      setIsUpgrading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative bg-white rounded-3xl shadow-2xl overflow-hidden max-w-5xl w-full border border-slate-200 flex flex-col max-h-[94vh]">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 shrink-0 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center space-x-2 text-amber-400 text-xs font-black uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4" />
            <span>Instant Cloud Plan Upgrade (Super Admin Configured)</span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            {lang === 'hi' ? 'दुकान का सब्सक्रिप्शन अपग्रेड करें' : 'Upgrade Your Print Agent Plan'}
          </h2>

          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-300">
            <span>
              Configured for: <strong className="text-white">{shopName}</strong> ({shopCode})
            </span>
            <span className="text-slate-500">•</span>
            <span className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full font-bold border ${
              isTrialActive
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
            }`}>
              <Clock className="w-3 h-3" />
              <span>
                Current: {plansMap[effectiveCurrentPlan]?.name || effectiveCurrentPlan} Active{' '}
                {isTrialActive
                  ? `(${trialHoursLeft} left · ${trialPrintsLeft}/${totalPrintsLimit} prints)`
                  : totalPrintsLimit < 50000
                  ? `(${trialPrintsLeft}/${totalPrintsLimit} prints left)`
                  : '(Unlimited Prints)'}
              </span>
            </span>
          </div>

          {/* Billing Cycle Toggle */}
          <div className="mt-4 inline-flex items-center p-1 rounded-xl bg-white/10 border border-white/15 text-xs font-bold">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-3 py-1 rounded-lg transition ${
                billingCycle === 'monthly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-3 py-1 rounded-lg transition flex items-center space-x-1 ${
                billingCycle === 'yearly' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-300 hover:text-white'
              }`}
            >
              <span>Yearly (Save 20%)</span>
              <span className="px-1.5 py-0.2 rounded bg-emerald-500 text-white text-[9px] uppercase font-black">
                Deal
              </span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {errorMsg}
            </div>
          )}

          {upgradeSuccessMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{upgradeSuccessMsg}</span>
            </div>
          )}

          {pendingApprovalMsg && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-start space-x-2">
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{pendingApprovalMsg}</span>
            </div>
          )}

          {/* STEP 2: MANDATORY UPI AUTO-PAY PAYMENT CHECKOUT */}
          {checkoutPlan ? (
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutPlan(null);
                    setErrorMsg(null);
                    setPendingApprovalMsg(null);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center space-x-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change Plan</span>
                </button>
                <div className="text-right">
                  <span className="text-[11px] font-bold text-slate-500 uppercase block">Selected Package</span>
                  <strong className="text-sm font-black text-indigo-700">
                    {checkoutPlan.name} ({checkoutPlan.key}) · ₹{Number(checkoutQr?.amount ?? checkoutPlan.expectedAmount).toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              {isGeneratingQr ? (
                <div className="py-10 flex flex-col items-center justify-center text-xs text-slate-500 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <span>Generating secure NPCI UPI Auto-Pay QR...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                  {/* Left: Dynamic UPI QR Code */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col items-center text-center space-y-3 shadow-xs">
                    <div className="flex items-center space-x-1.5 text-xs font-black text-slate-800">
                      <QrCode className="w-4 h-4 text-indigo-600" />
                      <span>Scan &amp; Pay ₹{Number(checkoutQr?.amount ?? checkoutPlan.expectedAmount).toLocaleString('en-IN')}</span>
                    </div>
                    {checkoutQr?.qrImageUrl && (
                      <div className="p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
                        <img
                          src={checkoutQr.qrImageUrl}
                          alt="Subscription UPI Payment QR"
                          className="w-44 h-44 object-contain"
                        />
                      </div>
                    )}
                    <div className="w-full bg-slate-50 rounded-xl p-2.5 border border-slate-200 text-xs flex items-center justify-between gap-2">
                      <div className="text-left min-w-0">
                        <span className="text-[10px] text-slate-400 block font-bold">Official UPI ID</span>
                        <span className="font-mono font-bold text-slate-800 truncate block">
                          {checkoutQr?.upiId || 'superadmin@upi'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(checkoutQr?.upiId || 'superadmin@upi');
                          setCopiedUpi(true);
                          setTimeout(() => setCopiedUpi(false), 2000);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 flex items-center gap-1 shrink-0"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedUpi ? 'Copied ✓' : 'Copy'}</span>
                      </button>
                    </div>
                    {checkoutQr?.upiIntentUrl && (
                      <a
                        href={checkoutQr.upiIntentUrl}
                        className="w-full py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                        <span>Pay Directly via GPay / PhonePe / Paytm</span>
                      </a>
                    )}
                  </div>

                  {/* Right: Enter 12-Digit UTR & Activate */}
                  <form onSubmit={handleVerifyPaymentAndActivate} className="space-y-4">
                    <div>
                      <h4 className="text-sm font-black text-slate-900">
                        {lang === 'hi' ? 'पेमेंट कन्फर्म करें (UTR दर्ज करें)' : 'Verify Payment & Activate Plan'}
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {lang === 'hi'
                          ? 'QR स्कैन करके ₹' + Number(checkoutQr?.amount ?? checkoutPlan.expectedAmount).toLocaleString('en-IN') + ' पेमेंट करें और अपना 12-अंकों का UPI UTR / Reference नंबर नीचे डालें।'
                          : `Complete UPI payment of ₹${Number(checkoutQr?.amount ?? checkoutPlan.expectedAmount).toLocaleString('en-IN')} and enter your 12-digit UPI UTR / Bank Reference number below.`}
                      </p>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1.5">
                        12-Digit UPI UTR / Transaction Reference *
                      </label>
                      <input
                        type="text"
                        required
                        value={utrInput}
                        onChange={(e) => setUtrInput(e.target.value.toUpperCase())}
                        placeholder="e.g. 412398765432"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white font-mono font-bold text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <span className="text-[10px] text-slate-400 mt-1 block">
                        GPay / PhonePe / Paytm → Transaction Details → Copy 12-digit UTR / Ref No.
                      </span>
                    </div>

                    <button
                      type="submit"
                      disabled={isUpgrading || Boolean(pendingApprovalMsg)}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 text-white font-black text-xs shadow-lg flex items-center justify-center gap-2 transition"
                    >
                      {isUpgrading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Verifying Payment...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Verify Payment &amp; Activate {checkoutPlan.name}</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          ) : isLoadingPlans && !pricingCmsData ? (
            <div className="py-12 text-center text-xs font-bold text-slate-400">
              Loading live plans from Super Admin...
            </div>
          ) : (
            <div
              className={`grid grid-cols-1 md:grid-cols-2 ${
                upgradePlans.length >= 4 ? 'lg:grid-cols-4' : upgradePlans.length === 2 ? 'md:grid-cols-2' : 'lg:grid-cols-3'
              } gap-4 pt-2`}
            >
              {upgradePlans.map((plan) => {
                const isPlanActive = effectiveCurrentPlan === plan.key;
                const isSelected = selectedPlan === plan.key;
                const isLifetime = plan.key === 'LIFETIME';
                const isUnlimited = plan.printsLimit >= 50000;
                const displayedPrice = isLifetime
                  ? plan.priceYearly || plan.priceMonthly
                  : billingCycle === 'monthly'
                  ? plan.priceMonthly
                  : plan.priceYearly;

                return (
                  <div
                    key={plan.key}
                    onClick={() => setSelectedPlan(plan.key)}
                    className={`relative rounded-2xl border-2 p-4 cursor-pointer transition flex flex-col justify-between ${
                      isPlanActive
                        ? 'border-emerald-500 bg-emerald-50/40 shadow-md ring-2 ring-emerald-500/20'
                        : isSelected
                        ? 'border-indigo-600 bg-indigo-50/50 shadow-lg ring-2 ring-indigo-600/20'
                        : plan.isPopular
                        ? 'border-indigo-300 hover:border-indigo-400 bg-indigo-50/20'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    {isPlanActive ? (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs flex items-center space-x-1 whitespace-nowrap">
                        <Check className="w-3 h-3 stroke-[3]" />
                        <span>Current Active Plan</span>
                      </div>
                    ) : plan.badge ? (
                      <div
                        className={`absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs whitespace-nowrap ${
                          plan.isPopular
                            ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
                            : 'bg-slate-800 text-white'
                        }`}
                      >
                        {plan.badge}
                      </div>
                    ) : null}

                    <div>
                      <div className="flex justify-between items-start mt-1.5 gap-2">
                        <div>
                          <h3 className="font-black text-slate-900 text-base flex items-center gap-1">
                            <span>{plan.name}</span>
                            {plan.isPopular && <Zap className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />}
                          </h3>
                          {plan.description && (
                            <p className="text-slate-500 text-xs mt-0.5 leading-snug">{plan.description}</p>
                          )}
                        </div>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            isPlanActive
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : isSelected
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-slate-300'
                          }`}
                        >
                          {(isPlanActive || isSelected) && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                      </div>

                      <div className="mt-3 pb-3 border-b border-slate-200/80">
                        <div className="flex items-baseline space-x-1">
                          <span className="text-2xl font-black text-slate-900">
                            ₹{displayedPrice.toLocaleString('en-IN')}
                          </span>
                          <span className="text-xs text-slate-500">
                            {isLifetime ? ' one-time' : billingCycle === 'monthly' ? '/month' : '/year'}
                          </span>
                        </div>
                        <span className={`text-[11px] font-semibold ${isUnlimited ? 'text-emerald-600' : 'text-slate-500'}`}>
                          {isLifetime
                            ? 'Pay once, valid forever · '
                            : billingCycle === 'monthly'
                            ? `Yearly: ₹${plan.priceYearly.toLocaleString('en-IN')} · `
                            : `₹${Math.round(plan.priceYearly / 12)}/mo equiv · `}
                          {isUnlimited ? 'Unlimited Prints' : `Up to ${plan.printsLimit} prints`}
                        </span>
                      </div>

                      {(() => {
                        const caps = resolvePlanCapabilities(plan.key, plan.capabilities);
                        const enabledCaps = CAPABILITY_ITEMS.filter((item) => caps[item.key]);
                        return (
                          <div className="mt-2.5 flex flex-wrap gap-1">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[9px] font-bold">
                              {caps.maxCounters} PC{caps.maxCounters > 1 ? 's' : ''}
                            </span>
                            {enabledCaps.slice(0, 4).map((item) => (
                              <span
                                key={item.key}
                                className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100 text-[9px] font-bold"
                              >
                                {item.shortLabel}
                              </span>
                            ))}
                            {enabledCaps.length > 4 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold">
                                +{enabledCaps.length - 4} more
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      <ul className="mt-3 space-y-2 text-xs text-slate-700 font-medium">
                        {plan.features.length > 0 ? (
                          plan.features.map((feat: string, idx: number) => (
                            <li key={idx} className="flex items-start space-x-2">
                              {plan.isPopular ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              ) : (
                                <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                              )}
                              <span>{feat}</span>
                            </li>
                          ))
                        ) : (
                          <li className="flex items-center space-x-2">
                            <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <span>{isUnlimited ? 'Unlimited cloud prints' : `Up to ${plan.printsLimit} prints`}</span>
                          </li>
                        )}
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartCheckout(plan);
                      }}
                      disabled={isUpgrading || isPlanActive}
                      className={`mt-5 w-full py-2.5 rounded-xl font-extrabold text-xs transition flex items-center justify-center space-x-1.5 ${
                        isPlanActive
                          ? 'bg-emerald-600 text-white cursor-default shadow-xs'
                          : plan.isPopular
                          ? 'bg-indigo-700 hover:bg-indigo-800 text-white shadow-md'
                          : 'border border-indigo-600 text-indigo-700 hover:bg-indigo-50'
                      }`}
                    >
                      <span>
                        {isPlanActive
                          ? 'Active Plan ✓'
                          : `Pay & Choose ${plan.name}`}
                      </span>
                      {!isPlanActive && <ChevronRight className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Features */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center space-x-4">
              <span className="flex items-center space-x-1">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Verified UPI Auto-Pay Checkout</span>
              </span>
              <span className="flex items-center space-x-1">
                <Printer className="w-4 h-4 text-indigo-600" />
                <span>Instant Spooler Unlock After Payment</span>
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              100% Super Admin Verified Activation
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
