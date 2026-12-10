import React, { useState, useEffect, useRef } from 'react';
import {
  Wand2,
  RotateCw,
  RotateCcw,
  Sun,
  Contrast,
  Sparkles,
  Check,
  X,
  Eye,
  RefreshCw,
  Sliders,
  FileCheck,
  FileText,
  AlertCircle,
  Lightbulb,
  Crop,
} from 'lucide-react';
import {
  processImageWithStats,
  stampJpeg300Dpi,
} from '../utils/canvasPrintUtils';

export interface ImageEnhancementSettings {
  rotation: number;
  deskewAngle: number;
  brightness: number;
  contrast: number;
  autoCrop?: boolean;
  cropMargins?: { top: number; bottom: number; left: number; right: number };
  preset: 'original' | 'magic_clean' | 'xerox_bw' | 'vibrant_color' | 'shadow_remover';
}

interface ImageFixStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileItem: {
    id: string;
    fileId: string;
    name: string;
    previewUrl?: string;
    originalPreviewUrl?: string;
  } | null;
  lang: 'en' | 'hi';
  onSaveEnhanced: (
    fileId: string,
    enhancedBlob: Blob,
    newPreviewUrl: string,
    settings: ImageEnhancementSettings
  ) => Promise<void>;
}

export const ImageFixStudioModal: React.FC<ImageFixStudioModalProps> = ({
  isOpen,
  onClose,
  fileItem,
  lang,
  onSaveEnhanced,
}) => {
  const [rotation, setRotation] = useState<number>(0);
  const [deskewAngle, setDeskewAngle] = useState<number>(0);
  const [brightness, setBrightness] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(0);
  const [autoCrop, setAutoCrop] = useState<boolean>(true);
  const [cropMargins, setCropMargins] = useState<{ top: number; bottom: number; left: number; right: number }>({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  });
  const [autoCropStats, setAutoCropStats] = useState<{
    cropped: boolean;
    removedAreaPercent: number;
    detectedSkewDeg: number;
  }>({
    cropped: false,
    removedAreaPercent: 0,
    detectedSkewDeg: 0,
  });
  const [preset, setPreset] = useState<'original' | 'magic_clean' | 'xerox_bw' | 'vibrant_color' | 'shadow_remover'>('original');
  const [showOriginal, setShowOriginal] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [imageLoaded, setImageLoaded] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originalImageRef = useRef<HTMLImageElement | null>(null);

  // Initialize and load original un-cropped image WITHOUT auto-selecting any scan filter preset
  useEffect(() => {
    const sourceUrl = fileItem?.originalPreviewUrl || fileItem?.previewUrl;
    if (!isOpen || !sourceUrl) return;

    setImageLoaded(false);
    setRotation(0);
    setDeskewAngle(0);
    setBrightness(0);
    setContrast(0);
    setAutoCrop(true);
    setCropMargins({ top: 0, bottom: 0, left: 0, right: 0 });
    setPreset('original');
    setShowOriginal(false);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      originalImageRef.current = img;
      setImageLoaded(true);
    };
    img.src = sourceUrl;
  }, [isOpen, fileItem?.originalPreviewUrl, fileItem?.previewUrl]);

  // Re-render canvas whenever settings change
  useEffect(() => {
    if (!imageLoaded || !originalImageRef.current || !canvasRef.current) return;
    renderProcessedImage();
  }, [imageLoaded, rotation, deskewAngle, brightness, contrast, preset, showOriginal, autoCrop, cropMargins]);

  const renderProcessedImage = () => {
    const canvas = canvasRef.current;
    const img = originalImageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cleanModeMap: Record<typeof preset, 'none' | 'document_clean' | 'xerox_bw' | 'vibrant_color' | 'shadow_remover'> = {
      original: 'none',
      magic_clean: 'document_clean',
      xerox_bw: 'xerox_bw',
      vibrant_color: 'vibrant_color',
      shadow_remover: 'shadow_remover',
    };

    const result = showOriginal
      ? processImageWithStats(img, { autoTrim: false, rotationDeg: 0, fineAngleDeg: 0, cleanMode: 'none' })
      : processImageWithStats(img, {
          autoTrim: autoCrop,
          rotationDeg: rotation,
          fineAngleDeg: deskewAngle,
          brightness,
          contrast,
          manualCrop: cropMargins,
          cleanMode: cleanModeMap[preset],
        });

    canvas.width = result.canvas.width;
    canvas.height = result.canvas.height;
    ctx.drawImage(result.canvas, 0, 0);
    if (!showOriginal) {
      setAutoCropStats({
        cropped: result.cropped,
        removedAreaPercent: result.removedAreaPercent,
        detectedSkewDeg: result.detectedSkewDeg,
      });
    }
  };

  const handleRotateLeft = () => {
    setRotation((prev) => (prev - 90 + 360) % 360);
  };

  const handleRotateRight = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleQuickAutoFix = () => {
    setAutoCrop(true);
    setCropMargins({ top: 0, bottom: 0, left: 0, right: 0 });
    setPreset('magic_clean');
    setBrightness(0);
    setContrast(4);
    setDeskewAngle(0);
  };

  const handleReset = () => {
    setAutoCrop(false);
    setCropMargins({ top: 0, bottom: 0, left: 0, right: 0 });
    setRotation(0);
    setDeskewAngle(0);
    setBrightness(0);
    setContrast(0);
    setPreset('original');
  };

  const handleSaveAndApply = async () => {
    if (!canvasRef.current || !fileItem) return;
    setIsProcessing(true);

    try {
      canvasRef.current.toBlob(
        async (blob) => {
          if (!blob) {
            setIsProcessing(false);
            return;
          }
          const dpiBlob = await stampJpeg300Dpi(blob);
          const newPreview = URL.createObjectURL(dpiBlob);
          const settings: ImageEnhancementSettings = {
            rotation,
            deskewAngle,
            brightness,
            contrast,
            autoCrop,
            cropMargins,
            preset,
          };

          await onSaveEnhanced(fileItem.id, dpiBlob, newPreview, settings);
          setIsProcessing(false);
          onClose();
        },
        'image/jpeg',
        0.95
      );
    } catch (err) {
      alert('Failed to process image. Please try again.');
      setIsProcessing(false);
    }
  };

  if (!isOpen || !fileItem) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-700/60 overflow-hidden flex flex-col max-h-[96vh] animate-fade-in">
        {/* 1. Modal Top Bar */}
        <div className="bg-slate-900 px-3.5 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-white shrink-0 border-b border-slate-800">
          <div className="flex items-center space-x-2.5 min-w-0 flex-1">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shrink-0">
              <Wand2 className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2 flex-wrap">
                <h3 className="font-black text-xs sm:text-sm tracking-tight truncate">
                  {lang === 'hi' ? 'फोटो व डॉक्यूमेंट सुधार स्टूडियो' : 'Photo & Document Fix Studio'}
                </h3>
                <span className="hidden sm:inline-block px-2 py-0.2 rounded-full text-[10px] font-black uppercase bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  AI Auto & Manual
                </span>
              </div>
              <span className="text-[11px] text-slate-400 truncate max-w-[180px] sm:max-w-xs block font-mono">
                {fileItem.name}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={handleQuickAutoFix}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-[11px] sm:text-xs font-black transition shadow-sm flex items-center space-x-1"
              title="1-Click Automatic Fix"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? '🪄 ऑटो फिक्स' : '🪄 1-Click Auto Fix'}</span>
            </button>

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 2. Modal Body: Left Canvas Preview + Right Controls (Scrollable smoothly on Mobile!) */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-slate-100">
          {/* Left: Interactive Canvas Preview Area */}
          <div className="p-3 sm:p-6 flex flex-col items-center justify-center relative overflow-hidden bg-slate-900/95 min-h-[210px] sm:min-h-[280px] lg:min-h-[460px] shrink-0 lg:flex-1">
            {/* Guide Grid Overlay for deskewing */}
            {deskewAngle !== 0 && (
              <div
                className="absolute inset-0 pointer-events-none opacity-20"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                  backgroundSize: '30px 30px',
                }}
              />
            )}

            {!imageLoaded ? (
              <div className="flex flex-col items-center space-y-2 text-slate-400">
                <RefreshCw className="w-8 h-8 animate-spin text-blue-400" />
                <span className="text-xs font-semibold">{lang === 'hi' ? 'फोटो लोड हो रहा है...' : 'Loading image...'}</span>
              </div>
            ) : (
              <div className="relative max-w-full max-h-[210px] sm:max-h-[300px] lg:max-h-[440px] flex items-center justify-center">
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-[200px] sm:max-h-[290px] lg:max-h-[420px] object-contain rounded-lg shadow-2xl border border-slate-700 transition-transform"
                />
              </div>
            )}

            {/* Bottom Floating Bar on Canvas: Hold to Compare */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center space-x-2 bg-slate-950/80 backdrop-blur-md px-3 py-1.5 rounded-full border border-slate-700 text-xs text-white shadow-lg">
              <button
                onMouseDown={() => setShowOriginal(true)}
                onMouseUp={() => setShowOriginal(false)}
                onTouchStart={() => setShowOriginal(true)}
                onTouchEnd={() => setShowOriginal(false)}
                className="flex items-center space-x-1.5 font-bold hover:text-blue-400 select-none text-[11px]"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {showOriginal
                    ? (lang === 'hi' ? 'दिखा रहा है: असली फोटो' : 'Viewing: Original')
                    : (lang === 'hi' ? 'दबाकर रखें: असली फोटो देखें' : 'Hold to See Original')}
                </span>
              </button>
            </div>
          </div>

          {/* Right: Controls & Presets Panel */}
          <div className="w-full lg:w-80 shrink-0 bg-white p-4 sm:p-5 border-t lg:border-t-0 lg:border-l border-slate-200 lg:overflow-y-auto space-y-5">
            {/* Preset Modes (None selected by default until user clicks) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase text-slate-500 tracking-wider">
                  {lang === 'hi' ? '1. स्मार्ट स्कैन मोड्स' : '1. Smart Scan Presets'}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.2 rounded-full border ${
                  preset === 'original'
                    ? 'bg-slate-100 text-slate-500 border-slate-200'
                    : 'bg-blue-50 text-blue-700 border-blue-200'
                }`}>
                  {preset === 'original' ? (lang === 'hi' ? 'ओरिजिनल (कोई फ़िल्टर नहीं)' : 'Original (Off)') : preset.replace('_', ' ')}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    if (preset === 'magic_clean') {
                      setPreset('original');
                      setBrightness(0);
                      setContrast(0);
                    } else {
                      setPreset('magic_clean');
                      setBrightness(0);
                      setContrast(4);
                    }
                  }}
                  className={`p-2.5 rounded-xl border text-left font-bold transition flex flex-col justify-between ${
                    preset === 'magic_clean'
                      ? 'border-blue-600 bg-blue-50/80 text-blue-900 ring-2 ring-blue-500/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="flex items-center space-x-1 text-blue-700">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Magic Clean</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal mt-0.5">
                    {lang === 'hi' ? 'व्हाइट पेपर + शैडो रिमूव' : 'Whiten paper & remove shadows'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (preset === 'xerox_bw') {
                      setPreset('original');
                      setBrightness(0);
                      setContrast(0);
                    } else {
                      setPreset('xerox_bw');
                      setBrightness(5);
                      setContrast(25);
                    }
                  }}
                  className={`p-2.5 rounded-xl border text-left font-bold transition flex flex-col justify-between ${
                    preset === 'xerox_bw'
                      ? 'border-slate-800 bg-slate-900 text-white ring-2 ring-slate-800/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="flex items-center space-x-1 text-slate-800 font-black">
                    <FileText className="w-3.5 h-3.5" />
                    <span className={preset === 'xerox_bw' ? 'text-white' : ''}>Xerox Mode</span>
                  </span>
                  <span className={`text-[10px] font-normal mt-0.5 ${preset === 'xerox_bw' ? 'text-slate-300' : 'text-slate-500'}`}>
                    {lang === 'hi' ? 'सटीक B&W फोटोकॉपी' : 'High-contrast B&W print'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (preset === 'shadow_remover') {
                      setPreset('original');
                      setBrightness(0);
                      setContrast(0);
                    } else {
                      setPreset('shadow_remover');
                      setBrightness(20);
                      setContrast(12);
                    }
                  }}
                  className={`p-2.5 rounded-xl border text-left font-bold transition flex flex-col justify-between ${
                    preset === 'shadow_remover'
                      ? 'border-amber-500 bg-amber-50/80 text-amber-900 ring-2 ring-amber-500/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="flex items-center space-x-1 text-amber-600">
                    <Sun className="w-3.5 h-3.5" />
                    <span>Anti-Shadow</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal mt-0.5">
                    {lang === 'hi' ? 'अंधेरे/परछाई वाली फोटो' : 'Fix dark phone shadows'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (preset === 'vibrant_color') {
                      setPreset('original');
                      setBrightness(0);
                      setContrast(0);
                    } else {
                      setPreset('vibrant_color');
                      setBrightness(5);
                      setContrast(15);
                    }
                  }}
                  className={`p-2.5 rounded-xl border text-left font-bold transition flex flex-col justify-between ${
                    preset === 'vibrant_color'
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-900 ring-2 ring-indigo-500/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <span className="flex items-center space-x-1 text-indigo-700">
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>Color Photo</span>
                  </span>
                  <span className="text-[10px] text-slate-500 font-normal mt-0.5">
                    {lang === 'hi' ? 'पासपोर्ट/कलर ब्राइट' : 'Punchy colors for photo prints'}
                  </span>
                </button>
              </div>
            </div>

            {/* Rotation & Tirchha (Deskew) Straightener */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <span className="text-xs font-black uppercase text-slate-500 tracking-wider block">
                {lang === 'hi' ? '2. रोटेट व तिरछा सीधा करें (Deskew)' : '2. Rotate & Straighten Angle'}
              </span>

              {/* 90 degree buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleRotateLeft}
                  className="py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition flex items-center justify-center space-x-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? '90° बाएँ' : '90° Left'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRotateRight}
                  className="py-2 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold transition flex items-center justify-center space-x-1.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>{lang === 'hi' ? '90° दाएँ' : '90° Right'}</span>
                </button>
              </div>

              {/* Fine Deskew Angle Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center space-x-1">
                    <span>{lang === 'hi' ? 'तिरछा कोण (Fine Angle):' : 'Fine Tilt Angle:'}</span>
                  </span>
                  <span className="font-mono font-bold text-blue-600">
                    {deskewAngle === 0 && autoCropStats.detectedSkewDeg !== 0
                      ? `${lang === 'hi' ? 'ऑटो सीधा' : 'Auto'} ${autoCropStats.detectedSkewDeg > 0 ? '+' : ''}${autoCropStats.detectedSkewDeg}°`
                      : `${deskewAngle}°`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-30"
                  max="30"
                  value={deskewAngle}
                  onChange={(e) => setDeskewAngle(parseInt(e.target.value) || 0)}
                  className="w-full accent-blue-600 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>-30° (Left)</span>
                  <button
                    onClick={() => setDeskewAngle(0)}
                    className="text-blue-600 hover:underline font-bold"
                  >
                    {lang === 'hi' ? 'सीधा (0°)' : 'Reset'}
                  </button>
                  <span>+30° (Right)</span>
                </div>
              </div>
            </div>

            {/* Brightness & Contrast Manual Sliders */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <span className="text-xs font-black uppercase text-slate-500 tracking-wider block">
                {lang === 'hi' ? '3. ब्राइटनेस व कंट्रास्ट (Darkness Fix)' : '3. Lightness & Contrast'}
              </span>

              {/* Brightness Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center space-x-1 text-slate-600">
                    <Sun className="w-3 h-3 text-amber-500" />
                    <span>{lang === 'hi' ? 'ब्राइटनेस (रोशनी):' : 'Brightness:'}</span>
                  </span>
                  <span className="font-mono font-bold text-amber-600">{brightness > 0 ? `+${brightness}` : brightness}</span>
                </div>
                <input
                  type="range"
                  min="-50"
                  max="80"
                  value={brightness}
                  onChange={(e) => setBrightness(parseInt(e.target.value) || 0)}
                  className="w-full accent-amber-500 cursor-pointer"
                />
              </div>

              {/* Contrast Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span className="flex items-center space-x-1 text-slate-600">
                    <Contrast className="w-3 h-3 text-indigo-500" />
                    <span>{lang === 'hi' ? 'कंट्रास्ट (अक्षर साफ़):' : 'Contrast / Text Sharpness:'}</span>
                  </span>
                  <span className="font-mono font-bold text-indigo-600">{contrast > 0 ? `+${contrast}` : contrast}</span>
                </div>
                <input
                  type="range"
                  min="-30"
                  max="80"
                  value={contrast}
                  onChange={(e) => setContrast(parseInt(e.target.value) || 0)}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
              <div className="pt-2 border-t border-slate-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-slate-500 tracking-wider flex items-center space-x-1">
                    <Crop className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{lang === 'hi' ? 'ऑटो और मैनुअल क्रॉप' : 'Auto & Manual Crop'}</span>
                  </span>
                  {autoCropStats.cropped && (
                    <span className="text-[10px] font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                      -{autoCropStats.removedAreaPercent}% Extra Removed
                    </span>
                  )}
                </div>

                <label className="flex items-center justify-between cursor-pointer p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs">
                  <span className="font-bold text-emerald-900 flex items-center space-x-1.5">
                    <span>{lang === 'hi' ? '✂️ ऑटो-क्रॉप (फालतू बैकग्राउंड हटाएं)' : '✂️ Auto-Crop Extra Area'}</span>
                    {!autoCrop ? (
                      <span className="px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black">
                        {lang === 'hi' ? 'बंद' : 'Off'}
                      </span>
                    ) : autoCropStats.cropped ? (
                      <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                        -{autoCropStats.removedAreaPercent}%
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold">
                        {lang === 'hi' ? '0% बॉर्डर' : '0% Edge'}
                      </span>
                    )}
                  </span>
                  <input
                    type="checkbox"
                    checked={autoCrop}
                    onChange={(e) => setAutoCrop(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-600"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  {[
                    { key: 'top', label: lang === 'hi' ? 'ऊपर ट्रिम' : 'Top Trim' },
                    { key: 'bottom', label: lang === 'hi' ? 'नीचे ट्रिम' : 'Bottom Trim' },
                    { key: 'left', label: lang === 'hi' ? 'बाएँ ट्रिम' : 'Left Trim' },
                    { key: 'right', label: lang === 'hi' ? 'दाएँ ट्रिम' : 'Right Trim' },
                  ].map((edge) => {
                    const val = cropMargins[edge.key as keyof typeof cropMargins];
                    return (
                      <div key={edge.key} className="space-y-0.5 bg-slate-50 p-1.5 rounded-lg border border-slate-200">
                        <div className="flex justify-between font-bold text-slate-600">
                          <span>{edge.label}</span>
                          <span>{val}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="45"
                          value={val}
                          onChange={(e) =>
                            setCropMargins((prev) => ({
                              ...prev,
                              [edge.key]: parseInt(e.target.value) || 0,
                            }))
                          }
                          className="w-full accent-emerald-600"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Reset All Changes */}
            <div className="pt-2 flex justify-between items-center text-xs">
              <button
                type="button"
                onClick={handleReset}
                className="text-slate-500 hover:text-slate-800 font-bold transition flex items-center space-x-1"
              >
                <span>{lang === 'hi' ? 'मूल फोटो पर लौटें' : 'Revert to Original'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 3. Modal Footer: Save & Apply Button */}
        <div className="bg-slate-50 px-3.5 sm:px-6 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="text-[11px] text-slate-500 hidden sm:flex items-center space-x-1.5">
            <Lightbulb className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              {lang === 'hi'
                ? 'सुधार लागू होने के बाद यही साफ़ डॉक्यूमेंट सीधे दुकानदार के प्रिंटर से प्रिंट होगा।'
                : 'Applied changes will be sent directly to the shop’s local printer queue.'}
            </span>
          </div>

          <div className="flex items-center space-x-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              disabled={isProcessing}
              className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition shrink-0"
            >
              {lang === 'hi' ? 'रद्द करें' : 'Cancel'}
            </button>

            <button
              onClick={handleSaveAndApply}
              disabled={isProcessing}
              className="flex-1 sm:flex-initial px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black transition shadow-md flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{lang === 'hi' ? 'प्रोसेसिंग...' : 'Saving...'}</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>{lang === 'hi' ? 'प्रिंट हेतु सेव करें (Apply to Print)' : 'Apply to Print'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
