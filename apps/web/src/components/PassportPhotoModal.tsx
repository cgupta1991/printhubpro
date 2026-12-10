import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Camera,
  UploadCloud,
  Check,
  RefreshCw,
  Sparkles,
  Grid,
  Palette,
  Eye,
  Sliders,
  FileText,
  Maximize2,
} from 'lucide-react';
import {
  processImageWithStats,
  computePassportGridSpec,
  PASSPORT_PHOTO_SPECS,
  PassportPhotoSizeId,
  stampJpeg300Dpi,
} from '../utils/canvasPrintUtils';

export type PassportPaperSize =
  | 'PHOTO_4X6'
  | 'PHOTO_5X7'
  | 'A4'
  | 'LETTER'
  | 'LEGAL'
  | 'A3';

const PAPER_SIZE_OPTIONS: Array<{
  id: PassportPaperSize;
  name: string;
  subEn: string;
  subHi: string;
  shortLabel: string;
}> = [
  { id: 'PHOTO_4X6', name: 'Photo 4×6', subEn: '4×6 Glossy ⭐', subHi: '4×6 फोटो पेपर ⭐', shortLabel: '4×6 Photo' },
  { id: 'PHOTO_5X7', name: 'Photo 5×7', subEn: '5×7 Studio', subHi: '5×7 स्टूडियो पेपर', shortLabel: '5×7 Photo' },
  { id: 'A4', name: 'A4 Sheet', subEn: '210 × 297 mm', subHi: 'पूरा A4 साइज', shortLabel: 'A4 Glossy' },
  { id: 'LETTER', name: 'Letter', subEn: '8.5 × 11 Inch', subHi: '8.5 × 11 इंच', shortLabel: 'Letter' },
  { id: 'LEGAL', name: 'Legal', subEn: '8.5 × 14 Inch', subHi: '8.5 × 14 इंच', shortLabel: 'Legal' },
  { id: 'A3', name: 'A3 Mega', subEn: '297 × 420 mm', subHi: 'बड़ा A3 साइज', shortLabel: 'A3 Large' },
];

interface PassportPhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'hi';
  onAddPassportSheet: (
    file: File,
    previewUrl: string,
    layoutCount: number,
    paperSize: string,
    photoSizeLabel?: string
  ) => void;
}

