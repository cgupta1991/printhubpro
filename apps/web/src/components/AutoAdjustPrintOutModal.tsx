import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  UploadCloud,
  Check,
  RefreshCw,
  Sparkles,
  Eye,
  RotateCw,
  ShieldCheck,
  Crop,
  Sliders,
  FileText,
  Maximize2,
} from 'lucide-react';
import {
  MM_TO_PX_300DPI,
  getPhysicalPaper300Dpi,
  loadHtmlImage,
  processImageWithStats,
  stampJpeg300Dpi,
} from '../utils/canvasPrintUtils';

export interface AutoAdjustedPrintOutResult {
  file: File;
  fileId?: string;
  originalName: string;
  pageCount: number;
  paperSize: string;
  colorMode: 'BW' | 'COLOR';
  duplex: boolean;
  copies: number;
  lamination: boolean;
  isImage: boolean;
  previewUrl?: string;
  detectedOrientation: 'portrait' | 'landscape';
  enhancementDetails: string;
}

interface AutoAdjustPrintOutModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'hi';
  shopCode?: string;
  printOutBwPrice?: number;
  printOutColorPrice?: number;
  photo4x6Price?: number;
  laminationPrice?: number;
  onAddAutoAdjustedFile: (result: AutoAdjustedPrintOutResult) => Promise<void>;
}

