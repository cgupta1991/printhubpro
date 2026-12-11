import React, { useState, useEffect } from 'react';
import { Sidebar, ViewType } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { LoginModal, UserSession, PortalMode } from './components/LoginModal';
import { CustomerQrPortal } from './views/CustomerQrPortal';
import { ShopOwnerDashboard } from './views/ShopOwnerDashboard';
import { PhotoStudioView } from './views/PhotoStudioView';
import { DocumentStudioView } from './views/DocumentStudioView';
import { CounterPosView } from './views/CounterPosView';
import { SuperAdminView } from './views/SuperAdminView';
import { PvcCardStudioView } from './views/PvcCardStudioView';
import { SarkariHubView } from './views/SarkariHubView';
import { CustomerCrmView } from './views/CustomerCrmView';
import { HardwareDiagnosticsView } from './views/HardwareDiagnosticsView';
import { CommercialDesignView } from './views/CommercialDesignView';
import { ResellerPartnerView } from './views/ResellerPartnerView';
import { PublicLandingPageView } from './views/PublicLandingPageView';
import { ShopPanelOverview } from './views/ShopPanelOverview';
import {
  PaymentSetupView,
  SetPriceView,
  SettingsView,
  AdvanceFeatureView,
  CustomerLanguageView,
  QrAndDownloadsView,
  ReferAndEarnView,
  GiveReviewView,
} from './components/ShopPanelSubViews';
import { PrintAgentModal } from './components/PrintAgentModal';
import { UpgradePlanModal } from './components/UpgradePlanModal';
import { FeatureLockGate } from './components/FeatureLockGate';
import { StandalonePrintAgentView } from './views/StandalonePrintAgentView';
import { PlanCapabilities, resolvePlanCapabilities } from './utils/planCapabilities';
import {
  QrCode,
  Store,
  ShieldAlert,
  Handshake,
  KeyRound,
  Globe,
  Sparkles,
  ArrowRight,
  LogOut,
  UserPlus,
  Lock,
} from 'lucide-react';