export const PassportPhotoModal: React.FC<PassportPhotoModalProps> = ({
  isOpen,
  onClose,
  lang,
  onAddPassportSheet,
}) => {
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [paperSize, setPaperSize] = useState<PassportPaperSize>('PHOTO_4X6');
  const [photoSizeId, setPhotoSizeId] = useState<PassportPhotoSizeId>('2X2_INCH');
  const [layoutCount, setLayoutCount] = useState<number>(() =>
    computePassportGridSpec('PHOTO_4X6', '2X2_INCH').maxPhotos
  );
  const [bgColorPreset, setBgColorPreset] = useState<'WHITE' | 'BLUE' | 'GRAY' | 'ORIGINAL'>('WHITE');
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(0);
  const [showCutLines] = useState<boolean>(true);
  const [showMargins] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  const photoSpec = PASSPORT_PHOTO_SPECS[photoSizeId] || PASSPORT_PHOTO_SPECS['2X2_INCH'];
  const gridSpec = useMemo(
    () => computePassportGridSpec(paperSize, photoSizeId, layoutCount),
    [paperSize, photoSizeId, layoutCount]
  );
  const activePaperMeta = useMemo(
    () => PAPER_SIZE_OPTIONS.find((p) => p.id === paperSize) || PAPER_SIZE_OPTIONS[0],
    [paperSize]
  );

  // Reset when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPhotoUrl(null);
      setPreviewDataUrl(null);
      setPaperSize('PHOTO_4X6');
      setPhotoSizeId('2X2_INCH');
      setLayoutCount(computePassportGridSpec('PHOTO_4X6', '2X2_INCH').maxPhotos);
      setBrightness(0);
      setContrast(0);
    }
  }, [isOpen]);

  const handlePaperSizeChange = (nextPaper: PassportPaperSize) => {
    const nextGrid = computePassportGridSpec(nextPaper, photoSizeId);
    setPaperSize(nextPaper);
    setLayoutCount(nextGrid.maxPhotos);
  };

  const handlePhotoSizeChange = (nextSize: PassportPhotoSizeId) => {
    const nextGrid = computePassportGridSpec(paperSize, nextSize);
    setPhotoSizeId(nextSize);
    setLayoutCount(nextGrid.maxPhotos);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPhotoUrl((prev) => {
      if (prev && prev.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(prev);
        } catch (_) {}
      }
      return url;
    });
  };

  useEffect(() => {
    if (!photoUrl) {
      setPreviewDataUrl(null);
      return;
    }

    let cancelled = false;

    const renderPassportSheet = async () => {
      const grid = computePassportGridSpec(paperSize, photoSizeId, layoutCount);
      const spec = PASSPORT_PHOTO_SPECS[photoSizeId] || PASSPORT_PHOTO_SPECS['2X2_INCH'];

      const canvas = document.createElement('canvas');
      canvas.width = grid.sheetW;
      canvas.height = grid.sheetH;
      const ctx = canvas.getContext('2d');
      if (!ctx || cancelled) return;

      // Sheet background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Header + Safe margins only when there is breathing room (not borderless 4x6 6x 2x2")
      if (grid.showHeaderFooter) {
        const headerFont = grid.sheetW >= 2400 ? 34 : 24;
        ctx.fillStyle = '#64748B';
        ctx.font = `bold ${headerFont}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(
          `PASSPORT STUDIO (${spec.shortLabel}) • ${grid.activeCount} COPIES • ${activePaperMeta.name.toUpperCase()}`,
          canvas.width / 2,
          grid.sheetW >= 2400 ? 64 : 52
        );

        if (showMargins) {
          ctx.save();
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = grid.sheetW >= 2400 ? 3 : 2;
          ctx.setLineDash([10, 10]);
          const mx = Math.max(24, Math.min(48, Math.round(grid.startX * 0.55)));
          const topY = grid.sheetW >= 2400 ? 86 : 72;
          const botPad = grid.sheetW >= 2400 ? 155 : 125;
          ctx.strokeRect(mx, topY, grid.sheetW - 2 * mx, grid.sheetH - botPad);
          ctx.restore();
        }
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = photoUrl;
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
      });
      if (cancelled) return;

      // Exact @300 DPI single tile (e.g. 600x600 px for 2x2 inch)
      const { photoW, photoH } = grid;
      const singleCanvas = document.createElement('canvas');
      singleCanvas.width = photoW;
      singleCanvas.height = photoH;
      const sCtx = singleCanvas.getContext('2d');
      if (!sCtx) return;

      let fillBg = '#FFFFFF';
      if (bgColorPreset === 'BLUE') fillBg = '#93C5FD';
      if (bgColorPreset === 'GRAY') fillBg = '#E2E8F0';
      sCtx.fillStyle = fillBg;
      sCtx.fillRect(0, 0, photoW, photoH);

      // Smart Auto-Trim only if dead scan margin >= 10% (keeps studio backdrop intact)
      const preCrop = processImageWithStats(img, { autoTrim: true, cleanMode: 'none' });
      const sourceImg: CanvasImageSource =
        preCrop.cropped && preCrop.removedAreaPercent >= 10 ? preCrop.canvas : img;

      const srcW =
        sourceImg instanceof HTMLCanvasElement ? sourceImg.width : img.naturalWidth || img.width;
      const srcH =
        sourceImg instanceof HTMLCanvasElement ? sourceImg.height : img.naturalHeight || img.height;
      const srcRatio = srcW / Math.max(1, srcH);
      const targetRatio = photoW / Math.max(1, photoH);

      let sx = 0;
      let sy = 0;
      let sw = srcW;
      let sh = srcH;

      if (srcRatio > targetRatio) {
        sw = srcH * targetRatio;
        sx = (srcW - sw) / 2;
      } else {
        sh = srcW / targetRatio;
        sy = (srcH - sh) * 0.15;
      }

      sCtx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, photoW, photoH);

      // Brightness & Contrast (skipped at 0/0 to keep natural colors untouched)
      if (brightness !== 0 || contrast !== 0) {
        try {
          const imgData = sCtx.getImageData(0, 0, photoW, photoH);
          const data = imgData.data;
          const cFactor = (259 * (contrast + 255)) / (255 * (259 - contrast));

          for (let i = 0; i < data.length; i += 4) {
            let r = data[i];
            let g = data[i + 1];
            let b = data[i + 2];

            r = cFactor * (r - 128) + 128 + brightness;
            g = cFactor * (g - 128) + 128 + brightness;
            b = cFactor * (b - 128) + 128 + brightness;

            data[i] = Math.min(255, Math.max(0, r));
            data[i + 1] = Math.min(255, Math.max(0, g));
            data[i + 2] = Math.min(255, Math.max(0, b));
          }
          sCtx.putImageData(imgData, 0, 0);
        } catch (_) {}
      }

      // Tile exact physical tiles across selected paper size
      let placedCount = 0;
      for (let r = 0; r < grid.usedRows; r++) {
        for (let c = 0; c < grid.usedCols; c++) {
          if (placedCount >= grid.activeCount) break;

          const x = grid.startX + c * (photoW + grid.gapX);
          const y = grid.startY + r * (photoH + grid.gapY);

          ctx.drawImage(singleCanvas, x, y);

          if (showCutLines) {
            ctx.save();
            ctx.strokeStyle = grid.gapX >= 4 && grid.gapY >= 4 ? '#94A3B8' : 'rgba(148, 163, 184, 0.72)';
            ctx.lineWidth = grid.sheetW >= 2400 ? 2 : 1.5;
            ctx.setLineDash([6, 6]);
            if (grid.gapX >= 4 && grid.gapY >= 4) {
              ctx.strokeRect(x - 2, y - 2, photoW + 4, photoH + 4);
            } else {
              ctx.strokeRect(x + 0.5, y + 0.5, photoW - 1, photoH - 1);
            }
            ctx.restore();
          }

          placedCount++;
        }
      }

      if (grid.showHeaderFooter) {
        const footerFont = grid.sheetW >= 2400 ? 24 : 18;
        ctx.fillStyle = '#94A3B8';
        ctx.font = `${footerFont}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(
          `Print @ 300 DPI (No Fit-to-Page Scaling) • Exact ${spec.shortLabel} on ${activePaperMeta.name}`,
          canvas.width / 2,
          canvas.height - (grid.sheetW >= 2400 ? 34 : 26)
        );
      }

      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      if (!cancelled) {
        setPreviewDataUrl(dataUrl);
      }
    };

    renderPassportSheet().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    photoUrl,
    paperSize,
    photoSizeId,
    layoutCount,
    bgColorPreset,
    brightness,
    contrast,
    showCutLines,
    showMargins,
    activePaperMeta.name,
  ]);

  const handleConfirmAndAdd = async () => {
    if (!previewDataUrl) return;
    setIsGenerating(true);

    try {
      const response = await fetch(previewDataUrl);
      const rawBlob = await response.blob();
      const stampedBlob = await stampJpeg300Dpi(rawBlob);
      const filename = `Passport_${gridSpec.activeCount}x_${photoSizeId}_${paperSize}_${Date.now()}.jpg`;
      const file = new File([stampedBlob], filename, { type: 'image/jpeg' });
      onAddPassportSheet(
        file,
        previewDataUrl,
        gridSpec.activeCount,
        paperSize,
        photoSpec.shortLabel
      );
      onClose();
    } catch (err) {
      alert('Error creating passport sheet');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl overflow-hidden animate-fade-in my-auto flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center">
              <Camera className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black tracking-tight">
                {lang === 'hi' ? '📸 1-क्लिक पासपोर्ट फोटो मेकर' : '📸 1-Click Passport Photo Studio'}
              </h3>
              <p className="text-xs text-emerald-100">
                {lang === 'hi'
                  ? `कागज का साइज चुनें (${photoSpec.shortLabel} साइज के हिसाब से फोटो अपने आप सेट होगी)`
                  : `Auto-tiling exact ${photoSpec.shortLabel} photos across any paper size`}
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

        {/* Content Body */}
        <div className="flex-1 min-h-0 p-3.5 sm:p-6 overflow-y-auto flex flex-col lg:grid lg:grid-cols-12 gap-5 sm:gap-6">
          {/* Left Controls */}
          <div className="shrink-0 lg:col-span-5 space-y-4">
            {/* 1. Paper Size Selector */}
            <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-2.5">
              <label className="text-xs font-black uppercase text-slate-700 block flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>{lang === 'hi' ? '1. कागज का साइज चुनें (Paper Size)' : '1. Output Paper Size'}</span>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {PAPER_SIZE_OPTIONS.map((p) => {
                  const cap = computePassportGridSpec(p.id, photoSizeId).maxPhotos;
                  const isSelected = paperSize === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`passport-paper-${p.id}`}
                      onClick={() => handlePaperSizeChange(p.id)}
                      className={`p-2 rounded-xl border text-left transition ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-500 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="block text-[11px] font-bold truncate">{p.name}</span>
                        <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-full shrink-0">
                          {cap}x
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 block mt-0.5 truncate">
                        {lang === 'hi' ? p.subHi : p.subEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Photo Cut Size selector (2x2 Inch Default) */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                    <Maximize2 className="w-3 h-3 text-emerald-600" />
                    <span>{lang === 'hi' ? 'फोटो कट साइज' : 'Photo Size Standard'}</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {photoSpec.widthMm}×{photoSpec.heightMm}mm
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {(['2X2_INCH', '35X45_MM', '20X25_MM'] as PassportPhotoSizeId[]).map((sid) => {
                    const s = PASSPORT_PHOTO_SPECS[sid];
                    const active = photoSizeId === sid;
                    return (
                      <button
                        key={sid}
                        type="button"
                        data-testid={`passport-size-${sid}`}
                        onClick={() => handlePhotoSizeChange(sid)}
                        className={`py-1.5 px-2 rounded-lg border font-bold transition truncate ${
                          active
                            ? 'border-teal-600 bg-teal-50 text-teal-900 ring-1 ring-teal-500'
                            : 'border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        {s.shortLabel}{sid === '2X2_INCH' ? ' ⭐' : ''}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Upload Area */}
            <div className="border border-slate-200 rounded-2xl p-3 bg-slate-50/60">
              <span className="text-xs font-black uppercase tracking-wider text-slate-700 block mb-2">
                {lang === 'hi' ? '2. अपनी फोटो या सेल्फी चुनें' : '2. Upload Photo or Selfie'}
              </span>

              {photoUrl ? (
                <div
                  className="relative rounded-xl overflow-hidden border border-slate-300 max-w-[130px] mx-auto bg-slate-900 group shadow-md"
                  style={{ aspectRatio: `${gridSpec.photoW} / ${gridSpec.photoH}` }}
                >
                  <img src={photoUrl} alt="Passport source" className="w-full h-full object-cover" />
                  <label className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold cursor-pointer transition">
                    <span>{lang === 'hi' ? 'बदलें' : 'Change'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                </div>
              ) : (
                <label className="border-2 border-dashed border-emerald-300 hover:border-emerald-500 bg-white hover:bg-emerald-50/50 rounded-xl py-6 flex flex-col items-center justify-center cursor-pointer transition text-center px-4">
                  <UploadCloud className="w-7 h-7 text-emerald-600 mb-1" />
                  <span className="text-xs font-bold text-slate-800">
                    {lang === 'hi' ? 'सेल्फी या फोटो अपलोड करें' : 'Upload Selfie / Photo'}
                  </span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
              )}
            </div>

            {/* Layout Copies Count */}
            <div className="p-3 bg-white border border-slate-200 rounded-2xl">
              <label className="text-xs font-black uppercase text-slate-700 block mb-2 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <Grid className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'hi' ? '3. कितनी फोटो चाहिए?' : '3. Photo Grid Count'}</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {gridSpec.usedCols}×{gridSpec.usedRows} ({gridSpec.orientation === 'landscape' ? 'Landscape' : 'Portrait'})
                </span>
              </label>
              <div
                className="grid gap-2"
                style={{ gridTemplateColumns: `repeat(${Math.max(1, gridSpec.presets.length)}, minmax(0, 1fr))` }}
              >
                {gridSpec.presets.map((cnt) => {
                  const isMax = cnt === gridSpec.maxPhotos;
                  const isActive = gridSpec.activeCount === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      data-testid={`passport-count-${cnt}`}
                      onClick={() => setLayoutCount(cnt)}
                      className={`py-2 px-1 text-center rounded-xl border text-xs font-bold transition ${
                        isActive
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500'
                          : 'border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="block">{cnt} Photos</span>
                      <span className="text-[10px] text-slate-400 font-normal">
                        {isMax ? (lang === 'hi' ? 'फुल शीट ⭐' : 'Full Sheet ⭐') : `${photoSpec.shortLabel}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Studio Background Presets */}
            <div className="p-3 bg-white border border-slate-200 rounded-2xl">
              <label className="text-xs font-black uppercase text-slate-700 block mb-2 flex items-center space-x-1.5">
                <Palette className="w-3.5 h-3.5 text-teal-600" />
                <span>{lang === 'hi' ? '4. बैकग्राउंड रंग (Background Color)' : '4. Studio Background'}</span>
              </label>
              <div className="grid grid-cols-4 gap-2 text-center text-xs">
                {[
                  { id: 'WHITE', label: 'White', color: 'bg-white border-slate-300' },
                  { id: 'BLUE', label: 'Blue', color: 'bg-blue-300 border-blue-400' },
                  { id: 'GRAY', label: 'Gray', color: 'bg-slate-300 border-slate-400' },
                  { id: 'ORIGINAL', label: 'Original', color: 'bg-gradient-to-tr from-amber-200 to-rose-200 border-slate-300' },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setBgColorPreset(bg.id as any)}
                    className={`p-2 rounded-xl border flex flex-col items-center justify-center space-y-1 transition ${
                      bgColorPreset === bg.id
                        ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded-full border shadow-inner ${bg.color}`} />
                    <span className="text-[10px] font-bold text-slate-700">{bg.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Brightness & Contrast */}
            <div className="p-3 bg-white border border-slate-200 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 flex items-center space-x-1">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>{lang === 'hi' ? 'चेहरा ब्राइट करें' : 'Face Brightness'}</span>
                </span>
                <span className="font-mono text-slate-500">{brightness}</span>
              </div>
              <input
                type="range"
                min="-30"
                max="50"
                value={brightness}
                onChange={(e) => setBrightness(parseInt(e.target.value))}
                className="w-full accent-emerald-600"
              />

              <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100">
                <span className="font-bold text-slate-700 flex items-center space-x-1">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{lang === 'hi' ? 'कंट्रास्ट (बाल व आंखें साफ़)' : 'Contrast'}</span>
                </span>
                <span className="font-mono text-slate-500">{contrast}</span>
              </div>
              <input
                type="range"
                min="-20"
                max="40"
                value={contrast}
                onChange={(e) => setContrast(parseInt(e.target.value))}
                className="w-full accent-emerald-600"
              />
            </div>
          </div>

          {/* Right Live Preview Column */}
          <div className="shrink-0 lg:col-span-7 flex flex-col items-center justify-start lg:justify-center bg-slate-100/90 rounded-2xl p-3.5 sm:p-6 border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-1.5 w-full mb-3 px-1 text-xs">
              <span className="font-black uppercase text-slate-600 flex items-center space-x-1.5">
                <Eye className="w-4 h-4 text-emerald-600" />
                <span>{activePaperMeta.name} Sheet ({gridSpec.usedCols}×{gridSpec.usedRows})</span>
              </span>
              <span
                data-testid="passport-preview-badge"
                className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full"
              >
                {gridSpec.activeCount} PHOTOS • {photoSpec.shortLabel} @ 300 DPI
              </span>
            </div>

            {previewDataUrl ? (
              <div
                className="relative bg-white shadow-2xl rounded-sm border border-slate-300 overflow-hidden flex items-center justify-center p-2"
                style={{
                  width: '100%',
                  maxWidth: gridSpec.orientation === 'landscape' ? '420px' : '340px',
                  aspectRatio: `${gridSpec.sheetW} / ${gridSpec.sheetH}`,
                }}
              >
                <img
                  src={previewDataUrl}
                  alt="Passport Sheet Preview"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div
                className="w-full max-w-sm bg-white rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-center p-6 text-slate-400"
                style={{ aspectRatio: `${gridSpec.sheetW} / ${gridSpec.sheetH}` }}
              >
                <Camera className="w-12 h-12 text-slate-300 mb-2 stroke-1" />
                <p className="text-xs font-bold text-slate-500">
                  {lang === 'hi' ? 'कृपया बाईं तरफ से सेल्फी या फोटो चुनें' : 'Select a selfie or photo on the left'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {lang === 'hi'
                    ? `${activePaperMeta.name} पर ${gridSpec.activeCount} × ${photoSpec.shortLabel} फोटो लाइव दिखेगी`
                    : `${gridSpec.activeCount} × ${photoSpec.shortLabel} layout on ${activePaperMeta.name}`}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 text-center sm:text-left">
            {photoUrl
              ? (lang === 'hi'
                  ? `✅ ${gridSpec.activeCount} (${photoSpec.shortLabel}) फोटो तैयार • ${activePaperMeta.name} (${gridSpec.sheetW}×${gridSpec.sheetH})`
                  : `✅ ${gridSpec.activeCount} × ${photoSpec.shortLabel} Ready on ${activePaperMeta.name}`)
              : (lang === 'hi' ? '⚠️ कृपया पहले अपनी फोटो अपलोड करें' : '⚠️ Please upload a photo')}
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
              disabled={!photoUrl || isGenerating}
              onClick={handleConfirmAndAdd}
              data-testid="passport-confirm-btn"
              className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white font-black text-xs shadow-md transition flex items-center justify-center space-x-2"
            >
              {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>
                {lang === 'hi'
                  ? `📸 ${gridSpec.activeCount} फोटो ${activePaperMeta.name} में जोड़ें 🚀`
                  : `Add ${gridSpec.activeCount} Photos to ${activePaperMeta.name} 🚀`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
