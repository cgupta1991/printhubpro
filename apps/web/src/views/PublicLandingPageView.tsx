import React, { useState, useEffect, useRef } from 'react';
import {
  QrCode,
  Printer,
  FileText,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Smartphone,
  Zap,
  CreditCard,
  ArrowRight,
  Lock,
  RefreshCw,
  Download,
  Image,
  Layers,
  Users,
  Award,
  ChevronDown,
  ExternalLink,
  X,
  Building2,
  Check,
  FileUp,
  Receipt,
  FileCode,
  AlertCircle,
  HelpCircle,
  IndianRupee,
  Phone,
  Store,
  Globe,
  LogOut,
} from 'lucide-react';
import { PortalMode, UserSession } from '../components/LoginModal';
import { CounterStandeeModal } from '../components/CounterStandeeModal';
import { PrintAgentModal } from '../components/PrintAgentModal';
import { AndroidLandingEdition } from './landing/AndroidLandingEdition';
import { InternationalLandingEdition } from './landing/InternationalLandingEdition';

interface PublicLandingPageViewProps {
  onSwitchPortal: (portal: PortalMode) => void;
  lang: 'en' | 'hi';
  onOpenAuth?: (tab: 'login' | 'signup' | 'demo') => void;
  currentUser?: UserSession | null;
  onSignOut?: () => void;
  onToggleLang?: () => void;
}