export const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<UserSession | null>(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Default Language is strictly English ('en') and persisted in localStorage
  const [lang, setLang] = useState<'en' | 'hi'>(() => {
    return (localStorage.getItem('app_lang') as 'en' | 'hi') || 'en';
  });

  const toggleLang = () => {
    const nextLang = lang === 'en' ? 'hi' : 'en';
    setLang(nextLang);
    localStorage.setItem('app_lang', nextLang);
  };

  const [activeShopCode, setActiveShopCode] = useState<string>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const shopFromUrl = urlParams.get('shop') || urlParams.get('code');
    if (shopFromUrl) return shopFromUrl.toUpperCase();
    const saved = localStorage.getItem('user');
    try {
      const u = saved ? JSON.parse(saved) : null;
      if (u?.shopCode) return u.shopCode;
    } catch {}
    return 'CHAN-12';
  });

  const [activeShopName, setActiveShopName] = useState<string>(() => {
    const saved = localStorage.getItem('user');
    try {
      const u = saved ? JSON.parse(saved) : null;
      if (u?.shopName) return u.shopName;
    } catch {}
    return 'Chandan Cyber Cafe';
  });

  // If not logged in or opening bare root '/', never trap inside Customer QR portal unless URL specifies ?shop= or ?portal=customer
  const [portalMode, setPortalMode] = useState<PortalMode>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('mode') === 'agent' || urlParams.get('portal') === 'agent') {
      return 'agent';
    }
    const requestedPortal = urlParams.get('portal');
    if (requestedPortal === 'landing') {
      return 'landing';
    }
    if (requestedPortal === 'shop' || requestedPortal === 'cybercafe') {
      return 'cybercafe';
    }
    // CRITICAL: If a customer scans the Counter QR standee, open Customer QR Portal immediately!
    const shopFromUrl = urlParams.get('shop') || urlParams.get('code');
    if (requestedPortal === 'customer' || shopFromUrl) {
      return 'customer';
    }
    const savedUser = localStorage.getItem('user');
    let parsedUser: any = null;
    try {
      parsedUser = savedUser ? JSON.parse(savedUser) : null;
    } catch {
      parsedUser = null;
    }
    const savedPortal = localStorage.getItem('portalMode') as PortalMode;
    if (!savedUser && (savedPortal === 'cybercafe' || savedPortal === 'superadmin' || savedPortal === 'reseller' || savedPortal === 'customer')) {
      return 'landing';
    }
    if (savedPortal === 'customer') {
      return parsedUser ? (parsedUser.role === 'SUPER_ADMIN' ? 'superadmin' : 'cybercafe') : 'landing';
    }
    // Strict Guard: Trial / Normal users CANNOT access Super Admin
    if (savedPortal === 'superadmin' && parsedUser?.role !== 'SUPER_ADMIN') {
      return parsedUser ? 'cybercafe' : 'landing';
    }
    // Strict Super Admin Rule: Super Admin ALWAYS starts in superadmin portal, NEVER shop panel
    if (parsedUser?.role === 'SUPER_ADMIN') {
      const isImpersonating = sessionStorage.getItem('impersonating_superadmin');
      if (!isImpersonating) {
        return 'superadmin';
      }
    }
    return savedPortal || 'landing';
  });

  const [currentView, setCurrentView] = useState<ViewType>('overview');
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginModalTab, setLoginModalTab] = useState<'login' | 'signup'>('login');
  const [isAgentModalOpen, setIsAgentModalOpen] = useState(false);
  const [isPlanUpgradeModalOpen, setIsPlanUpgradeModalOpen] = useState(false);
  const [shopPlanState, setShopPlanState] = useState<{
    plan: string;
    planName?: string;
    trialHoursLeft: string;
    trialPrintsLeft: number;
    totalPrintsLimit: number;
    capabilities: PlanCapabilities;
  }>({
    plan: 'TRIAL',
    trialHoursLeft: '24h 00m',
    trialPrintsLeft: 10,
    totalPrintsLimit: 10,
    capabilities: resolvePlanCapabilities('TRIAL'),
  });

  // Super Admin Impersonation (Ghost Login) State
  const [impersonatingAdmin, setImpersonatingAdmin] = useState<any>(() => {
    try {
      const saved = sessionStorage.getItem('impersonating_superadmin');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const handleImpersonateShop = (shop: any) => {
    sessionStorage.setItem('impersonating_superadmin', JSON.stringify(currentUser));
    setImpersonatingAdmin(currentUser);
    const shopUser: UserSession = {
      id: shop.id || 'owner-impersonated',
      fullName: shop.name || 'Shop Owner',
      email: `${shop.code.toLowerCase()}@shop.local`,
      role: 'SHOP_OWNER',
      shopCode: shop.code,
      shopName: shop.name,
      upiId: `${shop.code.toLowerCase()}@upi`,
    };
    localStorage.setItem('user', JSON.stringify(shopUser));
    setCurrentUser(shopUser);
    setActiveShopCode(shop.code);
    setActiveShopName(shop.name);
    switchToPortal('cybercafe');
  };

  const handleExitImpersonation = () => {
    const adminUser = impersonatingAdmin || JSON.parse(sessionStorage.getItem('impersonating_superadmin') || '{}');
    sessionStorage.removeItem('impersonating_superadmin');
    setImpersonatingAdmin(null);
    if (adminUser?.role === 'SUPER_ADMIN') {
      localStorage.setItem('user', JSON.stringify(adminUser));
      setCurrentUser(adminUser);
      switchToPortal('superadmin');
    } else {
      switchToPortal('superadmin');
    }
  };

  // Explicit Sign Out Handler
  const handleSignOut = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
    setPortalMode('landing');
    localStorage.setItem('portalMode', 'landing');
    window.dispatchEvent(new Event('auth-change'));
  };

  // Switch Portal with strict Authentication Guard
  const switchToPortal = async (targetPortal: PortalMode) => {
    // 1. Public Portals: Landing (CMS), Customer QR Portal, Agent Desktop
    if (targetPortal === 'landing' || targetPortal === 'customer' || targetPortal === 'agent') {
      setPortalMode(targetPortal);
      localStorage.setItem('portalMode', targetPortal);
      if (targetPortal === 'customer') setCurrentView('customer');
      return;
    }

    // 2. Protected Portals: Read effective user from state OR localStorage (to avoid stale state closure during login)
    let effectiveUser: UserSession | null = currentUser;
    if (!effectiveUser) {
      try {
        const saved = localStorage.getItem('user');
        if (saved) effectiveUser = JSON.parse(saved);
      } catch {}
    }

    if (!effectiveUser) {
      setLoginModalTab('login');
      setIsLoginModalOpen(true);
      return;
    }

    // CRITICAL: Super Admin should NEVER be trapped in shop panel unless impersonating a shop!
    if (effectiveUser.role === 'SUPER_ADMIN') {
      const isImpersonating = sessionStorage.getItem('impersonating_superadmin');
      if (!isImpersonating && targetPortal === 'cybercafe') {
        targetPortal = 'superadmin';
      }
    }

    // Strict Security Guard: Super Admin is strictly for SUPER_ADMIN role!
    if (targetPortal === 'superadmin') {
      if (effectiveUser.role !== 'SUPER_ADMIN') {
        alert(
          lang === 'hi'
            ? 'एक्सेस अस्वीकृत: सुपर एडमिन कंसोल केवल प्लेटफॉर्म एडमिनिस्ट्रेटर के लिए है। ट्रायल या दुकान यूजर इसे एक्सेस नहीं कर सकते।'
            : 'Access Denied: Super Admin console is strictly restricted to platform administrators. Trial and shop accounts cannot access this portal.'
        );
        return;
      }
    }

    // Reseller Partner portal check
    if (targetPortal === 'reseller' && effectiveUser.role !== 'RESELLER_PARTNER' && effectiveUser.role !== 'SUPER_ADMIN') {
      alert(
        lang === 'hi'
          ? 'एक्सेस अस्वीकृत: केवल रीसेलर पार्टनर ही इस पोर्टल को एक्सेस कर सकते हैं।'
          : 'Access Denied: Reseller portal is restricted to registered partner accounts.'
      );
      return;
    }

    // User is logged in: proceed to protected dashboard
    setPortalMode(targetPortal);
    localStorage.setItem('portalMode', targetPortal);
    if (targetPortal === 'cybercafe') {
      setCurrentView('overview');
    } else if (targetPortal === 'superadmin') {
      setCurrentView('super-admin');
    } else if (targetPortal === 'reseller') {
      setCurrentView('reseller');
    }
  };

  // Sync auth state & shop pairing
  useEffect(() => {
    const handleAuthChange = () => {
      try {
        const saved = localStorage.getItem('user');
        const parsed = saved ? JSON.parse(saved) : null;
        setCurrentUser(parsed);
        if (parsed?.shopCode) setActiveShopCode(parsed.shopCode);
        if (parsed?.shopName) setActiveShopName(parsed.shopName);

        // If SUPER_ADMIN, automatically navigate directly to superadmin portal mode (NO SHOP PANEL!)
        if (parsed?.role === 'SUPER_ADMIN') {
          const isImpersonating = sessionStorage.getItem('impersonating_superadmin');
          if (!isImpersonating) {
            setPortalMode('superadmin');
            localStorage.setItem('portalMode', 'superadmin');
            setCurrentView('super-admin');
          }
        }
      } catch {
        setCurrentUser(null);
      }
    };
    window.addEventListener('auth-change', handleAuthChange);
    return () => window.removeEventListener('auth-change', handleAuthChange);
  }, []);

  useEffect(() => {
    if (currentUser?.shopCode) setActiveShopCode(currentUser.shopCode);
    if (currentUser?.shopName) setActiveShopName(currentUser.shopName);
  }, [currentUser]);

  const refreshShopPlanState = React.useCallback(async () => {
    const code = currentUser?.shopCode || activeShopCode;
    if (!code) return;
    try {
      const res = await fetch(`/api/v1/public/agent/shop/${encodeURIComponent(code)}/status?ts=${Date.now()}`, {
        cache: 'no-store',
      });
      const json = await res.json();
      if (json.success && json.data) {
        setShopPlanState({
          plan: json.data.plan || 'TRIAL',
          planName: json.data.planName,
          trialHoursLeft: json.data.trialHoursLeft || 'Unlimited',
          trialPrintsLeft: json.data.trialPrintsLeft ?? 99999,
          totalPrintsLimit: json.data.totalPrintsLimit ?? 99999,
          capabilities: resolvePlanCapabilities(json.data.plan, json.data.capabilities),
        });
      }
    } catch {}
  }, [currentUser?.shopCode, activeShopCode]);

  useEffect(() => {
    refreshShopPlanState();
    const handler = () => refreshShopPlanState();
    window.addEventListener('plan-change', handler);
    return () => window.removeEventListener('plan-change', handler);
  }, [refreshShopPlanState]);

  // 0. Standalone Windows Desktop Software Agent (Pure Desktop Window UI)
  if (portalMode === 'agent') {
    return <StandalonePrintAgentView lang={lang} />;
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full overflow-hidden bg-slate-50 font-sans">
      {/* Impersonation Ghost Banner (When Super Admin logs into a shop) */}
      {impersonatingAdmin && portalMode === 'cybercafe' && (
        <div className="bg-amber-400 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-between shrink-0 z-50 shadow-md border-b border-amber-500">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-950 animate-ping" />
            <span>
              🛡️ <strong>Super Admin Ghost Mode:</strong> You are currently viewing & managing as <u>{activeShopName}</u> ({activeShopCode})
            </span>
          </div>
          <button
            onClick={handleExitImpersonation}
            className="px-3 py-1 bg-slate-950 text-white rounded-lg text-xs font-black hover:bg-slate-800 transition shadow-sm"
          >
            ✕ Exit & Return to Super Admin
          </button>
        </div>
      )}

      {/* 1. Global Role & Portal Switcher Top Bar (Shown ONLY inside Dashboards/Portals, NEVER on public Frontend Website or Customer QR portal!) */}
      {portalMode !== 'landing' && portalMode !== 'customer' && (
        <header className="bg-slate-950 text-white border-b border-slate-800 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-50 select-none shadow-md">
          {/* Left: Branding & 4 Dedicated Portals */}
          <div className="flex items-center space-x-2 sm:space-x-3 overflow-x-auto">
            <div className="flex items-center space-x-2 mr-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center font-black text-xs text-white shadow-sm ring-1 ring-white/20">
                PHP
              </div>
              <span className="font-black text-sm tracking-tight text-white hidden md:inline">Print Hub Pro</span>
            </div>

            <div className="flex items-center space-x-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
              {/* Portal 0: Return to Public Frontend Website */}
              <button
                onClick={() => switchToPortal('landing')}
                className="px-3 py-1.5 rounded-lg text-xs font-black flex items-center space-x-1.5 transition text-slate-400 hover:text-white hover:bg-slate-800/60"
                title="Return to Public Website"
              >
                <Globe className="w-3.5 h-3.5 text-blue-300" />
                <span>🌐 {lang === 'hi' ? 'वेबसाइट (Frontend)' : 'Website (Frontend)'}</span>
              </button>

              {/* Portal 2: Shop Panel */}
              <button
                onClick={() => switchToPortal('cybercafe')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center space-x-1.5 transition ${
                  portalMode === 'cybercafe'
                    ? 'bg-indigo-600 text-white shadow-sm ring-1 ring-indigo-400/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Store className="w-3.5 h-3.5 text-indigo-300" />
                <span>🏪 {lang === 'hi' ? 'दुकानदार पैनल' : 'Shop Panel'}</span>
                {!currentUser && <Lock className="w-2.5 h-2.5 text-amber-400 opacity-80" />}
              </button>

              {/* Portal 3: Platform Super Admin - ONLY VISIBLE TO SUPER_ADMIN (HIDDEN FROM TRIAL/SHOP USERS) */}
              {currentUser?.role === 'SUPER_ADMIN' && (
                <button
                  onClick={() => switchToPortal('superadmin')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center space-x-1.5 transition ${
                    portalMode === 'superadmin'
                      ? 'bg-purple-600 text-white shadow-sm ring-1 ring-purple-400/40'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-purple-300" />
                  <span>👑 {lang === 'hi' ? 'सुपर एडमिन' : 'Super Admin'}</span>
                </button>
              )}

              {/* Portal 4: Reseller Partner - ONLY VISIBLE TO RESELLER_PARTNER OR SUPER_ADMIN */}
              {(currentUser?.role === 'RESELLER_PARTNER' || currentUser?.role === 'SUPER_ADMIN') && (
                <button
                  onClick={() => switchToPortal('reseller')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black flex items-center space-x-1.5 transition ${
                    portalMode === 'reseller'
                      ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-400/40'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Handshake className="w-3.5 h-3.5 text-amber-300" />
                  <span>🤝 {lang === 'hi' ? 'रीसेलर' : 'Reseller'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right: Active Role Tag, Sign In / Sign Out Controls, Language Toggle */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            {currentUser ? (
              <div className="flex items-center space-x-2">
                <div className="hidden sm:flex items-center space-x-2 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-extrabold text-white truncate max-w-[120px]">{currentUser.fullName}</span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-blue-500/20 text-blue-300">
                    {currentUser.role.replace('_', ' ')}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setLoginModalTab('login');
                    setIsLoginModalOpen(true);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition flex items-center space-x-1 border border-slate-700 shadow-xs"
                  title="Switch Role / Account"
                >
                  <KeyRound className="w-3 h-3 text-blue-400" />
                  <span>{lang === 'hi' ? 'खाता' : 'Account'}</span>
                </button>

                <button
                  onClick={handleSignOut}
                  className="px-2.5 py-1 rounded-lg bg-rose-950/80 hover:bg-rose-900 text-rose-300 hover:text-white text-xs font-bold transition flex items-center space-x-1 border border-rose-800 shadow-xs"
                  title="Sign Out"
                >
                  <LogOut className="w-3 h-3 text-rose-400" />
                  <span>{lang === 'hi' ? 'साइन आउट' : 'Sign Out'}</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={() => {
                    setLoginModalTab('login');
                    setIsLoginModalOpen(true);
                  }}
                  className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-black transition flex items-center space-x-1 shadow-sm"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>{lang === 'hi' ? 'लॉगिन' : 'Sign In'}</span>
                </button>

                <button
                  onClick={() => {
                    setLoginModalTab('signup');
                    setIsLoginModalOpen(true);
                  }}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition flex items-center space-x-1 shadow-sm"
                >
                  <UserPlus className="w-3 h-3" />
                  <span>{lang === 'hi' ? 'साइन अप' : 'Sign Up'}</span>
                </button>
              </div>
            )}

            <button
              onClick={toggleLang}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-bold transition border border-slate-700 flex items-center space-x-1"
              title="Toggle Language (English / हिन्दी)"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              <span>{lang === 'en' ? '🇬🇧 English' : '🇮🇳 हिन्दी'}</span>
            </button>
          </div>
        </header>
      )}

      {/* 2. Portal-Specific Experience Layout */}
      {portalMode === 'landing' ? (
        /* PORTAL 0: PUBLIC FRONTEND WEBSITE & CMS (FIRST THING VISITOR SEES) */
        <PublicLandingPageView
          onSwitchPortal={switchToPortal}
          lang={lang}
          onOpenAuth={(tab) => {
            setLoginModalTab(tab === 'signup' ? 'signup' : 'login');
            setIsLoginModalOpen(true);
          }}
          currentUser={currentUser}
          onSignOut={handleSignOut}
          onToggleLang={toggleLang}
        />
      ) : portalMode === 'customer' ? (
        /* PORTAL 1: DEDICATED CUSTOMER SELF-SERVICE PORTAL (TIED STRICTLY TO SHOP QR CODE) */
        <div className="flex-1 overflow-y-auto overflow-x-hidden bg-slate-100 flex flex-col min-h-0 py-3 sm:py-5 px-2.5 sm:px-4">
          <CustomerQrPortal lang={lang} shopCode={activeShopCode} />
        </div>
      ) : !currentUser ? (
        /* PROTECTED ACCESS GATE: BLOCKS ACCESS TO SHOP PANEL / SUPER ADMIN / RESELLER WITHOUT LOGIN */
        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-900 text-white text-center">
          <div className="max-w-md w-full bg-slate-950 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-5 animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center mx-auto shadow-inner">
              <Lock className="w-7 h-7" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                {lang === 'hi' ? 'सुरक्षित पोर्टल' : 'AUTHENTICATION REQUIRED'}
              </span>
              <h2 className="text-xl font-black text-white mt-2">
                {portalMode === 'superadmin'
                  ? (lang === 'hi' ? 'सुपर एडमिन लॉगिन आवश्यक है' : 'Super Admin Login Required')
                  : portalMode === 'reseller'
                  ? (lang === 'hi' ? 'रीसेलर पार्टनर लॉगिन आवश्यक है' : 'Reseller Partner Login Required')
                  : (lang === 'hi' ? 'दुकानदार लॉगिन आवश्यक है' : 'Shop Login Required')}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed mt-2">
                {lang === 'hi'
                  ? 'दुकानदार पैनल, लाइव प्रिंटर कतार और ऑर्डर्स एक्सेस करने के लिए कृपया साइन इन करें।'
                  : 'To access the Shop Panel and live customer order queue, please sign in or register your shop.'}
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <button
                onClick={() => {
                  setLoginModalTab('login');
                  setIsLoginModalOpen(true);
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs transition shadow-lg flex items-center justify-center space-x-2"
              >
                <KeyRound className="w-4 h-4" />
                <span>{lang === 'hi' ? 'लॉगिन करें (Sign In)' : 'Sign In with Email & Password'}</span>
              </button>
              <button
                onClick={() => {
                  setLoginModalTab('signup');
                  setIsLoginModalOpen(true);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition border border-slate-700 flex items-center justify-center space-x-2"
              >
                <UserPlus className="w-4 h-4 text-emerald-400" />
                <span>{lang === 'hi' ? 'नया साइबर कैफे रजिस्टर करें (Sign Up)' : 'Register Cyber Cafe (Free Demo)'}</span>
              </button>
              <button
                onClick={() => switchToPortal('landing')}
                className="text-xs text-slate-500 hover:text-slate-300 transition pt-1 font-bold"
              >
                ← {lang === 'hi' ? 'पब्लिक वेबसाइट / होमपेज पर जाएं' : 'Back to Public Website'}
              </button>
            </div>
          </div>
        </div>
      ) : portalMode === 'superadmin' ? (
        /* PORTAL 3: PLATFORM SUPER ADMIN (STRICT ROLE GUARD: ONLY FOR SUPER_ADMIN) */
        currentUser?.role === 'SUPER_ADMIN' ? (
          <SuperAdminView
            lang={lang}
            onSignOut={handleSignOut}
            onSwitchPortal={switchToPortal}
            currentUser={currentUser}
            onImpersonateShop={handleImpersonateShop}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-900 text-white text-center">
            <div className="max-w-md w-full bg-slate-950 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-black text-rose-400">
                {lang === 'hi' ? 'एक्सेस अस्वीकृत (Access Denied)' : 'Access Denied'}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                {lang === 'hi'
                  ? 'सुपर एडमिन कंसोल केवल मुख्य प्लेटफॉर्म व्यवस्थापक के लिए है। दुकानदार या ट्रायल यूजर इसे एक्सेस नहीं कर सकते।'
                  : 'Super Admin console is strictly restricted to platform administrators. Shop or trial accounts cannot access this portal.'}
              </p>
              <button
                onClick={() => switchToPortal('cybercafe')}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-md"
              >
                {lang === 'hi' ? '🏪 दुकानदार डैशबोर्ड पर वापस जाएं' : '🏪 Return to Shop Panel'}
              </button>
            </div>
          </div>
        )
      ) : portalMode === 'reseller' ? (
        /* PORTAL 4: RESELLER PARTNER PORTAL */
        <div className="flex-1 overflow-y-auto bg-slate-950 text-white flex flex-col">
          {/* Reseller Header */}
          <div className="bg-slate-900 border-b border-slate-800 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold">
                <Handshake className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-lg font-black tracking-tight">NCR Print Connect Ltd • Partner Portal</h1>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    20% Recurring
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  {lang === 'hi'
                    ? 'व्हाइट-लेबल रीसेलर डैशबोर्ड: ऑनबोर्डेड साइबर कैफे, 20% आवर्ती कमीशन व UPI पेआउट अनुरोध'
                    : 'White-label affiliate dashboard: manage affiliated cyber cafes, 20% recurring SaaS commissions, and request UPI withdrawals'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs font-mono font-bold">
                Partner: PARTNER-NCR-01
              </span>
              <button
                onClick={() => switchToPortal('landing')}
                className="px-3 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 text-blue-200 rounded-xl text-xs font-bold transition border border-blue-500/40 flex items-center space-x-1"
                title="Return to Public Website"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'वेबसाइट (Frontend)' : 'Website (Frontend)'}</span>
              </button>
              <button
                onClick={() => switchToPortal('cybercafe')}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition border border-slate-700 flex items-center space-x-1"
              >
                <span>🏪 {lang === 'hi' ? 'दुकानदार दृश्य' : 'Shop View'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Reseller Content */}
          <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 text-slate-900">
            <ResellerPartnerView lang={lang} />
          </div>
        </div>
      ) : currentUser?.role === 'SUPER_ADMIN' && !impersonatingAdmin ? (
        /* SUPER ADMIN ABSOLUTE GUARD: SUPER ADMIN NEVER SEES SHOP PANEL UNLESS IMPERSONATING! */
        <SuperAdminView
          lang={lang}
          onSignOut={handleSignOut}
          onSwitchPortal={switchToPortal}
          currentUser={currentUser}
          onImpersonateShop={handleImpersonateShop}
        />
      ) : (
        /* PORTAL 2: CYBER CAFE & XEROX SHOP OS (COMMAND CENTER) */
        <div className="flex-1 flex overflow-hidden">
          {/* Shop OS Sidebar: ONLY Shop Operations (NO Super Admin here!) */}
          <Sidebar
            currentView={currentView}
            setCurrentView={setCurrentView}
            lang={lang}
            currentUser={currentUser}
            onOpenLoginModal={() => setIsLoginModalOpen(true)}
            onSignOut={handleSignOut}
            onToggleLang={toggleLang}
          />

          {/* Shop Content Area */}
          <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
            <TopHeader
              currentView={currentView}
              lang={lang}
              setLang={setLang}
              currentUser={currentUser}
              onOpenLoginModal={() => setIsLoginModalOpen(true)}
              onSwitchPortal={switchToPortal}
              onOpenAgentModal={() => setIsAgentModalOpen(true)}
            />

            <main className="flex-1 overflow-y-auto">
              {currentView === 'overview' && (
                <ShopPanelOverview
                  lang={lang}
                  currentUser={currentUser}
                  shopName={currentUser?.shopName || activeShopName}
                  shopCode={currentUser?.shopCode || activeShopCode}
                  onNavigateTab={(tab) => setCurrentView(tab as ViewType)}
                />
              )}
              {currentView === 'owner' && (
                <ShopOwnerDashboard
                  lang={lang}
                  capabilities={shopPlanState.capabilities}
                  currentPlan={shopPlanState.plan}
                  onOpenUpgrade={() => setIsPlanUpgradeModalOpen(true)}
                />
              )}
              {currentView === 'payment' && (
                <PaymentSetupView
                  lang={lang}
                  shopName={currentUser?.shopName || activeShopName}
                  shopCode={currentUser?.shopCode || activeShopCode}
                  capabilities={shopPlanState.capabilities}
                  currentPlan={shopPlanState.plan}
                  onOpenUpgrade={() => setIsPlanUpgradeModalOpen(true)}
                />
              )}
              {currentView === 'pricing' && (
                <SetPriceView
                  lang={lang}
                  shopCode={currentUser?.shopCode || activeShopCode}
                  shopName={currentUser?.shopName || activeShopName}
                />
              )}
              {currentView === 'settings' && (
                <SettingsView
                  lang={lang}
                  shopCode={currentUser?.shopCode || activeShopCode}
                  shopName={currentUser?.shopName || activeShopName}
                />
              )}
              {currentView === 'advance' && (
                <AdvanceFeatureView
                  lang={lang}
                  shopCode={currentUser?.shopCode || activeShopCode}
                  shopName={currentUser?.shopName || activeShopName}
                />
              )}
              {currentView === 'language' && (
                <CustomerLanguageView
                  lang={lang}
                  shopCode={currentUser?.shopCode || activeShopCode}
                  shopName={currentUser?.shopName || activeShopName}
                />
              )}
              {currentView === 'downloads' && (
                <QrAndDownloadsView
                  lang={lang}
                  shopName={currentUser?.shopName || activeShopName}
                  shopCode={currentUser?.shopCode || activeShopCode}
                />
              )}
              {currentView === 'refer' && <ReferAndEarnView lang={lang} shopCode={currentUser?.shopCode || activeShopCode} />}
              {currentView === 'review' && <GiveReviewView lang={lang} />}
              {currentView === 'pos' && (
                shopPlanState.capabilities.counterPos ? (
                  <CounterPosView lang={lang} />
                ) : (
                  <FeatureLockGate
                    featureName="Counter POS Billing"
                    featureDesc={
                      lang === 'hi'
                        ? 'काउंटर POS बिलिंग, कैश शिफ्ट और प्रोडक्ट सेल आपके वर्तमान प्लान में शामिल नहीं है।'
                        : 'Counter POS Billing, Cash Shifts & Walk-in Sales require a higher plan (Pro / Lifetime / Enterprise).'
                    }
                    currentPlan={shopPlanState.planName || shopPlanState.plan}
                    lang={lang}
                    onUpgrade={() => setIsPlanUpgradeModalOpen(true)}
                  />
                )
              )}
              {currentView === 'photo-studio' && (
                shopPlanState.capabilities.photoStudio ? (
                  <PhotoStudioView lang={lang} />
                ) : (
                  <FeatureLockGate
                    featureName="1-Click Photo Studio"
                    featureDesc={
                      lang === 'hi'
                        ? 'प्रोफेशनल पासपोर्ट फोटो स्टूडियो व शीट पैकिंग अनलॉक करने के लिए प्लान अपग्रेड करें।'
                        : 'Passport & Visa Photo Studio with Sheet Packing requires Pro / Lifetime / Enterprise plan.'
                    }
                    currentPlan={shopPlanState.planName || shopPlanState.plan}
                    lang={lang}
                    onUpgrade={() => setIsPlanUpgradeModalOpen(true)}
                  />
                )
              )}
              {currentView === 'pvc-card' && <PvcCardStudioView lang={lang} />}
              {currentView === 'sarkari-hub' && <SarkariHubView lang={lang} />}
              {currentView === 'docs-studio' && <DocumentStudioView lang={lang} />}
              {currentView === 'commercial' && <CommercialDesignView lang={lang} />}
              {currentView === 'crm' && <CustomerCrmView lang={lang} />}
              {currentView === 'hardware' && <HardwareDiagnosticsView lang={lang} />}

              <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500 mt-12">
                <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                  <span>{currentUser?.shopName || activeShopName} ({currentUser?.shopCode || activeShopCode}) • Powered by Print Hub Pro</span>
                  <div className="flex items-center space-x-4 text-slate-400">
                    <span>GST SAC: 9989</span>
                    <span>Fast Print Spooler</span>
                    <span>WhatsApp UPI Ready</span>
                  </div>
                </div>
              </footer>
            </main>
          </div>
        </div>
      )}

      {/* Authentication & Role Switcher Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        currentUser={currentUser}
        setCurrentUser={setCurrentUser}
        setCurrentView={setCurrentView}
        lang={lang}
        onSelectPortal={(p) => switchToPortal(p)}
        initialTab={loginModalTab}
      />

      {/* Windows PC Print Agent Software Simulator Modal */}
      <PrintAgentModal
        isOpen={isAgentModalOpen}
        onClose={() => setIsAgentModalOpen(false)}
        shopName={currentUser?.shopName || activeShopName}
        shopCode={currentUser?.shopCode || activeShopCode}
        lang={lang}
      />

      {/* Global Shop Panel Plan Upgrade Modal */}
      <UpgradePlanModal
        isOpen={isPlanUpgradeModalOpen}
        onClose={() => setIsPlanUpgradeModalOpen(false)}
        shopName={currentUser?.shopName || activeShopName}
        shopCode={currentUser?.shopCode || activeShopCode}
        currentPlan={shopPlanState.plan}
        trialHoursLeft={shopPlanState.trialHoursLeft}
        trialPrintsLeft={shopPlanState.trialPrintsLeft}
        totalPrintsLimit={shopPlanState.totalPrintsLimit}
        onUpgradeSuccess={() => {
          setIsPlanUpgradeModalOpen(false);
          refreshShopPlanState();
          window.dispatchEvent(new Event('plan-change'));
        }}
        lang={lang}
      />
    </div>
  );
};

export default App;
