import React, { useState, useEffect } from 'react';
import { ViewType } from './Sidebar';
import { Globe, Clock, UserCheck, KeyRound, Laptop } from 'lucide-react';
import { UserSession, PortalMode } from './LoginModal';

interface TopHeaderProps {
  currentView: ViewType;
  lang: 'en' | 'hi';
  setLang: (lang: 'en' | 'hi') => void;
  currentUser: UserSession | null;
  onOpenLoginModal: () => void;
  onSwitchPortal?: (portal: PortalMode) => void;
  onOpenAgentModal?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  currentView,
  lang,
  setLang,
  currentUser,
  onOpenLoginModal,
  onSwitchPortal,
  onOpenAgentModal,
}) => {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const viewTitles: Record<ViewType, { en: string; hi: string; subtitleEn: string; subtitleHi: string }> = {
    overview: {
      en: 'Shop Overview & Control Center',
      hi: 'दुकान अवलोकन व नियंत्रण केंद्र',
      subtitleEn: 'Live telemetry, agent download, countdown, shop QR, and weekly business',
      subtitleHi: 'लाइव टेलीमेट्री, एजेंट डाउनलोड, काउंटडाउन, शॉप QR व साप्ताहिक कारोबार',
    },
    owner: {
      en: 'Orders & Print Spooler Queue',
      hi: 'ऑर्डर्स व प्रिंट स्पूलर कतार',
      subtitleEn: 'Live printer spooling, auto-print triggers, and real-time order stream',
      subtitleHi: 'लाइव प्रिंटर कतार, ऑटो-प्रिंट व रियल-टाइम ग्राहक ऑर्डर्स',
    },
    payment: {
      en: 'Payment Setup & Direct UPI',
      hi: 'पेमेंट सेटअप व डायरेक्ट UPI',
      subtitleEn: 'Direct UPI ID, instant settlement speed, and zero gateway fee',
      subtitleHi: 'दुकानदार का UPI VPA, तुरंत सेटलमेंट व शून्य गेटवे चार्ज',
    },
    pricing: {
      en: 'Set Price (Shop Rate Card)',
      hi: 'रेट कार्ड व प्रति-पेज मूल्य निर्धारण',
      subtitleEn: 'Per-page pricing shown to customers on QR upload screen',
      subtitleHi: 'QR स्कैन पर ग्राहक को दिखने वाला B&W, कलर व फोटो रेट कार्ड',
    },
    settings: {
      en: 'Shop Preferences & Auto-Spool',
      hi: 'शॉप सेटिंग्स व ऑटो-स्पूलर रूल्स',
      subtitleEn: 'Instant printing rules, sound notifications, and file size limits',
      subtitleHi: 'ऑटो प्रिंट सेटिंग्स, वॉयस अलर्ट व अधिकतम फाइल साइज़ लिमिट',
    },
    advance: {
      en: 'Advance Features & AI Engines',
      hi: 'एडवांस फीचर्स व AI ऑप्टिमाइज़र',
      subtitleEn: 'AI blank page detection, ID card 2-side merging, and contrast boost',
      subtitleHi: 'व्हाइट पेज डिटेक्शन, आधार 2-साइड 1-शीट मर्जिंग व ऑटो-क्लीन',
    },
    language: {
      en: 'Customer Language Settings',
      hi: 'ग्राहक भाषा विकल्प',
      subtitleEn: 'Configure languages shown to mobile customers upon scanning QR',
      subtitleHi: 'QR स्कैन करने पर ग्राहकों को दिखने वाली भाषा (हिन्दी/English)',
    },
    downloads: {
      en: 'QR Posters & Windows Agent Installer',
      hi: 'QR पोस्टर्स व विंडोज़ एजेंट इंस्टॉलर',
      subtitleEn: 'Printable counter standees, table QR stickers, and .bat setup files',
      subtitleHi: 'प्रिंट करने योग्य A4 स्टैंडी, टेबल स्टिकर व Windows PC एजेंट',
    },
    refer: {
      en: 'Refer & Earn (15% Commission)',
      hi: 'रेफर एंड अर्न (15% छूट व कमीशन)',
      subtitleEn: 'Share PrintHub Pro with cyber cafes and earn subscription discounts',
      subtitleHi: 'अन्य साइबर कैफे मित्रों को जोड़ें और 15% छूट पाएं',
    },
    review: {
      en: 'Give A Review & Feedback',
      hi: 'रेटिंग व फीडबैक दें',
      subtitleEn: 'Rate your experience with PrintHub Pro platform and suggest features',
      subtitleHi: 'अपने अनुभव की रेटिंग दें व नए फीचर्स का सुझाव दें',
    },
    pos: {
      en: 'Counter Billing & Quick POS',
      hi: 'काउंटर बिलिंग व पीओएस',
      subtitleEn: '5-second walk-in checkout with Cash & UPI split payments',
      subtitleHi: 'नकद व UPI स्प्लिट पेमेंट के साथ त्वरित वॉक-इन बिलिंग',
    },
    customer: {
      en: 'Customer Self-Service QR Portal',
      hi: 'ग्राहक सेल्फ-सर्विस QR पोर्टल',
      subtitleEn: 'Upload files, AI blank page detection, instant quote & UPI payment',
      subtitleHi: 'फाइल अपलोड, पेज काउंट, तुरंत कोटेशन व UPI भुगतान',
    },
    'photo-studio': {
      en: 'Professional Passport & Visa Studio',
      hi: 'प्रोफेशनल पासपोर्ट व वीज़ा फोटो स्टूडियो',
      subtitleEn: 'Indian Passport (35x45mm), US Visa (2x2"), and 4x6 / A4 sheet packing',
      subtitleHi: '35x45mm पासपोर्ट, 2x2" वीज़ा व 4x6 / A4 शीट पैकिंग',
    },
    'pvc-card': {
      en: 'Smart CR-80 PVC Card Maker',
      hi: 'स्मार्ट पीवीसी कार्ड स्टूडियो',
      subtitleEn: 'e-Aadhaar, PAN, Voter ID to standard 85.6x54mm PVC plastic card format',
      subtitleHi: 'आधार, पैन, वोटर कार्ड का 1-क्लिक मानक 85.6x54mm CR-80 लेआउट',
    },
    'sarkari-hub': {
      en: 'Sarkari Exam & Govt Recruitment Center',
      hi: 'सरकारी भर्ती व परीक्षा फॉर्म सेंटर',
      subtitleEn: 'SSC, UPSC, Railway, Police photo & signature resizer (exact KB & px)',
      subtitleHi: 'सटीक पिक्सेल व KB बजट के साथ 1-क्लिक फोटो व सिग्नेचर रीसाइज़र',
    },
    'docs-studio': {
      en: 'Document Studio & PDF Cyber Tools',
      hi: 'डॉक्यूमेंट स्टूडियो व PDF टूल्स',
      subtitleEn: 'PDF Merge, Split, Rotate, Images to PDF, and A4 Resume Generator',
      subtitleHi: 'PDF मर्ज, स्प्लिट, 90° रोटेट व 1-क्लिक स्टैंडर्ड रिज़्यूमे मेकर',
    },
    commercial: {
      en: 'Commercial Graphic & Print Studio',
      hi: 'कमर्शियल प्रिंट व ग्राफ़िक डिज़ाइनर',
      subtitleEn: 'Visiting Cards, 2-Part / 3-Part Bill Books, and Pamphlet Handbills',
      subtitleHi: 'विज़िटिंग कार्ड, कार्बनलेस बिल बुक व प्रचार हैंडबिल मेकर',
    },
    crm: {
      en: 'Digital Udhar Khata & Customer CRM',
      hi: 'डिजिटल उधार खाता (Khata Book)',
      subtitleEn: 'Track store credit, settlement payments, and 1-click WhatsApp UPI links',
      subtitleHi: 'ग्राहकों का उधारी हिसाब व 1-क्लिक WhatsApp UPI तगादा',
    },
    hardware: {
      en: 'Hardware Fleet & Profit Margin Engine',
      hi: 'हार्डवेयर हेल्थ व मुनाफा कैलकुलेटर',
      subtitleEn: 'Toner gauges, paper tray monitors, and per-sheet unit economics',
      subtitleHi: 'टोनर/इंक स्तर, पेपर ट्रे मॉनिटर व प्रति-पेज शुद्ध मुनाफा विश्लेषण',
    },
    'super-admin': {
      en: 'Platform Super Admin & SaaS Engine',
      hi: 'प्लेटफॉर्म सुपर एडमिन व SaaS इंजन',
      subtitleEn: 'Platform-wide telemetry, multi-tenant billing, and partner commission approvals',
      subtitleHi: 'पूरे भारत के टेनेंट शॉप्स, SaaS MRR, और रीसेलर पेआउट अप्रूवल',
    },
    reseller: {
      en: 'White-Label Reseller & Affiliate Portal',
      hi: 'व्हाइट-लेबल रीसेलर व पार्टनर पोर्टल',
      subtitleEn: 'Track attributed cafes, 20% recurring SaaS commissions, and request payouts',
      subtitleHi: 'ऑनबोर्डेड प्रिंट कैफे, 20% आवर्ती कमीशन व UPI पेआउट अनुरोध',
    },
  };

  const activeInfo = viewTitles[currentView] || viewTitles.owner;

  return (
    <div className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-sm">
      {/* Current Title & Subtitle */}
      <div className="leading-tight">
        <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
          {lang === 'hi' ? activeInfo.hi : activeInfo.en}
        </h2>
        <span className="text-[11px] text-slate-500 hidden sm:block">
          {lang === 'hi' ? activeInfo.subtitleHi : activeInfo.subtitleEn}
        </span>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {/* Launch PC Software Desktop Agent Button */}
        {onOpenAgentModal && (
          <button
            onClick={onOpenAgentModal}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-pink-500 to-rose-600 hover:from-pink-600 hover:to-rose-700 text-white text-xs font-black transition shadow-sm"
            title="Open Windows PC Software (Print Agent v3.7.0)"
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? '🖥️ PC सॉफ्टवेयर (Agent)' : '🖥️ PC Software'}</span>
          </button>
        )}

        {/* Back to Public Frontend Website Button */}
        {onSwitchPortal && (
          <button
            onClick={() => onSwitchPortal('landing')}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-black transition border border-blue-200 shadow-xs"
            title="Switch back to Frontend Website"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>{lang === 'hi' ? '🌐 वेबसाइट (Frontend)' : '🌐 View Website'}</span>
          </button>
        )}

        {/* Authentication & Role Switcher Button */}
        <button
          onClick={onOpenLoginModal}
          className="flex items-center space-x-2 bg-gradient-to-r from-indigo-50 to-blue-50 hover:from-indigo-100 hover:to-blue-100 border border-indigo-200/80 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold text-indigo-950 transition shadow-xs"
          title={currentUser ? "Account Settings / Switch" : "Sign In / Register"}
        >
          <div className="w-5 h-5 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
            {currentUser ? currentUser.fullName.charAt(0) : <KeyRound className="w-3 h-3" />}
          </div>
          <div className="text-left hidden md:block leading-tight">
            <span className="block text-[11px] font-extrabold truncate max-w-[130px]">
              {currentUser ? currentUser.fullName : (lang === 'hi' ? 'लॉगिन / साइन अप' : 'Sign In / Register')}
            </span>
          </div>
          <span className="text-[9px] uppercase font-black px-1.5 py-0.5 rounded bg-indigo-200/70 text-indigo-900 shrink-0">
            {currentUser ? currentUser.role.replace('_', ' ') : (lang === 'hi' ? 'लॉगिन' : 'LOGIN')}
          </span>
        </button>

        {/* Digital Clock */}
        <div className="hidden lg:flex items-center space-x-1.5 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-700">
          <Clock className="w-3.5 h-3.5 text-slate-400" />
          <span>{timeStr}</span>
        </div>

        {/* Live Status */}
        <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs font-bold text-emerald-800">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>{lang === 'hi' ? 'दुकान लाइव' : 'Online'}</span>
        </div>

        {/* Language Switcher */}
        <button
          onClick={() => {
            const nextLang = lang === 'en' ? 'hi' : 'en';
            setLang(nextLang);
            localStorage.setItem('app_lang', nextLang);
          }}
          className="flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition border border-slate-200"
          title="Toggle Language"
        >
          <Globe className="w-3.5 h-3.5 text-blue-600" />
          <span>{lang === 'en' ? '🇬🇧 English' : '🇮🇳 हिन्दी'}</span>
        </button>
      </div>
    </div>
  );
};
