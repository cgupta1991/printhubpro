import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Camera,
  Download,
  Sliders,
  RotateCw,
  RotateCcw,
  Grid,
  Printer,
  Check,
  Undo2,
  Sparkles,
  Image as ImageIcon,
  ZoomIn,
  Move,
  Eye,
} from 'lucide-react';
import {
  MM_TO_PX_300DPI,
  loadHtmlImage,
  renderCroppedPassportTileCanvas,
  stampJpeg300Dpi,
} from '../utils/canvasPrintUtils';

interface PhotoStudioViewProps {
  lang: 'en' | 'hi';
}

interface PresetSpec {
  id: string;
  labelEn: string;
  labelHi: string;
  widthMm: number;
  heightMm: number;
}

const STUDIO_PRESETS: Record<string, PresetSpec> = {
  INDIAN_PASSPORT: {
    id: 'INDIAN_PASSPORT',
    labelEn: '🇮🇳 Indian Passport / PAN (35×45 mm)',
    labelHi: '🇮🇳 भारतीय पासपोर्ट (35×45 mm)',
    widthMm: 35,
    heightMm: 45,
  },
  US_VISA: {
    id: 'US_VISA',
    labelEn: '🇺🇸 US / Schengen Visa (2×2 in / 51×51 mm)',
    labelHi: '🇺🇸 यूएस / वीज़ा (2×2 इंच)',
    widthMm: 50.8,
    heightMm: 50.8,
  },
  STAMP_SIZE: {
    id: 'STAMP_SIZE',
    labelEn: '📮 Stamp Size Photo (20×25 mm)',
    labelHi: '📮 स्टाम्प साइज (20×25 mm)',
    widthMm: 20,
    heightMm: 25,
  },
  PAN_CARD: {
    id: 'PAN_CARD',
    labelEn: '🪪 PAN / Govt Form (25×35 mm)',
    labelHi: '🪪 पैन / सरकारी फॉर्म (25×35 mm)',
    widthMm: 25,
    heightMm: 35,
  },
  PHOTO_4X6: {
    id: 'PHOTO_4X6',
    labelEn: '🖼️ 4×6 Full Postcard Photo (102×152 mm)',
    labelHi: '🖼️ 4×6 फुल पोस्टकार्ड फोटो',
    widthMm: 101.6,
    heightMm: 152.4,
  },
};

const STUDIO_BG_OPTIONS = [
  { id: 'ORIGINAL', name: 'Original', color: null as string | null, swatchClass: 'bg-gradient-to-tr from-emerald-200 to-sky-200 border-slate-300' },
  { id: 'WHITE', name: 'Pure White', color: '#FFFFFF', swatchClass: 'bg-white border-slate-300' },
  { id: 'SKY_BLUE', name: 'Sky Blue', color: '#E0F2FE', swatchClass: 'bg-sky-100 border-sky-300' },
  { id: 'GOVT_BLUE', name: 'Govt Blue', color: '#2563EB', swatchClass: 'bg-blue-600 border-blue-700' },
  { id: 'LIGHT_GRAY', name: 'Light Gray', color: '#E2E8F0', swatchClass: 'bg-slate-200 border-slate-400' },
];

