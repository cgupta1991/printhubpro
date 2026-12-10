import React, { useState } from 'react';
import {
  Printer,
  QrCode,
  LayoutDashboard,
  Calculator,
  Camera,
  FileText,
  CreditCard,
  Landmark,
  BookOpen,
  Gauge,
  Palette,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Settings,
  Zap,
  Globe,
  Download,
  Gift,
  Star,
  Trash2,
  MessageSquare,
  LogOut,
  HelpCircle,
} from 'lucide-react';

import { UserSession } from './LoginModal';

export type ViewType =
  | 'overview'
  | 'owner'
  | 'payment'
  | 'pricing'
  | 'settings'
  | 'advance'
  | 'language'
  | 'downloads'
  | 'refer'
  | 'review'
  | 'customer'
  | 'pos'
  | 'photo-studio'
  | 'pvc-card'
  | 'docs-studio'
  | 'sarkari-hub'
  | 'crm'
  | 'hardware'
  | 'commercial'
  | 'super-admin'
  | 'reseller';

interface SidebarProps {
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  lang: 'en' | 'hi';
  currentUser?: UserSession | null;
  onOpenLoginModal?: () => void;
  onSignOut?: () => void;
  onToggleLang?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  setCurrentView,
  lang,
  currentUser,
  onOpenLoginModal,
  onSignOut,
  onToggleLang,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const shopName = currentUser?.shopName || 'Chandan Cyber Cafe';

  // 1. Primary Shop Panel Navigation
  const shopPanelNav = [
    { id: 'overview' as ViewType, label: 'Overview', icon: LayoutDashboard },
    { id: 'payment' as ViewType, label: 'Payment Setup', icon: CreditCard },
    { id: 'pricing' as ViewType, label: 'Set Price', icon: FileText },
    { id: 'settings' as ViewType, label: 'Settings', icon: Settings },
    { id: 'advance' as ViewType, label: 'Advance Feature', icon: Zap },
    { id: 'language' as ViewType, label: 'Customer Language', icon: Globe },
    { id: 'owner' as ViewType, label: 'Orders', icon: Printer, badge: 'Live', badgeColor: 'bg-emerald-500' },
    { id: 'downloads' as ViewType, label: 'QR & Downloads', icon: Download },
    { id: 'refer' as ViewType, label: 'Refer and Earn', icon: Gift, badge: '15% OFF', badgeColor: 'bg-amber-500' },
    { id: 'review' as ViewType, label: 'Give A Review', icon: Star },
  ];

  return (
    <aside
      className={`h-screen bg-[#111322] text-white flex flex-col justify-between border-r border-slate-800 transition-all duration-300 z-40 select-none ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div className="flex-1 flex flex-col min-h-0">
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800/80 shrink-0">
          <div
            onClick={() => setCurrentView('overview')}
            className="flex items-center space-x-2.5 cursor-pointer overflow-hidden"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-pink-600 to-rose-500 flex items-center justify-center font-bold text-white shadow-md shrink-0">
              <Printer className="w-4 h-4" />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <span className="font-black text-sm tracking-wide text-white block">
                  PrintHub Pro
                </span>
                <span className="text-[10px] text-slate-400 font-medium block">
                  shop panel
                </span>
              </div>
            )}
          </div>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
            title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Shop Selector Box (Exact from Screenshot) */}
        {!collapsed && (
          <div className="px-3 pt-3 pb-1">
            <div className="p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-xs">
              <span className="text-[10px] font-semibold text-slate-400 block">Shop</span>
              <span className="font-extrabold text-white block truncate">{shopName}</span>
            </div>
          </div>
        )}

        {/* Navigation Menu List */}
        <div className="flex-1 py-2 px-3 space-y-4 overflow-y-auto scrollbar-none">
          {/* Section 1: Main Panel Items */}
          <div className="space-y-1">
            {shopPanelNav.map((item) => {
              const Icon = item.icon;
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setCurrentView(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all group ${
                    isActive
                      ? 'bg-purple-600 text-white font-extrabold shadow-md shadow-purple-600/30'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                  title={collapsed ? item.label : undefined}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:scale-110 ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </div>

                  {!collapsed && item.badge && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.2 rounded-full text-white ${
                        item.badgeColor || 'bg-blue-500'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Section: Delete Account, Need Help Card, Language & Logout */}
      <div className="p-3 border-t border-slate-800/80 bg-[#0d0f1b] space-y-3 shrink-0">
        {!collapsed && (
          <>
            {/* Delete Account link */}
            <button
              onClick={() => {
                if (confirm('Are you sure you want to delete or reset this demo shop?')) {
                  localStorage.clear();
                  window.location.reload();
                }
              }}
              className="text-[11px] text-slate-400 hover:text-rose-400 flex items-center space-x-1.5 px-1 transition"
            >
              <Trash2 className="w-3 h-3 text-slate-400" />
              <span>Delete Account</span>
            </button>

            {/* Need Help? Card (Exact from Screenshot) */}
            <div className="p-3 rounded-2xl bg-gradient-to-br from-indigo-950/80 to-purple-950/80 border border-purple-900/60 space-y-1.5 text-center">
              <span className="font-extrabold text-xs text-white block">Need Help?</span>
              <p className="text-[10px] text-slate-300 leading-tight">
                Guide, audio ya support se baat karein
              </p>
              <a
                href="https://wa.me/918404832414?text=Hi%20QR%20Se%20Print%20Support"
                target="_blank"
                rel="noreferrer"
                className="w-full py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1 shadow-sm mt-1"
              >
                <span>Go To Support</span>
              </a>
            </div>

            {/* Language & Logout Row */}
            <div className="flex items-center justify-between pt-1 text-xs">
              <button
                onClick={onToggleLang}
                className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 font-semibold text-[11px]"
              >
                {lang === 'en' ? '🇬🇧 English' : '🇮🇳 हिन्दी'}
              </button>

              <button
                onClick={onSignOut}
                className="text-slate-400 hover:text-rose-400 font-bold flex items-center space-x-1 text-[11px] transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </>
        )}

        {collapsed && (
          <div className="flex flex-col items-center space-y-3">
            <a
              href="https://wa.me/918404832414"
              target="_blank"
              rel="noreferrer"
              className="p-1.5 text-emerald-400 hover:text-emerald-300"
              title="Need Help Support"
            >
              <MessageSquare className="w-4 h-4" />
            </a>
            <button onClick={onSignOut} className="p-1.5 text-rose-400" title="Logout">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
