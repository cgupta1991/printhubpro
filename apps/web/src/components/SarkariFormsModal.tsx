import React, { useState } from 'react';
import {
  FileText,
  X,
  Search,
  Check,
  Download,
  Printer,
  Sparkles,
  ExternalLink,
  Building2,
  GraduationCap,
  FileCheck2,
  FileSpreadsheet,
} from 'lucide-react';

export interface SarkariFormTemplate {
  id: string;
  title: string;
  category: 'SARKARI' | 'ID_CERT' | 'EDUCATION' | 'UTILITY';
  pages: number;
  description: string;
  recommendedColor: 'BW' | 'COLOR';
  previewBadge?: string;
  sampleSvg?: string;
}

const POPULAR_FORMS: SarkariFormTemplate[] = [
  {
    id: 'aadhaar-update-form',
    title: 'Aadhaar Card Enrolment / Correction Form',
    category: 'ID_CERT',
    pages: 1,
    description: 'UIDAI standard update/enrolment application form for name, address, or DOB update.',
    recommendedColor: 'BW',
    previewBadge: 'UIDAI Official',
  },
  {
    id: 'pan-49a-form',
    title: 'PAN Card Application Form 49A (New / Correction)',
    category: 'ID_CERT',
    pages: 2,
    description: 'Income Tax Department Form 49A for new PAN allotment or correction.',
    recommendedColor: 'BW',
    previewBadge: 'UTI/NSDL',
  },
  {
    id: 'kisan-kyc-declaration',
    title: 'PM-Kisan Samman Nidhi eKYC & Self-Declaration',
    category: 'SARKARI',
    pages: 1,
    description: 'Farmer self-declaration and verification form for DBT installment release.',
    recommendedColor: 'BW',
    previewBadge: 'Govt Scheme',
  },
  {
    id: 'caste-income-domicile',
    title: 'Income & Domicile Certificate Application',
    category: 'SARKARI',
    pages: 2,
    description: 'Tahsil / e-District standard self-attested affidavit for Aay/Nivaas praman patra.',
    recommendedColor: 'BW',
    previewBadge: 'e-District',
  },
  {
    id: 'dl-learner-form2',
    title: 'Driving License Learner Form 2 (Sarathi Parivahan)',
    category: 'ID_CERT',
    pages: 2,
    description: 'Ministry of Road Transport (Parivahan) official learner license application.',
    recommendedColor: 'BW',
    previewBadge: 'Parivahan',
  },
  {
    id: 'standard-resume-format',
    title: 'Professional Bio-Data / Job Resume Template',
    category: 'EDUCATION',
    pages: 1,
    description: 'Ready-to-fill format for private jobs, interviews, and security/retail applications.',
    recommendedColor: 'BW',
    previewBadge: 'Interview Ready',
  },
  {
    id: 'rent-agreement-format',
    title: 'Standard Residential Rent Agreement / Affidavit',
    category: 'UTILITY',
    pages: 2,
    description: 'Draft template for 11-month house rental with landlord and tenant terms.',
    recommendedColor: 'BW',
    previewBadge: 'Legal Draft',
  },
  {
    id: 'school-leave-application',
    title: 'Student Leave & Fee Concession Application',
    category: 'EDUCATION',
    pages: 1,
    description: 'Formal school/college application for sick leave or TC (Transfer Certificate).',
    recommendedColor: 'BW',
    previewBadge: 'School/College',
  },
  {
    id: 'ruled-lined-sheets',
    title: 'Standard Ruled Notebook Page (Single Line & Margins)',
    category: 'UTILITY',
    pages: 1,
    description: 'Clean ruled blank sheet for urgent written tests, assignments, or handwritten notes.',
    recommendedColor: 'BW',
    previewBadge: 'Instant Blank',
  },
];

interface SarkariFormsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'en' | 'hi';
  onAddFormToQueue: (form: SarkariFormTemplate) => void;
}

