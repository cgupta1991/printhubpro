import React from 'react';
import { Lock, Sparkles } from 'lucide-react';

interface FeatureLockGateProps {
  featureName: string;
  featureDesc: string;
  currentPlan?: string;
  lang?: 'en' | 'hi';
  onUpgrade: () => void;
}

export const FeatureLockGate: React.FC<FeatureLockGateProps> = ({
  featureName,
  featureDesc,
  currentPlan = 'STARTER',
  lang = 'en',
  onUpgrade,
}) => {
  return (
    <div className="max-w-xl mx-auto my-12 p-8 bg-white rounded-3xl border-2 border-amber-200 shadow-xl text-center space-y-4">
      <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-inner">
        <Lock className="w-7 h-7" />
      </div>
      <div>
        <span className="inline-block px-3 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase tracking-wider mb-2">
          {lang === 'hi' ? `वर्तमान प्लान: ${currentPlan}` : `Current Plan: ${currentPlan}`}
        </span>
        <h2 className="text-xl font-black text-slate-900">{featureName} Locked</h2>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{featureDesc}</p>
      </div>
      <div className="pt-2">
        <button
          type="button"
          onClick={onUpgrade}
          className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-black text-xs rounded-2xl shadow-lg inline-flex items-center space-x-2 transition"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{lang === 'hi' ? 'प्लान अपग्रेड करके अनलॉक करें' : 'Upgrade Plan to Unlock'}</span>
        </button>
      </div>
    </div>
  );
};
