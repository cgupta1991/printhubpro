import React, { useState, useRef } from 'react';
import { CreditCard, Download, Printer, Upload, Sparkles, Check, Scissors, Layers, Eye } from 'lucide-react';

interface PvcCardStudioViewProps {
  lang: 'en' | 'hi';
}

export const PvcCardStudioView: React.FC<PvcCardStudioViewProps> = ({ lang }) => {
  const [cardType, setCardType] = useState<'AADHAAR' | 'PAN' | 'VOTER' | 'DRIVING_LICENSE' | 'CUSTOM_ID'>('AADHAAR');
  const [sheetType, setSheetType] = useState<'SINGLE_CR80' | 'A4_SHEET_5_CARDS'>('A4_SHEET_5_CARDS');
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [enhanceContrast, setEnhanceContrast] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, side: 'front' | 'back') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          if (side === 'front') setFrontImage(event.target.result as string);
          else setBackImage(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGeneratePdf = async () => {
    setIsExporting(true);
    try {
      const res = await fetch('/api/v1/enterprise/pvc/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardType,
          sheetType,
          frontImageBase64: frontImage,
          backImageBase64: backImage,
          enhanceContrast,
        }),
      });

      const data = await res.json();
      if (data.success && data.data.pdfBase64) {
        const byteCharacters = atob(data.data.pdfBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/pdf' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `PVC_${cardType}_${sheetType}_${Date.now()}.pdf`;
        link.click();
      }
    } catch (_) {
      alert('Error generating PVC Card PDF');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-800 text-white p-6 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-emerald-200 tracking-wider block">
            {lang === 'hi' ? 'स्मार्ट पीवीसी कार्ड स्टूडियो' : 'Smart PVC Plastic Card Studio'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {lang === 'hi' ? 'आधार, पैन, वोटर व आयुष्मान पीवीसी कार्ड प्रिंटर' : 'Aadhaar, PAN & Voter CR-80 PVC Card Printer'}
          </h1>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1">
            {lang === 'hi'
              ? 'स्टैंडर्ड CR-80 साइज (85.6 × 54mm) — डायरेक्ट PVC प्रिंटर या A4 लैमिनेशन शीट कटिंग गाइड के साथ'
              : 'Standard CR-80 (85.6 x 54mm) with auto front-back alignment and fold/cut guides'}
          </p>
        </div>

        <button
          onClick={handleGeneratePdf}
          disabled={isExporting}
          className="px-6 py-3 bg-white hover:bg-emerald-50 text-emerald-900 rounded-xl font-extrabold text-sm flex items-center space-x-2 shadow-md transition"
        >
          <Download className={`w-4 h-4 ${isExporting ? 'animate-bounce' : ''}`} />
          <span>{isExporting ? 'Generating PDF...' : lang === 'hi' ? 'प्रिंट-रेडी PDF डाउनलोड करें' : 'Download Print PDF'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Controls Column */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase block mb-2">
              {lang === 'hi' ? 'कार्ड का प्रकार चुनें' : 'Select Card Type'}
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {[
                { id: 'AADHAAR', name: 'e-Aadhaar Card' },
                { id: 'PAN', name: 'PAN Card (NSDL/UTI)' },
                { id: 'VOTER', name: 'Voter ID (EPIC)' },
                { id: 'DRIVING_LICENSE', name: 'Driving License' },
              ].map((card) => (
                <button
                  key={card.id}
                  onClick={() => setCardType(card.id as any)}
                  className={`p-3 rounded-xl border text-left font-bold transition ${
                    cardType === card.id
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-900 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  <CreditCard className="w-4 h-4 mb-1 text-emerald-600" />
                  <span>{card.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-700 uppercase block mb-2">
              {lang === 'hi' ? 'प्रिंटिंग शीट फॉर्मेट' : 'Printing Sheet Format'}
            </label>
            <div className="space-y-2 text-xs">
              <label
                onClick={() => setSheetType('A4_SHEET_5_CARDS')}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                  sheetType === 'A4_SHEET_5_CARDS'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                <div>
                  <span className="block font-bold">A4 Glossy / Lamination Sheet (Cut & Fold)</span>
                  <span className="text-[11px] text-slate-500 font-normal">Side-by-side front & back with cutting guide</span>
                </div>
                <Scissors className="w-4 h-4 text-emerald-600" />
              </label>

              <label
                onClick={() => setSheetType('SINGLE_CR80')}
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                  sheetType === 'SINGLE_CR80'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                <div>
                  <span className="block font-bold">Direct PVC Card Printer (CR-80 Thermal)</span>
                  <span className="text-[11px] text-slate-500 font-normal">Evolis, Zebra, Magicard, Fargo</span>
                </div>
                <Printer className="w-4 h-4 text-emerald-600" />
              </label>
            </div>
          </div>

          {/* Upload Inputs */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1">
                {lang === 'hi' ? 'कार्ड का अगला भाग (Front Side)' : 'Front Side Image/Scan'}
              </span>
              <input
                type="file"
                ref={frontInputRef}
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'front')}
                className="hidden"
              />
              <button
                onClick={() => frontInputRef.current?.click()}
                className="w-full py-2.5 px-3 border border-slate-300 hover:border-emerald-500 rounded-xl text-xs font-semibold text-slate-700 flex items-center justify-center space-x-2 bg-slate-50 hover:bg-emerald-50/50"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                <span>{frontImage ? 'Change Front Image ✓' : 'Upload Front Scan'}</span>
              </button>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-700 block mb-1">
                {lang === 'hi' ? 'कार्ड का पिछला भाग (Back Side)' : 'Back Side Image/Scan'}
              </span>
              <input
                type="file"
                ref={backInputRef}
                accept="image/*"
                onChange={(e) => handleImageUpload(e, 'back')}
                className="hidden"
              />
              <button
                onClick={() => backInputRef.current?.click()}
                className="w-full py-2.5 px-3 border border-slate-300 hover:border-emerald-500 rounded-xl text-xs font-semibold text-slate-700 flex items-center justify-center space-x-2 bg-slate-50 hover:bg-emerald-50/50"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-600" />
                <span>{backImage ? 'Change Back Image ✓' : 'Upload Back Scan'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Live Visual Preview Canvas */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <Eye className="w-4 h-4 text-emerald-600" />
              <h3 className="font-bold text-sm text-slate-900">
                {lang === 'hi' ? 'लाइव CR-80 पीवीसी लेआउट प्रीव्यू' : 'Live CR-80 PVC Layout Preview (85.6 x 54 mm)'}
              </h3>
            </div>
            <span className="text-[11px] font-mono text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              300 DPI High Resolution
            </span>
          </div>

          {/* Cards Display */}
          <div className="p-8 bg-slate-100 rounded-2xl flex flex-col sm:flex-row items-center justify-center gap-6 overflow-x-auto">
            {/* Front Card */}
            <div className="w-[280px] h-[176px] bg-white rounded-xl shadow-lg border border-slate-300 p-4 relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">
                  {cardType} — FRONT
                </span>
                <span className="text-[9px] text-slate-400 font-mono">CR-80</span>
              </div>

              {frontImage ? (
                <img src={frontImage} alt="Front" className="h-24 w-full object-contain rounded my-auto" />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 my-auto">
                  <CreditCard className="w-8 h-8 mb-1 opacity-40" />
                  <span className="text-[11px]">Front Scan Placeholder</span>
                </div>
              )}

              <div className="flex justify-between items-center text-[8px] text-slate-400 border-t border-slate-100 pt-1">
                <span>GOVT OF INDIA</span>
                <span>85.6 x 54 mm</span>
              </div>
            </div>

            {/* Scissors / Cutting divider indicator */}
            <div className="hidden sm:flex flex-col items-center justify-center text-slate-400">
              <Scissors className="w-5 h-5 text-slate-400 mb-1" />
              <span className="text-[9px] font-mono [writing-mode:vertical-lr]">CUT LINE</span>
            </div>

            {/* Back Card */}
            <div className="w-[280px] h-[176px] bg-white rounded-xl shadow-lg border border-slate-300 p-4 relative overflow-hidden flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-[10px] font-black uppercase text-emerald-800 tracking-wider">
                  {cardType} — BACK
                </span>
                <span className="text-[9px] text-slate-400 font-mono">CR-80</span>
              </div>

              {backImage ? (
                <img src={backImage} alt="Back" className="h-24 w-full object-contain rounded my-auto" />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 my-auto">
                  <Layers className="w-8 h-8 mb-1 opacity-40" />
                  <span className="text-[11px]">Back Address & QR Placeholder</span>
                </div>
              )}

              <div className="flex justify-between items-center text-[8px] text-slate-400 border-t border-slate-100 pt-1">
                <span>SECURITY QR ENCODED</span>
                <span>PVC LAMINATE</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 space-y-1">
            <span className="font-extrabold block">💡 Cyber Cafe Pro Tip:</span>
            <p>
              e-Aadhaar PDF या स्कैन को अपलोड करने पर यह स्वतः फ्रंट और बैक को 85.6 x 54mm के मानक कार्ड आकार में सेट करता है। इसे सीधे 250 GSM फोटो पेपर पर प्रिंट करके 125 माइक्रोन PVC पाउच में लैमिनेट किया जा सकता है।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
