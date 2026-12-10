import React from 'react';
import {
  Printer,
  QrCode,
  LayoutDashboard,
  Calculator,
  Camera,
  FileText,
  ShieldAlert,
  Globe,
  CreditCard,
  Landmark,
  BookOpen,
  Gauge,
  Palette,
  Sparkles,
} from 'lucide-react';

export type ViewType =
  | 'owner'
  | 'customer'
  | 'pos'
  | 'photo-studio'
  | 'pvc-card'
  | 'docs-studio'
  | 'sarkari-hub'
  | 'crm'
  | 'hardware'
  | 'commercial'
  | 'super-admin';

interface NavbarProps {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  lang: 'en' | 'hi';
  setLang: (lang: 'en' | 'hi') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  lang,
  setLang,
}) => {
  const navItems: { id: ViewType; labelEn: string; labelHi: string; icon: any; color?: string }[] = [
    { id: 'owner', labelEn: 'Command Center', labelHi: 'डैशबोर्ड', icon: LayoutDashboard, color: 'text-blue-400' },
    { id: 'pos', labelEn: 'Counter POS', labelHi: 'काउंटर बिलिंग', icon: Calculator, color: 'text-emerald-400' },
    { id: 'customer', labelEn: 'Customer QR', labelHi: 'ग्राहक QR', icon: QrCode, color: 'text-cyan-400' },
    { id: 'photo-studio', labelEn: 'Photo Studio', labelHi: 'फोटो स्टूडियो', icon: Camera, color: 'text-indigo-400' },
    { id: 'pvc-card', labelEn: 'Smart PVC Card', labelHi: 'PVC कार्ड मेकर', icon: CreditCard, color: 'text-teal-400' },
    { id: 'sarkari-hub', labelEn: 'Sarkari Hub', labelHi: 'सरकारी भर्ती हब', icon: Landmark, color: 'text-amber-400' },
    { id: 'docs-studio', labelEn: 'PDF Studio', labelHi: 'PDF टूल्स', icon: FileText, color: 'text-sky-400' },
    { id: 'commercial', labelEn: 'Graphic Studio', labelHi: 'विज़िटिंग / बिल बुक', icon: Palette, color: 'text-purple-400' },
    { id: 'crm', labelEn: 'Udhar Khata', labelHi: 'उधार खाता', icon: BookOpen, color: 'text-rose-400' },
    { id: 'hardware', labelEn: 'Fleet & Margins', labelHi: 'इंक व मुनाफा', icon: Gauge, color: 'text-orange-400' },
    { id: 'super-admin', labelEn: 'Super Admin', labelHi: 'सुपर एडमिन', icon: ShieldAlert, color: 'text-purple-300' },
  ];

  return (
    <header className="bg-slate-900 text-white shadow-xl sticky top-0 z-50 border-b border-slate-800">
      <div className="max-w-[100rem] mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Shop Identity */}
          <div
            onClick={() => setCurrentView('owner')}
            className="flex items-center space-x-3 cursor-pointer select-none shrink-0"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-xl shadow-lg ring-1 ring-white/20">
              <Printer className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-black text-lg tracking-tight block">Print Hub Pro</span>
                <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30">
                  Enterprise
                </span>
              </div>
              <span className="text-[11px] text-slate-400 block -mt-0.5">
                Shiv Xerox & Cyber Cafe (SHIV-01)
              </span>
            </div>
          </div>

          {/* Navigation Bar */}
          <nav className="flex space-x-1 bg-slate-800/90 p-1.5 rounded-2xl border border-slate-700/80 overflow-x-auto max-w-4xl scrollbar-none">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/20 scale-[1.02]'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : item.color || 'text-slate-400'}`} />
                  <span>{lang === 'hi' ? item.labelHi : item.labelEn}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Side: Quick Status & Language */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => setLang(lang === 'en' ? 'hi' : 'en')}
              className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-700 transition"
              title="Toggle Language"
            >
              <Globe className="w-3.5 h-3.5 text-blue-400" />
              <span>{lang === 'en' ? '🇮🇳 हिन्दी' : '🇬🇧 English'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
