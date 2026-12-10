import React, { useState, useEffect } from 'react';
import { Cpu, Printer, Gauge, TrendingUp, DollarSign, Layers, Activity, AlertTriangle, CheckCircle2, Laptop } from 'lucide-react';
import { PrintAgentModal } from '../components/PrintAgentModal';

interface HardwareDiagnosticsViewProps {
  lang: 'en' | 'hi';
}

export const HardwareDiagnosticsView: React.FC<HardwareDiagnosticsViewProps> = ({ lang }) => {
  const [printers, setPrinters] = useState<any[]>([]);
  const [paperCost, setPaperCost] = useState(0.45);
  const [tonerCost, setTonerCost] = useState(0.22);
  const [overheadCost, setOverheadCost] = useState(0.18);
  const [sellingPrice, setSellingPrice] = useState(2.00);
  const [dailyVolume, setDailyVolume] = useState(800); // 800 pages per day
  const [isAgentModalOpen, setIsAgentModalOpen] = useState(false);

  const token = localStorage.getItem('token') || '';

  useEffect(() => {
    fetch('/api/v1/enterprise/hardware/diagnostics', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((resData) => {
        if (resData.success && resData.data?.printers) {
          setPrinters(resData.data.printers);
        }
      })
      .catch(() => {});
  }, []);

  const totalCostPerSheet = paperCost + tonerCost + overheadCost;
  const netProfitPerSheet = Math.max(0, sellingPrice - totalCostPerSheet);
  const profitPercentage = ((netProfitPerSheet / sellingPrice) * 100).toFixed(1);
  const dailyProfit = dailyVolume * netProfitPerSheet;
  const monthlyProfit = dailyProfit * 26; // 26 working days in India

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-blue-900 text-white p-6 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs uppercase font-bold text-cyan-300 tracking-wider block">
            {lang === 'hi' ? 'हार्डवेयर व इंक टेलीमेट्री' : 'Hardware Fleet & Ink Telemetry'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black mt-1">
            {lang === 'hi' ? 'प्रिंटर हेल्थ व शुद्ध मुनाफा कैलकुलेटर' : 'Printer Diagnostics & Real Profit Margin Engine'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {lang === 'hi'
              ? 'टोनर व इंक का स्तर, ड्रम लाइफ, पेपर ट्रे कैपेसिटी और प्रति-पेज शुद्ध मुनाफे का सटीक विश्लेषण'
              : 'Real-time ink levels, paper tray monitors, and per-sheet net profit economics'}
          </p>
        </div>

        <button
          onClick={() => setIsAgentModalOpen(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white rounded-xl text-xs font-bold flex items-center space-x-2 shadow-lg transition shrink-0"
        >
          <Printer className="w-4 h-4" />
          <span>{lang === 'hi' ? '💻 Windows प्रिंट एजेंट GUI' : '💻 Windows Print Agent GUI'}</span>
        </button>
      </div>

      {/* Fleet Printers Grid */}
      <div className="space-y-4">
        <h3 className="font-extrabold text-base text-slate-900 flex items-center space-x-2">
          <Printer className="w-5 h-5 text-indigo-600" />
          <span>{lang === 'hi' ? 'दुकान के सक्रिय प्रिंटर्स (Hardware Fleet)' : 'Shop Connected Printers'}</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Default Demo Printer 1: HP LaserJet */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-black text-slate-900 text-base block">Canon / HP LaserJet Pro (B&W Heavy Duty)</span>
                <span className="text-xs text-slate-500 font-mono">USB 3.0 Spooler • High Speed 38 PPM</span>
              </div>
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Online & Ready</span>
              </span>
            </div>

            {/* Gauge Bars */}
            <div className="space-y-3 text-xs font-semibold">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-700">Black Toner Cartridge</span>
                  <span className="font-mono text-slate-900">76% (~2,450 pgs left)</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-slate-900 rounded-full" style={{ width: '76%' }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-700">OPC Imaging Drum Life</span>
                  <span className="font-mono text-slate-900">89%</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '89%' }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] text-slate-500 block">Paper Tray 1 (A4 75 GSM)</span>
                  <span className="font-black text-slate-800 text-sm font-mono mt-0.5 block">380 / 500 Sheets</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] text-slate-500 block">Lifetime Counter</span>
                  <span className="font-black text-slate-800 text-sm font-mono mt-0.5 block">42,850 Prints</span>
                </div>
              </div>
            </div>
          </div>

          {/* Default Demo Printer 2: Epson EcoTank Color */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-black text-slate-900 text-base block">Epson EcoTank L8050 (6-Color Photo Lab)</span>
                <span className="text-xs text-slate-500 font-mono">LAN Gigabit • MicroPiezo 5760 DPI</span>
              </div>
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-bold rounded-full flex items-center space-x-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Online & Ready</span>
              </span>
            </div>

            {/* 4-Color Inktank Bars */}
            <div className="space-y-2.5 text-xs font-semibold">
              <span className="text-slate-700 block mb-1">EcoTank Ink Levels:</span>
              <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                <div className="space-y-1">
                  <div className="w-full h-16 bg-slate-100 rounded-lg p-1 flex items-end">
                    <div className="w-full bg-slate-900 rounded" style={{ height: '82%' }} />
                  </div>
                  <span className="font-mono font-bold block">BK 82%</span>
                </div>
                <div className="space-y-1">
                  <div className="w-full h-16 bg-slate-100 rounded-lg p-1 flex items-end">
                    <div className="w-full bg-cyan-500 rounded" style={{ height: '65%' }} />
                  </div>
                  <span className="font-mono font-bold block text-cyan-700">C 65%</span>
                </div>
                <div className="space-y-1">
                  <div className="w-full h-16 bg-slate-100 rounded-lg p-1 flex items-end">
                    <div className="w-full bg-pink-500 rounded" style={{ height: '74%' }} />
                  </div>
                  <span className="font-mono font-bold block text-pink-700">M 74%</span>
                </div>
                <div className="space-y-1">
                  <div className="w-full h-16 bg-slate-100 rounded-lg p-1 flex items-end">
                    <div className="w-full bg-amber-400 rounded" style={{ height: '90%' }} />
                  </div>
                  <span className="font-mono font-bold block text-amber-700">Y 90%</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] text-slate-500 block">Photo Paper Tray (4x6 / A4)</span>
                  <span className="font-black text-slate-800 text-sm font-mono mt-0.5 block">140 Glossy Sheets</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <span className="text-[11px] text-slate-500 block">Waste Ink Pad Life</span>
                  <span className="font-black text-emerald-600 text-sm font-mono mt-0.5 block">94% Healthy</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Unit Economics & Profit Margin Calculator */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
          <TrendingUp className="w-5 h-5 text-emerald-600" />
          <h3 className="font-black text-base text-slate-900">
            {lang === 'hi' ? 'लाइव प्रति-प्रिंट लागत व शुद्ध मुनाफा कैलकुलेटर' : 'Live Cost-per-Print & Net Margin Calculator'}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Sliders */}
          <div className="md:col-span-2 space-y-4 text-xs font-semibold">
            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span>1. Paper Cost (A4 75 GSM Ream):</span>
                <span className="font-mono text-slate-900">₹{paperCost.toFixed(2)} / sheet</span>
              </div>
              <input
                type="range"
                min="0.30"
                max="0.90"
                step="0.05"
                value={paperCost}
                onChange={(e) => setPaperCost(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span>2. Toner / Ink Cost per Page:</span>
                <span className="font-mono text-slate-900">₹{tonerCost.toFixed(2)} / page</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.60"
                step="0.02"
                value={tonerCost}
                onChange={(e) => setTonerCost(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span>3. Electricity, Shop Rent & Wear per Sheet:</span>
                <span className="font-mono text-slate-900">₹{overheadCost.toFixed(2)} / page</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.50"
                step="0.05"
                value={overheadCost}
                onChange={(e) => setOverheadCost(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span>4. Customer Selling Price (Customer Rate):</span>
                <span className="font-mono text-blue-700 font-bold">₹{sellingPrice.toFixed(2)} / page</span>
              </div>
              <input
                type="range"
                min="1.00"
                max="5.00"
                step="0.25"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg"
              />
            </div>

            <div>
              <div className="flex justify-between text-slate-700 mb-1">
                <span>5. Daily Print Volume:</span>
                <span className="font-mono text-indigo-700 font-bold">{dailyVolume} Pages / Day</span>
              </div>
              <input
                type="range"
                min="200"
                max="3000"
                step="100"
                value={dailyVolume}
                onChange={(e) => setDailyVolume(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg"
              />
            </div>
          </div>

          {/* Real-time Profit Summary Cards */}
          <div className="md:col-span-2 grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Total Unit Cost</span>
              <div>
                <span className="text-2xl font-black text-slate-900 font-mono">
                  ₹{totalCostPerSheet.toFixed(2)}
                </span>
                <span className="text-[11px] text-slate-500 block">Total cost to print 1 page</span>
              </div>
            </div>

            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-emerald-800 uppercase">Net Profit Margin</span>
              <div>
                <span className="text-2xl font-black text-emerald-700 font-mono">
                  ₹{netProfitPerSheet.toFixed(2)} ({profitPercentage}%)
                </span>
                <span className="text-[11px] text-emerald-700 block">Pure profit per page</span>
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-blue-800 uppercase">Daily Net Profit</span>
              <div>
                <span className="text-2xl font-black text-blue-700 font-mono">
                  ₹{dailyProfit.toFixed(0)} / Day
                </span>
                <span className="text-[11px] text-blue-700 block">At {dailyVolume} pages daily</span>
              </div>
            </div>

            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 text-white p-4 rounded-xl shadow flex flex-col justify-between">
              <span className="text-[11px] font-bold text-indigo-200 uppercase">Monthly Projected Profit</span>
              <div>
                <span className="text-2xl font-black font-mono">
                  ₹{monthlyProfit.toFixed(0)} / Month
                </span>
                <span className="text-[11px] text-indigo-200 block">26 Working Days</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Windows Print Agent Simulation Modal */}
      <PrintAgentModal
        isOpen={isAgentModalOpen}
        onClose={() => setIsAgentModalOpen(false)}
        shopName={(() => {
          try {
            const u = JSON.parse(localStorage.getItem('user') || '{}');
            return u.shopName || 'Chandan Cyber Cafe';
          } catch {
            return 'Chandan Cyber Cafe';
          }
        })()}
        shopCode={(() => {
          try {
            const u = JSON.parse(localStorage.getItem('user') || '{}');
            return u.shopCode || 'CHAN-12';
          } catch {
            return 'CHAN-12';
          }
        })()}
        lang={lang}
      />
    </div>
  );
};
