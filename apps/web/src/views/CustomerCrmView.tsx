import React, { useState, useEffect } from 'react';
import { BookOpen, Phone, Plus, CheckCircle2, MessageSquare, Search, AlertCircle, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

interface CustomerCrmViewProps {
  lang: 'en' | 'hi';
}

export const CustomerCrmView: React.FC<CustomerCrmViewProps> = ({ lang }) => {
  const [ledger, setLedger] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPayModalOpen, setIsPayModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any | null>(null);

  // Form states
  const [nameInput, setNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [noteInput, setNoteInput] = useState('');

  const token = localStorage.getItem('token') || '';

  const fetchLedger = async () => {
    try {
      const res = await fetch('/api/v1/enterprise/khata', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setLedger(data.data);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const handleAddCredit = async () => {
    if (!nameInput || !phoneInput || !amountInput) {
      alert('Please fill customer name, phone, and amount');
      return;
    }

    try {
      const res = await fetch('/api/v1/enterprise/khata/entry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: nameInput,
          customerPhone: phoneInput,
          amount: Number(amountInput),
          note: noteInput,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAddModalOpen(false);
        setNameInput('');
        setPhoneInput('');
        setAmountInput('');
        setNoteInput('');
        fetchLedger();
      }
    } catch (_) {
      alert('Failed to add credit entry');
    }
  };

  const handleRecordPayment = async () => {
    if (!selectedCustomer || !amountInput) return;

    try {
      const res = await fetch('/api/v1/enterprise/khata/payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerPhone: selectedCustomer.customerPhone,
          amount: Number(amountInput),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsPayModalOpen(false);
        setAmountInput('');
        fetchLedger();
      }
    } catch (_) {
      alert('Failed to record repayment');
    }
  };

  const sendWhatsAppReminder = async (customerPhone: string) => {
    try {
      const res = await fetch(`/api/v1/enterprise/khata/reminder/${customerPhone}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && data.data?.waLink) {
        window.open(data.data.waLink, '_blank');
      }
    } catch (_) {
      alert('Could not open WhatsApp reminder');
    }
  };

  const filteredLedger = ledger.filter(
    (c) =>
      c.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.customerPhone.includes(searchQuery)
  );

  const totalOutstanding = ledger.reduce((sum, c) => sum + (c.balanceDue || 0), 0);
  const totalRecovered = ledger.reduce((sum, c) => sum + (c.totalPaid || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-800 via-indigo-800 to-slate-900 text-white p-6 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-blue-300 tracking-wider block">
            {lang === 'hi' ? 'ग्राहक संबंध व उधारी खाता' : 'Customer CRM & Credit Ledger'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {lang === 'hi' ? 'डिजिटल उधार खाता (Khata Book)' : 'Digital Udhar Khata & WhatsApp Reminders'}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            {lang === 'hi'
              ? 'वकील, डॉक्टर, कोचिंग व नियमित ग्राहकों का उधारी हिसाब — 1-क्लिक WhatsApp UPI तगादा'
              : 'Track store credit, settlement payments, and send instant WhatsApp UPI payment links'}
          </p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-extrabold text-sm flex items-center space-x-2 shadow-md transition"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'hi' ? '+ नया उधार जोड़ें' : '+ Add New Credit'}</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-bold uppercase block">
            {lang === 'hi' ? 'कुल बकाया उधार (Total Due)' : 'Total Outstanding Udhar'}
          </span>
          <span className="text-3xl font-black text-rose-600 mt-1 block font-mono">
            ₹{totalOutstanding.toFixed(2)}
          </span>
          <span className="text-xs text-slate-400 mt-1 block">To be collected</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-bold uppercase block">
            {lang === 'hi' ? 'कुल जमा राशि (Recovered)' : 'Total Payments Recovered'}
          </span>
          <span className="text-3xl font-black text-emerald-600 mt-1 block font-mono">
            ₹{totalRecovered.toFixed(2)}
          </span>
          <span className="text-xs text-emerald-600 mt-1 block font-semibold">Settled successfully</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs text-slate-500 font-bold uppercase block">
            {lang === 'hi' ? 'सक्रिय खाता धारक' : 'Active Credit Customers'}
          </span>
          <span className="text-3xl font-black text-blue-600 mt-1 block">
            {ledger.length} Clients
          </span>
          <span className="text-xs text-slate-400 mt-1 block">Lawyers, Clinics, Students</span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder={lang === 'hi' ? 'ग्राहक नाम या मोबाइल से खोजें...' : 'Search customer or mobile...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs bg-slate-50 focus:bg-white"
            />
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Showing {filteredLedger.length} customers
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold">
                <th className="py-3 px-4">Customer Name & Contact</th>
                <th className="py-3 px-3 text-right">Total Credit</th>
                <th className="py-3 px-3 text-right">Total Paid</th>
                <th className="py-3 px-3 text-right">Balance Due</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLedger.map((c) => (
                <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50 transition">
                  <td className="py-3.5 px-4">
                    <span className="font-extrabold text-slate-900 block text-sm">{c.customerName}</span>
                    <span className="text-slate-500 font-mono flex items-center space-x-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span>+91 {c.customerPhone}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-slate-600">
                    ₹{c.totalCredit.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-3 text-right font-mono text-emerald-600 font-semibold">
                    ₹{c.totalPaid.toFixed(2)}
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <span className={`font-mono font-black text-sm block ${
                      c.balanceDue > 0 ? 'text-rose-600' : 'text-slate-400'
                    }`}>
                      ₹{c.balanceDue.toFixed(2)}
                    </span>
                    {c.balanceDue === 0 && (
                      <span className="text-[10px] text-emerald-600 font-bold">All Settled ✓</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <div className="flex items-center justify-center space-x-2">
                      {c.balanceDue > 0 && (
                        <>
                          <button
                            onClick={() => sendWhatsAppReminder(c.customerPhone)}
                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold rounded-lg border border-emerald-200 flex items-center space-x-1 transition"
                            title="Send WhatsApp Payment Link"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>WA तगादा</span>
                          </button>

                          <button
                            onClick={() => {
                              setSelectedCustomer(c);
                              setIsPayModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg border border-blue-200 transition"
                          >
                            जमा लें
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Credit Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-black text-lg text-slate-900">
              {lang === 'hi' ? '+ नया उधार दर्ज करें' : '+ Record New Credit Entry'}
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-600 font-bold block mb-1">Customer / Business Name</label>
                <input
                  type="text"
                  placeholder="e.g. Advocate Sharma / Coach Amit"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="text-slate-600 font-bold block mb-1">Mobile Number (10 Digits)</label>
                <input
                  type="text"
                  placeholder="e.g. 9876543210"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="text-slate-600 font-bold block mb-1">Credit Amount (₹)</label>
                <input
                  type="number"
                  placeholder="e.g. 150.00"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-sm"
                />
              </div>
              <div>
                <label className="text-slate-600 font-bold block mb-1">Item Details / Note</label>
                <input
                  type="text"
                  placeholder="e.g. 50 legal prints + spiral binding"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl"
                />
              </div>
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleAddCredit}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow"
              >
                Save Udhar Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settle Payment Modal */}
      {isPayModalOpen && selectedCustomer && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="font-black text-lg text-slate-900">जमा राशि दर्ज करें</h3>
            <p className="text-xs text-slate-600">
              Customer: <strong>{selectedCustomer.customerName}</strong>
              <br />
              Total Due: <strong className="text-rose-600 font-mono">₹{selectedCustomer.balanceDue.toFixed(2)}</strong>
            </p>
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">Amount Received (₹)</label>
              <input
                type="number"
                placeholder={String(selectedCustomer.balanceDue)}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl font-mono text-sm"
              />
            </div>
            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                onClick={() => setIsPayModalOpen(false)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleRecordPayment}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow"
              >
                Record Payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