export const PublicLandingPageView: React.FC<PublicLandingPageViewProps> = ({
  onSwitchPortal,
  lang,
  onOpenAuth,
  currentUser,
  onSignOut,
  onToggleLang,
}) => {
  // 3 Product Editions: Windows Print Agent, Android Phone OTG, International Edition
  const [activeLandingEdition, setActiveLandingEdition] = useState<'windows' | 'android' | 'international'>('windows');
  const [isAgentModalOpen, setIsAgentModalOpen] = useState(false);

  // Registration Modal State
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [branding, setBranding] = useState({
    brandName: 'PrintHub Pro',
    domainUrl: 'www.printhubpro.in',
    supportPhone: '+91 84048 32414',
  });

  useEffect(() => {
    fetch('/api/v1/saas/superadmin/branding')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setBranding(json.data);
        }
      })
      .catch(() => {});
  }, []);
  const [regForm, setRegForm] = useState({
    shopName: '',
    ownerName: '',
    email: '',
    phone: '',
    password: '',
    upiId: '',
    plan: 'PRO',
    partnerCode: 'NCR-01',
  });
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState(false);

  // Standee Modal State
  const [isStandeeOpen, setIsStandeeOpen] = useState(false);

  // Shop Code Direct Lookup
  const [searchShopCode, setSearchShopCode] = useState('CHAN-12');

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Shop Self Registration
  const handleRegisterShop = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegLoading(true);
    setRegError('');

    try {
      const res = await fetch('/api/v1/public/shops/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(regForm),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Registration failed');
      }

      // Store Auth Session and Redirect to Shop Panel
      localStorage.setItem('token', data.data.token);
      localStorage.setItem('user', JSON.stringify(data.data.user));
      setRegSuccess(true);

      setTimeout(() => {
        setIsRegisterOpen(false);
        onSwitchPortal('cybercafe');
      }, 1500);
    } catch (err: any) {
      setRegError(err.message || 'Something went wrong');
    } finally {
      setRegLoading(false);
    }
  };

  // Pricing Plans List (Fallback + Live Sync from Super Admin MySQL CMS)
  const [pricingPlans, setPricingPlans] = useState([
    {
      name: '24-Hour Free Trial',
      badge: '24h Free Trial',
      price: '₹0',
      period: '24-Hour Free Window',
      features: [
        'Up to 10 test prints',
        '24 hours active window',
        'Windows Print Agent spooler',
        'Basic QR code ordering',
      ],
      planKey: 'TRIAL',
      cta: 'Start Free Demo',
      popular: false,
    },
    {
      name: 'Monthly Starter',
      badge: 'FOR SINGLE SHOP',
      price: '₹1,999',
      period: 'per year (₹249/mo)',
      features: [
        'Up to 500 prints / month',
        '1 Counter PC Agent',
        'WhatsApp & QR ordering',
        'Audio sound box alerts',
      ],
      planKey: 'STARTER',
      cta: 'Choose Starter',
      popular: false,
    },
    {
      name: 'Pro Super Suite',
      badge: '★ Most Popular · Unlimited',
      price: '₹799',
      period: 'per year (₹499/mo)',
      features: [
        '100% UNLIMITED PRINTS',
        'Multi-Printer (B&W + Color) Spooler',
        'Counter Approval (Cash & Paid)',
        'Ultra-fast 0.5s Cloud Print Sync',
        'Hindi & English Voice Soundbox',
        '24/7 Priority WhatsApp Support',
      ],
      planKey: 'PRO',
      cta: 'Choose Pro Suite',
      popular: true,
    },
    {
      name: 'Lifetime License',
      badge: '★ Lifetime VIP',
      price: '₹1,499',
      period: 'Lifetime Validity • No Renewal',
      features: [
        'Unlimited prints forever',
        'Zero monthly or annual renewals',
        'Windows Auto-Print Spooler Agent',
        'Counter POS & Photo Studio',
        'All future updates included',
      ],
      planKey: 'LIFETIME',
      cta: 'Get Lifetime VIP',
      popular: false,
    },
  ]);

  useEffect(() => {
    fetch(`/api/v1/saas/superadmin/pricing-cms?ts=${Date.now()}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data?.plans) {
          const entries = Object.entries(json.data.plans);
          if (entries.length > 0) {
            const dynamicCards = entries.map(([key, p]: [string, any]) => {
              const upperKey = (p?.key || key).toUpperCase();
              const isTrial = upperKey === 'TRIAL';
              const isLifetime = upperKey === 'LIFETIME';
              const yearly = Number(p?.priceYearly ?? p?.priceMonthly ?? 0);
              const monthly = Number(p?.priceMonthly ?? 0);
              const displayPrice = isTrial ? 0 : yearly;
              return {
                name: p?.name || upperKey,
                badge: p?.badge || upperKey,
                price: `₹${displayPrice.toLocaleString('en-IN')}`,
                period: isTrial
                  ? `${p?.trialHours || 24}-Hour Free Window`
                  : isLifetime
                  ? 'Lifetime Validity • One-Time'
                  : `per year (₹${monthly.toLocaleString('en-IN')}/mo)`,
                features: Array.isArray(p?.features) && p.features.length > 0
                  ? p.features
                  : [Number(p?.printsLimit ?? 99999) >= 50000 ? 'Unlimited Prints' : `Up to ${p?.printsLimit} prints`],
                planKey: upperKey,
                cta: isTrial ? 'Start Free Demo' : `Choose ${p?.name || upperKey}`,
                popular: Boolean(p?.isPopular),
              };
            });
            setPricingPlans(dynamicCards);
          }
        }
      })
      .catch(() => {});
  }, []);

  const faqs = [
    {
      q: 'Kya customer ko koi app install karni padegi?',
      a: 'Bilkul nahi! Customer sirf apne phone ke camera ya Google Lens se counter par lage QR code ko scan karega. Ek clean web page khulega jahan se wo file upload kar sakta hai bina koi app install kiye.',
    },
    {
      q: 'Customer ki file shopkeeper ke computer tak kaise aati hai?',
      a: 'Jaise hi customer file upload karta hai, hamare cloud backend aur Windows Auto-Spooler Agent ke zariye file seedhi shopkeeper ke dashboard me aa jati hai aur printer queue me chali jati hai.',
    },
    {
      q: 'Customer ka UPI payment kahan jata hai?',
      a: 'Customer ka 100% payment seedha shopkeeper ke diye gaye UPI ID (Google Pay, PhonePe, Paytm QR) par jata hai. Ham koi transaction commission nahi kaat-te.',
    },
    {
      q: 'Customer ke document ki privacy ka kya hota hai?',
      a: 'Hamara system "Zero File Retention" policy follow karta hai. Print nikalne ke turant baad ya session close hote hi file server se permanently delete kar di jati hai. Kisi customer ka Aadhaar ya personal document save nahi rehta.',
    },
    {
      q: 'Mere paas Canon / Brother / HP / Epson printer hai, kya ye chalega?',
      a: 'Haan! Har printer jo Windows computer se USB ya WiFi/LAN ke zariye connected hai, hamare Windows Spooler Agent ke saath 100% compatible hai.',
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-900 text-white selection:bg-blue-600 selection:text-white">
      {/* 1. Hero Announcement Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-700 text-white py-2 px-3 sm:px-4 text-center text-[11px] sm:text-xs font-bold flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 shadow-inner">
        <Sparkles className="w-4 h-4 animate-spin" />
        <span>
          {lang === 'hi'
            ? '🔥 1,500+ भारतीय साइबर कैफे और जेरॉक्स दुकानों की पहली पसंद - बिना WhatsApp झंझट के प्रिंटिंग!'
            : '🔥 Trusted by 1,500+ Indian Cyber Cafes & Xerox Shops - No WhatsApp File Sharing Mess!'}
        </span>
        <button
          onClick={() => {
            if (onOpenAuth) onOpenAuth('signup');
            else {
              setRegForm((prev) => ({ ...prev, plan: 'TRIAL' }));
              setIsRegisterOpen(true);
            }
          }}
          className="ml-2 bg-white text-blue-900 px-2.5 py-0.5 rounded-full text-[11px] font-black hover:bg-blue-50 transition shadow-xs"
        >
          {lang === 'hi' ? 'मुफ्त डेमो शुरू करें' : 'Free Demo'}
        </button>
      </div>

      {/* 2. Top Navigation Bar */}
      <nav className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 px-3 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2 sm:space-x-3 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center font-black text-xs sm:text-sm text-white shadow-md ring-2 ring-blue-500/30 shrink-0">
            QR
          </div>
          <div className="min-w-0">
            <div className="flex items-center space-x-1.5">
              <span className="font-black text-sm sm:text-lg tracking-tight text-white truncate">{branding.brandName}</span>
              <span className="hidden sm:inline-block text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 shrink-0">
                PRO CMS
              </span>
            </div>
            <span className="text-[11px] text-slate-400 hidden sm:block">
              {lang === 'hi'
                ? 'क्लाउड ऑटोमैटिक QR प्रिंटिंग सिस्टम'
                : 'India’s #1 Smart Automatic QR Print Shop Platform'}
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <div className="hidden lg:flex items-center space-x-6 text-xs font-bold text-slate-300">
          <button
            onClick={() => onSwitchPortal('customer')}
            className="hover:text-blue-400 transition flex items-center space-x-1"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-400" />
            <span>{lang === 'hi' ? 'कस्टमर QR पोर्टल' : 'Customer QR Portal'}</span>
          </button>
          <a href="#pricing" className="hover:text-blue-400 transition flex items-center space-x-1">
            <CreditCard className="w-3.5 h-3.5 text-emerald-400" />
            <span>{lang === 'hi' ? 'प्लान्स और रेट' : 'Pricing Plans'}</span>
          </a>
          <button
            onClick={() => setIsStandeeOpen(true)}
            className="hover:text-blue-400 transition flex items-center space-x-1"
          >
            <Printer className="w-3.5 h-3.5 text-purple-400" />
            <span>{lang === 'hi' ? 'काउंटर स्टैंडी' : 'Counter Standee'}</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-1.5 sm:gap-2.5 ml-auto">
          {currentUser ? (
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              <button
                onClick={() => onSwitchPortal('cybercafe')}
                className="px-3 sm:px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] sm:text-xs font-black shadow-md transition flex items-center space-x-1"
              >
                <Store className="w-3.5 h-3.5 text-blue-200" />
                <span>{lang === 'hi' ? 'डैशबोर्ड →' : 'Dashboard →'}</span>
              </button>

              {onSignOut && (
                <button
                  onClick={onSignOut}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-300 hover:text-rose-300 text-xs font-bold transition border border-slate-700 flex items-center space-x-1"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">{lang === 'hi' ? 'साइन आउट' : 'Sign Out'}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center space-x-1.5 sm:space-x-2">
              <button
                onClick={() => {
                  if (onOpenAuth) onOpenAuth('login');
                  else onSwitchPortal('cybercafe');
                }}
                className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-[11px] sm:text-xs font-bold transition flex items-center space-x-1 whitespace-nowrap"
              >
                <Store className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>{lang === 'hi' ? 'लॉगिन' : 'Login'}</span>
              </button>

              <button
                onClick={() => {
                  if (onOpenAuth) onOpenAuth('signup');
                  else {
                    setRegForm((prev) => ({ ...prev, plan: 'PRO' }));
                    setIsRegisterOpen(true);
                  }
                }}
                className="px-2.5 sm:px-4 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] sm:text-xs font-black shadow-md transition flex items-center space-x-1 ring-2 ring-blue-500/20 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{lang === 'hi' ? 'रजिस्टर' : 'Register'}</span>
              </button>
            </div>
          )}

          {onToggleLang && (
            <button
              onClick={onToggleLang}
              className="px-2 sm:px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] sm:text-xs font-bold transition border border-slate-700 flex items-center space-x-1 whitespace-nowrap"
              title="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <span className="sm:hidden">{lang === 'en' ? 'EN' : 'हिं'}</span>
              <span className="hidden sm:inline">{lang === 'en' ? '🇬🇧 English' : '🇮🇳 हिन्दी'}</span>
            </button>
          )}
        </div>
      </nav>

      {/* 4 Product Editions Tab Bar (Exact from Screenshots 1, 2, 3, 4) */}
      <div className="bg-slate-950/95 border-b border-slate-800 px-3 sm:px-4 py-2.5 sticky top-[57px] sm:top-[61px] z-30 shadow-md backdrop-blur-md">
        <div className="max-w-5xl mx-auto flex items-center justify-start sm:justify-center overflow-x-auto scrollbar-none py-0.5">
          <div className="inline-flex items-center p-1 rounded-2xl bg-slate-900 border border-slate-800 gap-1 text-xs shrink-0">
            <button
              onClick={() => setActiveLandingEdition('windows')}
              className={`px-3.5 sm:px-4 py-2 rounded-xl font-extrabold flex items-center space-x-1.5 transition ${
                activeLandingEdition === 'windows'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>🖥️ Windows PC (India)</span>
            </button>

            <button
              onClick={() => setActiveLandingEdition('android')}
              className={`px-3.5 sm:px-4 py-2 rounded-xl font-extrabold flex items-center space-x-1.5 transition ${
                activeLandingEdition === 'android'
                  ? 'bg-gradient-to-r from-pink-600 to-rose-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>📱 Android Phone</span>
            </button>

            <button
              onClick={() => setActiveLandingEdition('international')}
              className={`px-3.5 sm:px-4 py-2 rounded-xl font-extrabold flex items-center space-x-1.5 transition ${
                activeLandingEdition === 'international'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>🌐 International ($4.99)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Render Edition 2: Android Phone (Screenshot 2) */}
      {activeLandingEdition === 'android' && (
        <AndroidLandingEdition lang={lang} onOpenAuth={onOpenAuth} />
      )}

      {/* Render Edition 3: International Edition (Screenshot 1) */}
      {activeLandingEdition === 'international' && (
        <InternationalLandingEdition lang={lang} onOpenAuth={onOpenAuth} />
      )}

      {/* Render Edition 1: Windows PC (India - Screenshot 4) */}
      {activeLandingEdition === 'windows' && (
        <>
          {/* 3. Hero Section */}
          <section className="relative overflow-hidden pt-12 pb-16 px-4 sm:px-8 max-w-7xl mx-auto text-center">
        {/* Ambient Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-72 sm:w-96 max-w-full h-72 sm:h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-48 sm:w-64 max-w-full h-48 sm:h-64 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-950 border border-blue-800 text-blue-300 text-xs font-black mb-6 shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>{lang === 'hi' ? '🇮🇳 भारत का सबसे एडवांस प्रिंटिंग और साइबर कैफे CMS' : 'India’s #1 Smart Printing CMS'}</span>
        </div>

        <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white max-w-4xl mx-auto leading-tight">
          {lang === 'hi' ? (
            <>
              ग्राहक <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-teal-300 to-indigo-400">QR स्कैन करेगा</span>, फाइल अपलोड होगी, <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400">प्रिंट सीधा मशीन से निकलेगा!</span>
            </>
          ) : (
            <>
              Customer <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-teal-300 to-indigo-400">Scans QR</span>, Uploads File, <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-orange-400">Print Pops Out Instantly!</span>
            </>
          )}
        </h1>

        <p className="mt-5 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
          {lang === 'hi'
            ? 'व्हाट्सएप पर फाइल मंगाना, नंबर सेव करना, वायरस का डर और काउंटर की भीड़ हमेशा के लिए खत्म। ऑटोमैटिक बैकग्राउंड प्रिंटिंग, डायरेक्ट UPI पेमेंट और स्मार्ट QR स्टैंडी सपोर्ट।'
            : 'Say goodbye to WhatsApp file transfers, virus risks, and counter rush. High-speed background print spooling, direct UPI collection, and dynamic counter QR standees.'}
        </p>

        {/* Quick Action CTAs */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => onSwitchPortal('customer')}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 font-black text-sm text-white shadow-xl shadow-blue-600/30 transition flex items-center space-x-2 cursor-pointer"
          >
            <QrCode className="w-4 h-4 text-amber-300" />
            <span>{lang === 'hi' ? 'कस्टमर QR पोर्टल खोलें' : 'Open Customer QR Portal'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              setRegForm((prev) => ({ ...prev, plan: 'TRIAL' }));
              setIsRegisterOpen(true);
            }}
            className="px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 font-black text-sm text-white transition flex items-center space-x-2"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>{lang === 'hi' ? 'दुकान रजिस्टर करें (24 घंटे फ्री ट्रायल)' : 'Register Shop (24h Free Trial)'}</span>
          </button>

          <button
            onClick={() => setIsStandeeOpen(true)}
            className="px-5 py-3 rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 font-bold text-xs text-slate-300 transition flex items-center space-x-2"
          >
            <Printer className="w-4 h-4 text-purple-400" />
            <span>{lang === 'hi' ? 'काउंटर QR स्टैंडी देखें' : 'View Counter Standee'}</span>
          </button>
        </div>

        {/* Feature Highlights Pills */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-xs font-bold text-slate-400">
          <span className="flex items-center space-x-1.5 bg-slate-800/60 px-3 py-1 rounded-xl border border-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Zero WhatsApp Sharing</span>
          </span>
          <span className="flex items-center space-x-1.5 bg-slate-800/60 px-3 py-1 rounded-xl border border-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Blank Page Auto Detection</span>
          </span>
          <span className="flex items-center space-x-1.5 bg-slate-800/60 px-3 py-1 rounded-xl border border-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Direct UPI to Your Bank</span>
          </span>
          <span className="flex items-center space-x-1.5 bg-slate-800/60 px-3 py-1 rounded-xl border border-slate-700">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Zero File Retention Guarantee</span>
          </span>
        </div>
      </section>

      {/* 5. Counter Standee Showcase Section */}
      <section className="py-16 px-4 sm:px-8 bg-slate-950 border-y border-slate-800">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-purple-950 border border-purple-800 text-purple-300 text-xs font-black">
              <Printer className="w-3.5 h-3.5 text-purple-400" />
              <span>COUNTER ACRYLIC STANDEE GENERATOR</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-white leading-tight">
              {lang === 'hi'
                ? 'दुकान के काउंटर पर लगाएं स्मार्ट A4 QR स्टैंडी'
                : 'Display High-Resolution Smart QR Standee at Your Counter'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {lang === 'hi'
                ? 'अपने ग्राहकों को पेशेवर अनुभव दें। 1-क्लिक में अपनी दुकान के नाम, यूनिक QR कोड और UPI ID के साथ हाई-डेफिनिशन A4 प्रिंट निकालें और काउंटर पर ऐक्रेलिक स्टैंड में लगाएं।'
                : 'Give your shop an ultra-professional look. Print high-res A4 counter standee with your shop name, dynamic QR code, and 3-step customer guide in Hindi & English.'}
            </p>

            <ul className="space-y-2 text-xs font-bold text-slate-300">
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>3-Step Simple Hindi & English Guide for Students & Walk-in Customers</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{lang === 'hi' ? 'आपकी दुकान के नाम (उदा. CHAN-12) और UPI ID के साथ तैयार' : 'Auto-generates with your shop name (e.g. CHAN-12) and UPI ID'}</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Print ready on any standard A4 glossy sheet or photo paper</span>
              </li>
            </ul>

            <div className="pt-2">
              <button
                onClick={() => setIsStandeeOpen(true)}
                className="px-6 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 font-black text-xs text-white shadow-lg transition flex items-center space-x-2"
              >
                <Printer className="w-4 h-4" />
                <span>{lang === 'hi' ? 'काउंटर स्टैंडी प्रिव्यू और प्रिंट करें' : 'Preview & Print Counter Standee'}</span>
              </button>
            </div>
          </div>

          {/* Standee Visual Mockup */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-72 sm:w-80 bg-white text-slate-900 rounded-2xl p-5 shadow-2xl border-4 border-slate-700 relative transform rotate-1 hover:rotate-0 transition-transform duration-300">
              <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white p-3 rounded-xl text-center shadow-sm">
                <h4 className="font-black text-sm tracking-tight">{currentUser?.shopName?.toUpperCase() || 'CHANDAN CYBER CAFE'}</h4>
                <p className="text-[10px] text-blue-200">SCAN QR TO UPLOAD & PRINT</p>
              </div>

              <div className="my-4 flex flex-col items-center justify-center p-3 bg-slate-50 border-2 border-dashed border-blue-300 rounded-xl">
                <QrCode className="w-36 h-36 text-slate-900" />
                <span className="text-[10px] font-mono font-bold text-slate-500 mt-1">SHOP CODE: {currentUser?.shopCode || 'CHAN-12'}</span>
              </div>

              <div className="space-y-1.5 text-[10px] font-bold text-slate-700 border-t pt-2">
                <div className="flex items-center space-x-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px]">1</span>
                  <span>कैमरे से QR कोड स्कैन करें</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px]">2</span>
                  <span>फाइल अपलोड करें और पेज चुनें</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px]">3</span>
                  <span>टोकन नंबर काउंटर पर बताएं</span>
                </div>
              </div>

              <div className="mt-3 pt-2 border-t text-center text-[9px] text-slate-500 font-mono">
                Direct UPI: {currentUser?.upiId || 'chan-12@upi'} • Zero File Saved
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Pricing Section */}
      <section id="pricing" className="py-16 px-4 sm:px-8 max-w-7xl mx-auto scroll-mt-20">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-300 text-xs font-black mb-3">
            <IndianRupee className="w-3.5 h-3.5 text-emerald-400" />
            <span>TRANSPARENT PLANS & PRICING</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white">
            {lang === 'hi' ? 'कम से कम खर्च, सबसे ज्यादा कमाई' : 'Affordable Pricing for Every Print Shop'}
          </h2>
          <p className="mt-2 text-xs sm:text-sm text-slate-400">
            {lang === 'hi'
              ? 'बिना किसी हिडन चार्ज के। हर प्लान में अनलिमिटेड कस्टमर अपलोड शामिल हैं।'
              : 'Zero hidden fees. Unlimited customer uploads included in every single plan.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pricingPlans.map((plan, idx) => (
            <div
              key={idx}
              className={`rounded-3xl p-6 flex flex-col justify-between transition-all duration-200 relative ${
                plan.popular
                  ? 'bg-gradient-to-b from-blue-950 to-slate-900 border-2 border-blue-500 shadow-2xl shadow-blue-950'
                  : 'bg-slate-950 border border-slate-800 hover:border-slate-700'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-black text-[10px] tracking-wide shadow-md">
                  MOST POPULAR
                </div>
              )}

              <div>
                <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block">
                  {plan.badge}
                </span>
                <h3 className="text-lg font-black text-white mt-1">{plan.name}</h3>
                <div className="mt-4 flex items-baseline space-x-1">
                  <span className="text-3xl sm:text-4xl font-black text-white">{plan.price}</span>
                  <span className="text-xs text-slate-400 font-medium">/{plan.period}</span>
                </div>

                <ul className="mt-6 space-y-2.5 text-xs text-slate-300 font-medium">
                  {plan.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-start space-x-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-4 border-t border-slate-800">
                <button
                  onClick={() => {
                    setRegForm((prev) => ({ ...prev, plan: plan.planKey }));
                    setIsRegisterOpen(true);
                  }}
                  className={`w-full py-2.5 rounded-xl text-xs font-black transition flex items-center justify-center space-x-1.5 shadow-md ${
                    plan.popular
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                  }`}
                >
                  <span>{plan.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Customer Shop Lookup Bar */}
      <section className="py-10 px-4 sm:px-8 bg-slate-950 border-t border-slate-800">
        <div className="max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="space-y-1 text-center sm:text-left">
            <span className="text-xs font-black uppercase text-teal-400 block tracking-wider">
              CUSTOMER SHOP CODE SEARCH
            </span>
            <h3 className="text-lg sm:text-xl font-black text-white">
              {lang === 'hi' ? 'दुकान कोड डालकर सीधे प्रिंट खोलें' : 'Enter Shop Code to Open Customer QR Portal'}
            </h3>
            <p className="text-xs text-slate-400">
              {lang === 'hi'
                ? 'अगर आप ग्राहक हैं और दुकान का कोड जानते हैं (जैसे CHAN-12), तो सीधे अपलोड पेज पर जाएं।'
                : 'Know your nearby xerox shop code? Type it below to jump directly to their print desk.'}
            </p>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <input
              type="text"
              value={searchShopCode}
              onChange={(e) => setSearchShopCode(e.target.value.toUpperCase())}
              placeholder="e.g. CHAN-12"
              className="px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono font-bold text-sm focus:outline-none focus:border-teal-500 uppercase tracking-widest w-36 text-center"
            />
            <button
              onClick={() => {
                const code = searchShopCode.trim() || 'CHAN-12';
                window.location.href = `/?portal=customer&shop=${encodeURIComponent(code)}`;
              }}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 font-black text-xs text-white transition flex items-center space-x-1.5 shadow-md shrink-0"
            >
              <QrCode className="w-4 h-4" />
              <span>{lang === 'hi' ? 'पोर्टल खोलें' : 'Open Portal'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 9. FAQ Section */}
      <section className="py-16 px-4 sm:px-8 max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            {lang === 'hi' ? 'अक्सर पूछे जाने वाले सवाल (FAQs)' : 'Frequently Asked Questions'}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {lang === 'hi' ? 'साइबर कैफे और प्रिंटिंग के बारे में आपके सभी सवालों के जवाब' : 'Clear answers to all your setup and workflow questions'}
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden transition"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between text-sm font-bold text-white hover:text-blue-400 transition"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-blue-400' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-slate-300 leading-relaxed border-t border-slate-900 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
        </>
      )}

      {/* 10. Footer with Direct Portal Links */}
      <footer className="bg-slate-950 border-t border-slate-800 py-12 px-4 sm:px-8 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center font-black text-xs text-white">
                PHP
              </div>
              <span className="font-black text-sm text-white">Print Hub Pro</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              India’s #1 Smart Automatic QR Print Shop Platform & Windows Spooler Engine.
            </p>
            <span className="text-[10px] text-slate-500 font-mono block">Version 2.0 • Phase 7 Production</span>
          </div>

          <div>
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Portals & Views</h4>
            <ul className="space-y-2 text-[11px]">
              <li>
                <button onClick={() => onSwitchPortal('customer')} className="hover:text-blue-400 transition">
                  📱 Customer QR Portal (Mobile-First)
                </button>
              </li>
              <li>
                <button onClick={() => onSwitchPortal('cybercafe')} className="hover:text-blue-400 transition">
                  🏪 Shop Panel (Command Center)
                </button>
              </li>
              <li>
                <button onClick={() => onSwitchPortal('reseller')} className="hover:text-amber-400 transition">
                  🤝 Reseller Partner Network (20% Comm.)
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">20-in-1 Tools</h4>
            <ul className="space-y-2 text-[11px]">
              <li>Passport Size Photo 4x6 Packer</li>
              <li>Smart CR-80 PVC Card Maker</li>
              <li>Sarkari Exam Photo & Sign Resizer</li>
              <li>PDF Merger, Splitter & Rotator</li>
              <li>Bill Book with Instant UPI QR</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-white text-xs uppercase tracking-wider mb-3">Support & Help</h4>
            <p className="text-[11px] text-slate-400 mb-2">
              Have questions or need assistance setting up your shop spooler?
            </p>
            <span className="text-white font-mono font-bold block mb-2">WhatsApp: +91 98765 43210</span>
            <button
              onClick={() => {
                setRegForm((prev) => ({ ...prev, plan: 'TRIAL' }));
                setIsRegisterOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-[11px] transition"
            >
              Register Free Demo
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px]">
          <span>© 2026 {branding.brandName} • {branding.domainUrl}. All rights reserved. Zero File Retention Guarantee.</span>
          <div className="flex space-x-4">
            <span className="hover:text-slate-300 cursor-pointer">Privacy Policy</span>
            <span className="hover:text-slate-300 cursor-pointer">Terms of Service</span>
            <span className="hover:text-slate-300 cursor-pointer">Refund Policy</span>
          </div>
        </div>
      </footer>

      {/* 11. Shop Self Registration Modal */}
      {isRegisterOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative text-left">
            <button
              onClick={() => setIsRegisterOpen(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-blue-950 border border-blue-800 text-blue-300 text-[10px] font-black uppercase mb-2">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>60 SECONDS SELF REGISTRATION</span>
              </div>
              <h3 className="text-xl font-black text-white">
                {lang === 'hi' ? 'अपनी प्रिंट दुकान रजिस्टर करें' : 'Register Your Print Shop'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {lang === 'hi'
                  ? 'तुरंत शुरू करें अपनी दुकान का QR कोड और ऑटो-प्रिंटर एक्टिवेट करें।'
                  : 'Start instantly with your dedicated shop QR code and auto-printing agent.'}
              </p>
            </div>

            {regSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-14 h-14 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-lg font-black text-white">
                  {lang === 'hi' ? 'दुकान सफलतापूर्वक रजिस्टर हो गई!' : 'Shop Registered Successfully!'}
                </h4>
                <p className="text-xs text-slate-400">
                  {lang === 'hi' ? 'दुकानदार डैशबोर्ड में रीडायरेक्ट किया जा रहा है...' : 'Redirecting to Shop Panel...'}
                </p>
              </div>
            ) : (
              <form onSubmit={handleRegisterShop} className="space-y-4">
                {regError && (
                  <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{regError}</span>
                  </div>
                )}

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {lang === 'hi' ? 'दुकान का नाम (Shop Name) *' : 'Shop / Business Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={regForm.shopName}
                    onChange={(e) => setRegForm({ ...regForm, shopName: e.target.value })}
                    placeholder="e.g. Radhe Cyber Cafe & Xerox"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      {lang === 'hi' ? 'मालिक का नाम *' : 'Owner Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={regForm.ownerName}
                      onChange={(e) => setRegForm({ ...regForm, ownerName: e.target.value })}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      {lang === 'hi' ? 'मोबाइल नंबर *' : 'Mobile / WhatsApp *'}
                    </label>
                    <input
                      type="tel"
                      required
                      value={regForm.phone}
                      onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                      placeholder="9876543210"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      {lang === 'hi' ? 'ईमेल आईडी *' : 'Email Address *'}
                    </label>
                    <input
                      type="email"
                      required
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="rahul@cybercafe.com"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      {lang === 'hi' ? 'पासवर्ड बनाएं *' : 'Create Password *'}
                    </label>
                    <input
                      type="password"
                      required
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      {lang === 'hi' ? 'UPI ID (सीधा पेमेंट लेने के लिए)' : 'UPI ID (For Customer Payments)'}
                    </label>
                    <input
                      type="text"
                      value={regForm.upiId}
                      onChange={(e) => setRegForm({ ...regForm, upiId: e.target.value })}
                      placeholder="e.g. rahul@upi"
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 block mb-1">
                      {lang === 'hi' ? 'चयनित प्लान' : 'Selected Plan'}
                    </label>
                    <select
                      value={regForm.plan}
                      onChange={(e) => setRegForm({ ...regForm, plan: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                    >
                      {pricingPlans.map((p) => (
                        <option key={p.planKey} value={p.planKey}>
                          {p.name} ({p.price})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 block mb-1">
                    {lang === 'hi' ? 'रेफरल / पार्टनर कोड (ऐच्छिक)' : 'Partner / Referral Code (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={regForm.partnerCode}
                    onChange={(e) => setRegForm({ ...regForm, partnerCode: e.target.value.toUpperCase() })}
                    placeholder="e.g. NCR-01"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500 uppercase font-mono"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={regLoading}
                    className="w-full py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs shadow-xl transition flex items-center justify-center space-x-2"
                  >
                    {regLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Registering Shop & Generating QR...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span>{lang === 'hi' ? 'दुकान रजिस्टर करें और शुरू करें' : 'Launch Shop Panel'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 12. Counter Standee Modal */}
      <CounterStandeeModal
        isOpen={isStandeeOpen}
        onClose={() => setIsStandeeOpen(false)}
        shopName={currentUser?.shopName || 'Chandan Cyber Cafe'}
        shopCode={currentUser?.shopCode || 'CHAN-12'}
        upiId={currentUser?.upiId || 'chan-12@upi'}
        lang={lang}
      />

      {/* Floating 1-Click Role Switcher for Fast Evaluation */}
      {onOpenAuth && (
        <button
          onClick={() => onOpenAuth('demo')}
          className="fixed bottom-5 right-5 z-40 bg-slate-900/95 hover:bg-slate-800 text-amber-300 hover:text-white border border-slate-700 hover:border-amber-400 px-4 py-2.5 rounded-full text-xs font-black shadow-2xl flex items-center space-x-2 backdrop-blur-md transition hover:scale-105"
          title="Instant 1-Click Demo Logins"
        >
          <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
          <span>⚡ {lang === 'hi' ? '1-क्लिक टेस्ट अकाउंट्स' : '1-Click Demo Login'}</span>
        </button>
      )}

      {/* Windows Print Agent Simulation Modal */}
      <PrintAgentModal
        isOpen={isAgentModalOpen}
        onClose={() => setIsAgentModalOpen(false)}
        shopName={currentUser?.shopName || 'Chandan Cyber Cafe'}
        shopCode={currentUser?.shopCode || 'CHAN-12'}
        lang={lang}
      />
    </div>
  );
};
