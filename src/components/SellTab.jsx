import React, { useEffect, useState } from 'react';
import {
  Scale,
  Banknote,
  ShoppingCart,
  Trash2,
  Plus,
  CheckCircle2,
  Building2,
  UserCheck,
  X,
  Tag,
} from 'lucide-react';
import { api } from '../api/client';
import { formatRs, formatKg, getTodayStr } from '../utils/format';
import ReceiptModal from './ReceiptModal';

const QUICK_WEIGHTS = [
  { label: '1 Pao (250g)', kg: 0.25 },
  { label: 'Adha Kilo (500g)', kg: 0.5 },
  { label: '1 Kilo', kg: 1 },
  { label: '1.5 Kilo', kg: 1.5 },
  { label: '2 Kilo', kg: 2 },
  { label: '5 Kilo', kg: 5 },
];

const QUICK_AMOUNTS = [200, 300, 500, 1000, 1500, 2000];

export default function SellTab({ onToast }) {
  const [cuts, setCuts] = useState([]);
  const [khataAccounts, setKhataAccounts] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Smart Butcher Calculator state
  const [activeCut, setActiveCut] = useState(null);
  const [calcMode, setCalcMode] = useState('weight'); // 'weight' | 'amount'
  const [weightInput, setWeightInput] = useState('1');
  const [amountInput, setAmountInput] = useState('500');
  const [isWholesale, setIsWholesale] = useState(false);
  const [customRate, setCustomRate] = useState('');

  // Cart & Checkout state
  const [cart, setCart] = useState([]);
  const [saleType, setSaleType] = useState('Walk-In'); // 'Walk-In' | 'Khata'
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [paidNow, setPaidNow] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [billDate, setBillDate] = useState(getTodayStr());
  const [submitting, setSubmitting] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Completed Receipt
  const [receiptBill, setReceiptBill] = useState(null);
  const [receiptPhone, setReceiptPhone] = useState('');

  useEffect(() => {
    api.getCuts().then(setCuts).catch(console.error);
    api.getKhataAccounts().then(setKhataAccounts).catch(console.error);
  }, []);

  const openCalculator = (cut) => {
    setActiveCut(cut);
    setCalcMode('weight');
    setWeightInput('1');
    setAmountInput('500');
    const useWh = saleType === 'Khata';
    setIsWholesale(useWh);
    setCustomRate(String(useWh ? cut.wholesale_rate : cut.retail_rate));
  };

  const toggleWholesaleInCalc = (nextWholesale) => {
    setIsWholesale(nextWholesale);
    if (activeCut) {
      setCustomRate(String(nextWholesale ? activeCut.wholesale_rate : activeCut.retail_rate));
    }
  };

  const effectiveRate = Number(customRate) || (activeCut ? (isWholesale ? activeCut.wholesale_rate : activeCut.retail_rate) : 0);

  const computedKg =
    calcMode === 'weight'
      ? Math.max(0, Number(weightInput) || 0)
      : effectiveRate > 0
      ? Number(((Number(amountInput) || 0) / effectiveRate).toFixed(3))
      : 0;

  const computedTotal =
    calcMode === 'amount'
      ? Math.round(Number(amountInput) || 0)
      : Math.round(computedKg * effectiveRate);

  const addToCart = () => {
    if (!activeCut || computedKg <= 0 || effectiveRate <= 0) return;
    setCart((prev) => [
      ...prev,
      {
        uid: `${Date.now()}-${Math.random()}`,
        cut_id: activeCut.id,
        cut_name: activeCut.name,
        weight_kg: Number(computedKg.toFixed(3)),
        rate_per_kg: effectiveRate,
        is_wholesale: isWholesale,
        line_total: computedTotal,
      },
    ]);
    onToast(`Added ${activeCut.name} (${computedKg.toFixed(2)} kg)`);
    setActiveCut(null);
  };

  const removeFromCart = (uid) => {
    setCart((prev) => prev.filter((item) => item.uid !== uid));
  };

  const cartTotalKg = cart.reduce((s, i) => s + i.weight_kg, 0);
  const cartTotalAmount = cart.reduce((s, i) => s + i.line_total, 0);

  const handleCheckout = async (overrideSaleType) => {
    const mode = overrideSaleType || saleType;
    if (cart.length === 0) return;
    if (mode === 'Khata' && !selectedAccountId) {
      onToast('Please select a Khata / Hotel / Pakwan account', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        bill_date: billDate,
        sale_type: mode,
        khata_account_id: mode === 'Khata' ? Number(selectedAccountId) : null,
        party_name: mode === 'Walk-In' ? 'Walk-In Customer' : undefined,
        paid_amount: mode === 'Walk-In' ? cartTotalAmount : Number(paidNow || 0),
        payment_method: paymentMethod,
        items: cart,
      };
      const created = await api.createBill(payload);
      const acc = khataAccounts.find((a) => String(a.id) === String(selectedAccountId));
      setReceiptPhone(mode === 'Khata' && acc ? acc.phone : '');
      setReceiptBill(created);
      setCart([]);
      setPaidNow('0');
      setMobileCartOpen(false);
      onToast(`Bill ${created.bill_number} saved!`);
      // Refresh khata balances in background
      api.getKhataAccounts().then(setKhataAccounts).catch(() => {});
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const categories = ['All', 'Primary', 'Whole/Live', 'Special', 'Offal'];
  const filteredCuts =
    categoryFilter === 'All' ? cuts : cuts.filter((c) => c.category === categoryFilter);

  const CheckoutPanel = (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <ShoppingCart className="h-4 w-4 text-[#C0392B]" />
            Mojooda Parchi ({cart.length} items)
          </h3>
          <div className="text-xs text-slate-500">Kul Wazan: {formatKg(cartTotalKg)}</div>
        </div>
        {cart.length > 0 && (
          <button
            onClick={() => setCart([])}
            className="text-xs font-semibold text-red-600 hover:underline"
          >
            Clear
          </button>
        )}
      </div>

      {/* Cart Items */}
      <div className="flex-1 overflow-y-auto py-3 space-y-2 max-h-[280px] lg:max-h-[340px]">
        {cart.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-[#FDFBF7] py-8 text-center text-xs text-slate-500">
            Tap any chicken cut to weigh &amp; add to bill
          </div>
        ) : (
          cart.map((item) => (
            <div
              key={item.uid}
              className="flex items-center justify-between rounded-xl border border-slate-200 bg-[#FDFBF7] px-3 py-2.5"
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-xs text-slate-900 truncate">{item.cut_name}</span>
                  {item.is_wholesale && (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                      Wholesale
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500">
                  {item.weight_kg.toFixed(2)} kg × Rs. {item.rate_per_kg}/kg
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-extrabold text-xs text-slate-900">
                  {formatRs(item.line_total)}
                </span>
                <button
                  onClick={() => removeFromCart(item.uid)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Sale Mode Switcher */}
      <div className="border-t border-slate-200 pt-3 space-y-3">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => setSaleType('Walk-In')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              saleType === 'Walk-In'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            Naghda (Cash)
          </button>
          <button
            onClick={() => setSaleType('Khata')}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              saleType === 'Khata'
                ? 'bg-[#C0392B] text-white shadow-sm'
                : 'text-slate-600'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            Khata / Udhaar
          </button>
        </div>

        {saleType === 'Khata' && (
          <div className="space-y-2.5 rounded-xl bg-amber-50/70 border border-amber-200 p-3">
            <div>
              <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">
                Select Pakwan / Hotel / Customer
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#C0392B] focus:outline-none"
              >
                <option value="">-- Choose Khata Party --</option>
                {khataAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.category}) — Due: {formatRs(acc.balance)}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">
                  Paid Now (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  value={paidNow}
                  onChange={(e) => setPaidNow(e.target.value)}
                  className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-bold text-slate-900 focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-amber-900 mb-1">
                  Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full rounded-xl border border-amber-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-[#C0392B] focus:outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="JazzCash">JazzCash</option>
                  <option value="EasyPaisa">EasyPaisa</option>
                  <option value="Bank">Bank</option>
                </select>
              </div>
            </div>
            {cartTotalAmount > 0 && (
              <div className="flex justify-between text-xs font-bold text-[#C0392B] pt-1">
                <span>Adding to Khata Balance:</span>
                <span>{formatRs(Math.max(0, cartTotalAmount - (Number(paidNow) || 0)))}</span>
              </div>
            )}
          </div>
        )}

        {/* Total & Complete Sale Button */}
        <div className="flex items-center justify-between pt-1">
          <span className="text-xs font-semibold text-slate-500">Grand Total</span>
          <span className="text-2xl font-extrabold text-slate-900">
            {formatRs(cartTotalAmount)}
          </span>
        </div>

        <button
          disabled={cart.length === 0 || submitting}
          onClick={() => handleCheckout()}
          className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#C0392B] py-4 text-sm font-extrabold text-white shadow-md hover:bg-[#A93226] disabled:opacity-40 active:scale-[0.98] transition"
        >
          <CheckCircle2 className="h-5 w-5" />
          {submitting
            ? 'Parchi Save Ho Rahi Hai...'
            : saleType === 'Walk-In'
            ? 'Naghda Parchi Banayein'
            : 'Khata Mein Likhein'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="pb-24 lg:pb-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Cuts Grid */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-3">
          {/* Top Bar: Category Filter + Bill Date */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input
              type="date"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            />
          </div>

          {/* 12 Cuts Touch Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {filteredCuts.map((cut) => (
              <button
                key={cut.id}
                onClick={() => openCalculator(cut)}
                className="group relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-sm hover:border-[#C0392B] active:scale-[0.97] transition min-h-[104px]"
              >
                <div>
                  <div className="text-sm font-extrabold text-slate-900 leading-tight group-hover:text-[#C0392B]">
                    {cut.name}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-slate-500">
                    {cut.urdu_sub}
                  </div>
                </div>
                <div className="mt-3 flex items-end justify-between gap-1">
                  <div>
                    <div className="text-xs font-extrabold text-[#C0392B]">
                      Rs. {cut.retail_rate}
                      <span className="text-[10px] font-normal text-slate-500">/kg</span>
                    </div>
                    <div className="text-[10px] font-semibold text-amber-700">
                      Wh: Rs. {cut.wholesale_rate}
                    </div>
                  </div>
                  <span className="rounded-xl bg-slate-100 p-1.5 text-slate-700 group-hover:bg-[#C0392B] group-hover:text-white transition">
                    <Plus className="h-4 w-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Desktop Checkout Panel */}
        <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
          <div className="sticky top-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            {CheckoutPanel}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Cart Bar */}
      {cart.length > 0 && (
        <div className="fixed bottom-[68px] left-3 right-3 z-30 lg:hidden">
          <button
            onClick={() => setMobileCartOpen(true)}
            className="w-full flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3.5 text-white shadow-xl active:scale-[0.99] transition"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C0392B] text-xs font-extrabold">
                {cart.length}
              </span>
              <div className="text-left">
                <div className="text-xs font-bold">View Current Bill</div>
                <div className="text-[11px] text-slate-300">{formatKg(cartTotalKg)}</div>
              </div>
            </div>
            <div className="text-base font-extrabold text-emerald-400">
              {formatRs(cartTotalAmount)} →
            </div>
          </button>
        </div>
      )}

      {/* Mobile Checkout Sheet Modal */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm lg:hidden">
          <div className="w-full max-w-lg rounded-t-3xl bg-white p-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-end mb-1">
              <button
                onClick={() => setMobileCartOpen(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {CheckoutPanel}
          </div>
        </div>
      )}

      {/* Smart Butcher Calculator Modal (Weight OR Rupees + Rate Override) */}
      {activeCut && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">{activeCut.name}</h3>
                <p className="text-xs text-slate-500">{activeCut.urdu_sub}</p>
              </div>
              <button
                onClick={() => setActiveCut(null)}
                className="rounded-full bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Buy by Weight OR Buy by Rupees Toggle */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1">
              <button
                onClick={() => setCalcMode('weight')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                  calcMode === 'weight'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                <Scale className="h-4 w-4 text-[#C0392B]" />
                Wazan Se (KG)
              </button>
              <button
                onClick={() => setCalcMode('amount')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                  calcMode === 'amount'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                <Banknote className="h-4 w-4 text-emerald-600" />
                Rupees Se (Rs.)
              </button>
            </div>

            {calcMode === 'weight' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {QUICK_WEIGHTS.map((qw) => (
                    <button
                      key={qw.label}
                      onClick={() => setWeightInput(String(qw.kg))}
                      className={`rounded-xl py-2.5 text-xs font-bold border transition active:scale-95 ${
                        Number(weightInput) === qw.kg
                          ? 'border-[#C0392B] bg-red-50 text-[#C0392B]'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      {qw.label}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Exact Weight (KG)
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full rounded-2xl border-2 border-slate-300 px-4 py-3 text-xl font-extrabold text-slate-900 focus:border-[#C0392B] focus:outline-none"
                    placeholder="e.g. 1.35"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setAmountInput(String(amt))}
                      className={`rounded-xl py-2.5 text-xs font-bold border transition active:scale-95 ${
                        Number(amountInput) === amt
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      Rs. {amt}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Customer Amount (Rs.)
                  </label>
                  <input
                    type="number"
                    step="10"
                    min="10"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full rounded-2xl border-2 border-slate-300 px-4 py-3 text-xl font-extrabold text-slate-900 focus:border-emerald-600 focus:outline-none"
                    placeholder="e.g. 500"
                  />
                </div>
              </div>
            )}

            {/* 1-Tap Wholesale / Hotel Rate Override */}
            <div className="rounded-2xl bg-[#FDFBF7] border border-slate-200 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5 text-amber-600" />
                  Rate Override (Rs./KG)
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => toggleWholesaleInCalc(false)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      !isWholesale
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    Parchoon ({activeCut.retail_rate})
                  </button>
                  <button
                    onClick={() => toggleWholesaleInCalc(true)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      isWholesale
                        ? 'bg-amber-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600'
                    }`}
                  >
                    Thok / Hotel ({activeCut.wholesale_rate})
                  </button>
                </div>
              </div>
              <input
                type="number"
                value={customRate}
                onChange={(e) => setCustomRate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-[#C0392B] focus:outline-none"
              />
            </div>

            {/* Summary & Add Button */}
            <div className="flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-white">
              <div>
                <div className="text-[11px] text-slate-400">Calculated Weight</div>
                <div className="text-base font-extrabold text-emerald-400">
                  {computedKg.toFixed(2)} kg
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-400">Line Total</div>
                <div className="text-lg font-extrabold">{formatRs(computedTotal)}</div>
              </div>
            </div>

            <button
              disabled={computedKg <= 0 || effectiveRate <= 0}
              onClick={addToCart}
              className="w-full rounded-2xl bg-[#C0392B] py-4 text-sm font-extrabold text-white shadow-md hover:bg-[#A93226] disabled:opacity-40 active:scale-[0.98] transition"
            >
              Parchi Mein Daalein — {formatRs(computedTotal)}
            </button>
          </div>
        </div>
      )}

      {/* Printable / Shareable Receipt Modal */}
      {receiptBill && (
        <ReceiptModal
          bill={receiptBill}
          phone={receiptPhone}
          onClose={() => setReceiptBill(null)}
        />
      )}
    </div>
  );
}
