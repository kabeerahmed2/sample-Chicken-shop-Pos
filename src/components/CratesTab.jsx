import React, { useEffect, useState } from 'react';
import { Truck, Trash2, AlertTriangle, Receipt, Plus, Feather } from 'lucide-react';
import { api } from '../api/client';
import { formatRs, formatKg, getTodayStr } from '../utils/format';

const EXPENSE_CATEGORIES = [
  'Ice (Baraf)',
  'Shopper Bags',
  'Butcher Labor / Helper',
  'Electricity / Generator',
  'Transport',
  'Other',
];

export default function CratesTab({ onToast }) {
  const [selectedDate, setSelectedDate] = useState(getTodayStr());
  const [subTab, setSubTab] = useState('crates'); // 'crates' | 'wastage' | 'expenses'

  const [crates, setCrates] = useState([]);
  const [wastageList, setWastageList] = useState([]);
  const [expenses, setExpenses] = useState([]);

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

  const loadData = () => {
    api.getCrates(selectedDate).then(setCrates).catch(console.error);
    api.getWastage(selectedDate).then(setWastageList).catch(console.error);
    api.getExpenses(selectedDate).then(setExpenses).catch(console.error);
  };

  useEffect(() => {
    loadData();
  }, [selectedDate]);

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
        intake_date: selectedDate,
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
      onToast('Live broiler crate load saved!');
      loadData();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleAddWastage = async (e) => {
    e.preventDefault();
    try {
      await api.createWastage({
        entry_date: selectedDate,
        wastage_kg: Number(wastageKg || 0),
        closing_stock_value: Number(closingStockValue || 0),
        notes: wastageNotes,
      });
      setWastageKg('');
      setClosingStockValue('0');
      setWastageNotes('');
      onToast('Wastage entry saved!');
      loadData();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    try {
      await api.createExpense({
        expense_date: selectedDate,
        category: expCategory,
        amount: Number(expAmount),
        notes: expNotes,
      });
      setExpAmount('');
      setExpNotes('');
      onToast('Shop expense added!');
      loadData();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const totalLiveKg = crates.reduce((s, c) => s + c.live_weight_kg, 0);
  const totalLiveCost = crates.reduce((s, c) => s + c.total_cost, 0);
  const totalWastageKg = wastageList.reduce((s, w) => s + w.wastage_kg, 0);
  const totalExpenses = expenses.reduce((s, ex) => s + ex.amount, 0);

  return (
    <div className="space-y-4 pb-6">
      {/* Date & Quick Summary Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3.5 border border-slate-200 shadow-sm">
        <div>
          <div className="text-xs font-bold text-slate-500 uppercase">Mandi &amp; Daily Stock Date</div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="mt-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-[#C0392B] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5">
            <div className="text-[10px] text-amber-800 font-semibold">Live Intake</div>
            <div className="font-extrabold text-amber-950">
              {formatKg(totalLiveKg)} • {formatRs(totalLiveCost)}
            </div>
          </div>
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-1.5">
            <div className="text-[10px] text-[#C0392B] font-semibold">Wastage &amp; Exp</div>
            <div className="font-extrabold text-[#C0392B]">
              {formatKg(totalWastageKg)} • {formatRs(totalExpenses)}
            </div>
          </div>
        </div>
      </div>

      {/* Sub-navigation pills */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-200/70 p-1">
        <button
          onClick={() => setSubTab('crates')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
            subTab === 'crates' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Truck className="h-4 w-4 text-amber-600" />
          Jaali (Mandi)
        </button>
        <button
          onClick={() => setSubTab('wastage')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
            subTab === 'wastage' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <AlertTriangle className="h-4 w-4 text-[#C0392B]" />
          Kachra / Wastage
        </button>
        <button
          onClick={() => setSubTab('expenses')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
            subTab === 'expenses' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <Receipt className="h-4 w-4 text-emerald-600" />
          Dukaan Kharcha
        </button>
      </div>

      {/* CRATES INTAKE TAB */}
      {subTab === 'crates' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleAddCrate}
            className="lg:col-span-5 rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Feather className="h-4 w-4 text-amber-600" />
              Add Live Broiler Load (Batch)
            </h3>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Supplier / Farm Name (Optional)
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="e.g. Haji Mandi Trader"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium focus:border-[#C0392B] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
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
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Notes (Optional)
              </label>
              <input
                type="text"
                value={crateNotes}
                onChange={(e) => setCrateNotes(e.target.value)}
                placeholder="e.g. Morning fresh load"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-[#C0392B] focus:outline-none"
              />
            </div>

            {/* Auto-calculated summary */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-900 p-3 text-white">
              <div>
                <div className="text-[10px] text-slate-400">Avg Weight / Bird</div>
                <div className="text-sm font-extrabold text-amber-300">{avgBirdWeight} kg</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400">Total Purchase Cost</div>
                <div className="text-sm font-extrabold text-emerald-400">
                  {formatRs(autoPurchaseCost)}
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-1.5 rounded-2xl bg-[#C0392B] py-3.5 text-sm font-extrabold text-white shadow active:scale-[0.98] transition"
            >
              <Plus className="h-4 w-4" />
              Save Crate Intake
            </button>
          </form>

          {/* Recorded Loads List */}
          <div className="lg:col-span-7 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Loads Recorded on {selectedDate} ({crates.length})
            </h4>
            {crates.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                No crate loads recorded for {selectedDate} yet.
              </div>
            ) : (
              crates.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-slate-900">{c.supplier}</span>
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                        {c.crates_count} Jaali • {c.birds_count} Birds
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {formatKg(c.live_weight_kg)} @ Rs. {c.rate_per_kg}/kg • Avg{' '}
                      {(c.live_weight_kg / c.birds_count).toFixed(2)} kg/bird
                    </div>
                    {c.notes && <div className="mt-0.5 text-[11px] text-slate-400">{c.notes}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right font-extrabold text-sm text-slate-900">
                      {formatRs(c.total_cost)}
                    </div>
                    <button
                      onClick={async () => {
                        await api.deleteCrate(c.id);
                        onToast('Crate load deleted');
                        loadData();
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MANUAL WASTAGE TAB */}
      {subTab === 'wastage' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleAddWastage}
            className="lg:col-span-5 rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-[#C0392B]" />
              Manual Wastage / Spoilage Entry
            </h3>
            <p className="text-xs text-slate-500">
              Enter leftover spoilage, DOA birds, or extra trimmings weight for accurate yield.
            </p>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Wastage Weight (KG) *
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                required
                value={wastageKg}
                onChange={(e) => setWastageKg(e.target.value)}
                placeholder="e.g. 2.5"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-extrabold focus:border-[#C0392B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Closing Unsold Stock Value (Rs., Optional)
              </label>
              <input
                type="number"
                min="0"
                value={closingStockValue}
                onChange={(e) => setClosingStockValue(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-bold focus:border-[#C0392B] focus:outline-none"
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
                placeholder="e.g. 2.5 KG heat wastage / extra trimmings"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs focus:border-[#C0392B] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-2xl bg-[#C0392B] py-3.5 text-sm font-extrabold text-white shadow active:scale-[0.98] transition"
            >
              Save Wastage Entry
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Wastage Entries on {selectedDate}
            </h4>
            {wastageList.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                No manual wastage recorded for {selectedDate}.
              </div>
            ) : (
              wastageList.map((w) => (
                <div
                  key={w.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <div>
                    <div className="font-extrabold text-sm text-[#C0392B]">
                      {formatKg(w.wastage_kg)} Wastage
                    </div>
                    {w.closing_stock_value > 0 && (
                      <div className="text-xs font-semibold text-emerald-700">
                        Closing Stock Value: {formatRs(w.closing_stock_value)}
                      </div>
                    )}
                    {w.notes && <div className="text-xs text-slate-500 mt-0.5">{w.notes}</div>}
                  </div>
                  <button
                    onClick={async () => {
                      await api.deleteWastage(w.id);
                      onToast('Wastage entry removed');
                      loadData();
                    }}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* DAILY EXPENSES TAB */}
      {subTab === 'expenses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleAddExpense}
            className="lg:col-span-5 rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Receipt className="h-4 w-4 text-emerald-600" />
              Add Daily Shop Expense
            </h3>

            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1.5">
                Expense Category
              </label>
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
            </div>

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
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base font-extrabold focus:border-[#C0392B] focus:outline-none"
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

            <button
              type="submit"
              className="w-full rounded-2xl bg-slate-900 py-3.5 text-sm font-extrabold text-white shadow active:scale-[0.98] transition"
            >
              Add Expense
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">
              Expenses on {selectedDate} — Total: {formatRs(totalExpenses)}
            </h4>
            {expenses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                No expenses logged for {selectedDate}.
              </div>
            ) : (
              expenses.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm"
                >
                  <div>
                    <div className="font-bold text-sm text-slate-900">{ex.category}</div>
                    {ex.notes && <div className="text-xs text-slate-500">{ex.notes}</div>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-[#C0392B]">
                      {formatRs(ex.amount)}
                    </span>
                    <button
                      onClick={async () => {
                        await api.deleteExpense(ex.id);
                        onToast('Expense deleted');
                        loadData();
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
