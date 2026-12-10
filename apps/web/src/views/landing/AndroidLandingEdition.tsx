import React from 'react';
import {
  Smartphone,
  Printer,
  QrCode,
  CheckCircle2,
  Download,
  Zap,
  ArrowRight,
  ShieldCheck,
  HelpCircle,
  Clock,
  Sparkles,
  Check,
} from 'lucide-react';

interface AndroidLandingEditionProps {
  lang: 'en' | 'hi';
  onOpenAuth?: (tab: 'login' | 'signup' | 'demo') => void;
}

export const AndroidLandingEdition: React.FC<AndroidLandingEditionProps> = ({ lang, onOpenAuth }) => {
  const plans = [
    { name: 'Monthly', price: '₹199', period: '/ month', popular: false, desc: 'Starter auto-print for single printer' },
    { name: '6 Months', price: '₹899', period: '/ 6 months', popular: true, desc: 'Save 25% • Most chosen by shops' },
    { name: 'Yearly', price: '₹1,399', period: '/ year', popular: false, desc: 'Best value • Unlimited prints all year' },
  ];

  const steps = [
    { num: '1', title: 'Install Android App', desc: 'Download Print Agent APK or install from Play Store in 1 minute.' },
    { num: '2', title: 'Plug USB OTG Cable', desc: 'Connect your phone to your Canon, HP, or Epson printer via ₹30 OTG cable.' },
    { num: '3', title: 'Put Counter QR', desc: 'Display your shop QR standee. Customers scan and upload directly.' },
    { num: '4', title: 'Auto Prints Pop Out', desc: 'Phone receives print command and automatically spools to printer.' },
  ];

  const faqs = [
    { q: 'Can I print without a computer/laptop?', a: 'Yes! That is the core magic of this edition. Your Android smartphone acts as the full print server via OTG.' },
    { q: 'Which Android versions are supported?', a: 'Android 8.0 Oreo and above (Xiaomi, Samsung, Realme, Vivo, Oppo, OnePlus, etc.).' },
    { q: 'Do customers need to install any app?', a: 'Never. Customers simply open their default camera, scan your QR, and upload documents from Chrome or Safari.' },
    { q: 'How does payment reach me?', a: '100% of customer payments go straight to your own UPI ID or GPay/PhonePe with zero cut.' },
  ];

  return (
    <div className="space-y-16 py-8">
      {/* Hero Section */}
      <section className="text-center px-4 max-w-5xl mx-auto space-y-6">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-pink-950 border border-pink-800 text-pink-300 text-xs font-black">
          <Smartphone className="w-3.5 h-3.5 text-pink-400" />
          <span>Android Phone + USB OTG Printing</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
          Your Android phone is now your <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-400 via-rose-300 to-amber-300">auto print shop</span>
        </h1>

        <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          No PC or laptop required! Just connect your phone to any USB/OTG or Wi-Fi printer. Customers scan your standee QR and files pop straight out of the printer.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={() => onOpenAuth && onOpenAuth('signup')}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-black text-sm shadow-xl shadow-pink-600/30 transition flex items-center space-x-2"
          >
            <Download className="w-4 h-4" />
            <span>Download Android App (APK)</span>
          </button>
          <a
            href="https://play.google.com"
            target="_blank"
            rel="noreferrer"
            className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-xs flex items-center space-x-2 transition"
          >
            <span>Google Play Store</span>
          </a>
        </div>

        {/* Hardware Visual Mockup (Phone + OTG + Printer) */}
        <div className="pt-8 max-w-3xl mx-auto">
          <div className="bg-gradient-to-b from-slate-800/80 to-slate-900 border border-slate-700 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-around gap-6 shadow-2xl">
            {/* Phone Mockup */}
            <div className="w-48 bg-slate-950 rounded-2xl p-3 border-2 border-slate-700 shadow-lg text-center space-y-2">
              <div className="w-10 h-1 bg-slate-800 rounded-full mx-auto" />
              <div className="bg-pink-950/60 p-3 rounded-xl border border-pink-900/60 text-xs text-left space-y-1">
                <span className="text-[10px] text-pink-400 font-bold block">● Cloud Print Agent</span>
                <span className="font-extrabold text-white text-xs block">Order #104 Spooling</span>
                <span className="text-[10px] text-slate-400">Aadhaar_Card.pdf (2 pgs)</span>
              </div>
              <span className="text-[10px] text-slate-400 block">Android Smartphone</span>
            </div>

            {/* OTG Cable Indicator */}
            <div className="flex flex-col items-center text-pink-400 font-mono text-xs">
              <span className="text-xl">⇄</span>
              <span className="text-[10px] bg-pink-900/40 px-2 py-0.5 rounded border border-pink-700/50">USB OTG Cable</span>
            </div>

            {/* Printer Mockup */}
            <div className="w-52 bg-slate-950 rounded-2xl p-4 border-2 border-slate-700 shadow-lg text-center space-y-2">
              <Printer className="w-10 h-10 text-emerald-400 mx-auto" />
              <span className="font-black text-xs text-white block">Thermal / InkTank / Laser</span>
              <span className="text-[10px] text-emerald-400 font-bold block">✓ Printing Page 1 of 2</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Android App Screens (Everything your counter needs) */}
      <section className="max-w-5xl mx-auto px-4 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-white">Everything your print counter needs, in one app</h2>
          <p className="text-xs text-slate-400">Clean, mobile-first design built for fast cyber cafe counters</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 text-center space-y-2">
            <span className="font-bold text-pink-400 block">1. Live Queue</span>
            <p className="text-[11px] text-slate-400">Incoming customer files show up in real time with page counts and total cost.</p>
          </div>
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 text-center space-y-2">
            <span className="font-bold text-pink-400 block">2. Rates Card</span>
            <p className="text-[11px] text-slate-400">Set single side ₹2, duplex ₹3, color ₹10 right from your phone.</p>
          </div>
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 text-center space-y-2">
            <span className="font-bold text-pink-400 block">3. Printer Hub</span>
            <p className="text-[11px] text-slate-400">Detect USB and Wi-Fi printers automatically with test print support.</p>
          </div>
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-4 text-center space-y-2">
            <span className="font-bold text-pink-400 block">4. Direct UPI</span>
            <p className="text-[11px] text-slate-400">Customers scan standee and pay straight to your PhonePe / GPay QR.</p>
          </div>
        </div>
      </section>

      {/* 4 Steps Section */}
      <section className="max-w-5xl mx-auto px-4 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-white">From Shop ID to first print in 10 minutes</h2>
          <p className="text-xs text-slate-400">Zero tech skills needed. Plug and start printing immediately.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {steps.map((st) => (
            <div key={st.num} className="bg-slate-800/60 border border-slate-700 rounded-2xl p-4 space-y-2">
              <span className="w-7 h-7 rounded-full bg-pink-600 text-white font-black text-xs flex items-center justify-center">
                {st.num}
              </span>
              <h3 className="font-extrabold text-sm text-white">{st.title}</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Plans */}
      <section className="max-w-4xl mx-auto px-4 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-white">Try it free. Then pick a plan.</h2>
          <p className="text-xs text-slate-400">Affordable mobile plans for independent cyber cafes and photocopy shops</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl p-6 flex flex-col justify-between transition ${
                p.popular
                  ? 'bg-gradient-to-b from-pink-950 to-slate-900 border-2 border-pink-500 shadow-xl'
                  : 'bg-slate-800/80 border border-slate-700'
              }`}
            >
              <div>
                {p.popular && (
                  <span className="bg-pink-500 text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full mb-3 inline-block">
                    MOST POPULAR
                  </span>
                )}
                <h3 className="font-black text-lg text-white">{p.name}</h3>
                <div className="my-2">
                  <span className="text-3xl font-black text-white font-mono">{p.price}</span>
                  <span className="text-xs text-slate-400">{p.period}</span>
                </div>
                <p className="text-xs text-slate-300 mt-2">{p.desc}</p>
              </div>

              <button
                onClick={() => onOpenAuth && onOpenAuth('signup')}
                className={`w-full py-2.5 rounded-xl font-bold text-xs mt-6 transition ${
                  p.popular
                    ? 'bg-pink-600 hover:bg-pink-500 text-white shadow-md'
                    : 'bg-slate-700 hover:bg-slate-600 text-white'
                }`}
              >
                Choose Plan
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Hardware Requirements */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center space-y-4">
          <h3 className="font-extrabold text-sm text-white">Simple hardware you probably already have</h3>
          <div className="grid grid-cols-3 gap-3 text-xs text-slate-300">
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
              <Smartphone className="w-5 h-5 text-pink-400 mx-auto mb-1" />
              <span className="font-bold block">Android Phone</span>
              <span className="text-[10px] text-slate-500">Android 8.0 or above</span>
            </div>
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
              <Zap className="w-5 h-5 text-amber-400 mx-auto mb-1" />
              <span className="font-bold block">USB OTG Adapter</span>
              <span className="text-[10px] text-slate-500">₹30 from any mobile shop</span>
            </div>
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
              <Printer className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
              <span className="font-bold block">Any USB Printer</span>
              <span className="text-[10px] text-slate-500">HP, Canon, Brother, Epson</span>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="max-w-3xl mx-auto px-4 space-y-4">
        <h3 className="text-xl font-black text-white text-center">Questions shop owners ask</h3>
        <div className="space-y-2 text-xs">
          {faqs.map((f, i) => (
            <div key={i} className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <h4 className="font-bold text-white text-sm">Q: {f.q}</h4>
              <p className="text-slate-300 text-xs leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="bg-gradient-to-r from-pink-600 to-rose-700 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
          <div>
            <h3 className="text-xl font-black">Ready to print from your phone?</h3>
            <p className="text-xs text-pink-100 mt-1">Get the Android app now and connect your printer in 2 minutes.</p>
          </div>
          <button
            onClick={() => onOpenAuth && onOpenAuth('signup')}
            className="px-6 py-3 bg-white text-pink-900 font-black text-xs rounded-xl shadow-lg hover:bg-pink-50 transition shrink-0"
          >
            Start Free Demo
          </button>
        </div>
      </section>
    </div>
  );
};
