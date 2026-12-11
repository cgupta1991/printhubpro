import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  DollarSign,
  Settings as SettingsIcon,
  Zap,
  Globe,
  Download,
  Gift,
  Star,
  Check,
  QrCode,
  Printer,
  ShieldCheck,
  Save,
  Copy,
  ExternalLink,
  Loader2,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Smartphone,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { CounterStandeeModal, resolvePublicWebOrigin } from './CounterStandeeModal';
import { PlanCapabilities, resolvePlanCapabilities } from '../utils/planCapabilities';

interface SubViewProps {
  lang: 'en' | 'hi';
  shopName?: string;
  shopCode?: string;
  capabilities?: PlanCapabilities;
  currentPlan?: string;
  onOpenUpgrade?: () => void;
}

// 1. Payment Setup View - Fully Persisted with SQLite Backend
export const PaymentSetupView: React.FC<SubViewProps> = ({
  shopName = 'Chandan Cyber Cafe',
  shopCode = 'CHAN-12',
  lang = 'en',
  capabilities,
  currentPlan = 'TRIAL',
  onOpenUpgrade,
}) => {
  const effectiveCaps = capabilities || resolvePlanCapabilities(currentPlan);
  const [upiId, setUpiId] = useState('');
  const [accountName, setAccountName] = useState(shopName);
  const [payoutSchedule, setPayoutSchedule] = useState<'instant' | 'daily'>('instant');
  const [tagline, setTagline] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showQrPreview, setShowQrPreview] = useState(false);

  // Load existing payment setup from backend database on mount
  useEffect(() => {
    let isMounted = true;
    const fetchPaymentSetup = async () => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const res = await fetch(`/api/v1/shop/${shopCode}/payment-setup`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && isMounted) {
            setUpiId(json.data.upiId || `${shopCode.toLowerCase()}@upi`);
            setAccountName(json.data.accountName || json.data.shopName || shopName);
            setPayoutSchedule(json.data.payoutSchedule === 'daily' ? 'daily' : 'instant');
            setTagline(json.data.tagline || '');
            setLogoUrl(json.data.logoUrl || '');
            setCustomDomain(json.data.customDomain || '');
          }
        } else {
          // Fallback from localStorage if available
          const savedUser = localStorage.getItem('user');
          if (savedUser) {
            try {
              const u = JSON.parse(savedUser);
              if (u.upiId && isMounted) setUpiId(u.upiId);
              if (u.shopName && isMounted) setAccountName(u.shopName);
            } catch {}
          }
        }
      } catch (err: any) {
        console.error('Error fetching payment setup:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchPaymentSetup();
    return () => {
      isMounted = false;
    };
  }, [shopCode, shopName]);

  // Save changes directly to Prisma Backend Database
  const handleSave = async () => {
    if (!upiId.trim()) {
      setErrorMsg(lang === 'hi' ? 'कृपया मान्य UPI ID दर्ज करें' : 'Please enter a valid UPI ID');
      return;
    }

    setIsSaving(true);
    setErrorMsg('');
    setSaveSuccess(false);

    try {
      const res = await fetch(`/api/v1/shop/${shopCode}/payment-setup`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          shopCode,
          upiId: upiId.trim(),
          accountName: accountName.trim(),
          payoutSchedule,
          ...(effectiveCaps.customBranding
            ? { tagline: tagline.trim(), logoUrl: logoUrl.trim(), customDomain: customDomain.trim() }
            : {}),
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSaveSuccess(true);

        // Update local session storage so Header and Standee update immediately
        try {
          const userStr = localStorage.getItem('user');
          if (userStr) {
            const userObj = JSON.parse(userStr);
            userObj.upiId = data.data.upiId;
            userObj.shopName = data.data.shopName;
            localStorage.setItem('user', JSON.stringify(userObj));
            window.dispatchEvent(new Event('auth-change'));
          }
        } catch (e) {
          console.error('Local session sync error:', e);
        }

        setTimeout(() => setSaveSuccess(false), 4000);
      } else {
        setErrorMsg(data.error || 'Failed to save payment setup. Please try again.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error while contacting backend');
    } finally {
      setIsSaving(false);
    }
  };

  // Preview QR code URL for live testing
  const previewQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=10&data=${encodeURIComponent(
    `upi://pay?pa=${upiId || 'shop@upi'}&pn=${encodeURIComponent(accountName || shopName)}&cu=INR`
  )}`;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg font-black text-slate-900">
                  {lang === 'hi' ? 'पेमेंट सेटअप व डायरेक्ट UPI खाता' : 'Payment Setup & Direct UPI'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {lang === 'hi' ? '0% गेटवे शुल्क' : '0% Gateway Fee'}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {lang === 'hi'
                  ? `दुकान ${shopCode} के लिए डायरेक्ट UPI और बैंक सेटिंग्स। ग्राहक का पैसा सीधे आपके बैंक खाते में जमा होगा।`
                  : `Direct UPI VPA and settlement rules for shop ${shopCode}. Customer scan payments deposit directly into your bank.`}
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowQrPreview(!showQrPreview)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center space-x-1.5 transition"
          >
            <Smartphone className="w-3.5 h-3.5 text-purple-600" />
            <span>{showQrPreview ? (lang === 'hi' ? 'QR छिपाएं' : 'Hide QR') : (lang === 'hi' ? 'लाइव QR टेस्ट' : 'Test Live QR')}</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="font-bold">
              {lang === 'hi'
                ? '✓ पेमेंट सेटिंग्स और UPI ID डेटाबेस में सफलतापूर्वक सेव हो गई है!'
                : '✓ Payment Settings & Direct UPI saved to database successfully! Customer QR portal is now updated.'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 space-y-4 text-xs">
            {isLoading ? (
              <div className="py-8 flex items-center justify-center space-x-2 text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
                <span>{lang === 'hi' ? 'डेटाबेस से सेटिंग्स लोड हो रही हैं...' : 'Loading saved settings from database...'}</span>
              </div>
            ) : (
              <>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {lang === 'hi' ? 'आपकी प्राइमरी दुकान UPI ID / VPA' : 'Your Primary Shop UPI ID / VPA'} *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-slate-900 bg-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none"
                      placeholder="e.g. 9876543210@paytm or radhe@okaxis"
                    />
                    <div className="absolute right-3 top-3 text-slate-400">
                      <QrCode className="w-4 h-4" />
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    {lang === 'hi'
                      ? 'ग्राहक का भुगतान सीधे आपके इस UPI VPA (GPay, PhonePe, Paytm, BHIM) में पहुंचेगा।'
                      : 'Customer payments directly route to this UPI VPA with 0% gateway commission.'}
                  </span>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {lang === 'hi' ? 'खाता धारक / दुकान का नाम' : 'Account Holder / Business Name'}
                  </label>
                  <input
                    type="text"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-semibold text-slate-900 bg-white focus:ring-2 focus:ring-purple-500 outline-none"
                    placeholder="e.g. Chandan Cyber Cafe & Xerox"
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    {lang === 'hi' ? 'यह नाम ग्राहक को UPI ऐप पर भुगतान करते समय दिखेगा।' : 'Shown to customers during payment verification.'}
                  </span>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {lang === 'hi' ? 'पेआउट सेटलमेंट स्पीड' : 'Payout Settlement Speed'}
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPayoutSchedule('instant')}
                      className={`p-3.5 rounded-xl border text-left font-bold transition ${
                        payoutSchedule === 'instant'
                          ? 'border-purple-600 bg-purple-50 text-purple-900 ring-2 ring-purple-500/20 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5 text-purple-700">
                        <Zap className="w-4 h-4 fill-purple-500" />
                        <span className="font-extrabold">{lang === 'hi' ? 'इंस्टेंट UPI (रियल-टाइम)' : 'Instant UPI (Realtime)'}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block font-normal mt-1">
                        {lang === 'hi' ? 'हर प्रिंट पर तुरंत आपके खाते में' : 'Direct into UPI VPA instantly'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayoutSchedule('daily')}
                      className={`p-3.5 rounded-xl border text-left font-bold transition ${
                        payoutSchedule === 'daily'
                          ? 'border-purple-600 bg-purple-50 text-purple-900 ring-2 ring-purple-500/20 shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5 text-slate-800">
                        <CreditCard className="w-4 h-4" />
                        <span className="font-extrabold">{lang === 'hi' ? 'दैनिक नाइटली बैच' : 'Daily Nightly Batch'}</span>
                      </div>
                      <span className="text-[10px] text-slate-500 block font-normal mt-1">
                        {lang === 'hi' ? 'रात 11:59 बजे एक साथ जमा' : 'Auto settled at 11:59 PM nightly'}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <span>{lang === 'hi' ? 'कस्टम दुकान लोगो व डोमेन ब्रांडिंग' : 'Custom Shop Logo & Domain'}</span>
                      {!effectiveCaps.customBranding && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase">
                          <Lock className="w-2.5 h-2.5" /> Enterprise+
                        </span>
                      )}
                    </span>
                    {!effectiveCaps.customBranding && onOpenUpgrade && (
                      <button
                        type="button"
                        onClick={onOpenUpgrade}
                        className="text-[11px] font-black text-indigo-600 hover:underline"
                      >
                        Unlock Branding →
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      disabled={!effectiveCaps.customBranding}
                      value={logoUrl}
                      onChange={(e) => setLogoUrl(e.target.value)}
                      placeholder="Custom Shop Logo URL (https://...)"
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs disabled:bg-slate-100 disabled:text-slate-400"
                    />
                    <input
                      type="text"
                      disabled={!effectiveCaps.customBranding}
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value)}
                      placeholder="Custom Domain (e.g. print.myshop.in)"
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>
                </div>

                <div className="pt-2 flex items-center space-x-3">
                  <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl flex items-center space-x-2 shadow-md transition"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>{lang === 'hi' ? 'डेटाबेस में सेव हो रहा है...' : 'Saving to Database...'}</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>{saveSuccess ? (lang === 'hi' ? 'सेव हो गया ✓' : 'Saved Successfully ✓') : (lang === 'hi' ? 'पेमेंट सेटिंग्स सेव करें' : 'Save Payment Settings')}</span>
                      </>
                    )}
                  </button>

                  <span className="text-[11px] text-slate-400">
                    {lang === 'hi' ? 'डेटाबेस में तत्काल अपडेट होगा' : 'Writes directly to SQLite backend'}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Live UPI QR & Verification Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center text-center space-y-3">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
              {lang === 'hi' ? 'लाइव कस्टमर स्कैन प्रीव्यू' : 'Customer QR Preview'}
            </span>
            <div className="p-3 bg-white rounded-xl shadow-xs border border-slate-200">
              <img
                src={previewQrUrl}
                alt="Shop UPI QR"
                className="w-36 h-36 object-contain"
              />
            </div>
            <div className="space-y-1">
              <span className="font-mono font-bold text-xs text-slate-900 block truncate max-w-[200px]">
                {upiId || `${shopCode.toLowerCase()}@upi`}
              </span>
              <span className="text-[10px] text-slate-500 block truncate max-w-[200px]">
                {accountName || shopName}
              </span>
            </div>
            <div className="w-full pt-2 border-t border-slate-200">
              <span className="text-[10px] text-emerald-600 font-bold block">
                ✓ {lang === 'hi' ? 'GPay, PhonePe, Paytm द्वारा मान्य' : 'Verified for GPay, PhonePe & Paytm'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// 2. Set Price View (Rate Card) - Fully Persisted with SQLite Backend
export const SetPriceView: React.FC<SubViewProps> = ({
  shopCode = 'CHAN-12',
  lang = 'en',
}) => {
  const [rates, setRates] = useState({
    bwSingle: 2.0,
    bwBackToBack: 3.0,
    colorA4: 10.0,
    colorBackToBack: 18.0,
    bwLegal: 3.0,
    bwLegalBackToBack: 5.0,
    colorLegal: 15.0,
    colorLegalBackToBack: 25.0,
    bwA3: 5.0,
    bwA3BackToBack: 8.0,
    colorA3: 20.0,
    colorA3BackToBack: 35.0,
    idCard2in1Bw: 10.0,
    idCard2in1Color: 20.0,
    pvcCard: 50.0,
    photo4x6: 30.0,
    passport4x6: 30.0,
    passportA4: 50.0,
    printOutBw: 5.0,
    printOutColor: 12.0,
    laminationA4: 20.0,
    spiralBinding: 30.0,
    cornerStaple: 5.0,
    bulkMinPages: 50,
    bulkDiscountPercent: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch rates on mount
  useEffect(() => {
    let isMounted = true;
    const fetchRates = async () => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const res = await fetch(`/api/v1/shop/${shopCode}/pricing-rules`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data?.rates && isMounted) {
            setRates((prev) => ({ ...prev, ...json.data.rates }));
          }
        }
      } catch (err: any) {
        console.error('Error fetching rate card:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchRates();
    return () => {
      isMounted = false;
    };
  }, [shopCode]);

  // Persist rates to DB
  const handleSave = async () => {
    setIsSaving(true);
    setErrorMsg('');
    setSaved(false);

    try {
      const res = await fetch(`/api/v1/shop/${shopCode}/pricing-rules`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rates }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        if (data.data?.rates) {
          setRates((prev) => ({ ...prev, ...data.data.rates }));
        }
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        setErrorMsg(data.error || 'Failed to save rate card');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error saving rate card');
    } finally {
      setIsSaving(false);
    }
  };

  const renderPriceInput = (
    label: string,
    key: keyof typeof rates,
    unit: string,
    step = '1'
  ) => (
    <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/90 space-y-1.5">
      <span className="font-bold text-slate-800 block text-xs leading-snug">{label}</span>
      <div className="flex items-center space-x-2">
        <span className="font-bold text-slate-500">₹</span>
        <input
          type="number"
          min="0"
          step={step}
          value={rates[key]}
          onChange={(e) => setRates({ ...rates, [key]: parseFloat(e.target.value) || 0 })}
          className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 font-bold font-mono bg-white text-slate-900"
        />
        <span className="text-[11px] text-slate-500">{unit}</span>
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold shrink-0">
              <span className="text-lg">₹</span>
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">
                {lang === 'hi' ? 'कम्पलीट दुकान रेट कार्ड (सभी सेवाओं के मूल्य सेट करें)' : 'Complete Shop Rate Card (Set All Prices)'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'hi'
                  ? `दुकान ${shopCode} के हर डॉक्यूमेंट (1 Side / 2 Side), ID 2-in-1, पासपोर्ट फोटो, Print Out (Any File) व बाइंडिंग के दाम सेट करें। ग्राहक QR पोर्टल पर तुरंत यही दाम दिखेंगे।`
                  : `Configure prices for shop ${shopCode}: 1-Side / 2-Side documents, ID 2-in-1, Passport sheets, Print Out Auto-Adjust, Binding & Lamination.`}
              </p>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={isSaving || isLoading}
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center justify-center space-x-2 shadow-md transition shrink-0"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>
              {isSaving
                ? (lang === 'hi' ? 'सेव हो रहा है...' : 'Saving...')
                : saved
                ? (lang === 'hi' ? 'रेट अपडेट हो गए ✓' : 'Pricing Updated ✓')
                : (lang === 'hi' ? 'सभी रेट सेव करें' : 'Save All Rates')}
            </span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {saved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold">
              {lang === 'hi'
                ? '✓ सभी रेट कार्ड डेटाबेस में सेव हो गए! ग्राहक QR पोर्टल पर नया मूल्य तुरंत अपडेट हो चुका है।'
                : '✓ Complete Rate Card saved to database! Live on customer QR portal immediately.'}
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="py-10 flex items-center justify-center space-x-2 text-slate-400 text-xs">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
            <span>{lang === 'hi' ? 'डेटाबेस से दरें लोड हो रही हैं...' : 'Loading saved rate card from database...'}</span>
          </div>
        ) : (
          <div className="space-y-6 text-xs">
            {/* Section 1: Document Printing (1 Side vs 2 Side) */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h3 className="font-black text-sm text-slate-900">
                  📄 {lang === 'hi' ? '1. डॉक्यूमेंट प्रिंटिंग (1 Side और 2 Side दरें)' : '1. Document Printing (1 Side & 2 Side Rates)'}
                </h3>
                <span className="text-[11px] text-slate-400 font-semibold">
                  {lang === 'hi' ? '1 Side = प्रति पेज | 2 Side = प्रति शीट (आगे-पीछे)' : '1 Side = per page | 2 Side = per back-to-back sheet'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {renderPriceInput(lang === 'hi' ? 'A4 B&W — 1 Side (सिंगल)' : 'A4 B&W — 1 Side', 'bwSingle', lang === 'hi' ? 'प्रति पेज' : 'per page', '0.5')}
                {renderPriceInput(lang === 'hi' ? 'A4 B&W — 2 Side (दोनों तरफ)' : 'A4 B&W — 2 Side (Both Sides)', 'bwBackToBack', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '0.5')}
                {renderPriceInput(lang === 'hi' ? 'A4 Color — 1 Side (रंगीन)' : 'A4 Color — 1 Side', 'colorA4', lang === 'hi' ? 'प्रति पेज' : 'per page', '1')}
                {renderPriceInput(lang === 'hi' ? 'A4 Color — 2 Side (दोनों तरफ)' : 'A4 Color — 2 Side', 'colorBackToBack', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '1')}

                {renderPriceInput(lang === 'hi' ? 'Legal B&W — 1 Side' : 'Legal B&W — 1 Side', 'bwLegal', lang === 'hi' ? 'प्रति पेज' : 'per page', '0.5')}
                {renderPriceInput(lang === 'hi' ? 'Legal B&W — 2 Side' : 'Legal B&W — 2 Side', 'bwLegalBackToBack', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '0.5')}
                {renderPriceInput(lang === 'hi' ? 'Legal Color — 1 Side' : 'Legal Color — 1 Side', 'colorLegal', lang === 'hi' ? 'प्रति पेज' : 'per page', '1')}
                {renderPriceInput(lang === 'hi' ? 'Legal Color — 2 Side' : 'Legal Color — 2 Side', 'colorLegalBackToBack', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '1')}

                {renderPriceInput(lang === 'hi' ? 'A3 B&W — 1 Side (बड़ा पेपर)' : 'A3 B&W — 1 Side', 'bwA3', lang === 'hi' ? 'प्रति पेज' : 'per page', '1')}
                {renderPriceInput(lang === 'hi' ? 'A3 B&W — 2 Side' : 'A3 B&W — 2 Side', 'bwA3BackToBack', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '1')}
                {renderPriceInput(lang === 'hi' ? 'A3 Color — 1 Side' : 'A3 Color — 1 Side', 'colorA3', lang === 'hi' ? 'प्रति पेज' : 'per page', '1')}
                {renderPriceInput(lang === 'hi' ? 'A3 Color — 2 Side' : 'A3 Color — 2 Side', 'colorA3BackToBack', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '1')}
              </div>
            </div>

            {/* Section 2: Quick Customer Portal Services */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="font-black text-sm text-slate-900">
                ⚡ {lang === 'hi' ? '2. स्पेशल साइबर कैफे सेवाएं (ID 2-in-1, पासपोर्ट फोटो, Print Out Any File)' : '2. Cyber Cafe Special Services (ID 2-in-1, Passports, Print Out Auto-Adjust)'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {renderPriceInput(lang === 'hi' ? '🪪 ID 2-in-1 (B&W शीट)' : '🪪 ID 2-in-1 (B&W Sheet)', 'idCard2in1Bw', lang === 'hi' ? 'प्रति कार्ड शीट' : 'per sheet', '1')}
                {renderPriceInput(lang === 'hi' ? '🪪 ID 2-in-1 (Color शीट)' : '🪪 ID 2-in-1 (Color Sheet)', 'idCard2in1Color', lang === 'hi' ? 'प्रति कार्ड शीट' : 'per sheet', '1')}
                {renderPriceInput(lang === 'hi' ? '💳 PVC प्लास्टिक स्मार्ट कार्ड' : '💳 PVC Card (CR-80 Card)', 'pvcCard', lang === 'hi' ? 'प्रति कार्ड' : 'per card', '5')}
                {renderPriceInput(lang === 'hi' ? '🖼️ फोटो प्रिंट (4×6 ग्लॉसी)' : '🖼️ Photo Print (4×6)', 'photo4x6', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '5')}

                {renderPriceInput(lang === 'hi' ? '📸 पासपोर्ट फोटो (4×6 शीट)' : '📸 Passport Sheet (4×6)', 'passport4x6', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '5')}
                {renderPriceInput(lang === 'hi' ? '📸 पासपोर्ट फोटो (A4 शीट)' : '📸 Passport Sheet (A4)', 'passportA4', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '5')}
                {renderPriceInput(lang === 'hi' ? '✨ Print Out (Any File) — B&W' : '✨ Print Out Any File (B&W)', 'printOutBw', lang === 'hi' ? 'प्रति पेज' : 'per page', '1')}
                {renderPriceInput(lang === 'hi' ? '✨ Print Out (Any File) — Color' : '✨ Print Out Any File (Color)', 'printOutColor', lang === 'hi' ? 'प्रति पेज' : 'per page', '1')}
              </div>
            </div>

            {/* Section 3: Binding, Lamination & Bulk Discount */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h3 className="font-black text-sm text-slate-900">
                🛠️ {lang === 'hi' ? '3. बाइंडिंग, लेमिनेशन और थोक (Bulk) डिस्काउंट' : '3. Binding, Lamination & Bulk Discount'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {renderPriceInput(lang === 'hi' ? 'लेमिनेशन (A4 प्रति शीट)' : 'Lamination (per sheet)', 'laminationA4', lang === 'hi' ? 'प्रति शीट' : 'per sheet', '5')}
                {renderPriceInput(lang === 'hi' ? 'स्पाइरल बाइंडिंग' : 'Spiral Binding', 'spiralBinding', lang === 'hi' ? 'प्रति कॉपी' : 'per copy', '5')}
                {renderPriceInput(lang === 'hi' ? 'कॉर्नर स्टेपल / पिन' : 'Corner Staple', 'cornerStaple', lang === 'hi' ? 'प्रति कॉपी' : 'per copy', '1')}

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/90 space-y-1.5">
                  <span className="font-bold text-slate-800 block text-xs">
                    {lang === 'hi' ? 'थोक छूट न्यूनतम पेज' : 'Bulk Discount Min Pages'}
                  </span>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      min="5"
                      value={rates.bulkMinPages}
                      onChange={(e) => setRates({ ...rates, bulkMinPages: parseInt(e.target.value) || 50 })}
                      className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 font-bold font-mono bg-white"
                    />
                    <span className="text-[11px] text-slate-500">{lang === 'hi' ? 'पेज+' : 'pages+'}</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/90 space-y-1.5">
                  <span className="font-bold text-slate-800 block text-xs">
                    {lang === 'hi' ? 'थोक छूट (%)' : 'Bulk Discount (%)'}
                  </span>
                  <div className="flex items-center space-x-2">
                    <input
                      type="number"
                      min="0"
                      max="80"
                      value={rates.bulkDiscountPercent}
                      onChange={(e) => setRates({ ...rates, bulkDiscountPercent: parseFloat(e.target.value) || 0 })}
                      className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 font-bold font-mono bg-white"
                    />
                    <span className="text-[11px] text-slate-500">% OFF</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl flex items-center space-x-2 shadow-md transition"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{lang === 'hi' ? 'सेव हो रहा है...' : 'Saving to Database...'}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{saved ? (lang === 'hi' ? 'सभी रेट अपडेट हो गए ✓' : 'All Pricing Updated ✓') : (lang === 'hi' ? 'कम्पलीट रेट कार्ड सेव करें' : 'Save Complete Rate Card')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// 3. Settings View - Fully Persisted with SQLite Backend
export const SettingsView: React.FC<SubViewProps> = ({
  shopCode = 'CHAN-12',
  lang = 'en',
}) => {
  const [autoSpool, setAutoSpool] = useState(true);
  const [soundNotification, setSoundNotification] = useState(true);
  const [maxFileSizeMb, setMaxFileSizeMb] = useState(50);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Shop Owner Password Change State
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);
  const [isChangingPw, setIsChangingPw] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleChangeShopPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (pwForm.newPassword.trim().length < 6) {
      setPwMsg({
        type: 'error',
        text: lang === 'hi' ? 'नया पासवर्ड कम से कम 6 अक्षर का होना चाहिए' : 'New password must be at least 6 characters',
      });
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwMsg({
        type: 'error',
        text: lang === 'hi' ? 'नया पासवर्ड और कन्फर्म पासवर्ड मेल नहीं खा रहे' : 'New passwords do not match',
      });
      return;
    }

    let token = localStorage.getItem('token') || '';
    setIsChangingPw(true);
    try {
      let res = await fetch('/api/v1/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword.trim(),
        }),
      });

      if (res.status === 401 || res.status === 403) {
        const storedUser = (() => {
          try {
            return JSON.parse(localStorage.getItem('user') || '{}');
          } catch {
            return {};
          }
        })();
        if (storedUser?.email) {
          const reAuthRes = await fetch('/api/v1/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: storedUser.email, password: pwForm.currentPassword }),
          });
          const reAuthJson = await reAuthRes.json();
          if (reAuthRes.ok && reAuthJson.success && reAuthJson.data?.token) {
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
                currentPassword: pwForm.currentPassword,
                newPassword: pwForm.newPassword.trim(),
              }),
            });
          } else {
            setPwMsg({
              type: 'error',
              text: reAuthJson.error || 'Current password is incorrect or session expired',
            });
            return;
          }
        }
      }

      const json = await res.json();
      if (!res.ok || !json.success) {
        setPwMsg({ type: 'error', text: json.error || 'Failed to update password' });
        return;
      }
      setPwMsg({
        type: 'success',
        text: lang === 'hi' ? '✓ पासवर्ड सफलतापूर्वक बदल गया!' : '✓ Login password updated successfully!',
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setPwMsg({ type: 'error', text: err.message || 'Network error' });
    } finally {
      setIsChangingPw(false);
    }
  };

  // Fetch settings on mount
  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/v1/shop/${shopCode}/settings`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && isMounted) {
            setAutoSpool(json.data.autoSpool !== undefined ? json.data.autoSpool : true);
            setSoundNotification(json.data.soundNotification !== undefined ? json.data.soundNotification : true);
            setMaxFileSizeMb(json.data.maxFileSizeMb || 50);
          }
        }
      } catch (err: any) {
        console.error('Error fetching settings:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchSettings();
    return () => {
      isMounted = false;
    };
  }, [shopCode]);

  // Save settings to backend
  const handleSave = async () => {
    setIsSaving(true);
    setSaved(false);
    try {
      const res = await fetch(`/api/v1/shop/${shopCode}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoSpool, soundNotification, maxFileSizeMb }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } catch (err: any) {
      console.error('Error saving settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center font-bold">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {lang === 'hi' ? 'दुकान सेटिंग्स' : 'Shop Settings'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'प्रिंट स्पूलर नियम, ध्वनि अलर्ट और फाइल साइज सीमा प्रबंधित करें'
                : 'Manage queue rules, sound alerts, and file size limits'}
            </p>
          </div>
        </div>

        {saved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold">
              {lang === 'hi' ? '✓ सेटिंग्स डेटाबेस में सेव हो गई हैं!' : '✓ Settings saved to database successfully!'}
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="py-8 flex items-center justify-center space-x-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-purple-600" />
            <span>{lang === 'hi' ? 'सेटिंग्स लोड हो रही हैं...' : 'Loading settings...'}</span>
          </div>
        ) : (
          <div className="space-y-4 max-w-lg text-xs">
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <div>
                <span className="font-bold text-slate-800 block">
                  {lang === 'hi' ? 'इंस्टेंट ऑटो स्पूलिंग' : 'Instant Auto Spooling'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {lang === 'hi'
                    ? 'भुगतान प्राप्त होते ही फाइल तुरंत विंडोज प्रिंटर को भेजें'
                    : 'Automatically send paid jobs straight to Windows Print Spooler'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAutoSpool(!autoSpool)}
                className={`w-11 h-6 rounded-full p-1 transition ${autoSpool ? 'bg-purple-600' : 'bg-slate-300'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition transform ${autoSpool ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <div>
                <span className="font-bold text-slate-800 block">
                  {lang === 'hi' ? 'साउंड व वॉयस अलर्ट' : 'Sound & Voice Alerts'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {lang === 'hi'
                    ? 'ग्राहक द्वारा फाइल अपलोड या भुगतान करने पर ऑडियो घंटी बजाएं'
                    : 'Audible chime notification when a customer places an order'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSoundNotification(!soundNotification)}
                className={`w-11 h-6 rounded-full p-1 transition ${soundNotification ? 'bg-purple-600' : 'bg-slate-300'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition transform ${soundNotification ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1.5">
              <span className="font-bold text-slate-800 block">
                {lang === 'hi' ? 'अधिकतम अनुमत फाइल आकार (File Size Limit)' : 'Maximum Allowed Upload File Size'}
              </span>
              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="number"
                  value={maxFileSizeMb}
                  onChange={(e) => setMaxFileSizeMb(parseInt(e.target.value) || 20)}
                  className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 font-mono font-bold bg-white"
                />
                <span className="text-slate-500 font-semibold">MB (Standard: 50 MB)</span>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2.5 bg-purple-600 hover:bg-purple-700 active:scale-95 disabled:opacity-50 text-white font-bold rounded-xl flex items-center space-x-2 shadow-md transition"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{lang === 'hi' ? 'सेव हो रहा है...' : 'Saving to Database...'}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{saved ? (lang === 'hi' ? 'सेटिंग्स सेव हो गईं ✓' : 'Settings Saved ✓') : (lang === 'hi' ? 'सेटिंग्स सेव करें' : 'Save Settings')}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Change Account Login Password Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4" data-testid="shop-change-password-card">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">
              {lang === 'hi' ? '🔐 लॉगिन पासवर्ड बदलें' : '🔐 Change Login Password'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'अपने दुकान डैशबोर्ड और प्रिंट एजेंट लॉगिन का पासवर्ड अपडेट करें'
                : 'Update the login password for your Shop Dashboard and Print Agent'}
            </p>
          </div>
        </div>

        {pwMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-bold border ${
              pwMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {pwMsg.text}
          </div>
        )}

        <form onSubmit={handleChangeShopPassword} className="space-y-3 max-w-md text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              {lang === 'hi' ? 'वर्तमान पासवर्ड (Current Password)' : 'Current Password'}
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              required
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono bg-slate-50"
            />
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              {lang === 'hi' ? 'नया पासवर्ड (New Password)' : 'New Password (min 6 chars)'}
            </label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-300 font-mono bg-slate-50"
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              {lang === 'hi' ? 'नया पासवर्ड दोहराएं' : 'Confirm New Password'}
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              required
              minLength={6}
              value={pwForm.confirmPassword}
              onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono bg-slate-50"
            />
          </div>

          <button
            type="submit"
            disabled={isChangingPw}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-xl flex items-center space-x-2 shadow-sm transition"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>
              {isChangingPw
                ? (lang === 'hi' ? 'बदल रहा है...' : 'Updating...')
                : (lang === 'hi' ? 'पासवर्ड अपडेट करें' : 'Update Password')}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
};

// 4. Advance Feature View - Fully Persisted with SQLite Backend
export const AdvanceFeatureView: React.FC<SubViewProps> = ({
  shopCode = 'CHAN-12',
  lang = 'en',
}) => {
  const [aiBlankRemoval, setAiBlankRemoval] = useState(true);
  const [idCard2SideMerge, setIdCard2SideMerge] = useState(true);
  const [autoDeskew, setAutoDeskew] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Fetch advance feature settings on mount
  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/v1/shop/${shopCode}/settings`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data && isMounted) {
            setAiBlankRemoval(json.data.aiBlankRemoval !== undefined ? json.data.aiBlankRemoval : true);
            setIdCard2SideMerge(json.data.idCard2SideMerge !== undefined ? json.data.idCard2SideMerge : true);
            setAutoDeskew(json.data.autoDeskew !== undefined ? json.data.autoDeskew : true);
          }
        }
      } catch (err: any) {
        console.error('Error fetching advance features:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchSettings();
    return () => {
      isMounted = false;
    };
  }, [shopCode]);

  const handleSave = async () => {
    setIsSaving(true);
    setSaved(false);
    try {
      const res = await fetch(`/api/v1/shop/${shopCode}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ aiBlankRemoval, idCard2SideMerge, autoDeskew }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } catch (err: any) {
      console.error('Error saving advance features:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {lang === 'hi' ? 'एडवांस्ड फीचर्स (AI इंजन)' : 'Advance Features'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'AI डॉक्यूमेंट ऑप्टिमाइज़र, खाली पन्ना पहचान और स्मार्ट लेआउट इंजन'
                : 'AI Document Optimizer, Blank Page Detection, and Smart Layout Engines'}
            </p>
          </div>
        </div>

        {saved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold">
              {lang === 'hi' ? '✓ एडवांस्ड फीचर्स डेटाबेस में सेव हो गए हैं!' : '✓ Advance features saved to database successfully!'}
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="py-8 flex items-center justify-center space-x-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
            <span>{lang === 'hi' ? 'फीचर्स लोड हो रहे हैं...' : 'Loading features...'}</span>
          </div>
        ) : (
          <div className="space-y-4 max-w-lg text-xs">
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <div>
                <span className="font-bold text-slate-800 block">
                  {lang === 'hi' ? 'AI ब्लैंक पेज डिटेक्शन व रिमूवल' : 'AI Blank Page Detection & Removal'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {lang === 'hi'
                    ? 'PDF में सफेद/खाली पन्नों को पहचानकर हटाता है जिससे पेपर व टोनर की बचत होती है'
                    : 'Automatically detects white/blank pages in PDF to save paper and toner'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAiBlankRemoval(!aiBlankRemoval)}
                className={`w-11 h-6 rounded-full p-1 transition ${aiBlankRemoval ? 'bg-amber-500' : 'bg-slate-300'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition transform ${aiBlankRemoval ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <div>
                <span className="font-bold text-slate-800 block">
                  {lang === 'hi' ? 'स्मार्ट आधार / ID कार्ड 2-साइड सिंगल शीट' : 'Smart Aadhaar / ID Card 2-Side Single Sheet'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {lang === 'hi'
                    ? 'पहचान पत्र के दोनों साइड को 1 ही A4 पन्ने पर स्वतः सेट करता है'
                    : 'Combines front and back of ID card photos onto 1 A4 page automatically'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIdCard2SideMerge(!idCard2SideMerge)}
                className={`w-11 h-6 rounded-full p-1 transition ${idCard2SideMerge ? 'bg-amber-500' : 'bg-slate-300'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition transform ${idCard2SideMerge ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
              <div>
                <span className="font-bold text-slate-800 block">
                  {lang === 'hi' ? 'ऑटो-डेस्क्यू व कंट्रास्ट बूस्ट' : 'Auto-Deskew & Contrast Boost'}
                </span>
                <span className="text-[11px] text-slate-500">
                  {lang === 'hi'
                    ? 'मोबाइल कैमरे की परछाई साफ करता है और टेढ़े स्कैन को सीधा करता है'
                    : 'Cleans up mobile phone camera shadow and rotates crooked text'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAutoDeskew(!autoDeskew)}
                className={`w-11 h-6 rounded-full p-1 transition ${autoDeskew ? 'bg-amber-500' : 'bg-slate-300'}`}
              >
                <div className={`w-4 h-4 rounded-full bg-white transition transform ${autoDeskew ? 'translate-x-5' : ''}`} />
              </button>
            </div>

            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 active:scale-95 disabled:opacity-50 text-slate-900 font-bold rounded-xl flex items-center space-x-2 shadow-md transition"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{lang === 'hi' ? 'सेव हो रहा है...' : 'Saving to Database...'}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{saved ? (lang === 'hi' ? 'फीचर्स सेव हो गए ✓' : 'Features Saved ✓') : (lang === 'hi' ? 'एडवांस्ड फीचर्स सेव करें' : 'Save Advance Features')}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// 5. Customer Language View - Fully Persisted with SQLite Backend
export const CustomerLanguageView: React.FC<SubViewProps> = ({
  shopCode = 'CHAN-12',
  lang = 'en',
}) => {
  const [selectedLang, setSelectedLang] = useState<'both' | 'hi' | 'en'>('both');
  const [isLoading, setIsLoading] = useState(true);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/v1/shop/${shopCode}/settings`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data?.customerLanguage && isMounted) {
            setSelectedLang(json.data.customerLanguage);
          }
        }
      } catch (err: any) {
        console.error('Error fetching language setting:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchSettings();
    return () => {
      isMounted = false;
    };
  }, [shopCode]);

  const selectAndSaveLanguage = async (val: 'both' | 'hi' | 'en') => {
    setSelectedLang(val);
    setSaved(false);
    try {
      const res = await fetch(`/api/v1/shop/${shopCode}/settings`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerLanguage: val }),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {lang === 'hi' ? 'ग्राहक की पसंदीदा भाषा' : 'Customer Language'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'चुनें कि जब ग्राहक QR कोड स्कैन करे तो कौन सी भाषा में पोर्टल खुले'
                : 'Select which language is presented to your customers when they scan your QR code'}
            </p>
          </div>
        </div>

        {saved && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="font-bold">
              {lang === 'hi' ? '✓ भाषा प्राथमिकता डेटाबेस में सेव हो गई!' : '✓ Language preference saved to database successfully!'}
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="py-8 flex items-center justify-center space-x-2 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
            <span>{lang === 'hi' ? 'लोड हो रहा है...' : 'Loading...'}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs max-w-xl">
            <button
              onClick={() => selectAndSaveLanguage('both')}
              className={`p-4 rounded-xl border text-left font-bold transition ${
                selectedLang === 'both'
                  ? 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              🇮🇳 Hinglish + English
              <span className="text-[10px] text-slate-500 block font-normal mt-1">
                {lang === 'hi' ? 'पूरे भारत में सभी के लिए आसान द्विभाषी संकेत' : 'Easy for everyone in India with bilingual hints'}
              </span>
            </button>

            <button
              onClick={() => selectAndSaveLanguage('hi')}
              className={`p-4 rounded-xl border text-left font-bold transition ${
                selectedLang === 'hi'
                  ? 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              🇮🇳 शुद्ध हिन्दी (Hindi)
              <span className="text-[10px] text-slate-500 block font-normal mt-1">
                पूरा पोर्टल हिन्दी भाषा में दिखेगा
              </span>
            </button>

            <button
              onClick={() => selectAndSaveLanguage('en')}
              className={`p-4 rounded-xl border text-left font-bold transition ${
                selectedLang === 'en'
                  ? 'border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              🇬🇧 English Only
              <span className="text-[10px] text-slate-500 block font-normal mt-1">
                {lang === 'hi' ? 'कॉलेजों और तकनीकी संस्थानों के लिए' : 'Standard English for colleges and tech hubs'}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

// 6. QR & Downloads View
export const QrAndDownloadsView: React.FC<SubViewProps> = ({
  shopName = 'Chandan Cyber Cafe',
  shopCode = 'CHAN-12',
  lang = 'en',
}) => {
  const [isStandeeOpen, setIsStandeeOpen] = useState(false);
  const [currentUpi, setCurrentUpi] = useState(`${shopCode.toLowerCase()}@upi`);

  useEffect(() => {
    const fetchCurrentUpi = async () => {
      try {
        const res = await fetch(`/api/v1/shop/${shopCode}/payment-setup`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data?.upiId) {
            setCurrentUpi(json.data.upiId);
          }
        }
      } catch {}
    };
    fetchCurrentUpi();
  }, [shopCode]);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {lang === 'hi' ? 'QR स्टैंडी व सॉफ्टवेयर डाउनलोड' : 'QR & Downloads'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? `काउंटर स्टैंडी, पोस्टर और विंडोज़ एजेंट सॉफ्टवेयर (${shopName} • ${shopCode})`
                : `Download printable counter standees, posters, and Windows Agent software for ${shopName} (${shopCode})`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900">
              {lang === 'hi' ? 'प्रिंट करने योग्य A4 काउंटर स्टैंडी' : 'Printable A4 Counter Standee'}
            </h3>
            <p className="text-slate-500">
              {lang === 'hi'
                ? `दुकान कोड ${shopCode} और UPI ID (${currentUpi}) के साथ हाई-रेज़ोल्यूशन स्टैंडी पोस्टर।`
                : `High-resolution QR code poster with "Scan here to print files" banner, shop code ${shopCode}, and UPI (${currentUpi}).`}
            </p>
            <button
              onClick={() => setIsStandeeOpen(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl flex items-center space-x-1.5 shadow transition"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'hi' ? 'काउंटर स्टैंडी देखें व प्रिंट करें' : 'Preview & Print Counter Standee'}</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
            <div className="flex items-center space-x-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="font-extrabold text-sm text-slate-900">
                {lang === 'hi' ? 'विंडोज़ प्रिंट एजेंट सॉफ्टवेयर (.exe)' : 'Windows Print Agent Standalone Executable (.exe)'}
              </h3>
            </div>
            <p className="text-slate-500">
              {lang === 'hi'
                ? 'नेटिव विंडोज़ 10/11 डेस्कटॉप सॉफ्टवेयर (.exe)। ऑटो-प्रिंटर डिटेक्ट करता है और क्लाउड से प्रिंट निकालता है।'
                : 'Native Windows 10/11 desktop application (.exe). Auto-discovers physical printers and spools cloud jobs automatically.'}
            </p>
            <a
              href="/downloads/PrintAgent-Setup.exe"
              download="PrintAgent-Setup.exe"
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl flex items-center space-x-2 shadow inline-flex transition"
            >
              <Download className="w-4 h-4" />
              <span>{lang === 'hi' ? 'विंडोज़ PC सॉफ्टवेयर v3.7.0 डाउनलोड करें (.exe)' : 'Download PC Software v3.7.0 (.exe)'}</span>
            </a>
          </div>
        </div>
      </div>

      <CounterStandeeModal
        isOpen={isStandeeOpen}
        onClose={() => setIsStandeeOpen(false)}
        shopName={shopName}
        shopCode={shopCode}
        upiId={currentUpi}
        lang={lang}
      />
    </div>
  );
};

// 7. Refer and Earn View
export const ReferAndEarnView: React.FC<SubViewProps> = ({ shopCode = 'CHAN-12', lang = 'en' }) => {
  const [copied, setCopied] = useState(false);
  const refLink = `${resolvePublicWebOrigin()}/partner?ref=${shopCode}`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(refLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <Gift className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {lang === 'hi' ? 'रेफर करें और कमाएं (15% छूट)' : 'Refer and Earn (15% OFF)'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'अपने साथी साइबर कैफे मित्रों को रेफर करें और सब्सक्रिप्शन रिन्यूअल पर 15% छूट पाएं'
                : 'Share with other cyber cafe friends and get 15% discount on your subscription renewal'}
            </p>
          </div>
        </div>

        <div className="max-w-lg space-y-3 text-xs">
          <label className="font-bold text-slate-700 block">
            {lang === 'hi' ? 'आपका विशेष रेफरल लिंक' : 'Your Exclusive Referral Link'}
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="text"
              readOnly
              value={refLink}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs bg-slate-50 text-slate-800"
            />
            <button
              onClick={handleCopy}
              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl flex items-center space-x-1 shadow transition"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? (lang === 'hi' ? 'कॉपी हो गया' : 'Copied') : (lang === 'hi' ? 'कॉपी करें' : 'Copy')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// 8. Give A Review View
export const GiveReviewView: React.FC<SubViewProps> = ({ lang = 'en' }) => {
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center space-x-3 border-b border-slate-100 pb-4">
          <div className="w-10 h-10 rounded-xl bg-yellow-100 text-yellow-700 flex items-center justify-center font-bold">
            <Star className="w-5 h-5 fill-yellow-500" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {lang === 'hi' ? 'समीक्षा दें (Review)' : 'Give A Review'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'बताएं कि यह सिस्टम आपके साइबर कैफे और ज़ेरॉक्स की दुकान को कैसे आगे बढ़ा रहा है'
                : 'Tell us how the smart cloud printing system is helping your cyber cafe grow'}
            </p>
          </div>
        </div>

        <div className="max-w-lg space-y-4 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-2">
              {lang === 'hi' ? 'अपना अनुभव रेटिंग चुनें' : 'Rate Your Experience'}
            </label>
            <div className="flex items-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 hover:scale-110 transition"
                >
                  <Star
                    className={`w-7 h-7 ${star <= rating ? 'fill-amber-400 text-amber-500' : 'text-slate-300'}`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">
              {lang === 'hi' ? 'आपकी प्रतिक्रिया या सुझाव' : 'Your Feedback or Feature Request'}
            </label>
            <textarea
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={lang === 'hi' ? 'उदा. प्रिंटिंग बहुत तेज़ है, फोटो स्टूडियो में और नए टेम्पलेट चाहिए...' : 'e.g. Printing speed is fast, need more photo studio templates...'}
              className="w-full p-3 rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <button
            onClick={() => setSubmitted(true)}
            className="px-5 py-2.5 bg-yellow-500 hover:bg-yellow-600 text-slate-900 font-bold rounded-xl shadow transition"
          >
            {submitted ? (lang === 'hi' ? 'समीक्षा सबमिट हो गई! धन्यवाद ⭐' : 'Review Submitted! Thank you ⭐') : (lang === 'hi' ? 'समीक्षा सबमिट करें' : 'Submit Review')}
          </button>
        </div>
      </div>
    </div>
  );
};
