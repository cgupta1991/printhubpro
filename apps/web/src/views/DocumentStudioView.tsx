import React, { useState } from 'react';
import { FileText, Files, Scissors, RotateCw, Image as ImageIcon, Sparkles, Download, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';

interface DocumentStudioViewProps {
  lang: 'en' | 'hi';
}

export const DocumentStudioView: React.FC<DocumentStudioViewProps> = ({ lang }) => {
  const [activeTab, setActiveTab] = useState<'pdf-tools' | 'exam-resizer' | 'resume'>('pdf-tools');

  // Exam Resizer state
  const [examPreset, setExamPreset] = useState('SSC_PHOTO');
  const [customMaxKb, setCustomMaxKb] = useState(50);
  const [examImageFile, setExamImageFile] = useState<File | null>(null);
  const [resizedResult, setResizedResult] = useState<any | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Resume Maker state
  const [fullName, setFullName] = useState('Vikram Aditya Sharma');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [email, setEmail] = useState('vikram.sharma@example.com');
  const [address, setAddress] = useState('Civil Lines, Bhopal, MP');
  const [summary, setSummary] = useState('Goal-driven B.Com graduate with 2+ years accounting and GST expertise.');
  const [education, setEducation] = useState('B.Com (Honours) - Bhopal University (2023)');
  const [experience, setExperience] = useState('Junior Accountant at Shree Enterprises (2023 - 2025)');
  const [skills, setSkills] = useState('Tally Prime, MS Excel, GST Filing, Hindi & English Typing');
  const [isGeneratingResume, setIsGeneratingResume] = useState(false);

  // PDF Merge state
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [isMerging, setIsMerging] = useState(false);
  const [mergedPdfUrl, setMergedPdfUrl] = useState<string | null>(null);

  // Handle Exam Asset Resize
  const handleResizeExam = async () => {
    if (!examImageFile) {
      alert(lang === 'hi' ? 'कृपया फोटो या सिग्नेचर चुनें' : 'Please upload photo or signature');
      return;
    }

    setIsProcessing(true);
    try {
      const formData = new FormData();
      formData.append('image', examImageFile);
      formData.append('preset', examPreset);
      formData.append('maxKb', String(customMaxKb));

      const res = await fetch('/api/v1/studio/document/resize-exam-asset', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setResizedResult(data.data);
      }
    } catch (err) {
      alert('Error resizing image');
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle Generate Resume PDF
  const handleGenerateResume = async () => {
    setIsGeneratingResume(true);
    try {
      const payload = {
        fullName,
        phone,
        email,
        address,
        summary,
        education: [
          { degree: education, institution: '', year: '2023' },
        ],
        experience: [
          { role: experience, company: '', duration: '2023-2025' },
        ],
        skills: skills.split(',').map((s) => s.trim()),
      };

      const res = await fetch('/api/v1/studio/document/generate-resume?format=pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Resume_${fullName.replace(/\s+/g, '_')}.pdf`;
      link.click();
    } catch (err) {
      alert('Failed to generate resume');
    } finally {
      setIsGeneratingResume(false);
    }
  };

  // Handle PDF Merge
  const handleMergePdfs = async () => {
    if (mergeFiles.length < 2) {
      alert(lang === 'hi' ? 'कृपया कम से कम 2 PDF फाइलें चुनें' : 'Please select at least 2 PDF files to merge');
      return;
    }

    setIsMerging(true);
    try {
      const formData = new FormData();
      mergeFiles.forEach((file) => formData.append('files', file));

      const res = await fetch('/api/v1/studio/document/pdf/merge?format=pdf', {
        method: 'POST',
        body: formData,
      });

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setMergedPdfUrl(url);

      const link = document.createElement('a');
      link.href = url;
      link.download = `Merged_Document_${Date.now()}.pdf`;
      link.click();
    } catch (err) {
      alert('Failed to merge PDFs');
    } finally {
      setIsMerging(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-700 via-teal-800 to-slate-900 text-white p-6 rounded-2xl shadow-lg">
        <span className="text-xs uppercase font-bold text-teal-300 tracking-wider block">
          {lang === 'hi' ? 'साइबर कैफ़े एवं सरकारी फॉर्म टूल्स' : 'Cyber Cafe & Govt Exam Document Toolkit'}
        </span>
        <h1 className="text-2xl sm:text-3xl font-black mt-1">
          {lang === 'hi'
            ? 'डॉक्यूमेंट स्टूडियो (PDF टूल्स, फोटो/साइन रिसाइज़र व रिज़्यूमे)'
            : 'Document Studio (PDF Toolkit, Sarkari Resizer & Resume Maker)'}
        </h1>
        <p className="text-xs sm:text-sm text-teal-100 mt-1">
          {lang === 'hi'
            ? 'सरकारी नौकरी फॉर्म के लिए फोटो-साइन KB लिमिट सेट करें, PDF मर्ज करें, या 1 मिनट में रिज़्यूमे बनाएं'
            : 'Exact KB constraints for SSC/UPSC forms, high-speed PDF tools, and instant professional resumes'}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-200 pb-2">
        <button
          onClick={() => setActiveTab('pdf-tools')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'pdf-tools'
              ? 'bg-emerald-600 text-white shadow'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Files className="w-4 h-4" />
          <span>{lang === 'hi' ? 'PDF टूल्स (Merge/Split)' : 'PDF Toolkit'}</span>
        </button>

        <button
          onClick={() => setActiveTab('exam-resizer')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'exam-resizer'
              ? 'bg-emerald-600 text-white shadow'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Scissors className="w-4 h-4" />
          <span>{lang === 'hi' ? 'सरकारी फॉर्म फोटो/साइन (KB Resizer)' : 'Govt Exam Resizer'}</span>
        </button>

        <button
          onClick={() => setActiveTab('resume')}
          className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition ${
            activeTab === 'resume'
              ? 'bg-emerald-600 text-white shadow'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>{lang === 'hi' ? 'त्वरित रिज़्यूमे / बायोडाटा' : 'Resume & Biodata Maker'}</span>
        </button>
      </div>

      {/* Tab 1: PDF Tools */}
      {activeTab === 'pdf-tools' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* PDF Merge Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-800 text-base flex items-center space-x-2">
              <Files className="w-5 h-5 text-emerald-600" />
              <span>{lang === 'hi' ? 'PDF मर्ज करें (Merge Multiple PDFs)' : 'Merge Multiple PDFs'}</span>
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'दो या दो से अधिक PDF फाइलों को एक सिंगल फाइल में जोड़ें'
                : 'Combine two or more PDFs into a single continuous document'}
            </p>

            <div className="border-2 border-dashed border-slate-200 hover:border-emerald-500 rounded-xl p-6 text-center cursor-pointer relative bg-slate-50">
              <input
                type="file"
                multiple
                accept=".pdf"
                onChange={(e) => {
                  if (e.target.files) setMergeFiles(Array.from(e.target.files));
                }}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <Files className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <span className="text-xs font-semibold text-slate-700 block">
                {mergeFiles.length > 0
                  ? `${mergeFiles.length} PDFs selected`
                  : lang === 'hi'
                  ? 'यहाँ PDF फाइलें चुनें'
                  : 'Select PDF files to merge'}
              </span>
            </div>

            {mergeFiles.length > 0 && (
              <ul className="text-xs text-slate-600 space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
                {mergeFiles.map((f, i) => (
                  <li key={i} className="flex justify-between">
                    <span>{f.name}</span>
                    <span className="text-slate-400">{(f.size / 1024).toFixed(0)} KB</span>
                  </li>
                ))}
              </ul>
            )}

            <button
              onClick={handleMergePdfs}
              disabled={isMerging || mergeFiles.length < 2}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 shadow transition"
            >
              {isMerging && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{lang === 'hi' ? 'PDF मर्ज करके डाउनलोड करें' : 'Merge & Download PDF'}</span>
            </button>
          </div>

          {/* Images to PDF Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-800 text-base flex items-center space-x-2">
              <ImageIcon className="w-5 h-5 text-teal-600" />
              <span>{lang === 'hi' ? 'फोटो को PDF बनाएं (Images to PDF)' : 'Convert Images to PDF'}</span>
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'hi'
                ? 'मोबाइल से खींचे गए डॉक्यूमेंट या फोटो को A4 PDF में बदलें'
                : 'Convert phone photos or scanned images into a clean multi-page A4 PDF'}
            </p>

            <div className="border-2 border-dashed border-slate-200 hover:border-teal-500 rounded-xl p-6 text-center cursor-pointer relative bg-slate-50">
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={async (e) => {
                  if (!e.target.files || e.target.files.length === 0) return;
                  const formData = new FormData();
                  Array.from(e.target.files).forEach((f) => formData.append('images', f));

                  try {
                    const res = await fetch('/api/v1/studio/document/images-to-pdf?format=pdf', {
                      method: 'POST',
                      body: formData,
                    });
                    const blob = await res.blob();
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = `Images_Compiled_${Date.now()}.pdf`;
                    link.click();
                  } catch (err) {
                    alert('Images to PDF conversion failed');
                  }
                }}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              />
              <ImageIcon className="w-8 h-8 text-teal-600 mx-auto mb-2" />
              <span className="text-xs font-semibold text-slate-700 block">
                {lang === 'hi' ? 'फोटो चुनें (JPG/PNG)' : 'Select Photos / Images'}
              </span>
              <span className="text-[10px] text-slate-400 block mt-1">
                Auto-converts and downloads A4 PDF
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Sarkari Exam Resizer */}
      {activeTab === 'exam-resizer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <h2 className="font-bold text-slate-800 text-base">
              {lang === 'hi' ? 'सरकारी परीक्षा प्रीसेट चुनें' : 'Govt Exam Preset & KB Limits'}
            </h2>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {lang === 'hi' ? 'एग्जाम / फॉर्म प्रीसेट' : 'Exam Preset'}
              </label>
              <select
                value={examPreset}
                onChange={(e) => {
                  setExamPreset(e.target.value);
                  if (e.target.value === 'SSC_PHOTO' || e.target.value === 'UPSC_PHOTO') setCustomMaxKb(50);
                  if (e.target.value === 'SSC_SIGNATURE' || e.target.value === 'UPSC_SIGNATURE') setCustomMaxKb(20);
                }}
                className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs font-semibold"
              >
                <option value="SSC_PHOTO">SSC CGL / CHSL / MTS Photo (20KB - 50KB, 200x230 px)</option>
                <option value="SSC_SIGNATURE">SSC Signature (10KB - 20KB, 140x60 px)</option>
                <option value="UPSC_PHOTO">UPSC Photo (20KB - 50KB, 350x350 px)</option>
                <option value="UPSC_SIGNATURE">UPSC Signature (10KB - 20KB, 350x350 px)</option>
                <option value="RAILWAY_PHOTO">Railway RRB Photo (20KB - 70KB)</option>
                <option value="CUSTOM">Custom KB & Dimensions</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {lang === 'hi' ? 'अधिकतम फाइल साइज (Max KB)' : 'Maximum File Size (KB)'}
              </label>
              <input
                type="number"
                value={customMaxKb}
                onChange={(e) => setCustomMaxKb(Number(e.target.value))}
                className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-bold"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                {lang === 'hi' ? 'फोटो या साइन अपलोड करें' : 'Upload Image'}
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files) setExamImageFile(e.target.files[0]);
                }}
                className="w-full text-xs"
              />
            </div>

            <button
              onClick={handleResizeExam}
              disabled={isProcessing || !examImageFile}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 shadow transition"
            >
              {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{lang === 'hi' ? 'रिसाइज करें व KB चेक करें' : 'Resize & Compress to KB'}</span>
            </button>
          </div>

          {/* Preview & Output */}
          <div className="lg:col-span-2 bg-slate-900 text-white p-6 rounded-2xl shadow-xl flex flex-col justify-between space-y-6">
            <div>
              <span className="text-xs uppercase font-bold text-emerald-400 tracking-wider block">
                Result Output
              </span>
              <h3 className="text-lg font-bold mt-1">
                {lang === 'hi' ? 'सरकारी फॉर्म रेडी इमेज' : 'Sarkari Form-Ready Asset'}
              </h3>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-950/80 rounded-xl border border-slate-800 min-h-[240px]">
              {resizedResult ? (
                <div className="text-center space-y-3">
                  <img
                    src={resizedResult.imageBase64}
                    alt="resized-asset"
                    className="max-h-48 border-2 border-emerald-500 rounded bg-white shadow-md mx-auto"
                  />
                  <div className="flex justify-center space-x-4 text-xs font-mono">
                    <span className="text-emerald-400 font-bold">
                      Size: {resizedResult.sizeKb} KB (Target: ≤{customMaxKb} KB)
                    </span>
                    <span className="text-slate-300">
                      Dimensions: {resizedResult.width}x{resizedResult.height} px
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center text-slate-500 text-xs">
                  <Scissors className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <span>Upload an image and click Resize to see output</span>
                </div>
              )}
            </div>

            {resizedResult && (
              <a
                href={resizedResult.imageBase64}
                download={`Sarkari_${examPreset}_${Date.now()}.jpg`}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs text-center flex items-center justify-center space-x-2 shadow transition"
              >
                <Download className="w-4 h-4" />
                <span>Download Form-Ready File ({resizedResult.sizeKb} KB)</span>
              </a>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Resume Maker */}
      {activeTab === 'resume' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h2 className="font-bold text-slate-800 text-base flex items-center space-x-2">
              <FileText className="w-5 h-5 text-blue-600" />
              <span>{lang === 'hi' ? 'रिज़्यूमे डिटेल्स भरें' : 'Candidate Resume Details'}</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Email</label>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Address / City</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-2 border border-slate-300 rounded-lg text-xs"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Professional Summary / Objective</label>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Education</label>
              <input
                type="text"
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Experience / Training</label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Skills (Comma separated)</label>
              <input
                type="text"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>

            <button
              onClick={handleGenerateResume}
              disabled={isGeneratingResume}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 shadow transition"
            >
              {isGeneratingResume && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{lang === 'hi' ? 'प्रोफेशनल A4 रिज़्यूमे PDF डाउनलोड करें' : 'Download Standard A4 Resume PDF'}</span>
            </button>
          </div>

          {/* Quick Preview Card */}
          <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 text-slate-800 space-y-4">
            <span className="text-xs uppercase font-bold text-blue-600 tracking-wider block">
              Live Preview Card
            </span>
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
              <h3 className="font-extrabold text-base text-blue-900">{fullName}</h3>
              <p className="text-[11px] text-slate-500">{phone} • {email}</p>
              <div className="border-t border-slate-100 pt-2 text-xs text-slate-700">
                <span className="font-bold block text-[10px] uppercase text-slate-400">Objective</span>
                <p className="text-[11px] mt-0.5">{summary}</p>
              </div>
              <div className="border-t border-slate-100 pt-2 text-xs text-slate-700">
                <span className="font-bold block text-[10px] uppercase text-slate-400">Skills</span>
                <p className="text-[11px] mt-0.5">{skills}</p>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              Formatted according to standard Indian commercial print and recruitment guidelines.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
