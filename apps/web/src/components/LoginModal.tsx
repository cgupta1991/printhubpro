import React, { useState, useEffect } from 'react';
import {
  Lock,
  Mail,
  CheckCircle2,
  AlertCircle,
  X,
  LogOut,
  Sparkles,
  ArrowRight,
  UserCheck,
  Eye,
  EyeOff,
  UserPlus,
  Phone,
  Building,
  KeyRound,
  RefreshCw,
  ShieldCheck,
  Store,
  User,
  ExternalLink,
  ChevronRight,
  CreditCard,
  Check,
} from 'lucide-react';
import { ViewType } from './Sidebar';

export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  role: string;
  tenantId?: string;
  branchId?: string;
  shopName?: string;
  shopCode?: string;
  upiId?: string;
}

export type PortalMode = 'landing' | 'customer' | 'cybercafe' | 'superadmin' | 'reseller' | 'agent';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserSession | null;
  setCurrentUser: (user: UserSession | null) => void;
  setCurrentView: (view: ViewType) => void;
  lang: 'en' | 'hi';
  onSelectPortal?: (portal: PortalMode) => void;
  initialTab?: 'login' | 'signup' | 'demo';
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  setCurrentUser,
  setCurrentView,
  lang,
  onSelectPortal,
  initialTab = 'login',
}) => {
  // Only 2 tabs: 'login' and 'signup' (1-Click Demo removed!)
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(
    initialTab === 'signup' ? 'signup' : 'login'
  );
  const [showSwitchAccount, setShowSwitchAccount] = useState(false);

  // Sign In Form State
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Sign Up Form State
  const [signupForm, setSignupForm] = useState({
    shopName: '',
    ownerName: '',
    email: '',
    phone: '',
    password: '',
    upiId: '',
    plan: 'PRO',
    partnerCode: 'NCR-01',
  });
  const [showSignupPassword, setShowSignupPassword] = useState(false);

  // Sync initialTab when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab === 'signup' ? 'signup' : 'login');
      setStatusMessage(null);
      setShowSwitchAccount(false);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // Real API Login
  const performLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.trim(), password: passwordInput }),
      });
      const data = await res.json();

      if (data.success && data.data?.token) {
        localStorage.setItem('token', data.data.token);
        const u = data.data.user;
        const resolvedShopName =
          u.shopName || u.branch?.shopName || u.branch?.shop?.name || u.tenant?.name || 'My Print Shop';
        const resolvedShopCode =
          u.shopCode || u.branch?.shopCode || u.branch?.shop?.shopCode || 'DEMO_01';
        const resolvedUpiId =
          u.upiId || u.branch?.shop?.upiId || `${resolvedShopCode.toLowerCase()}@upi`;

        const userObj: UserSession = {
          id: u.id,
          email: u.email,
          fullName: u.fullName,
          role: u.role,
          tenantId: u.tenantId || u.tenant?.id,
          branchId: u.branchId || u.branch?.id,
          shopName: resolvedShopName,
          shopCode: resolvedShopCode,
          upiId: resolvedUpiId,
        };
        localStorage.setItem('user', JSON.stringify(userObj));
        const targetPortal =
          userObj.role === 'SUPER_ADMIN'
            ? 'superadmin'
            : userObj.role === 'RESELLER_PARTNER'
            ? 'reseller'
            : 'cybercafe';
        localStorage.setItem('portalMode', targetPortal);
        setCurrentUser(userObj);
        window.dispatchEvent(new Event('auth-change'));

        setStatusMessage({
          type: 'success',
          text: lang === 'hi' ? `सफलतापूर्वक लॉगिन: ${userObj.fullName}` : `Welcome back, ${userObj.fullName}!`,
        });

        if (onSelectPortal) {
          onSelectPortal(targetPortal);
        }

        setCurrentView(userObj.role === 'SUPER_ADMIN' ? 'super-admin' : 'owner');

        setTimeout(() => {
          onClose();
        }, 800);
      } else {
        setStatusMessage({
          type: 'error',
          text:
            data.error ||
            (lang === 'hi'
              ? 'ईमेल या पासवर्ड अमान्य है। कृपया पुनः प्रयास करें।'
              : 'Invalid email or password. Please verify your credentials.'),
        });
      }
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || (lang === 'hi' ? 'सर्वर कनेक्शन त्रुटि' : 'Unable to connect to auth server'),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Real API Sign Up
  const performSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(signupForm),
      });
      const data = await res.json();

      if (data.success && data.data?.token) {
        localStorage.setItem('token', data.data.token);
        const userObj: UserSession = {
          id: data.data.user.id,
          email: data.data.user.email,
          fullName: data.data.user.fullName,
          role: data.data.user.role,
          tenantId: data.data.user.tenantId,
          branchId: data.data.user.branchId,
          shopName: data.data.shop.name,
          shopCode: data.data.shop.shopCode,
          upiId: data.data.shop.upiId || `${data.data.shop.shopCode.toLowerCase()}@upi`,
        };
        localStorage.setItem('user', JSON.stringify(userObj));
        setCurrentUser(userObj);
        window.dispatchEvent(new Event('auth-change'));

        setStatusMessage({
          type: 'success',
          text:
            lang === 'hi'
              ? `दुकान व खाता सफलतापूर्वक बनाया गया: ${data.data.shop.name}`
              : `Account & shop registered successfully! Welcome aboard.`,
        });

        if (onSelectPortal) {
          onSelectPortal('cybercafe');
        }
        setCurrentView('owner');

        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        setStatusMessage({
          type: 'error',
          text: data.error || (lang === 'hi' ? 'पंजीकरण विफल रहा' : 'Registration failed'),
        });
      }
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || (lang === 'hi' ? 'सर्वर कनेक्शन त्रुटि' : 'Connection error during signup'),
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Proper Sign Out
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setCurrentUser(null);
    window.dispatchEvent(new Event('auth-change'));
    setStatusMessage({
      type: 'success',
      text: lang === 'hi' ? 'सफलतापूर्वक साइन आउट किया गया' : 'Signed out successfully',
    });
    if (onSelectPortal) {
      onSelectPortal('landing');
    }
    setShowSwitchAccount(false);
    setTimeout(() => {
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden flex flex-col max-h-[94vh] my-auto">
        {/* PREMIUM MODAL HEADER */}
        <div className="relative bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-6 sm:p-7 shrink-0 overflow-hidden border-b border-slate-800/80">
          {/* Subtle background glow */}
          <div className="absolute -top-16 -right-16 w-48 h-48 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative flex items-start justify-between">
            <div className="flex items-center space-x-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 border border-white/10 shrink-0">
                <Store className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                    {lang === 'hi' ? 'क्विक प्रिंट पोर्टल' : 'PrintHub Pro Portal'}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 border border-emerald-400/30 text-emerald-300">
                    SaaS v3.6
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {activeTab === 'login'
                    ? lang === 'hi'
                      ? 'अपने साइबर कैफे डैशबोर्ड व लाइव प्रिंट कतार में साइन इन करें'
                      : 'Sign in to access your shop dashboard and live print queues'
                    : lang === 'hi'
                    ? 'अपनी दुकान का काउंटर QR व 20 टूल्स सुइट 60 सेकंड में शुरू करें'
                    : 'Get your shop QR standee & automated print agent in 60s'}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0"
              title="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Trust Security Strip */}
          <div className="relative mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center space-x-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{lang === 'hi' ? '256-बिट SSL सुरक्षित ऑथेंटिकेशन' : '256-Bit SSL Encrypted'}</span>
            </span>
            <span className="text-slate-400 font-mono text-[10px]">
              Cloud Agent Fleet • Ready
            </span>
          </div>
        </div>

        {/* Status Notification Toast */}
        {statusMessage && (
          <div
            className={`px-6 py-3 text-xs font-bold flex items-center space-x-2 shrink-0 animate-fade-in ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
                : 'bg-rose-50 text-rose-800 border-b border-rose-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span className="flex-1">{statusMessage.text}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* CASE 1: USER IS ALREADY SIGNED IN (Clean Dedicated Profile Card)           */}
        {/* ========================================================================= */}
        {currentUser && !showSwitchAccount ? (
          <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 text-center">
            {/* User Avatar & Info */}
            <div className="relative mx-auto w-20 h-20 rounded-3xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 flex items-center justify-center text-white text-3xl font-black shadow-xl shadow-indigo-500/25 border-4 border-white">
              {currentUser.fullName.charAt(0).toUpperCase()}
              <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 border-2 border-white flex items-center justify-center">
                <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-center space-x-2">
                <h3 className="text-xl font-black text-slate-900 tracking-tight">
                  {currentUser.fullName}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200">
                  {currentUser.role.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 font-mono">{currentUser.email}</p>
            </div>

            {/* Account Details Pill */}
            {currentUser.role === 'SUPER_ADMIN' ? (
              <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200 text-left space-y-1.5">
                <div className="flex items-center space-x-2 text-purple-900 font-extrabold text-xs">
                  <ShieldCheck className="w-4 h-4 text-purple-600" />
                  <span>{lang === 'hi' ? 'प्लेटफ़ॉर्म सुपर एडमिन एक्सेस' : 'Platform Super Administrator'}</span>
                </div>
                <p className="text-[11px] text-purple-700">
                  {lang === 'hi'
                    ? 'सभी दुकानें, टेनेंट्स, प्लेटफ़ॉर्म ब्रांडिंग और ग्लोबल सेटिंग्स कंट्रोल'
                    : 'Full access to manage all shops, tenants, branding, rates and system audit logs'}
                </p>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">{lang === 'hi' ? 'दुकान का नाम:' : 'Active Shop:'}</span>
                  <span className="font-bold text-slate-800">{currentUser.shopName || 'Chandan Cyber Cafe'}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">{lang === 'hi' ? 'दुकान कोड (Shop Code):' : 'Shop Code:'}</span>
                  <span className="font-mono font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {currentUser.shopCode || 'CHAN-12'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                  <span className="text-slate-500 font-medium">{lang === 'hi' ? 'कस्टमर QR लिंक:' : 'Counter QR:'}</span>
                  <span className="text-[11px] font-mono text-emerald-700 font-bold">
                    /?portal=customer&shop={currentUser.shopCode || 'CHAN-12'}
                  </span>
                </div>
              </div>
            )}

            {/* Primary Actions */}
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (onSelectPortal) {
                    onSelectPortal(
                      currentUser.role === 'SUPER_ADMIN'
                        ? 'superadmin'
                        : currentUser.role === 'RESELLER_PARTNER'
                        ? 'reseller'
                        : 'cybercafe'
                    );
                  }
                  setCurrentView(currentUser.role === 'SUPER_ADMIN' ? 'super-admin' : 'owner');
                  onClose();
                }}
                className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white rounded-2xl font-black text-xs sm:text-sm shadow-xl shadow-blue-500/25 transition flex items-center justify-center space-x-2"
              >
                <span>
                  {currentUser.role === 'SUPER_ADMIN'
                    ? (lang === 'hi' ? '🛡️ सुपर एडमिन कंसोल खोलें (Control Center)' : '🛡️ Open Super Admin Console')
                    : (lang === 'hi' ? '🚀 सीधे डैशबोर्ड पर जाएं (Continue)' : '🚀 Open Shop Dashboard')}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setShowSwitchAccount(true)}
                  className="py-2.5 px-3 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center space-x-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                  <span>{lang === 'hi' ? 'दूसरा खाता लॉगिन' : 'Switch Account'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-xs transition flex items-center justify-center space-x-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? 'साइन आउट करें' : 'Sign Out'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* CASE 2: SIGN IN / REGISTER TABS (Clean 2-Tab Switcher, No 1-Click Demo)    */
          /* ========================================================================= */
          <>
            {/* Premium Segmented 2-Tab Switcher */}
            <div className="p-3 bg-slate-50/80 border-b border-slate-200 shrink-0">
              <div className="bg-slate-200/80 p-1 rounded-2xl grid grid-cols-2 gap-1 max-w-sm mx-auto shadow-inner">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    setStatusMessage(null);
                  }}
                  className={`py-2 px-4 rounded-xl text-xs font-black transition flex items-center justify-center space-x-1.5 ${
                    activeTab === 'login'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                  <span>{lang === 'hi' ? 'साइन इन (Sign In)' : 'Sign In'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('signup');
                    setStatusMessage(null);
                  }}
                  className={`py-2 px-4 rounded-xl text-xs font-black transition flex items-center justify-center space-x-1.5 ${
                    activeTab === 'signup'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'hi' ? 'नया खाता (Register)' : 'Register Shop'}</span>
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-7 overflow-y-auto space-y-5 flex-1">
              {/* ========================================================================= */}
              {/* TAB 1: PREMIUM SIGN IN                                                    */}
              {/* ========================================================================= */}
              {activeTab === 'login' && (
                <form onSubmit={performLogin} className="space-y-4">
                  {/* Email Input */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      {lang === 'hi' ? 'पंजीकृत ईमेल आईडी (Email Address) *' : 'Registered Email Address *'}
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="email"
                        required
                        placeholder="e.g. owner@printhub.local"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium transition"
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        {lang === 'hi' ? 'पासवर्ड (Password) *' : 'Password *'}
                      </label>
                      <a
                        href="https://wa.me/919876543210?text=I%20forgot%20my%20password%20for%20QR%20Se%20Print"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-blue-600 hover:text-blue-800 font-bold hover:underline"
                      >
                        {lang === 'hi' ? 'पासवर्ड भूल गए?' : 'Forgot password?'}
                      </a>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 font-medium transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 p-0.5"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Remember Me */}
                  <div className="flex items-center justify-between text-xs text-slate-600 pt-0.5">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input type="checkbox" defaultChecked className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500" />
                      <span className="font-medium">{lang === 'hi' ? 'मुझे याद रखें' : 'Keep me signed in'}</span>
                    </label>
                  </div>

                  {/* Sign In Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:to-violet-700 text-white rounded-2xl text-xs sm:text-sm font-black transition flex items-center justify-center space-x-2 shadow-lg shadow-blue-500/25 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{lang === 'hi' ? 'सत्यापित हो रहा है...' : 'Signing In...'}</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-4 h-4" />
                        <span>{lang === 'hi' ? 'साइन इन करें (Sign In)' : 'Sign In to Dashboard'}</span>
                      </>
                    )}
                  </button>

                  {/* Switch to Register */}
                  <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
                    <span>{lang === 'hi' ? 'नया साइबर कैफे है?' : "Don't have an account yet?"} </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('signup');
                        setStatusMessage(null);
                      }}
                      className="text-blue-600 font-black hover:underline"
                    >
                      {lang === 'hi' ? 'दुकान रजिस्टर करें (60 सेकंड)' : 'Register Your Shop in 60s'}
                    </button>
                  </div>
                </form>
              )}

              {/* ========================================================================= */}
              {/* TAB 2: PREMIUM SIGN UP / REGISTER SHOP                                    */}
              {/* ========================================================================= */}
              {activeTab === 'signup' && (
                <form onSubmit={performSignUp} className="space-y-4">
                  {/* Shop Name */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      {lang === 'hi' ? 'दुकान का नाम (Shop / Business Name) *' : 'Shop / Cyber Cafe Name *'}
                    </label>
                    <div className="relative">
                      <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Radhe Cyber Cafe & Xerox"
                        value={signupForm.shopName}
                        onChange={(e) => setSignupForm({ ...signupForm, shopName: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-medium"
                      />
                    </div>
                  </div>

                  {/* Owner Name & Mobile Number */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {lang === 'hi' ? 'मालिक का नाम (Owner Name) *' : 'Owner Name *'}
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Sunil Sharma"
                          value={signupForm.ownerName}
                          onChange={(e) => setSignupForm({ ...signupForm, ownerName: e.target.value })}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-medium"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {lang === 'hi' ? 'मोबाइल नंबर (WhatsApp) *' : 'Mobile / WhatsApp *'}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="tel"
                          required
                          placeholder="9876543210"
                          value={signupForm.phone}
                          onChange={(e) => setSignupForm({ ...signupForm, phone: e.target.value })}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Email & Password */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {lang === 'hi' ? 'ईमेल आईडी (लॉगिन हेतु) *' : 'Email Address *'}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="email"
                          required
                          placeholder="sunil@cybercafe.com"
                          value={signupForm.email}
                          onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                          className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-medium"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {lang === 'hi' ? 'पासवर्ड बनाएं *' : 'Create Password *'}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type={showSignupPassword ? 'text' : 'password'}
                          required
                          placeholder="••••••••"
                          value={signupForm.password}
                          onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                          className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowSignupPassword(!showSignupPassword)}
                          className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                        >
                          {showSignupPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* UPI ID & Plan */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {lang === 'hi' ? 'दुकान की UPI ID (ग्राहक सीधे पे करेंगे)' : 'Shop UPI ID (Direct Bank)'}
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. sunil@upi"
                        value={signupForm.upiId}
                        onChange={(e) => setSignupForm({ ...signupForm, upiId: e.target.value })}
                        className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-700 block mb-1">
                        {lang === 'hi' ? 'सब्सक्रिप्शन प्लान' : 'Select Plan'}
                      </label>
                      <select
                        value={signupForm.plan}
                        onChange={(e) => setSignupForm({ ...signupForm, plan: e.target.value })}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-medium bg-white"
                      >
                        <option value="TRIAL">24-Hour Free Trial (₹0)</option>
                        <option value="STARTER">Starter Annual (₹649/yr)</option>
                        <option value="PRO">Pro Suite (₹799/yr) - Recommended ⭐</option>
                        <option value="ENTERPRISE">Lifetime VIP (₹1,999)</option>
                      </select>
                    </div>
                  </div>

                  {/* Partner Code (Optional) */}
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      {lang === 'hi' ? 'पार्टनर / रेफरल कोड (ऐच्छिक)' : 'Partner / Referral Code (Optional)'}
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. NCR-01"
                      value={signupForm.partnerCode}
                      onChange={(e) => setSignupForm({ ...signupForm, partnerCode: e.target.value.toUpperCase() })}
                      className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 font-mono uppercase"
                    />
                  </div>

                  {/* Sign Up Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-700 hover:to-teal-700 text-white rounded-2xl text-xs sm:text-sm font-black transition flex items-center justify-center space-x-2 shadow-lg shadow-emerald-500/25 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{lang === 'hi' ? 'दुकान व QR जनरेट हो रहा है...' : 'Generating Shop & QR...'}</span>
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        <span>{lang === 'hi' ? 'खाता बनाएं व QR शुरू करें 🚀' : 'Register Shop & Launch Dashboard 🚀'}</span>
                      </>
                    )}
                  </button>

                  {/* Switch to Login */}
                  <div className="pt-3 border-t border-slate-100 text-center text-xs text-slate-600">
                    <span>{lang === 'hi' ? 'पहले से खाता है?' : 'Already registered?'} </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('login');
                        setStatusMessage(null);
                      }}
                      className="text-emerald-700 font-black hover:underline"
                    >
                      {lang === 'hi' ? 'साइन इन करें (Sign In)' : 'Sign In here'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
