import React, { useState, useEffect } from 'react';
import {
  X,
  Eye,
  Check,
  Maximize2,
  RotateCw,
  Sliders,
  FileText,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react';

interface DocumentSheetPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'hi';
  fileItem: {
    id: string;
    name: string;
    previewUrl?: string;
    paperSize: string;
    duplex: boolean;
    color: 'BW' | 'COLOR';
  } | null;
  onSaveSettings: (
    fileId: string,
    newPaperSize: string,
    orientation: 'portrait' | 'landscape',
    fitMode: 'fit' | 'original' | 'fill'
  ) => void;
}

export const DocumentSheetPreviewModal: React.FC<DocumentSheetPreviewModalProps> = ({
  isOpen,
  onClose,
  lang,
  fileItem,
  onSaveSettings,
}) => {
  const [paperSize, setPaperSize] = useState<string>('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [fitMode, setFitMode] = useState<'fit' | 'original' | 'fill'>('fit');
  const [showMargins, setShowMargins] = useState<boolean>(true);

  useEffect(() => {
    if (fileItem) {
      setPaperSize(fileItem.paperSize || 'A4');
    }
  }, [fileItem]);

  if (!isOpen || !fileItem) return null;

  // Paper Aspect Ratio Dimensions (width / height)
  let ratio = 210 / 297; // A4 default ~ 0.707
  let paperLabel = 'A4 (210 × 297 mm)';
  if (paperSize === 'LEGAL') {
    ratio = 216 / 356; // Legal ~ 0.606
    paperLabel = 'Legal (216 × 356 mm • कचहरी/स्टैंप)';
  } else if (paperSize === 'A3') {
    ratio = 297 / 420; // A3 ~ 0.707 (Large)
    paperLabel = 'A3 (297 × 420 mm • बड़ा साइज)';
  } else if (paperSize === 'PHOTO_4X6') {
    ratio = 100 / 150; // 4x6 ~ 0.666
    paperLabel = 'Photo 4x6 (100 × 150 mm • ग्लॉसी फोटो)';
  } else if (paperSize === 'PVC_CARD') {
    ratio = 85.6 / 54; // Card ~ 1.585
    paperLabel = 'PVC Card (85.6 × 54 mm • स्मार्ट कार्ड)';
  } else if (paperSize === 'LETTER') {
    ratio = 216 / 279;
    paperLabel = 'Letter (216 × 279 mm)';
  }

  // Adjust ratio if orientation is landscape
  const effectiveRatio = orientation === 'landscape' ? 1 / ratio : ratio;

  const handleApply = () => {
    onSaveSettings(fileItem.id, paperSize, orientation, fitMode);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden animate-fade-in my-auto flex flex-col max-h-[95vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center">
              <Eye className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-tight">
                {lang === 'hi'
                  ? '📄 लाइव पेपर प्रिंट प्रीव्यू (Paper Print Preview)'
                  : '📄 Live Sheet Print Preview'}
              </h3>
              <p className="text-xs text-blue-200">
                {lang === 'hi'
                  ? 'देखें कागज पर आपका डॉक्यूमेंट कैसा छपेगा — क्या सही आ रहा है या कट रहा है'
                  : 'Check exactly how your document fits on the physical paper sheet'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white rounded-full hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 min-h-0 p-3.5 sm:p-6 overflow-y-auto flex flex-col lg:grid lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Controls Column */}
          <div className="shrink-0 lg:col-span-5 space-y-4">
            {/* File Info */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs space-y-1">
              <span className="font-bold text-slate-800 block truncate">{fileItem.name}</span>
              <span className="text-[11px] text-slate-500">
                {fileItem.color === 'COLOR' ? '🎨 Full Color Print' : '🖤 Black & White'} •{' '}
                {fileItem.duplex ? 'डबल साइडेड' : 'सिंगल साइडेड'}
              </span>
            </div>

            {/* 1. Paper Size Selector */}
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2.5">
              <label className="text-xs font-black uppercase text-slate-700 block flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>{lang === 'hi' ? '1. पेपर का साइज चुनें' : '1. Choose Paper Size'}</span>
              </label>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: 'A4', label: 'A4 (Standard)', sub: 'सामान्य डॉक्यूमेंट' },
                  { id: 'LEGAL', label: 'Legal (कचहरी/स्टैंप)', sub: 'लंबा पेपर (356mm)' },
                  { id: 'A3', label: 'A3 (बड़ा साइज)', sub: 'डबल A4 (420mm)' },
                  { id: 'PHOTO_4X6', label: 'Photo 4x6', sub: 'ग्लॉसी फोटो' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPaperSize(item.id)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      paperSize === item.id
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900 ring-2 ring-blue-500 font-bold'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="block text-xs font-bold">{item.label}</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{item.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Orientation Toggle */}
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
              <label className="text-xs font-black uppercase text-slate-700 block flex items-center space-x-1.5">
                <RotateCw className="w-4 h-4 text-indigo-600" />
                <span>{lang === 'hi' ? '2. पेपर ओरिएंटेशन' : '2. Paper Orientation'}</span>
              </label>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`p-2 rounded-xl border font-bold text-center transition ${
                    orientation === 'portrait'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  📄 {lang === 'hi' ? 'Portrait (खड़ा)' : 'Portrait (Vertical)'}
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`p-2 rounded-xl border font-bold text-center transition ${
                    orientation === 'landscape'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  📜 {lang === 'hi' ? 'Landscape (आड़ा)' : 'Landscape (Horizontal)'}
                </button>
              </div>
            </div>

            {/* 3. Paper Fitting Options */}
            <div className="p-4 bg-white border border-slate-200 rounded-2xl space-y-2">
              <label className="text-xs font-black uppercase text-slate-700 block flex items-center space-x-1.5">
                <Maximize2 className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'hi' ? '3. पेज फिटिंग (Scale to Fit)' : '3. Page Fit & Scale'}</span>
              </label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {[
                  { id: 'fit', label: 'Fit to Paper', sub: 'कोना नहीं कटेगा ⭐' },
                  { id: 'original', label: '100% Original', sub: 'हूबहू साइज' },
                  { id: 'fill', label: 'Fill Entire Page', sub: 'बिना मार्जिन' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFitMode(f.id as any)}
                    className={`p-2 rounded-xl border text-center transition ${
                      fitMode === f.id
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500 font-bold'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span className="block text-xs font-bold">{f.label}</span>
                    <span className="text-[9px] text-slate-400 block mt-0.5">{f.sub}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Safety Margins Guide Notice */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs space-y-1">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-bold text-emerald-900 flex items-center space-x-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>{lang === 'hi' ? 'प्रिंटर सेफ्टी मार्जिन दिखाएं (Safe Margins)' : 'Show Printer Safety Margins'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showMargins}
                  onChange={(e) => setShowMargins(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded"
                />
              </label>
              <p className="text-[10px] text-emerald-700 leading-tight">
                {lang === 'hi'
                  ? 'डॉटेड लाइन के अंदर रहने पर प्रिंटर के रोलर से कोई अक्षर नहीं कटता।'
                  : 'Content inside dotted lines guarantees zero text cut-off by printer rollers.'}
              </p>
            </div>
          </div>

          {/* Right Live Sheet Preview Canvas Container */}
          <div className="shrink-0 lg:col-span-7 flex flex-col items-center justify-start lg:justify-center bg-slate-100/90 rounded-2xl p-3.5 sm:p-6 border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-1.5 w-full mb-3 px-1 text-xs">
              <span className="font-black uppercase text-slate-600 flex items-center space-x-1.5">
                <Eye className="w-4 h-4 text-blue-600" />
                <span>{paperLabel}</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                {orientation.toUpperCase()} • {fitMode === 'fit' ? '100% SAFE FIT' : fitMode.toUpperCase()}
              </span>
            </div>

            {/* Simulated Physical Sheet with Shadow */}
            <div
              className="relative bg-white shadow-2xl rounded-sm border border-slate-300 overflow-hidden flex items-center justify-center transition-all duration-300"
              style={{
                width: '100%',
                maxWidth: orientation === 'landscape' ? '440px' : '320px',
                aspectRatio: `${effectiveRatio}`,
              }}
            >
              {/* Paper Watermark / Header */}
              <div className="absolute top-2 left-3 text-[9px] font-mono font-bold text-slate-300 select-none">
                {paperSize} SHEET • {orientation.toUpperCase()}
              </div>

              {/* Printer Hardware Safety Margins (Dashed Green Box) */}
              {showMargins && (
                <div className="absolute inset-3 sm:inset-4 border border-dashed border-emerald-500/70 pointer-events-none rounded-xs flex flex-col justify-between p-1 z-10">
                  <span className="text-[8px] font-mono text-emerald-700 bg-emerald-100/80 px-1 rounded self-start">
                    ✓ SAFE PRINT AREA
                  </span>
                  <span className="text-[8px] font-mono text-emerald-700 bg-emerald-100/80 px-1 rounded self-end">
                    5mm MARGIN
                  </span>
                </div>
              )}

              {/* Document Content Render */}
              {fileItem.previewUrl ? (
                <img
                  src={fileItem.previewUrl}
                  alt="Document Preview"
                  className={`max-w-full max-h-full transition-all duration-200 ${
                    fitMode === 'fit'
                      ? 'object-contain p-4'
                      : fitMode === 'fill'
                      ? 'object-cover w-full h-full'
                      : 'object-none p-2'
                  }`}
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-2">
                  <FileText className="w-12 h-12 text-slate-300 stroke-1" />
                  <span className="text-xs font-bold text-slate-600 block">{fileItem.name}</span>
                  <span className="text-[10px] text-slate-400">
                    PDF Document • Formatted for {paperSize} paper
                  </span>
                </div>
              )}
            </div>

            <div className="mt-3 text-center text-[11px] text-slate-500">
              {fitMode === 'fit' ? (
                <span className="text-emerald-700 font-bold flex items-center justify-center space-x-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'hi'
                      ? 'कागज के अनुसार परफेक्ट फिट है — कोई टेक्स्ट नहीं कटेगा!'
                      : 'Perfect fit on this paper sheet — No text cutoff!'}
                  </span>
                </span>
              ) : (
                <span className="text-amber-700 font-bold flex items-center justify-center space-x-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'hi'
                      ? 'चेक करें कि मार्जिन से बाहर कोई ज़रूरी अक्षर तो नहीं जा रहा।'
                      : 'Ensure no critical content falls outside the margin.'}
                  </span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 text-center sm:text-left font-medium">
            {lang === 'hi'
              ? `चुना गया पेपर: ${paperLabel} (${orientation})`
              : `Selected Paper: ${paperLabel} (${orientation})`}
          </div>

          <div className="flex items-center space-x-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold text-xs transition shrink-0"
            >
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition flex items-center justify-center space-x-2"
            >
              <Check className="w-4 h-4" />
              <span>
                {lang === 'hi' ? '✓ यह पेपर सेटिंग लागू करें 🚀' : 'Apply Paper Settings 🚀'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
