import React from 'react';
import { QrCode, Printer, X, Download, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

export function resolvePublicWebOrigin(overrideUrl?: string): string {
  const candidates = [
    overrideUrl,
    typeof localStorage !== 'undefined' ? localStorage.getItem('agent_public_web_url') : '',
    typeof window !== 'undefined' ? window.location.origin : '',
  ];
  for (const raw of candidates) {
    const trimmed = (raw || '').trim().replace(/\/+$/, '');
    if (
      trimmed &&
      /^https?:\/\//i.test(trimmed) &&
      !/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(trimmed)
    ) {
      return trimmed;
    }
  }
  return 'https://printhub.growwia.com';
}

interface CounterStandeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  shopName: string;
  shopCode: string;
  upiId: string;
  lang: 'en' | 'hi';
  publicPortalBaseUrl?: string;
}

export const CounterStandeeModal: React.FC<CounterStandeeModalProps> = ({
  isOpen,
  onClose,
  shopName,
  shopCode,
  upiId,
  lang,
  publicPortalBaseUrl,
}) => {
  if (!isOpen) return null;

  const qrPortalUrl = `${resolvePublicWebOrigin(publicPortalBaseUrl)}/?portal=customer&shop=${encodeURIComponent(shopCode)}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(
    qrPortalUrl
  )}`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in print:p-0 print:bg-white">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[95vh] print:max-h-none print:shadow-none print:border-none print:w-full">
        {/* Modal Top Actions (Hidden when printing) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <QrCode className="w-5 h-5 text-blue-400" />
            <span className="font-extrabold text-sm">
              {lang === 'hi' ? 'दुकान का काउंटर QR स्टैंडी (A4 / A5 Print)' : 'Counter QR Standee (Print Ready)'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'प्रिंट निकालें (A4)' : 'Print Standee (A4)'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Standee Sheet Content */}
        <div className="p-8 sm:p-10 text-center space-y-6 overflow-y-auto bg-gradient-to-b from-blue-50/50 via-white to-indigo-50/30 print:p-8">
          {/* Top Brand Banner */}
          <div className="border-b-2 border-blue-600 pb-5">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-600 text-white text-[11px] font-black uppercase tracking-widest shadow-sm mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>INSTANT CLOUD PRINT • FAST & SECURE</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight uppercase">
              {shopName || 'Print Shop'}
            </h1>
            <p className="text-xs sm:text-sm font-bold text-blue-700 mt-1">
              Shop Code: <span className="font-mono bg-blue-100 px-2 py-0.5 rounded-md">{shopCode}</span> • UPI: {upiId || `${shopCode.toLowerCase()}@upi`}
            </p>
          </div>

          {/* Headline for Customers */}
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 leading-snug">
              {lang === 'hi' ? 'व्हाट्सएप पर भेजने की ज़रूरत नहीं!' : 'No Need to Send on WhatsApp!'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 font-semibold">
              {lang === 'hi'
                ? 'कैमरे से QR कोड स्कैन करें, फाइल अपलोड करें और 5 सेकंड में प्रिंट पाएं'
                : 'Scan with your phone camera, upload file & collect print in 5 seconds'}
            </p>
          </div>

          {/* High-Resolution QR Code */}
          <div className="relative inline-block p-4 sm:p-5 bg-white rounded-3xl border-4 border-blue-600 shadow-xl ring-4 ring-blue-100">
            <img
              src={qrImageUrl}
              alt="Scan to Print QR Code"
              className="w-52 h-52 sm:w-60 sm:h-60 mx-auto rounded-xl object-contain"
            />
            <div className="absolute inset-x-0 -bottom-3 flex justify-center">
              <span className="px-4 py-1 rounded-full bg-slate-900 text-white font-mono text-[10px] font-extrabold uppercase tracking-wider shadow">
                Scan with Any UPI / Camera App
              </span>
            </div>
          </div>

          <div className="text-[11px] font-mono text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-1.5 break-all max-w-md mx-auto">
            {qrPortalUrl}
          </div>

          {/* 3 Steps Instructions */}
          <div className="grid grid-cols-3 gap-3 text-left pt-3">
            <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-black text-xs mb-2">
                1
              </div>
              <span className="font-extrabold text-xs text-slate-900 block">
                {lang === 'hi' ? 'QR स्कैन करें' : 'Scan QR'}
              </span>
              <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                {lang === 'hi' ? 'फोन के कैमरे से स्कैन करें' : 'Open camera or scanner'}
              </span>
            </div>

            <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xs mb-2">
                2
              </div>
              <span className="font-extrabold text-xs text-slate-900 block">
                {lang === 'hi' ? 'फाइल चुनें' : 'Upload File'}
              </span>
              <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                {lang === 'hi' ? 'PDF, फोटो या एडमिट कार्ड' : 'Select PDF or images'}
              </span>
            </div>

            <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-xs mb-2">
                3
              </div>
              <span className="font-extrabold text-xs text-slate-900 block">
                {lang === 'hi' ? 'प्रिंट प्राप्त करें' : 'Get Print'}
              </span>
              <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                {lang === 'hi' ? 'UPI से पे करें व प्रिंट लें' : 'Instant auto-spool print'}
              </span>
            </div>
          </div>

          {/* Zero File Retention Guarantee */}
          <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-center space-x-2 font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              {lang === 'hi'
                ? '100% प्राइवेसी गारंटी: प्रिंट निकलते ही आपकी फाइल कंप्यूटर से स्वतः डिलीट हो जाती है।'
                : '100% Privacy by Design: Your file is automatically purged from our server and shop PC upon printing.'}
            </span>
          </div>

          {/* Standee Footer */}
          <div className="text-[10px] text-slate-400 font-mono pt-2 border-t border-slate-200">
            Print Hub Pro Enterprise v2.0 • Table / Acrylic Standee Format (A4 / A5)
          </div>
        </div>
      </div>
    </div>
  );
};
