import React, { useEffect, useState } from 'react';
import { Save, Share2, Printer, Plus, X, Check, Copy, Calculator, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import {
  getTodayStr,
  formatDisplayDate,
  buildRatesWhatsAppText,
  openWhatsApp,
} from '../utils/format';

// Karachi local average multipliers from Zinda (Live) Rate per KG
const KARACHI_MULTIPLIERS = {
  'Boneless': 2.15,
  'Mix Gosht': 1.38,
  'Wings': 1.15,
  'Drumsticks': 1.25, // Raan / Leg Piece: Zinda * 1.25 + 18 wholesale
  'Chicken Tikka Pieces': 1.45,
  'Whole Dressed Chicken': 1.32,
  'Keema': 2.20,
  'Kaleji': 1.05,
  'Pota': 0.95,
  'Gardan': 0.80,
  'Panjay': 0.50,
  'Live Chicken': 1.00,
};

export default function RatesTab({ onToast }) {
  const [cuts, setCuts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [showRateCard, setShowRateCard] = useState(false);
  const [showAddCut, setShowAddCut] = useState(false);
  const [copied, setCopied] = useState(false);

  // Zinda-to-Gosht Auto Calculator state
  const [zindaRate, setZindaRate] = useState('404');
  const [wholesaleAddon, setWholesaleAddon] = useState('18');
  const [retailExtra, setRetailExtra] = useState('30');
  const [multipliers, setMultipliers] = useState(KARACHI_MULTIPLIERS);
  const [fetchingCrateRate, setFetchingCrateRate] = useState(false);

  const [newCut, setNewCut] = useState({
    name: '',
    urdu_sub: '',
    category: 'Primary',
    retail_rate: '',
    wholesale_rate: '',
  });

  useEffect(() => {
    api.getCuts().then(setCuts).catch(console.error);
    // Auto-fetch latest crate rate on load if available
    api
      .getCrates()
      .then((rows) => {
        if (rows && rows.length > 0) {
          setZindaRate(String(rows[0].rate_per_kg));
        }
      })
      .catch(() => {});
  }, []);

  const handleFetchLatestCrateRate = async () => {
    setFetchingCrateRate(true);
    try {
      const todayRows = await api.getCrates(getTodayStr());
      const rows = todayRows.length > 0 ? todayRows : await api.getCrates();
      if (rows && rows.length > 0) {
        const latest = rows[0];
        setZindaRate(String(latest.rate_per_kg));
        onToast(`Mandi Crate Rate Rs. ${latest.rate_per_kg}/kg (${latest.intake_date}) fetch ho gaya!`);
      } else {
        onToast('Abhi koi crate entry nahi mili', 'error');
      }
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setFetchingCrateRate(false);
    }
  };

  const handleApplyAutoCalculate = () => {
    const z = Number(zindaRate);
    const wAdd = Number(wholesaleAddon || 0);
    const rExtra = Number(retailExtra || 0);
    if (!z || z <= 0) {
      onToast('Sahi Zinda Farm Rate darj karein', 'error');
      return;
    }

    setCuts((prev) =>
      prev.map((c) => {
        const mult = Number(multipliers[c.name] ?? 1.35);
        const calcWholesale = Math.round(z * mult + wAdd);
        const calcRetail = Math.round(calcWholesale + rExtra);
        return {
          ...c,
          wholesale_rate: calcWholesale,
          retail_rate: calcRetail,
        };
      })
    );
    onToast(`Zinda Rs. ${z} se saaray rates calculate ho gaye! Save dabaein.`);
  };

  const handleRateChange = (id, field, value) => {
    setCuts((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const updated = await api.updateCutsBulk(
        cuts.map((c) => ({
          id: c.id,
          retail_rate: Number(c.retail_rate),
          wholesale_rate: Number(c.wholesale_rate),
        }))
      );
      setCuts(updated);
      onToast("Today's rates updated across POS!");
    } catch (err) {
      onToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddCut = async (e) => {
    e.preventDefault();
    try {
      const created = await api.createCut(newCut);
      setCuts((prev) => [...prev, created]);
      setNewCut({ name: '', urdu_sub: '', category: 'Primary', retail_rate: '', wholesale_rate: '' });
      setShowAddCut(false);
      onToast(`${created.name} added to rate board!`);
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleCopyRateCard = async () => {
    try {
      await navigator.clipboard.writeText(buildRatesWhatsAppText(cuts, getTodayStr()));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header Banner */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-md flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            Aaj Ka Rate — {formatDisplayDate(getTodayStr())}
          </div>
          <h2 className="text-lg font-extrabold">Daily Chicken Rate Board</h2>
          <p className="text-xs text-slate-300">
            Update retail &amp; wholesale rates in seconds, then broadcast on WhatsApp.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowRateCard(true)}
            className="flex items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 py-2.5 text-xs font-extrabold text-white shadow active:scale-95 transition"
          >
            <Share2 className="h-4 w-4" />
            Today&apos;s Rate Card
          </button>
          <button
            onClick={() => setShowAddCut(true)}
            className="flex items-center gap-1 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-bold text-white hover:bg-white/20"
          >
            <Plus className="h-4 w-4" />
            Add Cut
          </button>
        </div>
      </div>

      {/* Auto Rate Calculator from Zinda Farm / Crate Rate */}
      <div className="rounded-2xl bg-white border border-amber-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Calculator className="h-4 w-4 text-[#C0392B]" />
              Zinda Rate Se Auto Calculation (Karachi Formula)
            </h3>
            <p className="text-[11px] text-slate-500">
              Thok = (Zinda Rate × Multiplier) + {wholesaleAddon || 0} | Parchoon = Thok + {retailExtra || 0}
            </p>
          </div>
          <button
            type="button"
            disabled={fetchingCrateRate}
            onClick={handleFetchLatestCrateRate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 border border-amber-300 px-3 py-2 text-xs font-extrabold text-amber-900 hover:bg-amber-200 active:scale-95 transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${fetchingCrateRate ? 'animate-spin' : ''}`} />
            Fetch Crate Rate
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Zinda Rate (Rs/KG)
            </label>
            <input
              type="number"
              value={zindaRate}
              onChange={(e) => setZindaRate(e.target.value)}
              placeholder="404"
              className="w-full rounded-xl border-2 border-slate-300 px-3 py-2 text-base font-extrabold text-slate-900 focus:border-[#C0392B] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Thok Add (+Rs)
            </label>
            <input
              type="number"
              value={wholesaleAddon}
              onChange={(e) => setWholesaleAddon(e.target.value)}
              placeholder="18"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base font-extrabold text-amber-800 focus:border-amber-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
              Parchoon (+Rs)
            </label>
            <input
              type="number"
              value={retailExtra}
              onChange={(e) => setRetailExtra(e.target.value)}
              placeholder="30"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-base font-extrabold text-[#C0392B] focus:border-[#C0392B] focus:outline-none"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleApplyAutoCalculate}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-xs font-extrabold text-white shadow active:scale-[0.98] transition"
        >
          <Calculator className="h-4 w-4 text-amber-400" />
          Calculate &amp; Fill All Rates (Zinda Rs. {zindaRate || 0})
        </button>
      </div>

      {/* Fast Editable Rates List */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="grid grid-cols-12 gap-2 bg-slate-50 border-b border-slate-200 px-3.5 py-2.5 text-[11px] font-bold uppercase text-slate-500">
          <div className="col-span-5">Gosht / Cut</div>
          <div className="col-span-2 text-center">Mult (×)</div>
          <div className="col-span-2 text-right">Parchoon</div>
          <div className="col-span-3 text-right">Thok (Rs)</div>
        </div>
        <div className="divide-y divide-slate-100">
          {cuts.map((cut) => {
            const mult = multipliers[cut.name] ?? 1.35;
            return (
              <div
                key={cut.id}
                className="grid grid-cols-12 items-center gap-1.5 px-3.5 py-2.5 hover:bg-[#FDFBF7]"
              >
                <div className="col-span-5 min-w-0">
                  <div className="font-bold text-sm text-slate-900 truncate">{cut.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{cut.urdu_sub}</div>
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    step="0.05"
                    value={mult}
                    onChange={(e) =>
                      setMultipliers((prev) => ({ ...prev, [cut.name]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1.5 text-center text-xs font-bold text-slate-700 focus:border-slate-500 focus:outline-none"
                    title="Karachi Multiplier"
                  />
                </div>
                <div className="col-span-2">
                  <input
                    type="number"
                    value={cut.retail_rate}
                    onChange={(e) => handleRateChange(cut.id, 'retail_rate', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-1.5 py-2 text-right text-xs sm:text-sm font-extrabold text-[#C0392B] focus:border-[#C0392B] focus:outline-none"
                  />
                </div>
                <div className="col-span-3">
                  <input
                    type="number"
                    value={cut.wholesale_rate}
                    onChange={(e) => handleRateChange(cut.id, 'wholesale_rate', e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2 py-2 text-right text-xs sm:text-sm font-bold text-amber-800 focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <button
        disabled={saving}
        onClick={handleSaveAll}
        className="w-full flex items-center justify-center gap-2 rounded-2xl bg-[#C0392B] py-4 text-sm font-extrabold text-white shadow-md hover:bg-[#A93226] active:scale-[0.98] transition"
      >
        <Save className="h-5 w-5" />
        {saving ? 'Saving Rates...' : "Save All Today's Rates"}
      </button>

      {/* Shareable Today's Rate Card Modal */}
      {showRateCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white no-print">
              <div className="font-bold text-sm">Today&apos;s Rate Card</div>
              <button
                onClick={() => setShowRateCard(false)}
                className="rounded-lg p-1 text-slate-300 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 bg-[#FDFBF7]">
              <div
                id="printable-rate-card"
                className="rounded-2xl border-2 border-slate-900 bg-white overflow-hidden shadow-sm"
              >
                <div className="bg-slate-900 px-4 py-3 text-center text-white">
                  <div className="text-lg font-extrabold tracking-tight">BISMILLAH CHICKEN</div>
                  <div className="text-[11px] text-slate-300">
                    Fresh Broiler &amp; Wholesale Meat Center
                  </div>
                  <div className="mt-1 inline-block rounded-full bg-[#C0392B] px-3 py-0.5 text-[11px] font-bold">
                    AAJ KA RATE — {formatDisplayDate(getTodayStr())}
                  </div>
                </div>
                <div className="p-3">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-1.5 text-left font-bold">Cut</th>
                        <th className="py-1.5 text-right font-bold">Retail</th>
                        <th className="py-1.5 text-right font-bold">Wholesale</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {cuts.map((c) => (
                        <tr key={c.id}>
                          <td className="py-1.5">
                            <span className="font-bold text-slate-900">{c.name}</span>{' '}
                            <span className="text-[10px] text-slate-500">({c.urdu_sub})</span>
                          </td>
                          <td className="py-1.5 text-right font-extrabold text-[#C0392B]">
                            Rs. {c.retail_rate}
                          </td>
                          <td className="py-1.5 text-right font-bold text-amber-800">
                            Rs. {c.wholesale_rate}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-slate-200 bg-white p-3 no-print">
              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-3 text-xs font-bold text-white"
              >
                <Printer className="h-4 w-4" />
                Print
              </button>
              <button
                onClick={handleCopyRateCard}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-3 text-xs font-bold text-slate-700"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                onClick={() => openWhatsApp(buildRatesWhatsAppText(cuts, getTodayStr()))}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] py-3 text-xs font-extrabold text-white"
              >
                <Share2 className="h-4 w-4" />
                WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Cut Modal */}
      {showAddCut && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleAddCut}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Add New Chicken Cut</h3>
              <button
                type="button"
                onClick={() => setShowAddCut(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Cut Name *
              </label>
              <input
                required
                type="text"
                value={newCut.name}
                onChange={(e) => setNewCut({ ...newCut, name: e.target.value })}
                placeholder="e.g. Chicken Breast Skinless"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Sub-label / Urdu Name
              </label>
              <input
                type="text"
                value={newCut.urdu_sub}
                onChange={(e) => setNewCut({ ...newCut, urdu_sub: e.target.value })}
                placeholder="e.g. Seena Baghair Jild"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Retail Rate (Rs/kg) *
                </label>
                <input
                  required
                  type="number"
                  value={newCut.retail_rate}
                  onChange={(e) => setNewCut({ ...newCut, retail_rate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Wholesale Rate (Rs/kg) *
                </label>
                <input
                  required
                  type="number"
                  value={newCut.wholesale_rate}
                  onChange={(e) => setNewCut({ ...newCut, wholesale_rate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-2xl bg-[#C0392B] py-3.5 text-sm font-extrabold text-white shadow"
            >
              Add Cut
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
