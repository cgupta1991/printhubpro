import React, { useState, useRef, useEffect } from 'react';
import { Camera, Download, Sliders, RotateCw, Grid, Printer, Check, Undo2, Sparkles, Image as ImageIcon } from 'lucide-react';

interface PhotoStudioViewProps {
  lang: 'en' | 'hi';
}

export const PhotoStudioView: React.FC<PhotoStudioViewProps> = ({ lang }) => {
  // Preset & Sheet Template states
  const [selectedPreset, setSelectedPreset] = useState('INDIAN_PASSPORT');
  const [sheetTemplate, setSheetTemplate] = useState('SHEET_4X6_8_PHOTOS');
  const [photoCopies, setPhotoCopies] = useState(8);

  // Adjustment Controls
  const [brightness, setBrightness] = useState(100); // 0 - 200%
  const [contrast, setContrast] = useState(100); // 0 - 200%
  const [saturation, setSaturation] = useState(100); // 0 - 200%
  const [warmth, setWarmth] = useState(0); // -50 (cool) to +50 (warm)
  const [rotation, setRotation] = useState(0); // 0, 90, 180, 270
  const [isExporting, setIsExporting] = useState(false);
  const [isSentToPrint, setIsSentToPrint] = useState(false);

  // Default sample passport photo (clean canvas generated placeholder)
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Initialize a default sample face on first load
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 413;
    canvas.height = 531;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Solid clean background (light blue/white standard passport background)
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Simple silhouette placeholder
      ctx.fillStyle = '#94A3B8';
      // Head
      ctx.beginPath();
      ctx.arc(206, 210, 80, 0, Math.PI * 2);
      ctx.fill();

      // Shoulders
      ctx.beginPath();
      ctx.ellipse(206, 440, 150, 120, 0, 0, Math.PI);
      ctx.fill();

      // Text label
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PASSPORT PHOTO', 206, 220);

      setPhotoUrl(canvas.toDataURL('image/png'));
    }
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setPhotoUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const resetAdjustments = () => {
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setWarmth(0);
    setRotation(0);
  };

  const rotateImage = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  // Live CSS Filter string
  const filterStyle = {
    filter: `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) sepia(${
      warmth > 0 ? warmth : 0
    }%) hue-rotate(${warmth < 0 ? warmth * 2 : 0}deg)`,
    transform: `rotate(${rotation}deg)`,
    transition: 'filter 0.15s ease, transform 0.2s ease',
  };

  // Render High-DPI PDF Download
  const handleDownloadPdf = async () => {
    if (!photoUrl) return;
    setIsExporting(true);

    try {
      // Create offscreen canvas to apply filters before exporting
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = photoUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
      });

      const offCanvas = document.createElement('canvas');
      offCanvas.width = img.width || 413;
      offCanvas.height = img.height || 531;
      const ctx = offCanvas.getContext('2d');

      if (ctx) {
        ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
        ctx.drawImage(img, 0, 0, offCanvas.width, offCanvas.height);
      }

      const processedBase64 = offCanvas.toDataURL('image/png');

      const res = await fetch('/api/v1/studio/photo/render-sheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          presetId: selectedPreset,
          sheetTemplateId: sheetTemplate,
          copies: photoCopies,
          addCutGuides: true,
          imageBase64: processedBase64,
        }),
      });

      const data = await res.json();
      if (data.success && data.data.pdfBase64) {
        // Trigger browser download
        const byteCharacters = atob(data.data.pdfBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `Photo_Sheet_${selectedPreset}_${Date.now()}.pdf`;
        link.click();
      }
    } catch (err) {
      alert('Failed to generate print-ready PDF');
    } finally {
      setIsExporting(false);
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
              ? '4x6 या A4 शीट पर 8, 16 या 32 फोटो 15 सेकंड में ऑटोमैटिक सेट करें — 300 DPI प्रिंट रेडी'
              : 'Auto-pack 8, 16, or 32 photos on 4x6 or A4 sheets with cutting guides in 15 seconds'}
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

      {/* Main Studio Grid: Editor, Preview & Sheet Packer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Controls & Adjustments (1 Col) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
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
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-semibold"
            >
              <option value="INDIAN_PASSPORT">
                🇮🇳 Indian Passport / PAN Card (35x45mm)
              </option>
              <option value="US_VISA">🇺🇸 US / Schengen Visa (2x2 inch / 51x51mm)</option>
              <option value="STAMP_SIZE">📮 Stamp Size Photo (20x25mm)</option>
              <option value="PHOTO_4X6">🖼️ 4x6 Full Postcard Photo</option>
            </select>
          </div>

          {/* Sheet Template Selector */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              {lang === 'hi' ? 'प्रिंट शीट लेआउट' : 'Paper Sheet Packing'}
            </label>
            <select
              value={sheetTemplate}
              onChange={(e) => {
                setSheetTemplate(e.target.value);
                if (e.target.value === 'SHEET_4X6_8_PHOTOS') setPhotoCopies(8);
                if (e.target.value === 'SHEET_A4_16_PHOTOS') setPhotoCopies(16);
                if (e.target.value === 'SHEET_A4_32_PHOTOS') setPhotoCopies(32);
              }}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-semibold"
            >
              <option value="SHEET_4X6_8_PHOTOS">
                4x6 Photo Paper — 8 Photos (2x4 Grid)
              </option>
              <option value="SHEET_A4_16_PHOTOS">
                A4 Photo Paper — 16 Photos (4x4 Grid)
              </option>
              <option value="SHEET_A4_32_PHOTOS">
                A4 Photo Paper — 32 Stamp Photos (8x4 Grid)
              </option>
            </select>
          </div>

          {/* Sliders */}
          <div className="space-y-4 pt-2">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                <span>{lang === 'hi' ? 'ब्राइटनेस (Brightness)' : 'Brightness'}</span>
                <span>{brightness}%</span>
              </div>
              <input
                type="range"
                min="50"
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
                min="50"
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
                min="0"
                max="200"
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

          <div className="flex space-x-2 pt-2">
            <button
              onClick={rotateImage}
              className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Rotate 90°</span>
            </button>
            <button
              onClick={() => {
                setBrightness(115);
                setContrast(110);
                setSaturation(105);
              }}
              className="flex-1 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 transition"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Studio Auto-Fix</span>
            </button>
          </div>

          {/* Smart Studio Background Selector */}
          <div className="pt-3 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-700 block mb-2">
              {lang === 'hi' ? 'स्टूडियो बैकग्राउंड (Passport / Visa)' : 'Studio Background (Passport / Visa)'}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {[
                { name: 'Pure White', color: '#FFFFFF', border: 'border-slate-300' },
                { name: 'Sky Blue', color: '#E0F2FE', border: 'border-sky-300' },
                { name: 'Govt Blue', color: '#2563EB', border: 'border-blue-600' },
                { name: 'Light Gray', color: '#E2E8F0', border: 'border-slate-400' },
              ].map((bg, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    const canvas = document.createElement('canvas');
                    canvas.width = 413;
                    canvas.height = 531;
                    const ctx = canvas.getContext('2d');
                    if (ctx) {
                      ctx.fillStyle = bg.color;
                      ctx.fillRect(0, 0, canvas.width, canvas.height);
                      ctx.fillStyle = bg.color === '#2563EB' ? '#CBD5E1' : '#64748B';
                      ctx.beginPath();
                      ctx.arc(206, 210, 80, 0, Math.PI * 2);
                      ctx.fill();
                      ctx.beginPath();
                      ctx.ellipse(206, 440, 150, 120, 0, 0, Math.PI);
                      ctx.fill();
                      setPhotoUrl(canvas.toDataURL('image/png'));
                    }
                  }}
                  className={`flex flex-col items-center p-1.5 rounded-lg border text-[10px] font-semibold transition hover:scale-105 bg-slate-50 ${bg.border}`}
                >
                  <span className="w-5 h-5 rounded-full shadow-inner block mb-1 border border-black/10" style={{ backgroundColor: bg.color }} />
                  <span>{bg.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Middle & Right: Live Sheet Packing Visualizer (2 Cols) */}
        <div className="lg:col-span-2 bg-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col justify-between space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold flex items-center space-x-2">
                <Grid className="w-5 h-5 text-blue-400" />
                <span>
                  {lang === 'hi' ? 'शीट पैकिंग पूर्वावलोकन' : 'Print Sheet Layout Preview'}
                </span>
              </h2>
              <span className="text-xs text-slate-400">
                {sheetTemplate === 'SHEET_4X6_8_PHOTOS'
                  ? '4x6 Inch Photo Paper • 8 Photos (2x4 Grid) with Cut Guides'
                  : 'A4 Photo Paper • 16 Photos (4x4 Grid) with Cut Guides'}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-slate-800 text-blue-400 border border-slate-700">
                300 DPI High-Res
              </span>
            </div>
          </div>

          {/* Interactive Sheet Canvas Simulator */}
          <div className="flex-1 flex items-center justify-center p-4 bg-slate-950/70 rounded-xl border border-slate-800 min-h-[360px]">
            {/* Sheet Container matching 4x6 aspect ratio */}
            <div
              className={`bg-white rounded-lg shadow-2xl p-3 border-2 border-slate-300 relative transition-all duration-300 ${
                sheetTemplate === 'SHEET_4X6_8_PHOTOS'
                  ? 'w-[260px] sm:w-[300px] h-[390px] sm:h-[450px]'
                  : 'w-[300px] sm:w-[350px] h-[420px] sm:h-[490px]'
              }`}
            >
              {/* Cutting Grid */}
              <div
                className={`grid w-full h-full gap-2 p-1 ${
                  sheetTemplate === 'SHEET_4X6_8_PHOTOS'
                    ? 'grid-cols-2 grid-rows-4'
                    : 'grid-cols-4 grid-rows-4'
                }`}
              >
                {Array.from({ length: photoCopies }).map((_, idx) => (
                  <div
                    key={idx}
                    className="border border-dashed border-slate-300 rounded overflow-hidden flex items-center justify-center bg-slate-100 relative group"
                  >
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt="passport-thumb"
                        style={filterStyle}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-400" />
                    )}
                    <div className="absolute inset-0 border border-slate-400/30 pointer-events-none" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Export & Actions Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-4">
            <div className="text-left">
              <span className="text-xs text-slate-400 block">
                {lang === 'hi' ? 'अनुमानित शीट लागत' : 'Estimated Sheet Print Cost'}
              </span>
              <span className="text-2xl font-bold text-emerald-400 font-mono">
                ₹ {sheetTemplate === 'SHEET_4X6_8_PHOTOS' ? '50.00' : '90.00'}
              </span>
            </div>

            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <button
                onClick={handleDownloadPdf}
                disabled={isExporting}
                className="flex-1 sm:flex-none px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-lg transition"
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
                onClick={() => {
                  setIsSentToPrint(true);
                  setTimeout(() => setIsSentToPrint(false), 3000);
                }}
                className="px-4 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-1.5 shadow-lg transition"
                title="Send directly to shop printer"
              >
                {isSentToPrint ? <Check className="w-4 h-4" /> : <Printer className="w-4 h-4" />}
                <span>{isSentToPrint ? 'Sent!' : 'Print Direct'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
