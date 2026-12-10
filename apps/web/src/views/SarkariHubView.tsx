import React, { useState, useEffect } from 'react';
import { Landmark, FileCheck, Image, Scissors, Download, ExternalLink, Calendar, CheckCircle2, AlertCircle } from 'lucide-react';

interface SarkariHubViewProps {
  lang: 'en' | 'hi';
}

export const SarkariHubView: React.FC<SarkariHubViewProps> = ({ lang }) => {
  const [exams, setExams] = useState<any[]>([]);
  const [selectedExam, setSelectedExam] = useState<any | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [signFile, setSignFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedAssets, setProcessedAssets] = useState<{
    photo?: { url: string; width: number; height: number; sizeKb: number };
    sign?: { url: string; width: number; height: number; sizeKb: number };
  }>({});

  useEffect(() => {
    fetch('/api/v1/enterprise/sarkari/exams')
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success && Array.isArray(resData.data)) {
          setExams(resData.data);
          setSelectedExam(resData.data[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleResizeAsset = async (type: 'PHOTO' | 'SIGNATURE') => {
    const file = type === 'PHOTO' ? photoFile : signFile;
    if (!file || !selectedExam) return;

    const specs = type === 'PHOTO' ? selectedExam.photoSpecs : selectedExam.signatureSpecs;
    setIsProcessing(true);
    const formData = new FormData();
    formData.append('image', file);
    formData.append('targetWidth', String(specs.widthPx));
    formData.append('targetHeight', String(specs.heightPx));
    formData.append('maxKb', String(specs.maxKb));
    formData.append('minKb', String(specs.minKb));

    try {
      const res = await fetch('/api/v1/studio/document/resize-exam-asset', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.data?.imageBase64) {
        const raw = String(data.data.imageBase64);
        const dataUrl = raw.startsWith('data:')
          ? raw
          : `data:${data.data.mimeType || 'image/jpeg'};base64,${raw}`;
        setProcessedAssets((prev) => ({
          ...prev,
          [type === 'PHOTO' ? 'photo' : 'sign']: {
            url: dataUrl,
            width: data.data.width || specs.widthPx,
            height: data.data.height || specs.heightPx,
            sizeKb: Number(data.data.sizeKb || 0),
          },
        }));
      } else {
        alert(data.error || 'Failed to resize asset');
      }
    } catch (_) {
      alert('Error resizing asset to government specification');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-amber-600 via-orange-600 to-red-700 text-white p-6 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-amber-200 tracking-wider block">
            {lang === 'hi' ? 'सरकारी योजना व साइबर कैफे हब' : 'Govt Exam & Cyber Cafe Toolkit Hub'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {lang === 'hi' ? 'सरकारी भर्ती व परीक्षा फॉर्म सेंटर' : 'Sarkari Recruitment & Admit Card Center'}
          </h1>
          <p className="text-xs sm:text-sm text-amber-100 mt-1">
            {lang === 'hi'
              ? 'SSC, UPSC, रेलवे व पुलिस भर्ती के लिए 1-क्लिक फोटो/सिग्नेचर रीसाइज़र (सटीक KB व पिक्सेल)'
              : 'Exact pixel dimension & strict KB budget optimizer for top Indian government portals'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Exam List Column */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
            {lang === 'hi' ? 'सक्रिय सरकारी भर्तियां (Live Exams)' : 'Active Govt Recruitments'}
          </span>

          <div className="space-y-2.5">
            {exams.map((exam) => (
              <div
                key={exam.id}
                onClick={() => {
                  setSelectedExam(exam);
                  setProcessedAssets({});
                }}
                className={`p-3.5 rounded-xl border cursor-pointer transition ${
                  selectedExam?.id === exam.id
                    ? 'bg-amber-50 border-amber-500 text-amber-950 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-extrabold text-xs block text-slate-900">
                    {lang === 'hi' ? exam.examNameHi : exam.examName}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      exam.admitCardStatus === 'RELEASED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {exam.admitCardStatus === 'RELEASED' ? 'Admit Card Live' : 'Forms Open'}
                  </span>
                </div>
                <span className="text-[11px] text-slate-500 block">{exam.organizer}</span>
                <span className="text-[10px] text-slate-400 mt-1 flex items-center space-x-1">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>Last Date: {exam.lastDate}</span>
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Exam Specifications & 1-Click Form Resizer */}
        {selectedExam && (
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-4 gap-2">
                <div>
                  <span className="text-xs font-bold text-amber-600 block">
                    {selectedExam.organizer}
                  </span>
                  <h3 className="font-black text-xl text-slate-900 mt-0.5">
                    {lang === 'hi' ? selectedExam.examNameHi : selectedExam.examName}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">Registration Deadline</span>
                  <span className="text-sm font-extrabold text-rose-600 font-mono">
                    {selectedExam.lastDate}
                  </span>
                </div>
              </div>

              {/* Official Rules Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {/* Photo Spec */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center space-x-2 text-slate-900 font-bold">
                    <Image className="w-4 h-4 text-amber-600" />
                    <span>Official Candidate Photo Rules</span>
                  </div>
                  <div className="space-y-1 text-slate-600 font-medium">
                    <p>• Dimensions: <strong className="font-mono text-slate-900">{selectedExam.photoSpecs.widthPx} x {selectedExam.photoSpecs.heightPx} px</strong></p>
                    <p>• File Size: <strong className="font-mono text-slate-900">{selectedExam.photoSpecs.minKb} - {selectedExam.photoSpecs.maxKb} KB</strong></p>
                    <p>• Background: <strong className="text-slate-900">{selectedExam.photoSpecs.bgRequired}</strong></p>
                    <p>• Date Required: <strong className="text-slate-900">{selectedExam.photoSpecs.dateOnPhoto ? 'Yes (Name & Date on photo)' : 'No'}</strong></p>
                  </div>
                </div>

                {/* Signature Spec */}
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center space-x-2 text-slate-900 font-bold">
                    <FileCheck className="w-4 h-4 text-amber-600" />
                    <span>Official Signature Rules</span>
                  </div>
                  <div className="space-y-1 text-slate-600 font-medium">
                    <p>• Dimensions: <strong className="font-mono text-slate-900">{selectedExam.signatureSpecs.widthPx} x {selectedExam.signatureSpecs.heightPx} px</strong></p>
                    <p>• File Size: <strong className="font-mono text-slate-900">{selectedExam.signatureSpecs.minKb} - {selectedExam.signatureSpecs.maxKb} KB</strong></p>
                    <p>• Ink Color: <strong className="text-slate-900">{selectedExam.signatureSpecs.inkColor} Ink Pen</strong></p>
                    <p>• Format: <strong className="text-slate-900">JPG / JPEG (Clear white paper)</strong></p>
                  </div>
                </div>
              </div>

              {/* 1-Click Form Asset Resizer Tool */}
              <div className="p-5 bg-amber-50/70 rounded-2xl border border-amber-200 space-y-4">
                <span className="text-xs font-bold text-amber-950 uppercase tracking-wider block">
                  ⚡ 1-Click Auto Resizer (Govt Portal Upload Ready)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Photo Upload & Resize */}
                  <div className="bg-white p-4 rounded-xl border border-amber-200 space-y-3">
                    <span className="text-xs font-bold text-slate-800 block">Candidate Photo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                      className="text-xs text-slate-600 w-full"
                    />
                    <button
                      onClick={() => handleResizeAsset('PHOTO')}
                      disabled={!photoFile || isProcessing}
                      className="w-full py-2 bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold shadow transition"
                    >
                      {isProcessing ? 'Optimizing...' : `Resize to ${selectedExam.photoSpecs.maxKb}KB max`}
                    </button>

                    {processedAssets.photo && (
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <img src={processedAssets.photo.url} alt="Resized Photo" className="w-14 h-16 object-contain rounded border" />
                          <div className="text-[10px] text-slate-600 font-mono">
                            <span className="font-bold text-slate-900 block">{processedAssets.photo.width}×{processedAssets.photo.height}px</span>
                            <span className="text-emerald-700 font-bold">{processedAssets.photo.sizeKb.toFixed(1)} KB</span>
                          </div>
                        </div>
                        <a
                          href={processedAssets.photo.url}
                          download={`Photo_${selectedExam.id}_${Date.now()}.jpg`}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center space-x-1 shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save JPG</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Sign Upload & Resize */}
                  <div className="bg-white p-4 rounded-xl border border-amber-200 space-y-3">
                    <span className="text-xs font-bold text-slate-800 block">Candidate Signature</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setSignFile(e.target.files?.[0] || null)}
                      className="text-xs text-slate-600 w-full"
                    />
                    <button
                      onClick={() => handleResizeAsset('SIGNATURE')}
                      disabled={!signFile || isProcessing}
                      className="w-full py-2 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white rounded-lg text-xs font-bold shadow transition"
                    >
                      {isProcessing ? 'Optimizing...' : `Resize to ${selectedExam.signatureSpecs.maxKb}KB max`}
                    </button>

                    {processedAssets.sign && (
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="flex items-center space-x-2">
                          <img src={processedAssets.sign.url} alt="Resized Signature" className="w-20 h-10 object-contain rounded border" />
                          <div className="text-[10px] text-slate-600 font-mono">
                            <span className="font-bold text-slate-900 block">{processedAssets.sign.width}×{processedAssets.sign.height}px</span>
                            <span className="text-emerald-700 font-bold">{processedAssets.sign.sizeKb.toFixed(1)} KB</span>
                          </div>
                        </div>
                        <a
                          href={processedAssets.sign.url}
                          download={`Sign_${selectedExam.id}_${Date.now()}.jpg`}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold flex items-center space-x-1 shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Save JPG</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
