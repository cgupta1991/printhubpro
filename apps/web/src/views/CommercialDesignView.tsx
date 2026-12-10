import React, { useState } from 'react';
import { Palette, CreditCard, FileText, Image, Download, Printer, Check, Sparkles } from 'lucide-react';

interface CommercialDesignViewProps {
  lang: 'en' | 'hi';
}

export const CommercialDesignView: React.FC<CommercialDesignViewProps> = ({ lang }) => {
  const [activeTab, setActiveTab] = useState<'VISITING_CARD' | 'BILL_BOOK' | 'PAMPHLET'>('VISITING_CARD');

  // Visiting Card State
  const [bizName, setBizName] = useState('Shiv Graphics & Digital Printers');
  const [ownerName, setOwnerName] = useState('Ramesh Sharma');
  const [title, setTitle] = useState('Proprietor / Digital Print Specialist');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [email, setEmail] = useState('shivgraphics@print.in');
  const [address, setAddress] = useState('Shop 12, Opposite University Gate, MG Road');
  const [services, setServices] = useState('Xerox • Flex Banner • Photo Studio • Bill Books • Sarkari Forms');
  const [themeColor, setThemeColor] = useState('#2563EB'); // Blue

  // Bill Book State
  const [shopGstin, setShopGstin] = useState('07AAAAA0000A1Z5');
  const [billNumberPrefix, setBillNumberPrefix] = useState('BILL-2026-');
  const [billItems, setBillItems] = useState([
    { desc: 'Flex Banner (6x3 ft)', qty: 1, rate: 450, total: 450 },
    { desc: 'Visiting Cards (1000 Pcs Matte)', qty: 1, rate: 650, total: 650 },
    { desc: 'Spiral Binding (A4 Books)', qty: 4, rate: 35, total: 140 },
  ]);

  const billSubtotal = billItems.reduce((sum, item) => sum + item.total, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-purple-800 via-violet-800 to-indigo-900 text-white p-6 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-purple-300 tracking-wider block">
            {lang === 'hi' ? 'कमर्शियल प्रिंट व ग्राफ़िक डिज़ाइनर' : 'Commercial Print & Graphic Studio'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {lang === 'hi' ? 'विज़िटिंग कार्ड, बिल बुक व पैम्फलेट मेकर' : 'Business Cards, Bill Books & Pamphlet Designer'}
          </h1>
          <p className="text-xs sm:text-sm text-purple-100 mt-1">
            {lang === 'hi'
              ? 'वकील, डॉक्टर, दुकानदारों के लिए 1-क्लिक विज़िटिंग कार्ड और 2-पार्ट / 3-पार्ट कार्बनलेस बिल बुक'
              : 'Instant editable templates for Visiting Cards, Cash Memos, and A5 Marketing Handbills'}
          </p>
        </div>

        <button
          onClick={() => window.print()}
          className="px-6 py-3 bg-white hover:bg-purple-50 text-purple-900 rounded-xl font-extrabold text-sm flex items-center space-x-2 shadow-md transition"
        >
          <Printer className="w-4 h-4" />
          <span>{lang === 'hi' ? 'प्रिंट करें / PDF सेव करें' : 'Print / Save PDF'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 border-b border-slate-200 pb-2">
        {[
          { id: 'VISITING_CARD', label: '1. Visiting Cards (विज़िटिंग कार्ड)', icon: CreditCard },
          { id: 'BILL_BOOK', label: '2. Bill Book & Cash Memo (बिल बुक)', icon: FileText },
          { id: 'PAMPHLET', label: '3. Pamphlet / Handbill (हैंडबिल A5)', icon: Palette },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 transition ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Visiting Card View */}
      {activeTab === 'VISITING_CARD' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-extrabold text-sm text-slate-900">Customize Business Card</h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-600 font-bold block mb-1">Company / Shop Name</label>
                <input
                  type="text"
                  value={bizName}
                  onChange={(e) => setBizName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="text-slate-600 font-bold block mb-1">Person Name & Title</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-600 font-bold block mb-1">Mobile & Email</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-600 font-bold block mb-1">Shop Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="text-slate-600 font-bold block mb-1">Services List</label>
                <textarea
                  rows={2}
                  value={services}
                  onChange={(e) => setServices(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="text-slate-600 font-bold block mb-1">Theme Accent Color</label>
                <div className="flex space-x-2">
                  {['#2563EB', '#7C3AED', '#059669', '#DC2626', '#EA580C', '#1E293B'].map((color) => (
                    <button
                      key={color}
                      onClick={() => setThemeColor(color)}
                      className={`w-7 h-7 rounded-full border-2 transition ${
                        themeColor === color ? 'border-black scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Live Card Preview (Standard 89 x 51 mm) */}
          <div className="lg:col-span-2 bg-slate-100 p-8 rounded-2xl flex flex-col items-center justify-center space-y-6">
            <div
              className="w-[360px] h-[206px] bg-white rounded-xl shadow-2xl p-6 relative flex flex-col justify-between overflow-hidden border border-slate-300 transition-all"
              style={{ borderTop: `6px solid ${themeColor}` }}
            >
              <div>
                <span className="text-[10px] font-bold tracking-widest uppercase block" style={{ color: themeColor }}>
                  PREMIUM QUALITY PRINT
                </span>
                <h4 className="font-black text-slate-900 text-lg leading-tight mt-0.5">
                  {bizName}
                </h4>
                <p className="text-[10px] text-slate-500 mt-1 line-clamp-1">{services}</p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-end justify-between text-[10px]">
                <div>
                  <span className="font-extrabold text-slate-900 text-xs block">{ownerName}</span>
                  <span className="text-slate-500 block">{title}</span>
                  <span className="text-slate-400 block text-[9px] mt-0.5">{address}</span>
                </div>

                <div className="text-right font-mono">
                  <span className="font-bold text-slate-800 block">{phone}</span>
                  <span className="text-slate-500 block text-[9px]">{email}</span>
                </div>
              </div>
            </div>

            <span className="text-xs text-slate-500 font-mono">
              Standard Indian Visiting Card Size: 3.5 x 2.0 inches (89 x 51 mm) • 300 DPI Matte/Glossy
            </span>
          </div>
        </div>
      )}

      {/* Bill Book View */}
      {activeTab === 'BILL_BOOK' && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm max-w-3xl mx-auto space-y-6">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
            <div>
              <span className="text-xs uppercase font-extrabold text-slate-500 block">ESTIMATE / RETAIL INVOICE</span>
              <h2 className="text-2xl font-black text-slate-900">{bizName}</h2>
              <span className="text-xs text-slate-600 block">{address}</span>
              <span className="text-xs font-mono font-bold text-slate-800 block mt-1">GSTIN: {shopGstin}</span>
            </div>

            <div className="text-right">
              <span className="text-xl font-black text-purple-700 font-mono block">
                {billNumberPrefix}0482
              </span>
              <span className="text-xs text-slate-500 block font-mono">Date: {new Date().toLocaleDateString()}</span>
            </div>
          </div>

          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-800 bg-slate-50 font-extrabold text-slate-800">
                <th className="py-2.5 px-3">Description of Work / Print Job</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Rate</th>
                <th className="py-2.5 px-3 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              {billItems.map((item, idx) => (
                <tr key={idx} className="border-b border-slate-200 text-slate-800">
                  <td className="py-2 px-3 font-medium">{item.desc}</td>
                  <td className="py-2 px-3 text-right font-mono">{item.qty}</td>
                  <td className="py-2 px-3 text-right font-mono">₹{item.rate.toFixed(2)}</td>
                  <td className="py-2 px-3 text-right font-mono font-bold">₹{item.total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-between items-end pt-4 border-t-2 border-slate-800">
            <div className="text-[10px] text-slate-500 space-y-0.5 max-w-xs">
              <p>• Goods once sold / printed cannot be taken back.</p>
              <p>• All disputes subject to local jurisdiction only.</p>
            </div>

            <div className="text-right">
              <span className="text-xs font-bold text-slate-600 block">Grand Total:</span>
              <span className="text-3xl font-black text-purple-700 font-mono block">₹{billSubtotal.toFixed(2)}</span>
              <span className="text-[10px] text-slate-400 block mt-1">For {bizName} (Authorized Signatory)</span>
            </div>
          </div>
        </div>
      )}

      {/* Pamphlet View */}
      {activeTab === 'PAMPHLET' && (
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm max-w-xl mx-auto space-y-6 text-center">
          <div className="border-4 border-dashed border-purple-300 p-6 rounded-2xl space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-widest text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
              MEGA OPENING OFFER / विशेष छूट
            </span>
            <h2 className="text-3xl font-black text-slate-900 mt-2">{bizName}</h2>
            <p className="text-sm font-semibold text-purple-800">{services}</p>

            <div className="grid grid-cols-2 gap-3 my-4 text-xs font-bold">
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200">
                <span className="block text-purple-900">Xerox / Photocopy</span>
                <span className="text-xl text-purple-700 font-black mt-1 block font-mono">Only ₹1.50</span>
              </div>
              <div className="p-3 bg-purple-50 rounded-xl border border-purple-200">
                <span className="block text-purple-900">Color Passport Photo</span>
                <span className="text-xl text-purple-700 font-black mt-1 block font-mono">8 Photos ₹40</span>
              </div>
            </div>

            <div className="text-xs text-slate-600 font-semibold pt-2 border-t border-slate-200">
              <p>📍 {address}</p>
              <p className="font-mono text-purple-800 font-bold mt-1">📞 Call / WhatsApp: {phone}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