export const AutoAdjustPrintOutModal: React.FC<AutoAdjustPrintOutModalProps> = ({
  isOpen,
  onClose,
  lang,
  shopCode,
  printOutBwPrice = 5,
  printOutColorPrice = 12,
  photo4x6Price = 30,
  laminationPrice = 20,
  onAddAutoAdjustedFile,
}) => {
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [rawImageUrl, setRawImageUrl] = useState<string | null>(null);
  const [isImageFile, setIsImageFile] = useState<boolean>(false);

  // Print Options
  const [paperSize, setPaperSize] = useState<'A4' | 'LEGAL' | 'A3' | 'LETTER' | 'PHOTO_4X6'>('A4');
  const [orientationMode, setOrientationMode] = useState<'AUTO' | 'PORTRAIT' | 'LANDSCAPE'>('AUTO');
  const [resolvedOrientation, setResolvedOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [colorMode, setColorMode] = useState<'BW' | 'COLOR'>('BW');
  const [duplex, setDuplex] = useState<boolean>(false);
  const [copies, setCopies] = useState<number>(1);
  const [lamination, setLamination] = useState<boolean>(false);

  // Smart Auto-Adjust Controls (No preset auto-selected until user picks one)
  const [autoTrim, setAutoTrim] = useState<boolean>(true);
  const [cleanMode, setCleanMode] = useState<'document_clean' | 'vibrant_color' | 'xerox_bw' | 'none'>('none');
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [fineAngleDeg, setFineAngleDeg] = useState<number>(0);
  const [showMargins, setShowMargins] = useState<boolean>(true);
  const [safePaddingMm, setSafePaddingMm] = useState<number>(7); // 7mm safe margin

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [detectedPageCount, setDetectedPageCount] = useState<number>(1);
  const [serverAdjustedData, setServerAdjustedData] = useState<any | null>(null);
  const [croppedPercent, setCroppedPercent] = useState<number>(0);
  const [autoSkewDeg, setAutoSkewDeg] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setRawFile(null);
      setRawImageUrl(null);
      setIsImageFile(false);
      setPreviewDataUrl(null);
      setServerAdjustedData(null);
      setDetectedPageCount(1);
      setCroppedPercent(0);
      setAutoSkewDeg(0);
      setCleanMode('none');
      setRotationDeg(0);
      setFineAngleDeg(0);
      setDuplex(false);
      setCopies(1);
      setLamination(false);
    }
  }, [isOpen]);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRawFile(file);
    setRotationDeg(0);
    setFineAngleDeg(0);
    setServerAdjustedData(null);

    const isImg =
      file.type.startsWith('image/') ||
      /\.(jpg|jpeg|png|webp|bmp|gif)$/i.test(file.name);
    setIsImageFile(isImg);

    if (isImg) {
      const url = URL.createObjectURL(file);
      setRawImageUrl(url);
      setDetectedPageCount(1);
    } else {
      setRawImageUrl(null);
      await runServerAutoAdjust(file, paperSize, orientationMode);
    }
  };

  const runServerAutoAdjust = async (
    file: File,
    targetPaper: string,
    targetOri: string
  ) => {
    setIsProcessing(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('paperSize', targetPaper);
      fd.append('orientation', targetOri);
      fd.append('autoCrop', String(autoTrim));
      const url = shopCode
        ? `/api/v1/public/auto-adjust-file?shopCode=${encodeURIComponent(shopCode)}`
        : '/api/v1/public/auto-adjust-file';

      const res = await fetch(url, { method: 'POST', body: fd });
      const json = await res.json();
      if (json.success && json.data) {
        setServerAdjustedData(json.data);
        setDetectedPageCount(json.data.pageCount || 1);
        setCroppedPercent(json.data.removedAreaPercent || 0);
        setResolvedOrientation(
          json.data.detectedOrientation === 'LANDSCAPE' ? 'landscape' : 'portrait'
        );
      }
    } catch (err) {
      console.error('Server auto-adjust error:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Re-run server adjust when PDF/doc paper, orientation, or autoCrop changes
  useEffect(() => {
    if (rawFile && !isImageFile) {
      runServerAutoAdjust(rawFile, paperSize, orientationMode);
    }
  }, [paperSize, orientationMode, autoTrim]);

  // Re-render 300 DPI calibrated canvas for Image files
  useEffect(() => {
    if (!rawImageUrl || !isImageFile) return;
    renderImageSheet();
  }, [
    rawImageUrl,
    isImageFile,
    paperSize,
    orientationMode,
    colorMode,
    autoTrim,
    cleanMode,
    rotationDeg,
    fineAngleDeg,
    showMargins,
    safePaddingMm,
  ]);

  const renderImageSheet = async () => {
    if (!rawImageUrl) return;
    try {
      const img = await loadHtmlImage(rawImageUrl);
      const res = processImageWithStats(img, {
        autoTrim,
        rotationDeg,
        fineAngleDeg,
        cleanMode,
      });
      const processed = res.canvas;
      setCroppedPercent(res.cropped ? res.removedAreaPercent : 0);
      setAutoSkewDeg(res.detectedSkewDeg || 0);

      // Grayscale preview if B&W mode chosen
      if (colorMode === 'BW' && cleanMode !== 'xerox_bw') {
        const pCtx = processed.getContext('2d');
        if (pCtx) {
          try {
            const idata = pCtx.getImageData(0, 0, processed.width, processed.height);
            const d = idata.data;
            for (let i = 0; i < d.length; i += 4) {
              const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
              d[i] = lum;
              d[i + 1] = lum;
              d[i + 2] = lum;
            }
            pCtx.putImageData(idata, 0, 0);
          } catch (_) {}
        }
      }

      // Auto-Detect Orientation (Portrait vs Landscape)
      let finalOri: 'portrait' | 'landscape' = 'portrait';
      if (orientationMode === 'LANDSCAPE') finalOri = 'landscape';
      else if (orientationMode === 'PORTRAIT') finalOri = 'portrait';
      else {
        finalOri = processed.width > processed.height * 1.06 ? 'landscape' : 'portrait';
      }
      setResolvedOrientation(finalOri);

      const sheetSpec = getPhysicalPaper300Dpi(paperSize, finalOri);
      const sheetCanvas = document.createElement('canvas');
      sheetCanvas.width = sheetSpec.widthPx;
      sheetCanvas.height = sheetSpec.heightPx;
      const ctx = sheetCanvas.getContext('2d');
      if (!ctx) return;

      // Pure white paper sheet
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, sheetCanvas.width, sheetCanvas.height);

      const padPx = Math.round(safePaddingMm * MM_TO_PX_300DPI);
      const maxW = Math.max(40, sheetCanvas.width - padPx * 2);
      const maxH = Math.max(40, sheetCanvas.height - padPx * 2);

      // Proportional zero-cut scale-to-fit inside safe printable box
      const scale = Math.min(maxW / processed.width, maxH / processed.height);
      const drawW = Math.round(processed.width * scale);
      const drawH = Math.round(processed.height * scale);
      const drawX = Math.round((sheetCanvas.width - drawW) / 2);
      const drawY = Math.round((sheetCanvas.height - drawH) / 2);

      ctx.drawImage(processed, drawX, drawY, drawW, drawH);

      if (showMargins) {
        ctx.save();
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 10]);
        ctx.strokeRect(padPx, padPx, maxW, maxH);
        ctx.restore();
      }

      const dataUrl = sheetCanvas.toDataURL('image/jpeg', 0.94);
      setPreviewDataUrl(dataUrl);
    } catch (err) {
      console.error('AutoAdjust image render error:', err);
    }
  };

  const handleConfirm = async () => {
    if (!rawFile) return;
    setIsConfirming(true);

    try {
      if (isImageFile && previewDataUrl) {
        const resp = await fetch(previewDataUrl);
        const rawBlob = await resp.blob();
        const dpiBlob = await stampJpeg300Dpi(rawBlob);
        const cleanBase = rawFile.name.replace(/\.[^.]+$/, '');
        const outFile = new File(
          [dpiBlob],
          `${cleanBase}_AutoPrint_${paperSize}_300DPI.jpg`,
          { type: 'image/jpeg' }
        );

        await onAddAutoAdjustedFile({
          file: outFile,
          originalName: outFile.name,
          pageCount: 1,
          paperSize,
          colorMode,
          duplex,
          copies,
          lamination,
          isImage: true,
          previewUrl: previewDataUrl,
          detectedOrientation: resolvedOrientation,
          enhancementDetails:
            lang === 'hi'
              ? `✨ Print Out ऑटो-एडजस्ट (${paperSize} ${resolvedOrientation}, 0% कटिंग)`
              : `✨ Print Out Auto-Adjusted (${paperSize} ${resolvedOrientation}, Zero-Cut Fit)`,
        });
      } else {
        await onAddAutoAdjustedFile({
          file: rawFile,
          fileId: serverAdjustedData?.fileId,
          originalName: rawFile.name,
          pageCount: detectedPageCount,
          paperSize,
          colorMode,
          duplex,
          copies,
          lamination,
          isImage: false,
          detectedOrientation: resolvedOrientation,
          enhancementDetails:
            lang === 'hi'
              ? `✨ Print Out ऑटो-एडजस्ट (${paperSize} ${resolvedOrientation} • ${detectedPageCount} पेज)`
              : `✨ Print Out Auto-Adjusted (${paperSize} ${resolvedOrientation} • ${detectedPageCount} Pages)`,
        });
      }
      onClose();
    } catch (err) {
      alert('Failed to prepare auto-adjusted print out');
    } finally {
      setIsConfirming(false);
    }
  };

  if (!isOpen) return null;

  const unitRate =
    paperSize === 'PHOTO_4X6'
      ? photo4x6Price
      : colorMode === 'COLOR'
      ? printOutColorPrice
      : printOutBwPrice;

  const estPrintTotal = unitRate * detectedPageCount * copies + (lamination ? laminationPrice * (duplex ? Math.ceil(detectedPageCount / 2) : detectedPageCount) * copies : 0);

  const previewRatio = (() => {
    const spec = getPhysicalPaper300Dpi(paperSize, resolvedOrientation);
    return `${spec.widthMm} / ${spec.heightMm}`;
  })();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl overflow-hidden animate-fade-in my-auto flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-violet-700 via-purple-700 to-fuchsia-700 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center">
              <Maximize2 className="w-5 h-5 text-purple-100" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black tracking-tight">
                  {lang === 'hi'
                    ? '✨ Print Out (Any File) — 100% ऑटो-एडजस्ट प्रिंट'
                    : '✨ Print Out (Any File) — Perfect Auto-Adjust'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-400 text-slate-900">
                  Auto-Fit • Zero Cutoff
                </span>
              </div>
              <p className="text-xs text-purple-100">
                {lang === 'hi'
                  ? 'कोई भी फाइल (फोटो, WhatsApp इमेज, स्क्रीनशॉट, PDF, Word, Excel, TXT) — ऑटो क्रॉप, ऑटो रोटेट व परफेक्ट मार्जिन सेट करें'
                  : 'Upload ANY file (Photo, Screenshot, PDF, DOCX, TXT) — automatically trims borders, picks orientation & scales cleanly with safe margins'}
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

        {/* Body */}
        <div className="flex-1 min-h-0 p-3.5 sm:p-6 overflow-y-auto flex flex-col lg:grid lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Left Controls */}
          <div className="shrink-0 lg:col-span-5 space-y-4">
            {/* Step 1: Pick Any File */}
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-2.5">
              <span className="text-xs font-black uppercase text-slate-700 block">
                {lang === 'hi' ? '1. कोई भी फाइल चुनें (Any File)' : '1. Choose Any File'}
              </span>
              <label className="border-2 border-dashed border-purple-300 hover:border-purple-500 bg-white hover:bg-purple-50/40 rounded-xl p-4 flex flex-col items-center justify-center cursor-pointer transition text-center">
                <UploadCloud className="w-7 h-7 text-purple-600 mb-1" />
                <span className="text-xs font-bold text-slate-800 truncate max-w-full">
                  {rawFile
                    ? `📄 ${rawFile.name}`
                    : lang === 'hi'
                    ? 'यहाँ क्लिक करें — PDF, Photo, Screenshot, Word, TXT'
                    : 'Tap to Pick File (PDF, JPG, PNG, DOCX, TXT...)'}
                </span>
                <span className="text-[10px] text-slate-400 mt-0.5">
                  {rawFile
                    ? lang === 'hi'
                      ? 'बदलने के लिए दोबारा क्लिक करें'
                      : 'Tap again to replace file'
                    : lang === 'hi'
                    ? 'हर फाइल प्रिंट के लिए ऑटो-एडजस्ट होगी'
                    : 'Auto-calibrated for zero-cut physical print'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,.bmp,.gif,.doc,.docx,.txt,.csv,.xls,.xlsx"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>
            </div>

            {/* Step 2: Paper, Color, Sides (1 Side / 2 Side) & Copies */}
            <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-black uppercase text-slate-700 flex items-center space-x-1.5">
                  <FileText className="w-3.5 h-3.5 text-purple-600" />
                  <span>{lang === 'hi' ? '2. पेपर, साइड और कलर सेटिंग' : '2. Paper, Sides & Color'}</span>
                </span>
                <span className="font-black text-purple-700 bg-purple-50 border border-purple-200 px-2.5 py-0.5 rounded-full">
                  ₹{unitRate}/{lang === 'hi' ? 'पेज' : 'pg'}
                </span>
              </div>

              {/* Paper Size */}
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'A4', label: 'A4' },
                  { id: 'LEGAL', label: 'Legal' },
                  { id: 'A3', label: 'A3 Large' },
                  { id: 'PHOTO_4X6', label: 'Photo 4×6' },
                  { id: 'LETTER', label: 'Letter' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaperSize(p.id as any)}
                    className={`py-1.5 px-2 rounded-lg border font-bold text-center transition ${
                      paperSize === p.id
                        ? 'border-purple-600 bg-purple-50 text-purple-900 ring-1 ring-purple-500'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              {/* 1 Side vs 2 Side */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDuplex(false)}
                  className={`py-2 px-3 rounded-xl border font-bold text-center transition ${
                    !duplex
                      ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-500'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  📄 {lang === 'hi' ? '1 Side (एक तरफ)' : '1 Side (Single)'}
                </button>
                <button
                  type="button"
                  onClick={() => setDuplex(true)}
                  className={`py-2 px-3 rounded-xl border font-bold text-center transition ${
                    duplex
                      ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-500'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  📑 {lang === 'hi' ? '2 Side (दोनों तरफ)' : '2 Side (Both Sides)'}
                </button>
              </div>

              {/* Color Mode & Copies */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 items-center">
                <button
                  type="button"
                  onClick={() => setColorMode('BW')}
                  className={`py-2 px-2 rounded-xl border font-bold text-center transition ${
                    colorMode === 'BW'
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  🖤 B&amp;W (₹{printOutBwPrice})
                </button>
                <button
                  type="button"
                  onClick={() => setColorMode('COLOR')}
                  className={`py-2 px-2 rounded-xl border font-bold text-center transition ${
                    colorMode === 'COLOR'
                      ? 'border-purple-600 bg-purple-600 text-white'
                      : 'border-slate-200 text-slate-700'
                  }`}
                >
                  🎨 Color (₹{printOutColorPrice})
                </button>
                <div className="col-span-2 flex items-center justify-between border border-slate-200 rounded-xl px-2.5 py-1.5 bg-slate-50">
                  <span className="text-[11px] font-bold text-slate-600">Qty / कॉपी:</span>
                  <div className="flex items-center space-x-1.5">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      disabled={copies <= 1}
                      onClick={() => setCopies((c) => Math.max(1, c - 1))}
                      className="w-8 h-8 rounded-lg bg-white border border-slate-300 text-slate-700 font-black text-base flex items-center justify-center hover:bg-slate-100 active:scale-95 transition disabled:opacity-40"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={copies}
                      onChange={(e) => setCopies(Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
                      className="w-12 h-8 text-center font-black bg-white border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={copies >= 100}
                      onClick={() => setCopies((c) => Math.min(100, c + 1))}
                      className="w-8 h-8 rounded-lg bg-purple-600 text-white font-black text-base flex items-center justify-center hover:bg-purple-700 active:scale-95 transition disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Auto-Adjust Controls */}
            <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-2.5 text-xs">
              <span className="font-black uppercase text-slate-700 flex items-center space-x-1.5">
                <Sliders className="w-3.5 h-3.5 text-purple-600" />
                <span>{lang === 'hi' ? '3. स्मार्ट ऑटो-एडजस्ट विकल्प' : '3. Auto-Adjust Calibration'}</span>
              </span>

              {/* Orientation Auto/Portrait/Landscape */}
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { id: 'AUTO', label: '⚡ Auto Ori' },
                  { id: 'PORTRAIT', label: '📄 Portrait' },
                  { id: 'LANDSCAPE', label: '📜 Landscape' },
                ].map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setOrientationMode(o.id as any)}
                    className={`py-1.5 px-2 rounded-lg border font-bold text-[11px] transition ${
                      orientationMode === o.id
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>

              {isImageFile && (
                <>
                  {/* Clean preset pills */}
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    {[
                      { id: 'document_clean', label: '🪄 Auto Clean Doc' },
                      { id: 'vibrant_color', label: '📷 Photo Vibrant' },
                      { id: 'xerox_bw', label: '🖤 Crisp Xerox' },
                      { id: 'none', label: '🖼️ Original Raw' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setCleanMode(m.id as any)}
                        className={`py-1.5 px-2 rounded-lg border font-bold text-[11px] text-left transition ${
                          cleanMode === m.id
                            ? 'border-purple-600 bg-purple-50 text-purple-900'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Rotate + Deskew */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center space-x-1"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Rotate 90°</span>
                    </button>
                    <div className="flex-1 flex items-center space-x-2">
                      <span className="text-[10px] text-slate-500 font-bold">
                        {fineAngleDeg === 0 && autoSkewDeg !== 0
                          ? `Auto ${autoSkewDeg > 0 ? '+' : ''}${autoSkewDeg}°`
                          : `Tilt: ${fineAngleDeg}°`}
                      </span>
                      <input
                        type="range"
                        min="-15"
                        max="15"
                        value={fineAngleDeg}
                        onChange={(e) => setFineAngleDeg(parseInt(e.target.value) || 0)}
                        className="flex-1 accent-purple-600"
                      />
                    </div>
                  </div>

                  <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-slate-100">
                    <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                      <Crop className="w-3.5 h-3.5 text-purple-600" />
                      <span>{lang === 'hi' ? '✂️ ऑटो-क्रॉप (टेबल/फालतू बॉर्डर हटाएं)' : '✂️ Auto-Crop Extra Area'}</span>
                      {!autoTrim ? (
                        <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                          {lang === 'hi' ? 'बंद' : 'Off'}
                        </span>
                      ) : croppedPercent > 0 ? (
                        <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                          -{croppedPercent}%
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
                          {lang === 'hi' ? '0% बॉर्डर' : '0% Edge'}
                        </span>
                      )}
                    </span>
                    <input
                      type="checkbox"
                      checked={autoTrim}
                      onChange={(e) => setAutoTrim(e.target.checked)}
                      className="w-4 h-4 rounded text-purple-600"
                    />
                  </label>
                </>
              )}

              <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-slate-100">
                <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'hi' ? 'सेफ प्रिंट मार्जिन दिखाएं' : 'Show Safe Margins'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showMargins}
                  onChange={(e) => setShowMargins(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-slate-100">
                <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{lang === 'hi' ? `लेमिनेशन भी कराएं (+₹${laminationPrice}/शीट)` : `Add Lamination (+₹${laminationPrice}/sheet)`}</span>
                </span>
                <input
                  type="checkbox"
                  checked={lamination}
                  onChange={(e) => setLamination(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500"
                />
              </label>
            </div>
          </div>

          {/* Right Preview */}
          <div className="shrink-0 lg:col-span-7 flex flex-col items-center justify-start lg:justify-center bg-slate-100/90 rounded-2xl p-3.5 sm:p-6 border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-1.5 w-full mb-3 px-1 text-xs">
              <span className="font-black uppercase text-slate-700 flex items-center space-x-1.5">
                <Eye className="w-4 h-4 text-purple-600" />
                <span>{paperSize} Auto-Adjusted Preview</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                {resolvedOrientation.toUpperCase()} • {duplex ? '2 SIDE' : '1 SIDE'} • ₹{estPrintTotal}
              </span>
            </div>

            {isProcessing ? (
              <div className="flex flex-col items-center space-y-2 text-slate-500 py-12">
                <RefreshCw className="w-8 h-8 animate-spin text-purple-600" />
                <span className="text-xs font-bold">
                  {lang === 'hi' ? 'फाइल को पेपर साइज पर ऑटो-एडजस्ट किया जा रहा है...' : 'Calibrating file dimensions & margins...'}
                </span>
              </div>
            ) : rawFile && isImageFile && previewDataUrl ? (
              <div
                className="relative bg-white shadow-2xl rounded-sm border border-slate-300 overflow-hidden flex items-center justify-center p-1"
                style={{
                  width: '100%',
                  maxWidth: resolvedOrientation === 'landscape' ? '440px' : '330px',
                  aspectRatio: previewRatio,
                }}
              >
                <img
                  src={previewDataUrl}
                  alt="Auto Adjusted Sheet"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : rawFile && !isImageFile ? (
              <div
                className="relative bg-white shadow-2xl rounded-sm border border-slate-300 overflow-hidden flex flex-col items-center justify-center p-6 text-center space-y-3"
                style={{
                  width: '100%',
                  maxWidth: resolvedOrientation === 'landscape' ? '420px' : '310px',
                  aspectRatio: previewRatio,
                }}
              >
                {showMargins && (
                  <div className="absolute inset-4 border-2 border-dashed border-emerald-500/70 pointer-events-none rounded-xs" />
                )}
                <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <FileText className="w-8 h-8" />
                </div>
                <span className="font-black text-xs text-slate-800 break-all px-4">
                  {rawFile.name}
                </span>
                <div className="space-y-1 text-[11px] text-slate-600">
                  <span className="block font-bold text-emerald-700">
                    ✓ {detectedPageCount} {detectedPageCount > 1 ? 'Pages' : 'Page'} Calibrated to {paperSize}
                  </span>
                  <span className="block text-slate-400">
                    {lang === 'hi'
                      ? 'ऑटो-स्केल्ड • 6.35mm सेफ मार्जिन • 0% कटिंग'
                      : 'Auto-Scaled • 6.35mm Safe Margins • 0% Cutoff'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full max-w-sm aspect-[1/1.414] bg-white rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <Printer className="w-12 h-12 text-slate-300 mb-2 stroke-1" />
                <p className="text-xs font-bold text-slate-600">
                  {lang === 'hi' ? 'कोई भी फाइल अपलोड करें (Print Out Any File)' : 'Upload Any File to Auto-Adjust'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {lang === 'hi'
                    ? 'टेढ़ी फोटो, स्क्रीनशॉट, PDF या डॉक्यूमेंट — हर एक चीज परफेक्ट प्रिंट होगी!'
                    : 'Mobile snaps, screenshots, PDFs, Word or text — everything fits perfectly.'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 text-center sm:text-left font-medium">
            {rawFile
              ? lang === 'hi'
                ? `✅ ${paperSize} (${resolvedOrientation}) • ${duplex ? '2 Side' : '1 Side'} • कुल अनुमानित: ₹${estPrintTotal}`
                : `✅ ${paperSize} (${resolvedOrientation}) • ${duplex ? '2 Side' : '1 Side'} • Est: ₹${estPrintTotal}`
              : lang === 'hi'
              ? '⚠️ कृपया पहले कोई फाइल चुनें'
              : '⚠️ Please pick any file first'}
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
              disabled={!rawFile || isProcessing || isConfirming}
              onClick={handleConfirm}
              className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-600 hover:from-purple-700 hover:to-fuchsia-700 disabled:opacity-50 text-white font-black text-xs shadow-md transition flex items-center justify-center space-x-2"
            >
              {isConfirming ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>
                {lang === 'hi' ? `Print Out जोड़ें (₹${estPrintTotal}) 🚀` : `Add Auto-Adjusted Print (₹${estPrintTotal}) 🚀`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