export const PhotoStudioView: React.FC<PhotoStudioViewProps> = ({ lang }) => {
  const [selectedPreset, setSelectedPreset] = useState<string>('INDIAN_PASSPORT');
  const [sheetTemplate, setSheetTemplate] = useState<string>('SHEET_4X6_8_PHOTOS');
  const [photoCopies, setPhotoCopies] = useState<number>(8);

  // Tone adjustments (neutral defaults)
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [warmth, setWarmth] = useState(0);
  const [rotation, setRotation] = useState(0);

  // Framing & Background controls
  const [zoom, setZoom] = useState(100); // % relative to smart face frame
  const [panX, setPanX] = useState(0); // -50..+50
  const [panY, setPanY] = useState(0); // -50..+50
  const [studioBgHex, setStudioBgHex] = useState<string | null>(null);
  const [showFaceGuide, setShowFaceGuide] = useState<boolean>(true);

  const [isExporting, setIsExporting] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [isSentToPrint, setIsSentToPrint] = useState(false);

  const [rawPhotoUrl, setRawPhotoUrl] = useState<string>('');
  const [tilePreviewUrl, setTilePreviewUrl] = useState<string>('');
  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize crisp placeholder portrait on first load
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 413;
    canvas.height = 531;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(206, 200, 76, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(206, 445, 145, 130, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#475569';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('UPLOAD PHOTO', 206, 330);
      ctx.font = '13px sans-serif';
      ctx.fillText('35×45 mm • 300 DPI', 206, 355);

      setRawPhotoUrl(canvas.toDataURL('image/png'));
    }
  }, []);

  const activePreset = STUDIO_PRESETS[selectedPreset] || STUDIO_PRESETS.INDIAN_PASSPORT;

  // Compute physical millimeter sheet layout so cells NEVER distort or overflow!
  const sheetLayout = useMemo(() => {
    const is4x6 = sheetTemplate === 'SHEET_4X6_8_PHOTOS' || sheetTemplate === 'SHEET_4X6_SINGLE';
    const baseW = is4x6 ? 101.6 : 210;
    const baseH = is4x6 ? 152.4 : 297;

    if (sheetTemplate === 'SHEET_4X6_SINGLE' || activePreset.id === 'PHOTO_4X6') {
      const sheetWmm = is4x6 ? 101.6 : 210;
      const sheetHmm = is4x6 ? 152.4 : 297;
      const cols = is4x6 ? 1 : Math.max(1, Math.floor(sheetWmm / activePreset.widthMm));
      const rows = is4x6 ? 1 : Math.max(1, Math.floor(sheetHmm / activePreset.heightMm));
      const maxCap = cols * rows;
      return {
        sheetWmm,
        sheetHmm,
        cols,
        rows,
        maxCap,
        count: Math.min(photoCopies, maxCap),
        orientation: 'portrait' as const,
      };
    }

    // Evaluate both Portrait and Landscape visual preview orientation (keeping printable margins on A4)
    const marginMm = is4x6 ? 0 : 4;
    const evalOri = (wMm: number, hMm: number, ori: 'portrait' | 'landscape') => {
      const cols = Math.max(1, Math.floor((wMm - marginMm * 2 + 0.5) / activePreset.widthMm));
      const rows = Math.max(1, Math.floor((hMm - marginMm * 2 + 0.5) / activePreset.heightMm));
      return { wMm, hMm, cols, rows, cap: cols * rows, ori };
    };

    const port = evalOri(baseW, baseH, 'portrait');
    const land = evalOri(baseH, baseW, 'landscape');

    const pickLand =
      sheetTemplate === 'SHEET_4X6_8_PHOTOS' && activePreset.widthMm < activePreset.heightMm
        ? land.cap >= port.cap
        : land.cap > port.cap;
    const chosen = pickLand ? land : port;

    const templateCeiling =
      sheetTemplate === 'SHEET_4X6_8_PHOTOS' ? 8 : sheetTemplate === 'SHEET_A4_16_PHOTOS' ? 16 : 32;
    const maxCap = Math.min(templateCeiling, chosen.cap);
    const activeCount = Math.max(1, Math.min(photoCopies, maxCap));

    const usedCols =
      sheetTemplate === 'SHEET_A4_16_PHOTOS' && chosen.cols >= 4 && activeCount <= 16
        ? 4
        : sheetTemplate === 'SHEET_A4_32_PHOTOS' && chosen.cols >= 4 && activePreset.widthMm <= 26
        ? 4
        : sheetTemplate === 'SHEET_4X6_8_PHOTOS' && chosen.cols >= 4 && activeCount <= 8
        ? 4
        : chosen.cols;
    const usedRows = Math.max(1, Math.ceil(activeCount / usedCols));

    return {
      sheetWmm: chosen.wMm,
      sheetHmm: chosen.hMm,
      cols: usedCols,
      rows: Math.max(usedRows, Math.min(chosen.rows, Math.ceil(maxCap / usedCols))),
      maxCap,
      count: activeCount,
      orientation: chosen.ori,
    };
  }, [activePreset, sheetTemplate, photoCopies]);

  // Keep photoCopies clamped cleanly to physical capacity whenever preset or sheet changes
  useEffect(() => {
    setPhotoCopies((prev) => {
      if (prev > sheetLayout.maxCap || prev < 1) return sheetLayout.maxCap;
      return prev;
    });
  }, [sheetLayout.maxCap]);

  // Re-render exact 300 DPI single tile whenever image, preset, framing, filters, or studio background changes
  useEffect(() => {
    if (!rawPhotoUrl) return;
    let cancelled = false;

    const buildTile = async () => {
      const img = await loadHtmlImage(rawPhotoUrl);
      if (cancelled) return;

      const tileW = Math.max(120, Math.round(activePreset.widthMm * MM_TO_PX_300DPI));
      const tileH = Math.max(120, Math.round(activePreset.heightMm * MM_TO_PX_300DPI));

      const tileCanvas = renderCroppedPassportTileCanvas(img, tileW, tileH, {
        rotationDeg: rotation,
        brightnessPct: brightness,
        contrastPct: contrast,
        saturationPct: saturation,
        warmth,
        zoom: zoom / 100,
        panX,
        panY,
        studioBgHex,
        autoHeadroom: activePreset.id !== 'PHOTO_4X6',
      });

      if (!cancelled) {
        setTilePreviewUrl(tileCanvas.toDataURL('image/jpeg', 0.94));
      }
    };

    buildTile().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [
    rawPhotoUrl,
    activePreset,
    rotation,
    brightness,
    contrast,
    saturation,
    warmth,
    zoom,
    panX,
    panY,
    studioBgHex,
  ]);

  // Shared exact millimeter sheet packer (used for WYSIWYG live preview AND 300-DPI Print Direct)
  const buildPackedSheetCanvas = (tileImg: HTMLImageElement, targetDpi: number = 300): HTMLCanvasElement => {
    const pxPerMm = targetDpi / 25.4;
    const sheetWpx = Math.max(60, Math.round(sheetLayout.sheetWmm * pxPerMm));
    const sheetHpx = Math.max(60, Math.round(sheetLayout.sheetHmm * pxPerMm));
    const tileWpx = Math.max(20, Math.round(activePreset.widthMm * pxPerMm));
    const tileHpx = Math.max(20, Math.round(activePreset.heightMm * pxPerMm));

    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = sheetWpx;
    sheetCanvas.height = sheetHpx;
    const ctx = sheetCanvas.getContext('2d');
    if (!ctx) return sheetCanvas;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sheetWpx, sheetHpx);

    const freeW = Math.max(0, sheetWpx - sheetLayout.cols * tileWpx);
    const freeH = Math.max(0, sheetHpx - sheetLayout.rows * tileHpx);
    const gapX = freeW / (sheetLayout.cols + 1);
    const gapY = freeH / (sheetLayout.rows + 1);

    let placed = 0;
    for (let r = 0; r < sheetLayout.rows; r++) {
      for (let c = 0; c < sheetLayout.cols; c++) {
        if (placed >= sheetLayout.count) break;
        const x = Math.round(gapX + c * (tileWpx + gapX));
        const y = Math.round(gapY + r * (tileHpx + gapY));
        ctx.drawImage(tileImg, x, y, tileWpx, tileHpx);
        ctx.save();
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = targetDpi >= 250 ? 2 : 1.25;
        ctx.setLineDash(targetDpi >= 250 ? [8, 8] : [5, 5]);
        ctx.strokeRect(x, y, tileWpx, tileHpx);
        ctx.restore();
        placed++;
      }
    }
    return sheetCanvas;
  };

  // Update WYSIWYG full sheet preview whenever single tile or grid geometry updates
  useEffect(() => {
    if (!tilePreviewUrl) return;
    let cancelled = false;
    const buildSheetPreview = async () => {
      const tileImg = await loadHtmlImage(tilePreviewUrl);
      if (cancelled) return;
      const previewCanvas = buildPackedSheetCanvas(tileImg, 130);
      if (!cancelled) {
        setSheetPreviewUrl(previewCanvas.toDataURL('image/jpeg', 0.92));
      }
    };
    buildSheetPreview().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tilePreviewUrl, sheetLayout, activePreset]);

  const handlePresetChange = (nextPresetId: string) => {
    setSelectedPreset(nextPresetId);
    if (nextPresetId === 'PHOTO_4X6') {
      setSheetTemplate('SHEET_4X6_SINGLE');
      setPhotoCopies(1);
    } else if (nextPresetId === 'STAMP_SIZE') {
      if (sheetTemplate === 'SHEET_4X6_SINGLE') {
        setSheetTemplate('SHEET_4X6_8_PHOTOS');
        setPhotoCopies(8);
      }
    } else {
      if (sheetTemplate === 'SHEET_4X6_SINGLE') {
        setSheetTemplate('SHEET_4X6_8_PHOTOS');
        setPhotoCopies(nextPresetId === 'US_VISA' ? 6 : 8);
      } else if (sheetTemplate === 'SHEET_4X6_8_PHOTOS') {
        setPhotoCopies(nextPresetId === 'US_VISA' ? 6 : 8);
      }
    }
  };

  const handleSheetChange = (nextSheetId: string) => {
    setSheetTemplate(nextSheetId);
    if (nextSheetId === 'SHEET_4X6_SINGLE') setPhotoCopies(1);
    if (nextSheetId === 'SHEET_4X6_8_PHOTOS') setPhotoCopies(selectedPreset === 'US_VISA' ? 6 : 8);
    if (nextSheetId === 'SHEET_A4_16_PHOTOS') setPhotoCopies(16);
    if (nextSheetId === 'SHEET_A4_32_PHOTOS') setPhotoCopies(32);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setRawPhotoUrl(event.target.result as string);
        setZoom(100);
        setPanX(0);
        setPanY(0);
        setRotation(0);
      }
    };
    reader.readAsDataURL(file);
  };

  const resetAdjustments = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setWarmth(0);
    setRotation(0);
    setZoom(100);
    setPanX(0);
    setPanY(0);
    setStudioBgHex(null);
  };

  const generatePrintReadyPdfBase64 = async (): Promise<{ pdfBase64: string | null; error?: string }> => {
    if (!tilePreviewUrl) return { pdfBase64: null, error: 'Photo tile not ready yet' };
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    let shopCode = '';
    try {
      const token = localStorage.getItem('token');
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const u = JSON.parse(localStorage.getItem('user') || 'null');
      if (u?.shopCode) shopCode = u.shopCode;
    } catch {}
    const res = await fetch('/api/v1/studio/photo/render-sheet', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        presetId: selectedPreset,
        sheetTemplateId: sheetTemplate,
        copies: sheetLayout.count,
        addCutGuides: true,
        shopCode,
        imageBase64: tilePreviewUrl,
      }),
    });
    const data = await res.json();
    if (res.ok && data.success && data.data?.pdfBase64) {
      return { pdfBase64: data.data.pdfBase64 as string };
    }
    return { pdfBase64: null, error: data?.error || `Server error (${res.status})` };
  };

  const handleDownloadPdf = async () => {
    if (!tilePreviewUrl) return;
    setIsExporting(true);
    try {
      const { pdfBase64, error } = await generatePrintReadyPdfBase64();
      if (pdfBase64) {
        const byteCharacters = atob(pdfBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `Photo_Sheet_${selectedPreset}_${sheetLayout.count}x_${Date.now()}.pdf`;
        link.click();
      } else {
        alert(error || 'Failed to generate print-ready PDF');
      }
    } catch (err: any) {
      alert(err?.message || 'Failed to generate print-ready PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadJpg = async () => {
    if (!tilePreviewUrl) return;
    try {
      const tileImg = await loadHtmlImage(tilePreviewUrl);
      const sheetCanvas = buildPackedSheetCanvas(tileImg, 300);
      const rawBlob: Blob | null = await new Promise((resolve) =>
        sheetCanvas.toBlob(resolve, 'image/jpeg', 0.96)
      );
      if (!rawBlob) return;
      const dpiBlob = await stampJpeg300Dpi(rawBlob);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(dpiBlob);
      link.download = `Photo_Sheet_${selectedPreset}_${sheetLayout.count}x_300DPI_${Date.now()}.jpg`;
      link.click();
    } catch {
      alert('Failed to export 300 DPI sheet image');
    }
  };

  // Real physical 300 DPI sheet direct-print pipeline (opens browser/PrintAgent native print)
  const handlePrintDirect = async () => {
    if (!tilePreviewUrl) return;
    setIsPrinting(true);
    try {
      const tileImg = await loadHtmlImage(tilePreviewUrl);
      const sheetCanvas = buildPackedSheetCanvas(tileImg, 300);

      const rawBlob: Blob | null = await new Promise((resolve) =>
        sheetCanvas.toBlob(resolve, 'image/jpeg', 0.96)
      );
      if (!rawBlob) return;
      const dpiBlob = await stampJpeg300Dpi(rawBlob);
      const sheetImgUrl = URL.createObjectURL(dpiBlob);

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '1px';
      iframe.style.height = '1px';
      iframe.style.border = '0';
      document.body.appendChild(iframe);

      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (doc && iframe.contentWindow) {
        doc.open();
        doc.write(`<!doctype html><html><head><style>@page{size:${sheetLayout.sheetWmm}mm ${sheetLayout.sheetHmm}mm;margin:0}body{margin:0;padding:0;background:#fff;display:flex;align-items:center;justify-content:center}img{width:${sheetLayout.sheetWmm}mm;height:${sheetLayout.sheetHmm}mm;display:block;object-fit:contain}</style></head><body><img src="${sheetImgUrl}" onload="setTimeout(function(){window.focus();window.print();},150)"/></body></html>`);
        doc.close();
        setIsSentToPrint(true);
        setTimeout(() => {
          setIsSentToPrint(false);
          try {
            URL.revokeObjectURL(sheetImgUrl);
            document.body.removeChild(iframe);
          } catch {}
        }, 4000);
      }
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white p-6 rounded-2xl shadow-lg">
        <div>
          <span className="text-xs uppercase font-bold text-blue-200 tracking-wider block">
            {lang === 'hi' ? 'प्रोफेशनल फोटो स्टूडियो' : 'Professional Photo Studio'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {lang === 'hi'
              ? 'पासपोर्ट व वीज़ा फोटो मेकर (ऑटोमैटिक शीट पैकिंग)'
              : 'Passport & Visa Photo Studio with Sheet Packing'}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {lang === 'hi'
              ? 'बिल्कुल सटीक 35×45 mm या 2×2 इंच साइज में बिना सिर कटे 300 DPI प्रिंट शीट तैयार करें'
              : 'Exact 35×45mm / 2×2" framing with automatic headroom protection & 300 DPI sheet packing'}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2.5 bg-white text-blue-700 hover:bg-blue-50 rounded-xl text-xs font-bold flex items-center space-x-2 shadow transition"
          >
            <Camera className="w-4 h-4" />
            <span>{lang === 'hi' ? 'नई फोटो अपलोड करें' : 'Upload New Photo'}</span>
          </button>
        </div>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Controls & Live Single Photo Framing */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-slate-800 flex items-center space-x-2 text-sm sm:text-base">
              <Sliders className="w-4 h-4 text-blue-600" />
              <span>{lang === 'hi' ? 'एडजस्टमेंट्स व टूल्स' : 'Adjustments & Tools'}</span>
            </h2>
            <button
              onClick={resetAdjustments}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center space-x-1"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Preset Selector */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {lang === 'hi' ? 'फोटो साइज / प्रीसेट' : 'Photo Preset / Standard'}
            </label>
            <select
              value={selectedPreset}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-semibold"
            >
              {Object.values(STUDIO_PRESETS).map((p) => (
                <option key={p.id} value={p.id}>
                  {lang === 'hi' ? p.labelHi : p.labelEn}
                </option>
              ))}
            </select>
          </div>

          {/* Sheet Template Selector */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {lang === 'hi' ? 'प्रिंट शीट लेआउट' : 'Paper Sheet Packing'}
            </label>
            <select
              value={sheetTemplate}
              onChange={(e) => handleSheetChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-semibold"
            >
              <option value="SHEET_4X6_8_PHOTOS">
                4×6 Photo Paper — Auto Pack ({selectedPreset === 'US_VISA' ? '6 Photos 2×3' : '8 Photos'})
              </option>
              <option value="SHEET_4X6_SINGLE">4×6 Photo Paper — 1 Full Photo</option>
              <option value="SHEET_A4_16_PHOTOS">A4 Photo Paper — 16 Photos (4×4 Grid)</option>
              <option value="SHEET_A4_32_PHOTOS">A4 Photo Paper — 32 Stamp Photos (4×8 Grid)</option>
            </select>

            {sheetLayout.maxCap > 1 && (
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600">
                  {lang === 'hi' ? 'फोटो संख्या:' : 'Copies:'}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from(
                    new Set(
                      [2, 4, 6, 8, 12, 16, 24, sheetLayout.maxCap].filter((c) => c <= sheetLayout.maxCap)
                    )
                  )
                    .sort((a, b) => a - b)
                    .slice(-4)
                    .map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setPhotoCopies(cnt)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border transition ${
                          sheetLayout.count === cnt
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {cnt}x
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Single Photo Framing Preview + ICAO Headroom Guide */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5 text-indigo-600" />
                <span>{lang === 'hi' ? 'चेहरा व साइज सेटिंग (Head Framing)' : 'Face Framing & Crop'}</span>
              </span>
              <button
                type="button"
                onClick={() => setShowFaceGuide((v) => !v)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded flex items-center gap-1 border ${
                  showFaceGuide
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>{showFaceGuide ? 'Guide On' : 'Guide Off'}</span>
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div
                className="relative w-24 shrink-0 bg-white border border-slate-300 rounded-lg overflow-hidden shadow-sm mx-auto"
                style={{ aspectRatio: `${activePreset.widthMm} / ${activePreset.heightMm}` }}
              >
                {tilePreviewUrl && (
                  <img src={tilePreviewUrl} alt="Single passport crop" className="w-full h-full object-cover" />
                )}
                {showFaceGuide && activePreset.id !== 'PHOTO_4X6' && (
                  <svg viewBox="0 0 100 128" className="absolute inset-0 w-full h-full pointer-events-none">
                    <line x1="0" y1="11" x2="100" y2="11" stroke="#22C55E" strokeWidth="1.2" strokeDasharray="3,2" />
                    <ellipse
                      cx="50"
                      cy="54"
                      rx="28"
                      ry="36"
                      fill="none"
                      stroke="#3B82F6"
                      strokeWidth="1.3"
                      strokeDasharray="4,3"
                    />
                  </svg>
                )}
              </div>

              <div className="flex-1 space-y-2 text-[11px]">
                <div>
                  <div className="flex justify-between font-semibold text-slate-600">
                    <span className="flex items-center gap-1">
                      <ZoomIn className="w-3 h-3" />
                      {lang === 'hi' ? 'ज़ूम' : 'Zoom'}
                    </span>
                    <span>{zoom}%</span>
                  </div>
                  <input
                    type="range"
                    min="85"
                    max="200"
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-semibold text-slate-600">
                    <span>{lang === 'hi' ? 'ऊपर / नीचे' : 'Up / Down'}</span>
                    <span>{panY > 0 ? `+${panY}` : panY}</span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    value={panY}
                    onChange={(e) => setPanY(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between font-semibold text-slate-600">
                    <span>{lang === 'hi' ? 'बाएं / दाएं' : 'Left / Right'}</span>
                    <span>{panX > 0 ? `+${panX}` : panX}</span>
                  </div>
                  <input
                    type="range"
                    min="-50"
                    max="50"
                    value={panX}
                    onChange={(e) => setPanX(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sliders */}
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>{lang === 'hi' ? 'ब्राइटनेस (Brightness)' : 'Brightness'}</span>
                <span>{brightness}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="150"
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>{lang === 'hi' ? 'कॉन्ट्रास्ट (Contrast)' : 'Contrast'}</span>
                <span>{contrast}%</span>
              </div>
              <input
                type="range"
                min="60"
                max="150"
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>{lang === 'hi' ? 'कलर सेचुरेशन (Saturation)' : 'Color Saturation'}</span>
                <span>{saturation}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="160"
                value={saturation}
                onChange={(e) => setSaturation(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>{lang === 'hi' ? 'वार्मथ / टोन (Warmth)' : 'Warmth / Temperature'}</span>
                <span>{warmth > 0 ? `+${warmth}` : warmth}</span>
              </div>
              <input
                type="range"
                min="-30"
                max="30"
                value={warmth}
                onChange={(e) => setWarmth(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={() => setRotation((prev) => (prev + 270) % 360)}
              className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 transition"
              title="Rotate Left 90°"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>-90°</span>
            </button>
            <button
              onClick={() => setRotation((prev) => (prev + 90) % 360)}
              className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1 transition"
              title="Rotate Right 90°"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>+90°</span>
            </button>
            <button
              onClick={() => {
                setBrightness(110);
                setContrast(108);
                setSaturation(104);
                setWarmth(0);
              }}
              className="flex-1 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Studio Auto-Fix</span>
            </button>
          </div>

          {/* Real Studio Background Replacement Selector */}
          <div className="pt-3 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-700 block mb-2">
              {lang === 'hi'
                ? 'स्टूडियो बैकग्राउंड बदलें (Auto Remove BG)'
                : 'Studio Background (Auto Replace)'}
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {STUDIO_BG_OPTIONS.map((bg) => {
                const isActive = studioBgHex === bg.color;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setStudioBgHex(bg.color)}
                    className={`flex flex-col items-center p-1.5 rounded-lg border text-[10px] font-semibold transition ${
                      isActive
                        ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-500 text-blue-900'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span className={`w-5 h-5 rounded-full shadow-inner block mb-1 border ${bg.swatchClass}`} />
                    <span className="truncate w-full text-center">{bg.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Physical-Proportion Live Sheet Layout Preview */}
        <div className="lg:col-span-2 bg-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold flex items-center space-x-2">
                <Grid className="w-5 h-5 text-blue-400" />
                <span>{lang === 'hi' ? 'शीट पैकिंग पूर्वावलोकन' : 'Print Sheet Layout Preview'}</span>
              </h2>
              <span className="text-xs text-slate-400">
                {sheetLayout.sheetWmm.toFixed(0)}×{sheetLayout.sheetHmm.toFixed(0)} mm Sheet •{' '}
                {sheetLayout.count} Photos ({sheetLayout.cols}×{sheetLayout.rows} Grid) • Exact{' '}
                {activePreset.widthMm}×{activePreset.heightMm} mm each
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-slate-800 text-blue-400 border border-slate-700">
                300 DPI Exact Size
              </span>
            </div>
          </div>

          {/* WYSIWYG Exact Millimeter Print Sheet Preview */}
          <div className="flex-1 flex items-center justify-center p-4 bg-slate-950/70 rounded-xl border border-slate-800 min-h-[380px]">
            {sheetPreviewUrl ? (
              <div
                className="bg-white rounded-lg shadow-2xl p-1.5 border-2 border-slate-300 relative transition-all duration-300 flex items-center justify-center overflow-hidden"
                style={{
                  aspectRatio: `${sheetLayout.sheetWmm} / ${sheetLayout.sheetHmm}`,
                  width: sheetLayout.orientation === 'landscape' ? 'min(100%, 480px)' : 'min(100%, 340px)',
                  maxHeight: '460px',
                }}
              >
                <img
                  src={sheetPreviewUrl}
                  alt="Print sheet layout preview"
                  className="w-full h-full object-contain rounded"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-slate-400 py-16">
                <ImageIcon className="w-8 h-8 mb-2 opacity-60" />
                <span className="text-xs">Preparing exact millimeter preview...</span>
              </div>
            )}
          </div>

          {/* Export & Actions Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-4">
            <div className="text-left">
              <span className="text-xs text-slate-400 block">
                {lang === 'hi' ? 'अनुमानित शीट लागत' : 'Estimated Sheet Print Cost'}
              </span>
              <span className="text-2xl font-bold text-emerald-400 font-mono">
                ₹ {sheetTemplate.startsWith('SHEET_4X6') ? '50.00' : '90.00'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <button
                onClick={handleDownloadJpg}
                className="px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-1.5 shadow-lg transition"
                title="Download upright 300 DPI JPEG for Photoshop or photo printer"
              >
                <Download className="w-4 h-4" />
                <span>300 DPI JPG</span>
              </button>

              <button
                onClick={handleDownloadPdf}
                disabled={isExporting}
                className="flex-1 sm:flex-none px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-lg transition"
              >
                <Download className="w-4 h-4" />
                <span>
                  {isExporting
                    ? 'Generating PDF...'
                    : lang === 'hi'
                    ? 'प्रिंट-रेडी PDF डाउनलोड करें'
                    : 'Download Print-Ready PDF'}
                </span>
              </button>

              <button
                onClick={handlePrintDirect}
                disabled={isPrinting}
                className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-1.5 shadow-lg transition"
                title="Print exact-scale sheet directly"
              >
                {isSentToPrint ? <Check className="w-4 h-4" /> : <Printer className="w-4 h-4" />}
                <span>{isPrinting ? 'Preparing...' : isSentToPrint ? 'Print Sent!' : 'Print Direct'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
