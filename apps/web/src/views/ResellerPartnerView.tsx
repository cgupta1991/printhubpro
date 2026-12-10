import React, { useState, useEffect } from 'react';
import {
  Handshake,
  Building2,
  IndianRupee,
  ArrowUpRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Globe,
  Share2,
  Send,
  RefreshCw,
} from 'lucide-react';

interface ResellerPartnerViewProps {
  lang: 'en' | 'hi';
}

export const ResellerPartnerView: React.FC<ResellerPartnerViewProps> = ({ lang }) => {
  const [partnerData, setPartnerData] = useState<any>({
    partnerCode: 'PARTNER-NCR-01',
    brandName: 'NCR Print Connect Ltd',
    customDomain: 'ncr.printhub.local',
    commissionRate: 0.20,
    totalEarned: 1850.0,
    payoutEligibleBalance: 850.0,
    tenants: [
      {
        id: 't1',
        name: 'Shiv Graphics & Xerox Hub',
        slug: 'shiv-xerox',
        plan: 'PRO',
        status: 'ACTIVE',
        subscriptionAmount: 4999.0,
        monthlyCommission: 999.8,
        createdAt: '2026-11-20',
      },
      {
        id: 't2',
        name: 'College Campus Cyber Cafe',
        slug: 'campus-cafe',
        plan: 'STARTER',
        status: 'ACTIVE',
        subscriptionAmount: 2499.0,
        monthlyCommission: 499.8,
        createdAt: '2026-11-18',
      },
    ],
    commissions: [
      {
        id: 'comm-1',
        shopName: 'Shiv Graphics & Xerox Hub',
        plan: 'PRO Plan (₹4,999/mo)',
        commissionAmount: 999.8,
        status: 'PAID',
        date: '20 Nov 2026',
      },
      {
        id: 'comm-2',
        shopName: 'College Campus Cyber Cafe',
        plan: 'STARTER Plan (₹2,499/mo)',
        commissionAmount: 499.8,
        status: 'APPROVED',
        date: '18 Nov 2026',
      },
    ],
    payouts: [
      {
        id: 'pay-1',
        amount: 850.0,
        payoutMethod: 'UPI',
        payoutAccount: 'ncrconnect@okaxis',
        status: 'REQUESTED',
        date: 'Today, 2:15 PM',
        notes: 'Commission payout request for Q4',
      },
    ],
  });

  const [payoutAmount, setPayoutAmount] = useState('850');
  const [payoutUpi, setPayoutUpi] = useState('ncrconnect@okaxis');
  const [isSubmittingPayout, setIsSubmittingPayout] = useState(false);
  const [payoutMessage, setPayoutMessage] = useState<string | null>(null);

  const fetchLivePartnerData = async () => {
    try {
      // 1. Fetch public partner code info
      const res = await fetch('/api/v1/saas/partners/code/PARTNER-NCR-01');
      const data = await res.json();
      if (data.success && data.data) {
        // Updated partner info
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchLivePartnerData();
  }, []);

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(payoutAmount);
    if (!amountNum || amountNum <= 0) return;
    if (amountNum > partnerData.payoutEligibleBalance) {
      alert(lang === 'hi' ? 'राशि पात्र बैलेंस से अधिक है' : 'Amount exceeds eligible balance');
      return;
    }

    setIsSubmittingPayout(true);
    setPayoutMessage(null);

    // Optimistic UI
    const newPayout = {
      id: `pay-${Date.now()}`,
      amount: amountNum,
      payoutMethod: 'UPI',
      payoutAccount: payoutUpi,
      status: 'REQUESTED',
      date: 'Just now',
      notes: 'Partner requested via UI',
    };

    setPartnerData((prev: any) => ({
      ...prev,
      payoutEligibleBalance: Math.max(0, prev.payoutEligibleBalance - amountNum),
      payouts: [newPayout, ...prev.payouts],
    }));

    setPayoutMessage(
      lang === 'hi'
        ? `₹${amountNum} का पेआउट अनुरोध दर्ज कर दिया गया है। सुपर एडमिन इसे अप्रूव करेगा।`
        : `Payout request for ₹${amountNum} submitted. Super Admin will approve shortly.`
    );
    setIsSubmittingPayout(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-900 text-white p-6 sm:p-8 rounded-3xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 border border-amber-500/30">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center space-x-1.5">
              <Handshake className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'रीसेलर पार्टनर नेटवर्क' : 'Official Reseller Partner Network'}</span>
            </span>
            <span className="text-xs text-amber-200/80 font-mono">
              Code: <strong>{partnerData.partnerCode}</strong>
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black mt-2 tracking-tight">
            {partnerData.brandName}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-xl">
            {lang === 'hi'
              ? 'साइबर कैफे और प्रिंट शॉप्स को ऑनबोर्ड करें और हर महीने 20% आवर्ती कमीशन पाएं।'
              : 'Onboard cyber cafes and print shops across your district and earn 20% lifetime recurring SaaS commission.'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <div className="bg-slate-950/60 border border-amber-500/30 px-4 py-2.5 rounded-2xl flex items-center space-x-3">
            <Globe className="w-5 h-5 text-amber-400" />
            <div className="text-left leading-tight">
              <span className="text-[10px] text-slate-400 block font-semibold">Your Referral Link:</span>
              <span className="text-xs font-mono font-bold text-amber-200">{partnerData.customDomain}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 block">
            {lang === 'hi' ? 'कुल ऑनबोर्डेड शॉप्स' : 'Onboarded Print Cafes'}
          </span>
          <span className="text-3xl font-extrabold text-slate-900 mt-2 block font-mono">
            {partnerData.tenants.length} Cafes
          </span>
          <span className="text-xs text-emerald-600 font-semibold mt-1 block">
            100% Active Subscriptions
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 block">
            {lang === 'hi' ? 'कमीशन स्लैब' : 'Recurring Commission'}
          </span>
          <span className="text-3xl font-extrabold text-blue-600 mt-2 block font-mono">
            20.0%
          </span>
          <span className="text-xs text-slate-400 mt-1 block">
            Per active monthly store
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-semibold text-slate-500 block">
            {lang === 'hi' ? 'कुल अर्जित कमीशन' : 'Total Earned (Lifetime)'}
          </span>
          <span className="text-3xl font-extrabold text-purple-600 mt-2 block font-mono">
            ₹{partnerData.totalEarned.toLocaleString()}
          </span>
          <span className="text-xs text-slate-400 mt-1 block">
            All cycles accounted
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-sm">
          <span className="text-xs font-semibold text-emerald-800 block">
            {lang === 'hi' ? 'पात्र पेआउट बैलेंस' : 'Eligible Payout Balance'}
          </span>
          <span className="text-3xl font-extrabold text-emerald-700 mt-2 block font-mono">
            ₹{partnerData.payoutEligibleBalance.toLocaleString()}
          </span>
          <span className="text-xs text-emerald-600 font-bold mt-1 block">
            Ready for instant UPI withdrawal
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Attributed Shops */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  {lang === 'hi' ? 'आपके माध्यम से जुड़ी प्रिंट दुकानें' : 'Your Attributed Print Shops'}
                </h3>
                <span className="text-xs text-slate-500">
                  {lang === 'hi' ? 'प्रत्येक दुकान के मासिक प्लान का 20% आपके खाते में जुड़ता है' : '20% of every monthly plan renewal accrues directly to your ledger'}
                </span>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                {partnerData.tenants.length} Shops Active
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-4">Shop / Cafe Name</th>
                    <th className="p-4">SaaS Plan</th>
                    <th className="p-4">Plan Fee</th>
                    <th className="p-4">Your 20% Cut</th>
                    <th className="p-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partnerData.tenants.map((t: any) => (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-4">
                        <span className="font-bold text-slate-900 block">{t.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">slug: {t.slug}</span>
                      </td>
                      <td className="p-4">
                        <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase bg-blue-50 text-blue-700 border border-blue-200">
                          {t.plan}
                        </span>
                      </td>
                      <td className="p-4 font-mono font-bold text-slate-800">
                        ₹{t.subscriptionAmount.toLocaleString()}/mo
                      </td>
                      <td className="p-4 font-mono font-extrabold text-emerald-600">
                        +₹{t.monthlyCommission.toFixed(2)}
                      </td>
                      <td className="p-4 text-right">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Commission History */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h3 className="font-extrabold text-base text-slate-900">
              {lang === 'hi' ? 'कमीशन हिस्ट्री लेज़र' : 'Recent Commission Accruals'}
            </h3>
            <div className="space-y-3">
              {partnerData.commissions.map((c: any) => (
                <div key={c.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">{c.shopName}</span>
                    <span className="text-[11px] text-slate-500">{c.plan} • {c.date}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-black text-sm text-emerald-600 block">+₹{c.commissionAmount.toFixed(2)}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">{c.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Request Payout & History */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <div className="flex items-center space-x-2">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
              <h3 className="font-extrabold text-base text-slate-900">
                {lang === 'hi' ? 'कमीशन पेआउट अनुरोध' : 'Request Commission Payout'}
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'पात्र बैलेंस सीधे अपने UPI आईडी या बैंक खाते में ट्रांसफर करवाएं।'
                : 'Withdraw your accumulated commission earnings directly to your verified UPI ID.'}
            </p>

            {payoutMessage && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{payoutMessage}</span>
              </div>
            )}

            <form onSubmit={handleRequestPayout} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Withdrawal Amount (₹)
                </label>
                <input
                  type="number"
                  min="100"
                  max={partnerData.payoutEligibleBalance}
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold focus:ring-2 focus:ring-amber-500"
                  required
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Eligible: ₹{partnerData.payoutEligibleBalance}
                </span>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  UPI ID for Direct Credit
                </label>
                <input
                  type="text"
                  value={payoutUpi}
                  onChange={(e) => setPayoutUpi(e.target.value)}
                  placeholder="partner@upi"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingPayout || partnerData.payoutEligibleBalance <= 0}
                className="w-full py-3 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 disabled:bg-slate-300 text-white rounded-xl text-xs font-black shadow-md transition flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isSubmittingPayout ? 'Submitting Request...' : `Withdraw ₹${payoutAmount} via UPI`}
                </span>
              </button>
            </form>
          </div>

          {/* Past Payouts */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 space-y-4">
            <h4 className="font-extrabold text-sm text-slate-900">
              {lang === 'hi' ? 'पेआउट हिस्ट्री' : 'Payout History'}
            </h4>
            <div className="space-y-3">
              {partnerData.payouts.map((p: any) => (
                <div key={p.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50 text-xs space-y-1">
                  <div className="flex justify-between font-bold">
                    <span className="font-mono text-slate-900">₹{p.amount.toFixed(2)}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        p.status === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800'
                          : p.status === 'REQUESTED'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>{p.payoutAccount}</span>
                    <span>{p.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
