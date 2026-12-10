import React, { useState, useEffect } from 'react';
import {
  X,
  CreditCard,
  UploadCloud,
  Check,
  RefreshCw,
  Sparkles,
  Eye,
  Sliders,
  FileText,
  RotateCw,
  ShieldCheck,
  Ruler,
  Crop,
} from 'lucide-react';
import {
  ID_CARD_CR80_MM,
  ID_CARD_CR80_PX_300DPI,
  MM_TO_PX_300DPI,
  getPhysicalPaper300Dpi,
  loadHtmlImage,
  processImageWithStats,
  drawRoundedClip,
  stampJpeg300Dpi,
} from '../utils/canvasPrintUtils';

interface IdCardMergerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'hi';
  idBwPrice?: number;
  idColorPrice?: number;
  pvcCardPrice?: number;
  onAddMergedDocument: (
    file: File,
    previewUrl: string,
    paperSize: string,
    colorMode?: 'BW' | 'COLOR'
  ) => void;
}

export const IdCardMergerModal: React.FC<IdCardMergerModalProps> = ({
  isOpen,
  onClose,
  lang,
  idBwPrice = 10,
  idColorPrice = 20,
  pvcCardPrice = 50,
  onAddMergedDocument,
}) => {
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [frontRotation, setFrontRotation] = useState<number>(0);
  const [backRotation, setBackRotation] = useState<number>(0);
  const [paperSize, setPaperSize] = useState<'A4' | 'LEGAL' | 'PHOTO_4X6' | 'PVC_CARD'>('A4');
  const [layoutMode, setLayoutMode] = useState<'VERTICAL' | 'SIDE_BY_SIDE'>('VERTICAL');
  const [colorMode, setColorMode] = useState<'BW' | 'COLOR'>('BW');
  const [cardScale, setCardScale] = useState<number>(100); // 100% = Exact CR-80 85.6 x 53.98 mm
  const [fitStrategy, setFitStrategy] = useState<'CONTAIN' | 'FILL'>('FILL');
  const [autoTrim, setAutoTrim] = useState(true);
  const [autoRotatePortrait, setAutoRotatePortrait] = useState(true);
  const [autoEnhance, setAutoEnhance] = useState(false);
  const [cardBorder, setCardBorder] = useState(true);
  const [showMargins, setShowMargins] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [cropSavedPercent, setCropSavedPercent] = useState<number>(0);

  // Reset when modal closes
  useEffect(() => {
    if (!isOpen) {
      setFrontImage(null);
      setBackImage(null);
      setFrontRotation(0);
      setBackRotation(0);
      setCardScale(100);
      setAutoEnhance(false);
      setPreviewDataUrl(null);
      setCropSavedPercent(0);
    }
  }, [isOpen]);

  // PHOTO_4X6 portrait cannot fit two 85.6mm cards horizontally side-by-side without shrinking
  useEffect(() => {
    if (paperSize === 'PHOTO_4X6' && layoutMode === 'SIDE_BY_SIDE') {
      setLayoutMode('VERTICAL');
    }
  }, [paperSize, layoutMode]);

  const handleImagePick = (side: 'front' | 'back', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    if (side === 'front') {
      setFrontImage(url);
      setFrontRotation(0);
    } else {
      setBackImage(url);
      setBackRotation(0);
    }
  };

  useEffect(() => {
    if (!frontImage && !backImage) {
      setPreviewDataUrl(null);
      return;
    }
    renderMergedCanvas();
  }, [
    frontImage,
    backImage,
    frontRotation,
    backRotation,
    paperSize,
    layoutMode,
    colorMode,
    cardScale,
    fitStrategy,
    autoTrim,
    autoRotatePortrait,
    autoEnhance,
    cardBorder,
    showMargins,
  ]);

  const renderMergedCanvas = async () => {
    // True 300 DPI Sheet Dimensions!
    // 1011 x 638 px = EXACT 85.60 x 53.98 mm real physical Aadhaar/PAN/CR-80 card size!
    const sheetSpec = getPhysicalPaper300Dpi(
      paperSize,
      paperSize === 'PVC_CARD' ? 'landscape' : 'portrait'
    );

    const sheetWidth = sheetSpec.widthPx;
    const sheetHeight =
      paperSize === 'PVC_CARD'
        ? ID_CARD_CR80_PX_300DPI.height * 2 + 120 // Stacked CR-80 Front + Back sheet
        : sheetSpec.heightPx;

    const canvas = document.createElement('canvas');
    canvas.width = sheetWidth;
    canvas.height = sheetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sheetWidth, sheetHeight);

    const scaleFactor = cardScale / 100;
    const cardW = Math.min(
      Math.round(ID_CARD_CR80_PX_300DPI.width * scaleFactor),
      sheetWidth - 40
    );
    const cardH = Math.round(cardW / (ID_CARD_CR80_MM.width / ID_CARD_CR80_MM.height));
    const cardRadiusPx = Math.round(3.18 * MM_TO_PX_300DPI * scaleFactor); // Authentic CR-80 3.18mm radius

    // Safety margins frame (~8mm edge)
    if (showMargins && paperSize !== 'PVC_CARD') {
      const safeMargin = Math.round(8 * MM_TO_PX_300DPI);
      ctx.save();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 12]);
      ctx.strokeRect(
        safeMargin,
        safeMargin,
        sheetWidth - safeMargin * 2,
        sheetHeight - safeMargin * 2
      );
      ctx.restore();
    }

    // Subtle calibration header
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    const actualMmW = ((cardW / MM_TO_PX_300DPI)).toFixed(1);
    const actualMmH = ((cardH / MM_TO_PX_300DPI)).toFixed(1);
    ctx.fillText(
      `ID 2-IN-1 (${paperSize}) • REAL CARD SIZE: ${actualMmW} × ${actualMmH} mm @ 300 DPI`,
      sheetWidth / 2,
      paperSize === 'PVC_CARD' ? 38 : 135
    );

    let maxRemoved = 0;

    const drawCardSlot = (
      img: HTMLImageElement | null,
      manualRot: number,
      x: number,
      y: number,
      w: number,
      h: number,
      label: string
    ) => {
      ctx.save();

      // Card label & real millimeter ruler width indicator
      ctx.fillStyle = '#334155';
      ctx.font = 'bold 30px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${label}  (${actualMmW} × ${actualMmH} mm)`, x, y - 16);

      if (img) {
        const res = processImageWithStats(img, {
          autoTrim,
          autoRotateToLandscape: autoRotatePortrait,
          rotationDeg: manualRot,
          cleanMode: autoEnhance
            ? colorMode === 'BW'
              ? 'document_clean'
              : 'document_clean'
            : 'none',
        });
        const processed = res.canvas;
        if (res.cropped && res.removedAreaPercent > maxRemoved) {
          maxRemoved = res.removedAreaPercent;
        }

        // Apply Grayscale look in canvas preview if customer chose B&W
        if (colorMode === 'BW') {
          const pCtx = processed.getContext('2d');
          if (pCtx) {
            try {
              const idata = pCtx.getImageData(0, 0, processed.width, processed.height);
              const d = idata.data;
              for (let i = 0; i < d.length; i += 4) {
                const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
                d[i] = gray;
                d[i + 1] = gray;
                d[i + 2] = gray;
              }
              pCtx.putImageData(idata, 0, 0);
            } catch (_) {}
          }
        }

        ctx.save();
        drawRoundedClip(ctx, x, y, w, h, cardRadiusPx);
        ctx.clip();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(x, y, w, h);

        const srcW = processed.width;
        const srcH = processed.height;
        const srcRatio = srcW / srcH;
        const dstRatio = w / h;

        if (fitStrategy === 'FILL') {
          // Slight crop-fill so ID card fills the entire CR-80 frame cleanly without distortion
          let sx = 0;
          let sy = 0;
          let sw = srcW;
          let sh = srcH;
          if (srcRatio > dstRatio) {
            sw = srcH * dstRatio;
            sx = (srcW - sw) / 2;
          } else {
            sh = srcW / dstRatio;
            sy = (srcH - sh) / 2;
          }
          ctx.drawImage(processed, sx, sy, sw, sh, x, y, w, h);
        } else {
          // CONTAIN: 0% cut-off inside CR-80 card box
          const scale = Math.min(w / srcW, h / srcH);
          const drawW = srcW * scale;
          const drawH = srcH * scale;
          ctx.drawImage(
            processed,
            x + (w - drawW) / 2,
            y + (h - drawH) / 2,
            drawW,
            drawH
          );
        }
        ctx.restore();
      } else {
        drawRoundedClip(ctx, x, y, w, h, cardRadiusPx);
        ctx.fillStyle = '#F8FAFC';
        ctx.fill();
        ctx.fillStyle = '#94A3B8';
        ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`+ ${label}`, x + w / 2, y + h / 2);
      }

      // Precision cutting outline around CR-80 boundary
      if (cardBorder) {
        drawRoundedClip(ctx, x, y, w, h, cardRadiusPx);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    };

    try {
      const frontImg = frontImage ? await loadHtmlImage(frontImage) : null;
      const backImg = backImage ? await loadHtmlImage(backImage) : null;

      if (paperSize === 'PVC_CARD') {
        const cx = Math.round((sheetWidth - cardW) / 2);
        drawCardSlot(frontImg, frontRotation, cx, 60, cardW, cardH, 'FRONT');
        drawCardSlot(backImg, backRotation, cx, 60 + cardH + 55, cardW, cardH, 'BACK');
      } else if (layoutMode === 'VERTICAL') {
        const centerX = Math.round((sheetWidth - cardW) / 2);
        const frontY = paperSize === 'PHOTO_4X6' ? 210 : 280;
        drawCardSlot(frontImg, frontRotation, centerX, frontY, cardW, cardH, 'FRONT (आगे)');

        // Center Fold / Cut Divider
        const divY = frontY + cardH + (paperSize === 'PHOTO_4X6' ? 65 : 100);
        ctx.save();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.moveTo(140, divY);
        ctx.lineTo(sheetWidth - 140, divY);
        ctx.stroke();
        ctx.restore();

        const backY = divY + (paperSize === 'PHOTO_4X6' ? 75 : 110);
        drawCardSlot(backImg, backRotation, centerX, backY, cardW, cardH, 'BACK (पीछे)');
      } else {
        // Horizontal Side by Side (fits cleanly inside A4 2480px & Legal 2550px!)
        const gap = Math.round(7 * MM_TO_PX_300DPI); // ~83px (~7mm) gap
        const totalW = cardW * 2 + gap;
        const startX = Math.max(40, Math.round((sheetWidth - totalW) / 2));
        const yPos = 300;

        drawCardSlot(frontImg, frontRotation, startX, yPos, cardW, cardH, 'FRONT');
        drawCardSlot(backImg, backRotation, startX + cardW + gap, yPos, cardW, cardH, 'BACK');
      }

      // Footer Calibration Tag
      ctx.fillStyle = '#94A3B8';
      ctx.font = '26px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `ISO CR-80 Standard Size (${actualMmW} × ${actualMmH} mm) • Exact Scale 1:1 Print Sheet`,
        sheetWidth / 2,
        sheetHeight - 55
      );

      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      setPreviewDataUrl(dataUrl);
      setCropSavedPercent(maxRemoved);
    } catch (err) {
      console.error('Canvas render error:', err);
    }
  };

  const handleConfirmAndAdd = async () => {
    if (!previewDataUrl) return;
    setIsGenerating(true);

    try {
      const response = await fetch(previewDataUrl);
      const rawBlob = await response.blob();
      const dpiBlob = await stampJpeg300Dpi(rawBlob);
      const filename = `ID_2in1_${paperSize}_CR80_300DPI_${Date.now()}.jpg`;
      const file = new File([dpiBlob], filename, { type: 'image/jpeg' });
      onAddMergedDocument(file, previewDataUrl, paperSize, colorMode);
      onClose();
    } catch (err) {
      alert('Error creating ID card print sheet');
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isOpen) return null;

  const actualMmW = ((ID_CARD_CR80_MM.width * cardScale) / 100).toFixed(1);
  const actualMmH = ((ID_CARD_CR80_MM.height * cardScale) / 100).toFixed(1);
  const estimatedPrice =
    paperSize === 'PVC_CARD'
      ? pvcCardPrice
      : colorMode === 'COLOR'
      ? idColorPrice
      : idBwPrice;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-5xl overflow-hidden animate-fade-in my-auto flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="p-4 sm:p-6 bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center">
              <CreditCard className="w-5 h-5 text-blue-200" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-black tracking-tight">
                  {lang === 'hi' ? '🪪 आधार / पैन ID 2-इन-1 (असली साइज ऑटो-एडजस्ट)' : '🪪 ID Card 2-in-1 (Actual Size Auto-Adjust)'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-400 text-slate-900">
                  ✓ {actualMmW} × {actualMmH} mm (ISO CR-80)
                </span>
              </div>
              <p className="text-xs text-blue-200">
                {lang === 'hi'
                  ? 'ऑटो-क्रॉप, ऑटो-रोटेट और असली ID कार्ड साइज (85.6 × 54 mm) 300 DPI पर सेट होगा'
                  : 'Auto-trims blank margins, auto-orients, and locks exact physical CR-80 ID card dimensions (85.6 × 54 mm)'}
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
            {/* 1. Paper Size & Color Mode */}
            <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase text-slate-700 flex items-center space-x-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>{lang === 'hi' ? '1. पेपर और कलर चुनें' : '1. Paper Size & Color'}</span>
                </label>
                <span className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  ₹{estimatedPrice}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: 'A4', label: 'A4 Sheet', sub: 'दोनों कार्ड 85.6×54mm ⭐' },
                  { id: 'LEGAL', label: 'Legal Sheet', sub: 'कचहरी/स्टैंप पेपर' },
                  { id: 'PHOTO_4X6', label: 'Photo 4×6', sub: 'ग्लॉसी फोटो शीट' },
                  { id: 'PVC_CARD', label: 'PVC Card', sub: `प्लास्टिक कार्ड (₹${pvcCardPrice})` },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPaperSize(item.id as any)}
                    className={`p-2 rounded-xl border text-left transition ${
                      paperSize === item.id
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900 ring-2 ring-blue-500 font-bold'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="block text-xs font-bold">{item.label}</span>
                    <span className="text-[10px] text-slate-400 block">{item.sub}</span>
                  </button>
                ))}
              </div>

              {paperSize !== 'PVC_CARD' && (
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
                  <button
                    type="button"
                    onClick={() => setColorMode('BW')}
                    className={`py-2 px-3 rounded-xl border font-bold text-center transition ${
                      colorMode === 'BW'
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    🖤 B&amp;W (₹{idBwPrice})
                  </button>
                  <button
                    type="button"
                    onClick={() => setColorMode('COLOR')}
                    className={`py-2 px-3 rounded-xl border font-bold text-center transition ${
                      colorMode === 'COLOR'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    🎨 Color (₹{idColorPrice})
                  </button>
                </div>
              )}
            </div>

            {/* 2. Front & Back Photo Upload Boxes with Rotate Button */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              {/* Front */}
              <div className="min-w-0 border border-slate-200 rounded-2xl p-2.5 sm:p-3 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase text-slate-700">1. Front (आगे)</span>
                  <div className="flex items-center space-x-1">
                    {frontImage && (
                      <button
                        type="button"
                        onClick={() => setFrontRotation((r) => (r + 90) % 360)}
                        className="p-1 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-blue-600"
                        title="Rotate Front 90°"
                      >
                        <RotateCw className="w-3 h-3" />
                      </button>
                    )}
                    {frontImage && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />}
                  </div>
                </div>

                {frontImage ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-300 aspect-[1.586] bg-slate-900 group">
                    <img src={frontImage} alt="Front preview" className="w-full h-full object-cover" />
                    <label className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[11px] font-bold cursor-pointer transition">
                      <span>{lang === 'hi' ? 'बदलें' : 'Change'}</span>
                      <input type="file" accept="image/*" onChange={(e) => handleImagePick('front', e)} className="hidden" />
                    </label>
                  </div>
                ) : (
                  <label className="border-2 border-dashed border-blue-300 hover:border-blue-500 bg-white hover:bg-blue-50/50 rounded-xl aspect-[1.586] flex flex-col items-center justify-center cursor-pointer transition text-center p-2">
                    <UploadCloud className="w-6 h-6 text-blue-600 mb-1" />
                    <span className="text-[11px] font-bold text-slate-800">{lang === 'hi' ? 'फ्रंट फोटो' : 'Front Photo'}</span>
                    <input type="file" accept="image/*" onChange={(e) => handleImagePick('front', e)} className="hidden" />
                  </label>
                )}
              </div>

              {/* Back */}
              <div className="border border-slate-200 rounded-2xl p-3 bg-slate-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-black uppercase text-slate-700">2. Back (पीछे)</span>
                  <div className="flex items-center space-x-1">
                    {backImage && (
                      <button
                        type="button"
                        onClick={() => setBackRotation((r) => (r + 90) % 360)}
                        className="p-1 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-indigo-600"
                        title="Rotate Back 90°"
                      >
                        <RotateCw className="w-3 h-3" />
                      </button>
                    )}
                    {backImage && <Check className="w-3.5 h-3.5 text-emerald-600 stroke-[3]" />}
                  </div>
                </div>

                {backImage ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-300 aspect-[1.586] bg-slate-900 group">
                    <img src={backImage} alt="Back preview" className="w-full h-full object-cover" />
                    <label className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-[11px] font-bold cursor-pointer transition">
                      <span>{lang === 'hi' ? 'बदलें' : 'Change'}</span>
                      <input type="file" accept="image/*" onChange={(e) => handleImagePick('back', e)} className="hidden" />
                    </label>
                  </div>
                ) : (
                  <label className="border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-white hover:bg-indigo-50/50 rounded-xl aspect-[1.586] flex flex-col items-center justify-center cursor-pointer transition text-center p-2">
                    <UploadCloud className="w-6 h-6 text-indigo-600 mb-1" />
                    <span className="text-[11px] font-bold text-slate-800">{lang === 'hi' ? 'बैक फोटो' : 'Back Photo'}</span>
                    <input type="file" accept="image/*" onChange={(e) => handleImagePick('back', e)} className="hidden" />
                  </label>
                )}
              </div>
            </div>

            {/* 3. Real Physical Size Calibration & Layout */}
            <div className="p-3.5 bg-white border border-slate-200 rounded-2xl space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <Ruler className="w-3.5 h-3.5 text-blue-600" />
                  <span>{lang === 'hi' ? 'कार्ड साइज:' : 'Physical Card Size:'}</span>
                </span>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-black text-[11px]">
                    {actualMmW} × {actualMmH} mm ({cardScale}%)
                  </span>
                  {cardScale !== 100 && (
                    <button
                      type="button"
                      onClick={() => setCardScale(100)}
                      className="text-[10px] font-bold text-blue-600 hover:underline"
                    >
                      ↺ Reset 100%
                    </button>
                  )}
                </div>
              </div>

              <input
                type="range"
                min="90"
                max="115"
                value={cardScale}
                onChange={(e) => setCardScale(parseInt(e.target.value))}
                className="w-full accent-blue-600"
              />
              <span className="text-[10px] text-emerald-700 font-semibold block">
                ✓ 100% = स्टैंडर्ड आधार/पैन कार्ड असली साइज (85.6 × 54.0 mm)
              </span>

              {paperSize !== 'PVC_CARD' && (
                <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setLayoutMode('VERTICAL')}
                    className={`py-1.5 px-2 rounded-lg border text-center text-[11px] font-bold transition ${
                      layoutMode === 'VERTICAL'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-500'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    ↕️ ऊपर-नीचे (Top & Bottom)
                  </button>
                  <button
                    type="button"
                    disabled={paperSize === 'PHOTO_4X6'}
                    onClick={() => setLayoutMode('SIDE_BY_SIDE')}
                    className={`py-1.5 px-2 rounded-lg border text-center text-[11px] font-bold transition disabled:opacity-40 ${
                      layoutMode === 'SIDE_BY_SIDE'
                        ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-500'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    ↔️ अगल-बगल (Side by Side)
                  </button>
                </div>
              )}

              {/* Crop/Fit strategy inside ID Frame */}
              <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFitStrategy('FILL')}
                  className={`py-1.5 px-2 rounded-lg border text-center text-[11px] font-bold transition ${
                    fitStrategy === 'FILL'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  🪪 Full Card Frame
                </button>
                <button
                  type="button"
                  onClick={() => setFitStrategy('CONTAIN')}
                  className={`py-1.5 px-2 rounded-lg border text-center text-[11px] font-bold transition ${
                    fitStrategy === 'CONTAIN'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  📐 Zero-Cut Safe Fit
                </button>
              </div>
            </div>

            {/* Auto-Adjust Toggles */}
            <div className="space-y-1.5 p-3 bg-white border border-slate-200 rounded-2xl text-xs">
              <label className="flex items-center justify-between cursor-pointer py-1">
                <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                  <Crop className="w-3.5 h-3.5 text-blue-600" />
                  <span>{lang === 'hi' ? '✂️ ऑटो-क्रॉप (टेबल/फालतू बॉर्डर हटाएं)' : '✂️ Auto-Crop Extra Area'}</span>
                  {!autoTrim ? (
                    <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                      {lang === 'hi' ? 'बंद' : 'Off'}
                    </span>
                  ) : cropSavedPercent > 0 ? (
                    <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                      -{cropSavedPercent}%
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
                  className="w-4 h-4 rounded text-blue-600"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1 border-t border-slate-100">
                <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                  <RotateCw className="w-3.5 h-3.5 text-indigo-600" />
                  <span>{lang === 'hi' ? 'ऑटो-रोटेट (सीधा आड़ा कार्ड सेट करें)' : 'Auto-Rotate Portrait Photo'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={autoRotatePortrait}
                  onChange={(e) => setAutoRotatePortrait(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1 border-t border-slate-100">
                <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>{lang === 'hi' ? 'AI ऑटो-कंट्रास्ट (अक्षर गहरे व साफ़)' : 'AI Auto-Enhance & Clean'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={autoEnhance}
                  onChange={(e) => setAutoEnhance(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer py-1 border-t border-slate-100">
                <span className="font-bold text-slate-700 flex items-center space-x-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'hi' ? 'प्रिंटर सेफ्टी मार्जिन व कट लाइन' : 'Show Safe Margins & Cut Guides'}</span>
                </span>
                <input
                  type="checkbox"
                  checked={showMargins && cardBorder}
                  onChange={(e) => {
                    setShowMargins(e.target.checked);
                    setCardBorder(e.target.checked);
                  }}
                  className="w-4 h-4 rounded text-emerald-600"
                />
              </label>
            </div>
          </div>

          {/* Right Live Preview Column */}
          <div className="shrink-0 lg:col-span-7 flex flex-col items-center justify-start lg:justify-center bg-slate-100/90 rounded-2xl p-3.5 sm:p-6 border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-1.5 w-full mb-3 px-1 text-xs">
              <span className="font-black uppercase text-slate-700 flex items-center space-x-1.5">
                <Eye className="w-4 h-4 text-blue-600" />
                <span>{paperSize} 300 DPI असली साइज प्रीव्यू</span>
              </span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                {actualMmW}×{actualMmH}mm • {colorMode}
              </span>
            </div>

            {previewDataUrl ? (
              <div
                className="relative bg-white shadow-2xl rounded-sm border border-slate-300 overflow-hidden flex items-center justify-center p-2"
                style={{
                  width: '100%',
                  maxWidth: paperSize === 'PVC_CARD' ? '340px' : '340px',
                  aspectRatio:
                    paperSize === 'PVC_CARD'
                      ? '0.725'
                      : paperSize === 'PHOTO_4X6'
                      ? '0.666'
                      : paperSize === 'LEGAL'
                      ? '0.607'
                      : '0.707',
                }}
              >
                <img
                  src={previewDataUrl}
                  alt="ID Card Live Sheet Preview"
                  className="w-full h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-full max-w-sm aspect-[1/1.414] bg-white rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-center p-6 text-slate-400">
                <CreditCard className="w-12 h-12 text-slate-300 mb-2 stroke-1" />
                <p className="text-xs font-bold text-slate-500">
                  {lang === 'hi' ? 'कृपया बाईं तरफ से फ्रंट और बैक फोटो चुनें' : 'Select Front and Back photo on the left'}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {lang === 'hi'
                    ? 'असली आधार/पैन साइज (85.6 × 54 mm) स्वतः सेट होकर यहाँ दिखेगा'
                    : 'Auto-calibrated exact 85.6 × 54 mm ID card sheet preview'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-600 text-center sm:text-left">
            {frontImage
              ? lang === 'hi'
                ? `✅ ${paperSize} (300 DPI) • असली ID साइज ${actualMmW}×${actualMmH}mm तैयार (₹${estimatedPrice})`
                : `✅ ${paperSize} 300 DPI Sheet • Exact ${actualMmW}×${actualMmH}mm Ready (₹${estimatedPrice})`
              : lang === 'hi'
              ? '⚠️ कम से कम फ्रंट फोटो अपलोड करें'
              : '⚠️ Upload at least Front Photo'}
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
              disabled={!frontImage || isGenerating}
              onClick={handleConfirmAndAdd}
              className="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 text-white font-black text-xs shadow-md transition flex items-center justify-center space-x-2"
            >
              {isGenerating ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>
                {lang === 'hi' ? `ID 2-in-1 जोड़ें (₹${estimatedPrice}) 🚀` : `Add ID 2-in-1 (₹${estimatedPrice}) 🚀`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
