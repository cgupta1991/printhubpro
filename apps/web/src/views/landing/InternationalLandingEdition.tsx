import React from 'react';
import {
  Globe,
  Printer,
  Download,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Zap,
  HelpCircle,
  Clock,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

interface InternationalLandingEditionProps {
  lang: 'en' | 'hi';
  onOpenAuth?: (tab: 'login' | 'signup' | 'demo') => void;
}

export const InternationalLandingEdition: React.FC<InternationalLandingEditionProps> = ({
  lang,
  onOpenAuth,
}) => {
  const countryBadges = [
    { name: 'Nepal', flag: '🇳🇵', cur: 'NPR / eSewa' },
    { name: 'Bangladesh', flag: '🇧🇩', cur: 'BDT / bKash' },
    { name: 'Pakistan', flag: '🇵🇰', cur: 'PKR / Easypaisa' },
    { name: 'UAE', flag: '🇦🇪', cur: 'AED / Apple Pay' },
  ];

  const features = [
    { title: 'No app for customer', desc: 'Customers scan the counter QR with their regular phone camera. No mobile app install required.' },
    { title: 'Automatic, right printer', desc: 'Color pages automatically route to your color printer, black & white goes to laser.' },
    { title: 'Your prices, your money', desc: 'Set your own per-page rates. Customer money deposits straight into your local account.' },
    { title: 'Counter approval', desc: 'Review orders on your PC screen or enable full auto-print when you are busy.' },
    { title: "Today's orders & report", desc: 'Real-time counters for daily pages printed, cash collected, and digital earnings.' },
    { title: 'Files are deleted', desc: 'Customer files are permanently wiped from the PC at 11:59 PM to protect privacy.' },
  ];

  const steps = [
    { num: '1', title: 'Install from Microsoft Store', desc: 'Get Cloud Print Agent in 1 click from the official Microsoft Store.' },
    { num: '2', title: 'Ten free prints, 1-day demo', desc: 'Start with 10 free test prints to verify your local Windows printers.' },
    { num: '3', title: 'Set prices & payment', desc: 'Enter your per-page rate and link your local merchant payment QR.' },
    { num: '4', title: 'Put your QR on the counter', desc: 'Print the counter standee poster. Customers scan and start printing.' },
  ];

  const faqs = [
    { q: 'Where do I sign up and pay?', a: 'Everything happens directly inside the Microsoft Store app. Subscriptions are billed securely through your Microsoft Account.' },
    { q: 'Do my customers need an app?', a: 'No, customers scan using their regular camera and upload documents directly in Chrome, Safari, or Samsung Internet.' },
    { q: 'How do I change prices on my shop standee?', a: 'You can update prices anytime in the agent dashboard under "Set Price". Your customer page updates instantly.' },
    { q: 'Where does the customer payment go?', a: 'Payments go straight to your local wallet or bank account (eSewa, bKash, Easypaisa, or Card) with zero commission.' },
    { q: 'How do I cancel?', a: 'You can cancel or manage your monthly subscription anytime through your Microsoft Store account settings with 1 click.' },
  ];

  return (
    <div className="space-y-16 py-8">
      {/* Hero Section */}
      <section className="text-center px-4 max-w-5xl mx-auto space-y-6">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs font-black">
          <span>Now available on Microsoft Store</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
          Turn your shop PC into a <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-300">QR print shop</span>
        </h1>

        <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          Customers scan one standee QR, upload files straight from their phones and pay — your printer prints automatically. No WhatsApp queue, no pen drives, no email.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          {/* Microsoft Store CTA Button */}
          <a
            href="https://apps.microsoft.com"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-3 bg-[#0d0f1b] hover:bg-black text-white rounded-2xl border border-slate-700 shadow-xl transition flex items-center space-x-3"
          >
            <div className="grid grid-cols-2 gap-0.5 w-4 h-4">
              <span className="bg-red-500 w-1.5 h-1.5" />
              <span className="bg-green-500 w-1.5 h-1.5" />
              <span className="bg-blue-500 w-1.5 h-1.5" />
              <span className="bg-yellow-500 w-1.5 h-1.5" />
            </div>
            <div className="text-left leading-tight">
              <span className="text-[10px] text-slate-400 block">Get it from</span>
              <span className="font-extrabold text-xs block text-white">Microsoft Store</span>
            </div>
          </a>

          <button
            onClick={() => onOpenAuth && onOpenAuth('signup')}
            className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs rounded-2xl shadow-lg transition"
          >
            Free Demo: 1 Day, 10 Prints
          </button>
        </div>

        {/* Country Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          {countryBadges.map((c) => (
            <span
              key={c.name}
              className="px-3 py-1 bg-slate-800/80 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 flex items-center space-x-1.5"
            >
              <span>{c.flag}</span>
              <span>{c.name}</span>
            </span>
          ))}
        </div>

        {/* Global Agent Mockup Frame */}
        <div className="pt-6 max-w-xl mx-auto">
          <div className="bg-[#18181f] border border-slate-700 rounded-3xl p-5 text-left text-xs shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center space-x-2">
                <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-pink-600 to-rose-500 flex items-center justify-center text-white text-[10px] font-bold">
                  <Printer className="w-3 h-3" />
                </div>
                <span className="font-bold text-white text-xs">Print Agent International Edition</span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-900/60 text-emerald-300 border border-emerald-700/60">
                ● Online
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Free</span>
                <span className="font-bold text-white text-xs">10 Prints</span>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">1 Day</span>
                <span className="font-bold text-emerald-400 text-xs">Trial Active</span>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400 block">Monthly</span>
                <span className="font-bold text-amber-400 text-xs">$4.99</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Steps Section: Ready in 10 minutes */}
      <section className="max-w-5xl mx-auto px-4 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-white">Ready in 10 minutes — everything inside the app</h2>
          <p className="text-xs text-slate-400">No complex server setup. Download from Microsoft Store and start printing.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          {steps.map((st) => (
            <div key={st.num} className="bg-slate-800/60 border border-slate-700 rounded-2xl p-4 space-y-2">
              <span className="w-7 h-7 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                {st.num}
              </span>
              <h3 className="font-extrabold text-sm text-white">{st.title}</h3>
              <p className="text-[11px] text-slate-400 leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6 Features Grid */}
      <section className="max-w-5xl mx-auto px-4 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-white">Everything a print shop needs</h2>
          <p className="text-xs text-slate-400">Designed specifically for high-speed counter operations worldwide</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {features.map((f, i) => (
            <div key={i} className="bg-slate-800/70 border border-slate-700 rounded-2xl p-5 space-y-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h3 className="font-black text-sm text-white">{f.title}</h3>
              <p className="text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Simple Pricing: Free then $4.99 / month */}
      <section className="max-w-3xl mx-auto px-4 space-y-6">
        <div className="text-center space-y-1">
          <h2 className="text-2xl font-black text-white">Simple: try free, then one monthly plan</h2>
          <p className="text-xs text-slate-400">Transparent pricing with no hidden setup costs</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Free Demo */}
          <div className="bg-slate-800/80 border border-slate-700 rounded-3xl p-6 flex flex-col justify-between space-y-4">
            <div>
              <span className="text-xs font-bold text-slate-400 block uppercase">Free Demo</span>
              <div className="my-2">
                <span className="text-3xl font-black text-white font-mono">$0</span>
                <span className="text-xs text-slate-400"> / 1 day trial</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300 mt-4">
                <li className="flex items-center space-x-2">
                  <span className="text-emerald-400">✓</span>
                  <span>10 test prints included</span>
                </li>
                <li className="flex items-center space-x-2">
                  <span className="text-emerald-400">✓</span>
                  <span>Connect Black & White and Color printers</span>
                </li>
                <li className="flex items-center space-x-2">
                  <span className="text-emerald-400">✓</span>
                  <span>Full counter standee poster</span>
                </li>
              </ul>
            </div>
            <button
              onClick={() => onOpenAuth && onOpenAuth('signup')}
              className="w-full py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white font-bold text-xs"
            >
              Start Free Demo
            </button>
          </div>

          {/* Monthly Plan */}
          <div className="bg-gradient-to-b from-emerald-950 to-slate-900 border-2 border-emerald-500 rounded-3xl p-6 flex flex-col justify-between space-y-4 shadow-xl">
            <div>
              <span className="bg-emerald-500 text-slate-950 text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full inline-block mb-1">
                GLOBAL PRO
              </span>
              <span className="text-xs font-bold text-emerald-300 block uppercase mt-1">Monthly Plan</span>
              <div className="my-2">
                <span className="text-3xl font-black text-white font-mono">$4.99</span>
                <span className="text-xs text-slate-400"> / month</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-300 mt-4">
                <li className="flex items-center space-x-2">
                  <span className="text-emerald-400">✓</span>
                  <span>Unlimited monthly prints</span>
                </li>
                <li className="flex items-center space-x-2">
                  <span className="text-emerald-400">✓</span>
                  <span>Direct local wallet / card settlement</span>
                </li>
                <li className="flex items-center space-x-2">
                  <span className="text-emerald-400">✓</span>
                  <span>Billed securely through Microsoft Store</span>
                </li>
              </ul>
            </div>
            <a
              href="https://apps.microsoft.com"
              target="_blank"
              rel="noreferrer"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs text-center shadow-md block"
            >
              Subscribe on Microsoft Store
            </a>
          </div>
        </div>
      </section>

      {/* Built For Your Country */}
      <section className="max-w-4xl mx-auto px-4">
        <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 text-center space-y-4">
          <h3 className="font-extrabold text-sm text-white">Built for your country</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {countryBadges.map((c) => (
              <div key={c.name} className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="text-2xl block mb-1">{c.flag}</span>
                <span className="font-bold text-white block">{c.name}</span>
                <span className="text-[10px] text-slate-400">{c.cur}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Questions / FAQ Accordion */}
      <section className="max-w-3xl mx-auto px-4 space-y-4">
        <h3 className="text-xl font-black text-white text-center">Questions</h3>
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
        <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-3xl p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
          <div>
            <h3 className="text-xl font-black">Start your QR print shop today</h3>
            <p className="text-xs text-emerald-100 mt-1">Free demo available • Nepal, Bangladesh, Pakistan, UAE</p>
          </div>
          <a
            href="https://apps.microsoft.com"
            target="_blank"
            rel="noreferrer"
            className="px-6 py-3 bg-[#111] hover:bg-black text-white font-bold text-xs rounded-xl shadow-lg border border-slate-700 transition shrink-0"
          >
            Get it from Microsoft Store
          </a>
        </div>
      </section>
    </div>
  );
};