export const SarkariFormsModal: React.FC<SarkariFormsModalProps> = ({
  isOpen,
  onClose,
  lang,
  onAddFormToQueue,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  if (!isOpen) return null;

  const filteredForms = POPULAR_FORMS.filter((f) => {
    const matchesSearch =
      f.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      f.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = activeCategory === 'ALL' || f.category === activeCategory;
    return matchesSearch && matchesCat;
  });

  const handleSelect = (form: SarkariFormTemplate) => {
    onAddFormToQueue(form);
    setAddedIds((prev) => new Set(prev).add(form.id));
    setTimeout(() => {
      onClose();
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-w-2xl w-full flex flex-col max-h-[90vh] border border-slate-200/80">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm text-slate-900">
                {lang === 'hi' ? '🏛️ सरकारी फ़ॉर्म व क्विक डॉक्युमेंट्स' : '🏛️ Sarkari & Ready Forms Vault'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {lang === 'hi'
                  ? 'बिना फ़ाइल ढूंढे 1-क्लिक में कोई भी फ़ॉर्म प्रिंट करें'
                  : '1-Click pick & print official govt & utility templates'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Category Pills */}
        <div className="p-4 border-b border-slate-100 space-y-3 bg-white shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder={lang === 'hi' ? 'फ़ॉर्म का नाम खोजें (जैसे: Aadhaar, PAN, Kisan, Resume)...' : 'Search forms (e.g. Aadhaar, PAN, Kisan, Resume)...'}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 text-xs font-bold scrollbar-none">
            {[
              { id: 'ALL', label: lang === 'hi' ? 'सभी फ़ॉर्म' : 'All Forms' },
              { id: 'ID_CERT', label: lang === 'hi' ? 'आधार/पैन/कार्ड' : 'ID & Cards' },
              { id: 'SARKARI', label: lang === 'hi' ? 'किसान/योजना' : 'Govt Schemes' },
              { id: 'EDUCATION', label: lang === 'hi' ? 'बायोडाटा/रेज़्यूमे' : 'Resume & School' },
              { id: 'UTILITY', label: lang === 'hi' ? 'किरायानामा/कागज़' : 'Legal & Paper' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1 rounded-full shrink-0 transition ${
                  activeCategory === cat.id
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Form List Grid */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredForms.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>{lang === 'hi' ? 'कोई फ़ॉर्म नहीं मिला' : 'No forms matched your search'}</p>
            </div>
          ) : (
            filteredForms.map((f) => {
              const isAdded = addedIds.has(f.id);
              return (
                <div
                  key={f.id}
                  className="p-3.5 rounded-2xl border border-slate-200/90 hover:border-amber-400 bg-white hover:bg-amber-50/20 transition flex items-center justify-between gap-3 shadow-2xs group"
                >
                  <div className="flex items-start space-x-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                      <FileCheck2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-xs text-slate-900 truncate block">
                          {f.title}
                        </span>
                        {f.previewBadge && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-slate-100 text-slate-700 uppercase shrink-0">
                            {f.previewBadge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {f.description}
                      </p>
                      <div className="flex items-center space-x-2 text-[10px] text-slate-400 font-bold mt-1">
                        <span>{f.pages} {f.pages > 1 ? 'Pages' : 'Page'}</span>
                        <span>•</span>
                        <span>Standard A4</span>
                        <span>•</span>
                        <span className="text-emerald-700 bg-emerald-50 px-1.5 rounded">Ready to Print</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSelect(f)}
                    className={`px-3.5 py-1.5 rounded-xl font-bold text-xs shrink-0 transition flex items-center space-x-1.5 shadow-xs ${
                      isAdded
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 hover:bg-amber-600 text-white'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>{lang === 'hi' ? 'जुड़ गया ✓' : 'Added ✓'}</span>
                      </>
                    ) : (
                      <>
                        <Printer className="w-3.5 h-3.5" />
                        <span>{lang === 'hi' ? 'प्रिंट जोड़ें' : 'Select'}</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info note */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 text-center text-[11px] text-slate-400 font-medium shrink-0">
          {lang === 'hi'
            ? '💡 फ़ॉर्म चुनने के बाद आप पेज और B&W / Color सेटिंग्स कस्टमाइज़ कर सकते हैं।'
            : '💡 Once selected, you can customize page count and B&W / Color options.'}
        </div>
      </div>
    </div>
  );
};
