import React, { useState, useEffect } from 'react';
import { Calculator, Receipt, Plus, Trash2, CreditCard, Banknote, QrCode, CheckCircle2, AlertTriangle, X, Printer } from 'lucide-react';

interface CounterPosViewProps {
  lang: 'en' | 'hi';
}

interface CartItem {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  category: string;
}

export const CounterPosView: React.FC<CounterPosViewProps> = ({ lang }) => {
  // Quick Products Catalog
  const quickCatalog = [
    { id: 'p1', name: 'B&W Photocopy (A4)', unitPrice: 2.0, category: 'PHOTOCOPY' },
    { id: 'p2', name: 'Color Print (A4)', unitPrice: 10.0, category: 'PRINT' },
    { id: 'p3', name: 'Passport Photos (8 pcs)', unitPrice: 50.0, category: 'PHOTO' },
    { id: 'p4', name: 'Spiral Binding (A4)', unitPrice: 30.0, category: 'BINDING' },
    { id: 'p5', name: 'Document Lamination', unitPrice: 20.0, category: 'LAMINATION' },
    { id: 'p6', name: 'Ball Pen (Blue/Black)', unitPrice: 10.0, category: 'STATIONARY' },
    { id: 'p7', name: 'Document Folder File', unitPrice: 15.0, category: 'STATIONARY' },
    { id: 'p8', name: 'Aadhaar / PVC Card Print', unitPrice: 50.0, category: 'CARD' },
  ];

  const [cart, setCart] = useState<CartItem[]>([
    { id: 'p1', name: 'B&W Photocopy (A4)', unitPrice: 2.0, quantity: 10, category: 'PHOTOCOPY' },
    { id: 'p4', name: 'Spiral Binding (A4)', unitPrice: 30.0, quantity: 1, category: 'BINDING' },
  ]);

  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);

  // Split Payment Inputs
  const [cashAmount, setCashAmount] = useState<number>(50);
  const [upiAmount, setUpiAmount] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recentReceipt, setRecentReceipt] = useState<any | null>(null);

  // Cash Shift Drawer
  const [activeShift, setActiveShift] = useState<any>({
    status: 'OPEN',
    openingCashFloat: 500.0,
    openedAt: new Date().toLocaleTimeString(),
  });

  const subtotal = cart.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const grandTotal = Math.max(0, subtotal - discountAmount);
  const totalPaid = (Number(cashAmount) || 0) + (Number(upiAmount) || 0);
  const changeDue = Math.max(0, totalPaid - grandTotal);
  const balanceRemaining = Math.max(0, grandTotal - totalPaid);

  // Auto-set cash when cart changes if only cash is used
  useEffect(() => {
    if (upiAmount === 0) {
      setCashAmount(grandTotal);
    }
  }, [grandTotal]);

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.id !== id));
    } else {
      setCart((prev) =>
        prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i))
      );
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      alert(lang === 'hi' ? 'कार्ट खाली है' : 'Cart is empty');
      return;
    }

    if (totalPaid < grandTotal) {
      alert(
        lang === 'hi'
          ? `भुगतान कम है! कुल ₹${grandTotal} होना चाहिए, अभी केवल ₹${totalPaid} है।`
          : `Underpaid! Total due is ₹${grandTotal}, received ₹${totalPaid}.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('token');
      const effectiveCash = Math.min(
        Number(cashAmount) || 0,
        Math.max(0, grandTotal - (Number(upiAmount) || 0))
      );
      const payments: { method: 'CASH' | 'UPI'; amount: number }[] = [];
      if (effectiveCash > 0) payments.push({ method: 'CASH', amount: effectiveCash });
      if (upiAmount > 0) payments.push({ method: 'UPI', amount: Number(upiAmount) });

      let liveOrder = null;
      if (token) {
        try {
          const res = await fetch('/api/v1/pos/sale', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              customerName: customerName || 'Walk-in Customer',
              customerPhone: customerPhone || undefined,
              items: cart.map((i) => ({
                name: i.name,
                category: i.category,
                quantity: i.quantity,
                unitPrice: i.unitPrice,
              })),
              discountAmount,
              payments,
              notes: 'Fast Counter POS Sale',
            }),
          });
          const resData = await res.json();
          if (resData.success && resData.data) {
            liveOrder = resData.data;
          }
        } catch (_) {}
      }

      const receiptData = {
        orderNumber: liveOrder?.orderNumber || `POS-${Date.now().toString().slice(-6)}`,
        trackingCode: liveOrder?.trackingCode,
        pickupCode: liveOrder?.pickupCode,
        date: new Date().toLocaleString(),
        customerName: customerName || 'Walk-in Customer',
        customerPhone,
        items: [...cart],
        subtotal,
        discountAmount,
        grandTotal,
        payments,
        changeDue,
      };

      setRecentReceipt(receiptData);
      setCart([]);
      setCashAmount(0);
      setUpiAmount(0);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Shift Drawer & Inventory Warning Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-md">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center font-bold">
            <Calculator className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-bold text-base block">
              {lang === 'hi' ? 'काउंटर त्वरित बिलिंग (POS)' : 'Counter Quick POS Terminal'}
            </span>
            <span className="text-xs text-slate-400 block">
              Shift: <strong className="text-emerald-400">OPEN</strong> • Drawer Opening Float: ₹{activeShift.openingCashFloat}
            </span>
          </div>
        </div>

        {/* Low Inventory Alert Badge */}
        <div className="flex items-center space-x-2 bg-amber-500/20 border border-amber-500/40 text-amber-300 px-3 py-1.5 rounded-xl text-xs">
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <span>
            {lang === 'hi'
              ? 'इन्वेंट्री: JK Copier A4 पेपर (3 रीम बाकी - Low Stock)'
              : 'Inventory: JK Copier A4 Paper (3 reams left - Low Stock)'}
          </span>
        </div>
      </div>

      {/* Main Grid: Catalog (Left) & Cart / Payment (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Quick Items Grid (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-bold text-slate-800 text-sm sm:text-base flex items-center justify-between">
            <span>{lang === 'hi' ? 'त्वरित सेवाएं एवं प्रोडक्ट्स' : 'Quick Services & Products'}</span>
            <span className="text-xs text-slate-500 font-normal">Click item to add</span>
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickCatalog.map((product) => (
              <button
                key={product.id}
                onClick={() => addToCart(product)}
                className="p-3 bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 rounded-xl text-left shadow-sm transition flex flex-col justify-between h-24 group"
              >
                <div>
                  <span className="text-xs font-bold text-slate-800 group-hover:text-blue-700 block line-clamp-2">
                    {product.name}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider block mt-0.5">
                    {product.category}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-2 pt-1 border-t border-slate-100">
                  <span className="text-xs font-extrabold text-emerald-600 font-mono">
                    ₹{product.unitPrice.toFixed(2)}
                  </span>
                  <Plus className="w-3.5 h-3.5 text-blue-600 opacity-0 group-hover:opacity-100 transition" />
                </div>
              </button>
            ))}
          </div>

          {/* Customer Details input */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-slate-600 block mb-1 font-semibold">Customer Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Walk-in Customer"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
            <div>
              <label className="text-slate-600 block mb-1 font-semibold">Mobile Number</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="9876543210 (Optional for SMS)"
                className="w-full p-2 border border-slate-300 rounded-lg text-xs"
              />
            </div>
          </div>
        </div>

        {/* Right: Cart, Split Payment & Checkout (5 cols) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
              <h2 className="font-bold text-slate-800 text-sm sm:text-base">
                {lang === 'hi' ? 'करंट बिल कार्ट' : 'Current Bill Cart'}
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {cart.length} {lang === 'hi' ? 'आइटम' : 'Items'}
              </span>
            </div>

            {/* Cart Items List */}
            {cart.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">
                {lang === 'hi' ? 'कार्ट खाली है। बाईं तरफ से आइटम जोड़ें।' : 'Cart is empty. Click items on the left to add.'}
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs border border-slate-100"
                  >
                    <div className="flex-1 mr-2">
                      <span className="font-semibold text-slate-800 block truncate">{item.name}</span>
                      <span className="text-[10px] text-slate-400">@ ₹{item.unitPrice.toFixed(2)}</span>
                    </div>

                    <div className="flex items-center space-x-1.5">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center font-bold"
                      >
                        -
                      </button>
                      <span className="w-6 text-center font-bold text-slate-700">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center font-bold"
                      >
                        +
                      </button>
                    </div>

                    <span className="w-16 text-right font-bold text-slate-800 ml-2 font-mono">
                      ₹{(item.quantity * item.unitPrice).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment & Ledger Section */}
          <div className="border-t border-slate-100 pt-3 space-y-3">
            {/* Totals */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal:</span>
                <span className="font-mono">₹{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Discount (₹):</span>
                <input
                  type="number"
                  min="0"
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                  className="w-16 text-right border border-slate-200 rounded px-1 text-xs"
                />
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 border-t border-slate-100 pt-1">
                <span>Grand Total:</span>
                <span className="text-xl text-emerald-600 font-mono">₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Split Payment inputs: Cash + UPI */}
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 text-xs">
              <span className="font-bold text-slate-700 block">
                {lang === 'hi' ? 'भुगतान दर्ज करें (Split Payment Supported)' : 'Payment Collection'}
              </span>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-500 font-semibold flex items-center space-x-1 mb-0.5">
                    <Banknote className="w-3 h-3 text-emerald-600" />
                    <span>Cash (₹)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(Number(e.target.value) || 0)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] text-slate-500 font-semibold flex items-center space-x-1 mb-0.5">
                    <QrCode className="w-3 h-3 text-blue-600" />
                    <span>UPI / QR (₹)</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={upiAmount}
                    onChange={(e) => setUpiAmount(Number(e.target.value) || 0)}
                    className="w-full p-2 bg-white border border-slate-300 rounded-lg font-bold text-slate-900 font-mono text-xs"
                  />
                </div>
              </div>

              {changeDue > 0 && (
                <div className="flex justify-between items-center text-amber-700 bg-amber-50 p-1.5 rounded-lg font-bold text-[11px]">
                  <span>Change to return customer:</span>
                  <span className="font-mono text-xs">₹{changeDue.toFixed(2)}</span>
                </div>
              )}

              {balanceRemaining > 0 && (
                <div className="flex justify-between items-center text-rose-600 bg-rose-50 p-1.5 rounded-lg font-bold text-[11px]">
                  <span>Remaining Balance:</span>
                  <span className="font-mono text-xs">₹{balanceRemaining.toFixed(2)}</span>
                </div>
              )}
            </div>

            {/* Complete Sale Button */}
            <button
              onClick={handleCheckout}
              disabled={isSubmitting || cart.length === 0}
              className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-lg transition"
            >
              <Receipt className="w-4 h-4" />
              <span>{lang === 'hi' ? 'बिल पूरा करें व रसीद बनाएं (Complete Sale)' : 'Complete Sale & Generate Receipt'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Thermal Receipt Preview Modal */}
      {recentReceipt && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-xs uppercase font-bold text-emerald-600">Sale Complete ✅</span>
              <button onClick={() => setRecentReceipt(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Thermal Receipt Styling */}
            <div className="bg-slate-50 p-4 rounded-xl border border-dashed border-slate-300 text-slate-800 font-mono text-xs space-y-2">
              <div className="text-center border-b border-slate-200 pb-2">
                <span className="font-extrabold text-sm block">SHIV XEROX & CYBER CAFE</span>
                <span className="text-[10px] text-slate-500 block">GSTIN: 23AABCP1234Z1Z</span>
                <span className="text-[10px] text-slate-400 block">{recentReceipt.date}</span>
                <span className="text-[10px] text-slate-400 block">Bill #{recentReceipt.orderNumber}</span>
              </div>

              <div className="space-y-1 border-b border-slate-200 py-2">
                {recentReceipt.items.map((it: any, i: number) => (
                  <div key={i} className="flex justify-between">
                    <span>{it.quantity}x {it.name.slice(0, 18)}</span>
                    <span>₹{(it.quantity * it.unitPrice).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-0.5 pt-1">
                <div className="flex justify-between font-bold text-sm">
                  <span>TOTAL:</span>
                  <span>₹{recentReceipt.grandTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Payment:</span>
                  <span>{recentReceipt.payments.map((p: any) => `${p.method}: ₹${p.amount}`).join(', ')}</span>
                </div>
                {recentReceipt.changeDue > 0 && (
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Change Returned:</span>
                    <span>₹{recentReceipt.changeDue.toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className="text-center pt-2 text-[10px] text-slate-400">
                Thank you for visiting! Please visit again.
              </div>
            </div>

            <button
              onClick={() => {
                alert('Sent print command to thermal receipt printer (58mm/80mm)');
                setRecentReceipt(null);
              }}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2"
            >
              <Printer className="w-4 h-4" />
              <span>Print Thermal Receipt (58mm/80mm)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
