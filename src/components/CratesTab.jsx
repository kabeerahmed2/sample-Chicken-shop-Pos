import React, { useEffect, useState } from 'react';
import { Truck, Trash2, AlertTriangle, Receipt, Plus, Feather, Calendar } from 'lucide-react';
import { api } from '../api/client';
import { formatRs, formatKg, getTodayStr, formatDisplayDate } from '../utils/format';

const EXPENSE_CATEGORIES = [
  'Ice (Baraf)',
  'Shopper Bags',
  'Butcher Labor / Helper',
  'Electricity / Generator',
  'Transport',
  'Other',
];

export default function CratesTab({ onToast }) {
  const [entryDate, setEntryDate] = useState(getTodayStr());
  const [subTab, setSubTab] = useState('crates'); // 'crates' | 'wastage' | 'expenses'
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  // Crate Form
  const [supplier, setSupplier] = useState('Haji Mandi Trader');
  const [cratesCount, setCratesCount] = useState('');
  const [birdsCount, setBirdsCount] = useState('');
  const [liveWeightKg, setLiveWeightKg] = useState('');
  const [ratePerKg, setRatePerKg] = useState('410');
  const [crateNotes, setCrateNotes] = useState('');

  // Wastage Form
  const [wastageKg, setWastageKg] = useState('');
  const [closingStockValue, setClosingStockValue] = useState('0');
  const [wastageNotes, setWastageNotes] = useState('');

  // Expense Form
  const [expCategory, setExpCategory] = useState('Ice (Baraf)');
  const [expAmount, setExpAmount] = useState('');
  const [expNotes, setExpNotes] = useState('');

  const loadHistory = () => {
    setLoading(true);
    api
      .getMandiHistory()
      .then(setHistory)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const avgBirdWeight =
    Number(birdsCount) > 0 && Number(liveWeightKg) > 0
      ? (Number(liveWeightKg) / Number(birdsCount)).toFixed(2)
      : '0.00';

  const autoPurchaseCost =
    Number(liveWeightKg) > 0 && Number(ratePerKg) > 0
      ? Math.round(Number(liveWeightKg) * Number(ratePerKg))
      : 0;

  const handleAddCrate = async (e) => {
    e.preventDefault();
    try {
      await api.createCrate({
        intake_date: entryDate,
        supplier,
        crates_count: Number(cratesCount),
        birds_count: Number(birdsCount),
        live_weight_kg: Number(liveWeightKg),
        rate_per_kg: Number(ratePerKg),
        notes: crateNotes,
      });
      setCratesCount('');
      setBirdsCount('');
      setLiveWeightKg('');
      setCrateNotes('');
      onToast('Mandi crate load save ho gaya!');
      loadHistory();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleAddWastage = async (e) => {
    e.preventDefault();
    try {
      await api.createWastage({
        entry_date: entryDate,
        wastage_kg: Number(wastageKg || 0),
        closing_stock_value: Number(closingStockValue || 0),
        notes: wastageNotes,
      });
      setWastageKg('');
      setClosingStockValue('0');
      setWastageNotes('');
      onToast('Kachra / wastage entry save ho gayi!');
      loadHistory();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await api.createExpense({
        expense_date: entryDate,
        category: expCategory,
        amount: Number(expAmount),
        notes: expNotes,
      });
      setExpAmount('');
      setExpNotes('');
      onToast('Dukaan kharcha add ho gaya!');
      loadHistory();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const todayStr = getTodayStr();

  return (
    <div className="space-y-5 pb-6">
      {/* TOP: Entry Form for Current Date (Crates / Kachra / Kharcha) */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Rozana Mandi, Kachra &amp; Dukaan Kharcha Entry
            </h2>
            <p className="text-xs text-slate-500">
              Aaj ya kisi bhi tareekh ka maal, wastage aur kharcha darj karein
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-bold uppercase text-slate-500">Entry Date:</label>
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-900 focus:border-[#C0392B] focus:outline-none"
            />
          </div>
        </div>

        {/* Sub-navigation pills */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setSubTab('crates')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
              subTab === 'crates' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Truck className="h-4 w-4 text-amber-600" />
            Jaali (Mandi)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('wastage')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
              subTab === 'wastage' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <AlertTriangle className="h-4 w-4 text-[#C0392B]" />
            Kachra / Wastage
          </button>
          <button
            type="button"
            onClick={() => setSubTab('expenses')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
              subTab === 'expenses' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Receipt className="h-4 w-4 text-emerald-600" />
            Dukaan Kharcha
          </button>
        </div>

        {/* Form 1: Mandi Crates */}
        {subTab === 'crates' && (
          <form onSubmit={handleAddCrate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Supplier / Farm Name
                </label>
                <input
                  type="text"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  placeholder="e.g. Haji Mandi Trader"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-medium focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Crates (Jaali) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={cratesCount}
                  onChange={(e) => setCratesCount(e.target.value)}
                  placeholder="e.g. 12"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Birds Count (Murgi) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={birdsCount}
                  onChange={(e) => setBirdsCount(e.target.value)}
                  placeholder="e.g. 180"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Total Live Weight (KG) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  min="1"
                  value={liveWeightKg}
                  onChange={(e) => setLiveWeightKg(e.target.value)}
                  placeholder="e.g. 340.5"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Zinda Mandi Rate (Rs/KG) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={ratePerKg}
                  onChange={(e) => setRatePerKg(e.target.value)}
                  placeholder="e.g. 410"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={crateNotes}
                  onChange={(e) => setCrateNotes(e.target.value)}
                  placeholder="e.g. Morning load"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#C0392B] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-900 p-3 text-white">
              <div className="flex gap-5">
                <div>
                  <div className="text-[10px] text-slate-400">Avg Weight / Bird</div>
                  <div className="text-sm font-extrabold text-amber-300">{avgBirdWeight} kg</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Kul Mandi Bill</div>
                  <div className="text-sm font-extrabold text-emerald-400">
                    {formatRs(autoPurchaseCost)}
                  </div>
                </div>
              </div>
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#C0392B] px-5 py-2.5 text-xs font-extrabold text-white shadow active:scale-95 transition"
              >
                <Plus className="h-4 w-4" />
                Save Crate Load
              </button>
            </div>
          </form>
        )}

        {/* Form 2: Wastage / Kachra */}
        {subTab === 'wastage' && (
          <form onSubmit={handleAddWastage} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Kachra / Wastage (KG) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  required
                  value={wastageKg}
                  onChange={(e) => setWastageKg(e.target.value)}
                  placeholder="e.g. 2.5"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-extrabold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Bacha Hua Maal Value (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  value={closingStockValue}
                  onChange={(e) => setClosingStockValue(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={wastageNotes}
                  onChange={(e) => setWastageNotes(e.target.value)}
                  placeholder="e.g. Heat wastage / trimmings"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#C0392B] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto rounded-xl bg-[#C0392B] px-6 py-3 text-xs font-extrabold text-white shadow active:scale-95 transition"
            >
              Save Wastage Entry
            </button>
          </form>
        )}

        {/* Form 3: Dukaan Kharcha */}
        {subTab === 'expenses' && (
          <form onSubmit={handleAddExpense} className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat}
                  onClick={() => setExpCategory(cat)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold border transition ${
                    expCategory === cat
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Amount (Rs.) *
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="e.g. 800"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-extrabold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={expNotes}
                  onChange={(e) => setExpNotes(e.target.value)}
                  placeholder="e.g. 2 blocks baraf"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#C0392B] focus:outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto rounded-xl bg-slate-900 px-6 py-3 text-xs font-extrabold text-white shadow active:scale-95 transition"
            >
              Add Dukaan Kharcha
            </button>
          </form>
        )}
      </div>

      {/* BOTTOM: Date-by-Date Organized History (Newest to Oldest) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-[#C0392B]" />
            Date-by-Date Mandi, Kachra &amp; Kharcha List (Newest First)
          </h3>
          <span className="text-xs font-semibold text-slate-500">{history.length} days</span>
        </div>

        {loading && history.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-slate-500 border border-slate-200">
            Mandi history load ho rahi hai...
          </div>
        ) : history.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
            Abhi tak koi Mandi crate, kachra ya dukaan kharcha darj nahi hua.
          </div>
        ) : (
          history.map((day) => (
            <div
              key={day.date}
              className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
            >
              {/* Date Group Header with Aligned Totals */}
              <div className="bg-slate-900 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm">{formatDisplayDate(day.date)}</span>
                  <span className="text-[11px] text-slate-400">({day.date})</span>
                  {day.date === todayStr && (
                    <span className="rounded-full bg-[#C0392B] px-2 py-0.5 text-[10px] font-bold">
                      Aaj
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className="rounded-lg bg-white/10 px-2.5 py-1 font-bold text-amber-300">
                    Mandi: {day.totalCrates} Jaali • {formatKg(day.totalLiveKg)} • {formatRs(day.totalLiveCost)}
                  </span>
                  <span className="rounded-lg bg-white/10 px-2.5 py-1 font-bold text-rose-300">
                    Kachra: {formatKg(day.totalWastageKg)}
                  </span>
                  <span className="rounded-lg bg-white/10 px-2.5 py-1 font-bold text-emerald-300">
                    Kharcha: {formatRs(day.totalExpenses)}
                  </span>
                </div>
              </div>

              {/* Details of that Date */}
              <div className="divide-y divide-slate-100 p-3 space-y-2.5">
                {/* Crates for this date */}
                {day.crates.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 flex items-center gap-1">
                      <Feather className="h-3 w-3" /> Mandi / Jaali Loads ({day.crates.length})
                    </div>
                    {day.crates.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between rounded-xl bg-[#FDFBF7] border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-extrabold text-slate-900">{c.supplier}</span>
                          <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                            {c.crates_count} Jaali • {c.birds_count} Murgi
                          </span>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            {formatKg(c.live_weight_kg)} @ Rs. {c.rate_per_kg}/kg • Avg{' '}
                            {(c.live_weight_kg / c.birds_count).toFixed(2)} kg/bird
                            {c.notes ? ` — ${c.notes}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-extrabold text-slate-900">
                            {formatRs(c.total_cost)}
                          </span>
                          <button
                            onClick={async () => {
                              await api.deleteCrate(c.id);
                              onToast('Crate load deleted');
                              loadHistory();
                            }}
                            className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Wastage for this date */}
                {day.wastage.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#C0392B] flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3" /> Kachra / Wastage ({day.wastage.length})
                    </div>
                    {day.wastage.map((w) => (
                      <div
                        key={w.id}
                        className="flex items-center justify-between rounded-xl bg-rose-50/50 border border-rose-200 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-extrabold text-[#C0392B]">
                            {formatKg(w.wastage_kg)} Wastage
                          </span>
                          {w.closing_stock_value > 0 && (
                            <span className="ml-2 font-bold text-emerald-700">
                              • Bacha Maal: {formatRs(w.closing_stock_value)}
                            </span>
                          )}
                          {w.notes && <div className="text-[11px] text-slate-600">{w.notes}</div>}
                        </div>
                        <button
                          onClick={async () => {
                            await api.deleteWastage(w.id);
                            onToast('Wastage entry removed');
                            loadHistory();
                          }}
                          className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Expenses for this date */}
                {day.expenses.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                      <Receipt className="h-3 w-3" /> Dukaan Kharcha ({day.expenses.length})
                    </div>
                    {day.expenses.map((ex) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900">{ex.category}</span>
                          {ex.notes && <span className="text-slate-500"> — {ex.notes}</span>}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-extrabold text-[#C0392B]">
                            {formatRs(ex.amount)}
                          </span>
                          <button
                            onClick={async () => {
                              await api.deleteExpense(ex.id);
                              onToast('Expense deleted');
                              loadHistory();
                            }}
                            className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
