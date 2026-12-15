import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Truck,
  BookOpen,
  Tag,
  Wallet,
  Award,
  Calendar,
  Clock,
  RefreshCw,
  Share2,
  Feather,
  AlertTriangle,
  Download,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import { api } from '../api/client';
import {
  formatRs,
  formatKg,
  getTodayStr,
  getDaysAgoStr,
  formatDisplayDate,
  openWhatsApp,
} from '../utils/format';

export default function DashboardTab({ onNavigate, onToast }) {
  const [period, setPeriod] = useState('today'); // today | 7d | 30d | custom
  const [customFrom, setCustomFrom] = useState(getDaysAgoStr(6));
  const [customTo, setCustomTo] = useState(getTodayStr());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);
  const fileInputRef = useRef(null);

  const fetchDashboard = useCallback(() => {
    const today = getTodayStr();
    let from = today;
    let to = today;
    if (period === 'today') {
      from = undefined;
      to = undefined;
    } else if (period === '7d') {
      from = getDaysAgoStr(6);
      to = today;
    } else if (period === '30d') {
      from = getDaysAgoStr(29);
      to = today;
    } else {
      from = customFrom || today;
      to = customTo || today;
    }

    setLoading(true);
    api
      .getDashboard(from, to)
      .then((res) => setData(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [period, customFrom, customTo]);

  useEffect(() => {
    fetchDashboard();
    const interval = setInterval(fetchDashboard, 60000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const handleShareSalesReport = () => {
    if (!data) return;
    const sr = data.salesReport || {};
    const lines = [
      `*BISMILLAH CHICKEN — BIKRI REPORT*`,
      `Tareekh: ${formatDisplayDate(data.from)}${data.from !== data.to ? ` to ${formatDisplayDate(data.to)}` : ''}`,
      `--------------------------------`,
      `Total Bikri: *${formatRs(data.totalSales)}* (${formatKg(data.totalMeatSoldKg)})`,
      `Naghda: ${formatRs(data.walkInSales)} | Khata: ${formatRs(data.khataSales)}`,
      `Avg Parchi: ${formatRs(sr.avgBillValue)} | Avg Rate: Rs. ${sr.avgRatePerKg}/kg`,
      `Mandi Kharch: ${formatRs(data.livePurchaseCost)}`,
      `Dukaan Kharcha: ${formatRs(data.dailyExpenses)}`,
      `*Bachat (Net Profit): ${formatRs(data.netProfit)}*`,
      `Yield: ${data.dressOutYieldPct}% | Kachra: ${formatKg(data.manualWastageKg)}`,
      `Market Udhaar: ${formatRs(data.totalMarketRecoveryDue)}`,
    ];
    openWhatsApp(lines.join('\n'));
  };

  const handleDownloadCsv = () => {
    window.location.href = '/api/export/bills-csv';
    if (onToast) onToast('Saari parchiyon ki CSV download ho rahi hai!');
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const csvText = await file.text();
      const res = await api.importBillsCsv(csvText);
      setImportResult(res);
      if (onToast) {
        onToast(`${res.importedBills} parchiyan import ho gayin!`);
      }
      fetchDashboard();
    } catch (err) {
      if (onToast) onToast(err.message, 'error');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const maxTopKg = data?.topCuts?.length ? Math.max(...data.topCuts.map((c) => c.totalKg), 1) : 1;
  const isProfitPositive = (data?.netProfit ?? 0) >= 0;

  return (
    <div className="space-y-4 pb-6">
      {/* 1. Big Quick-Action Navigation Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          onClick={() => onNavigate('sell')}
          className="flex items-center gap-3 rounded-2xl bg-[#C0392B] p-3.5 sm:p-4 text-left text-white shadow-md hover:bg-[#A93226] active:scale-95 transition"
        >
          <div className="rounded-xl bg-white/15 p-2.5 shrink-0">
            <ShoppingBag className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight">Nayi Parchi</div>
            <div className="text-[11px] text-red-100">Gosht Bechayein</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('crates')}
          className="flex items-center gap-3 rounded-2xl bg-amber-600 p-3.5 sm:p-4 text-left text-white shadow-md hover:bg-amber-700 active:scale-95 transition"
        >
          <div className="rounded-xl bg-white/15 p-2.5 shrink-0">
            <Truck className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight">Mandi / Crates</div>
            <div className="text-[11px] text-amber-100">Jaali &amp; Kachra</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('khata')}
          className="flex items-center gap-3 rounded-2xl bg-slate-900 p-3.5 sm:p-4 text-left text-white shadow-md hover:bg-slate-800 active:scale-95 transition"
        >
          <div className="rounded-xl bg-white/15 p-2.5 shrink-0">
            <BookOpen className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight">Khata / Udhaar</div>
            <div className="text-[11px] text-slate-300">Wasooli &amp; Bills</div>
          </div>
        </button>

        <button
          onClick={() => onNavigate('rates')}
          className="flex items-center gap-3 rounded-2xl bg-emerald-700 p-3.5 sm:p-4 text-left text-white shadow-md hover:bg-emerald-800 active:scale-95 transition"
        >
          <div className="rounded-xl bg-white/15 p-2.5 shrink-0">
            <Tag className="h-5 w-5 sm:h-6 sm:w-6" />
          </div>
          <div>
            <div className="text-sm font-extrabold leading-tight">Aaj Ka Rate</div>
            <div className="text-[11px] text-emerald-100">Rate Update</div>
          </div>
        </button>
      </div>

      {/* 2. Period Filter Pills + Live Sync Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {[
            { id: 'today', label: 'Aaj (Today)' },
            { id: '7d', label: '7 Din' },
            { id: '30d', label: '30 Din' },
            { id: 'custom', label: 'Custom' },
          ].map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition active:scale-95 ${
                period === p.id
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {data?.serverTime && (
          <button
            onClick={fetchDashboard}
            className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700 active:scale-95 transition"
          >
            <Clock className="h-3.5 w-3.5 text-emerald-600" />
            <span>{formatDisplayDate(data.serverTime.date)} • {data.serverTime.time12h}</span>
            <RefreshCw className={`h-3 w-3 text-slate-400 ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {period === 'custom' && (
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-white p-3 border border-slate-200 shadow-sm">
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">From</label>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">To</label>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold"
            />
          </div>
        </div>
      )}

      {loading && !data ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 border border-slate-200">
          Hisaab load ho raha hai...
        </div>
      ) : data ? (
        <>
          {/* 3. Simple Bachat (Net Profit) Hero Card */}
          <div
            className={`rounded-2xl p-5 text-white shadow-md ${
              isProfitPositive
                ? 'bg-gradient-to-br from-slate-900 to-emerald-950'
                : 'bg-gradient-to-br from-slate-900 to-red-950'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                  {isProfitPositive ? (
                    <TrendingUp className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-400" />
                  )}
                  <span>
                    Bachat / Net Profit ({period === 'today' ? 'Aaj' : `${formatDisplayDate(data.from)} – ${formatDisplayDate(data.to)}`})
                  </span>
                </div>
                <div
                  className={`mt-1 text-3xl sm:text-4xl font-extrabold tracking-tight ${
                    isProfitPositive ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {formatRs(data.netProfit)}
                </div>
              </div>

              <button
                onClick={handleShareSalesReport}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2.5 text-xs font-extrabold text-white shadow active:scale-95 transition"
              >
                <Share2 className="h-4 w-4" />
                WhatsApp Report
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/10 pt-3 text-xs">
              <div>
                <div className="text-slate-400">Total Bikri</div>
                <div className="font-extrabold text-white">{formatRs(data.totalSales)}</div>
              </div>
              <div>
                <div className="text-slate-400">Bacha Maal</div>
                <div className="font-extrabold text-emerald-300">+{formatRs(data.closingStockValue)}</div>
              </div>
              <div>
                <div className="text-slate-400">Mandi Maal</div>
                <div className="font-extrabold text-amber-300">-{formatRs(data.livePurchaseCost)}</div>
              </div>
              <div>
                <div className="text-slate-400">Dukaan Kharcha</div>
                <div className="font-extrabold text-red-300">-{formatRs(data.dailyExpenses)}</div>
              </div>
            </div>
          </div>

          {/* 4. Four Big, Simple Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Total Bikri</span>
                <ShoppingBag className="h-4 w-4 text-[#C0392B]" />
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-slate-900">
                {formatRs(data.totalSales)}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-600">
                {formatKg(data.totalMeatSoldKg)} • {data.totalBillsCount} parchi
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Naghda: {formatRs(data.walkInSales)} | Khata: {formatRs(data.khataSales)}
              </div>
            </div>

            <button
              onClick={() => onNavigate('crates')}
              className="text-left rounded-2xl bg-white p-4 border border-slate-200 shadow-sm hover:border-amber-400 active:scale-[0.99] transition"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Mandi / Crates</span>
                <Feather className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-slate-900">
                {formatRs(data.livePurchaseCost)}
              </div>
              <div className="mt-1 text-xs font-semibold text-amber-800">
                {data.totalCrates} Jaali • {data.totalBirds} Murgi
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Zinda Wazan: {formatKg(data.liveWeightBoughtKg)}
              </div>
            </button>

            <button
              onClick={() => onNavigate('khata')}
              className="text-left rounded-2xl bg-white p-4 border border-slate-200 shadow-sm hover:border-[#C0392B] active:scale-[0.99] transition"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Market Udhaar</span>
                <Wallet className="h-4 w-4 text-[#C0392B]" />
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-[#C0392B]">
                {formatRs(data.totalMarketRecoveryDue)}
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-600">
                Pakwan, Hotel &amp; Khata
              </div>
              <div className="mt-1 text-[11px] font-bold text-[#C0392B]">
                Wasooli Dekhein →
              </div>
            </button>

            <button
              onClick={() => onNavigate('crates')}
              className="text-left rounded-2xl bg-white p-4 border border-slate-200 shadow-sm hover:border-emerald-500 active:scale-[0.99] transition"
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>Safai Yield &amp; Kachra</span>
                <AlertTriangle className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-1.5 text-lg sm:text-xl font-extrabold text-emerald-700">
                {data.dressOutYieldPct}%
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-700">
                Kachra: {formatKg(data.manualWastageKg)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                Safai Shrinkage: {formatKg(data.shrinkageKg)}
              </div>
            </button>
          </div>

          {/* 5. Simple Bikri Report Summary */}
          {data.salesReport && (
            <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900 mb-3">
                Bikri &amp; Wasooli Summary
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="rounded-xl bg-[#FDFBF7] p-3 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Avg Parchi</div>
                  <div className="mt-0.5 text-base font-extrabold text-slate-900">
                    {formatRs(data.salesReport.avgBillValue)}
                  </div>
                </div>
                <div className="rounded-xl bg-[#FDFBF7] p-3 border border-slate-200">
                  <div className="text-[11px] text-slate-500">Avg Rate / KG</div>
                  <div className="mt-0.5 text-base font-extrabold text-slate-900">
                    Rs. {data.salesReport.avgRatePerKg}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 border border-emerald-200">
                  <div className="text-[11px] text-emerald-800">Parchi Wasooli</div>
                  <div className="mt-0.5 text-base font-extrabold text-emerald-700">
                    {formatRs(data.salesReport.collectedOnBills)}
                  </div>
                </div>
                <div className="rounded-xl bg-rose-50 p-3 border border-rose-200">
                  <div className="text-[11px] text-[#C0392B]">Naya Udhaar</div>
                  <div className="mt-0.5 text-base font-extrabold text-[#C0392B]">
                    {formatRs(data.salesReport.pendingOnBills)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. Data Shift / CSV Backup & Upload Insights */}
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Data Backup &amp; Shift Device (CSV)
                </h3>
                <p className="text-[11px] text-slate-500">
                  Saari parchiyan CSV mein download karein ya doosre device se upload karke hisaab dekhein
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleDownloadCsv}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2.5 text-xs font-bold text-white shadow-sm active:scale-95 transition"
                >
                  <Download className="h-4 w-4" />
                  Download Bills CSV
                </button>
                <button
                  disabled={importing}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#C0392B] px-3.5 py-2.5 text-xs font-bold text-white shadow-sm active:scale-95 transition disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" />
                  {importing ? 'Uploading...' : 'Upload CSV'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvUpload}
                  className="hidden"
                />
              </div>
            </div>

            {importResult && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  CSV Data Uploaded &amp; Sales Insights Updated!
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px] text-emerald-900">
                  <div>New Parchiyan: <strong>{importResult.importedBills}</strong></div>
                  <div>Total Bikri: <strong>{formatRs(importResult.totalImportedSales)}</strong></div>
                  <div>Kul Wazan: <strong>{formatKg(importResult.totalImportedKg)}</strong></div>
                  <div>New Khata Parties: <strong>{importResult.createdKhataAccounts}</strong></div>
                </div>
                {importResult.skippedBills > 0 && (
                  <div className="text-[10px] text-slate-600">
                    ({importResult.skippedBills} duplicate bills already existed and were skipped)
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 7. Day-by-Day Breakdown (Only on 7 Din / 30 Din / Custom) */}
          {period !== 'today' && data.dailyBreakdown && data.dailyBreakdown.length > 0 && (
            <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5 mb-3">
                <Calendar className="h-4 w-4 text-[#C0392B]" />
                Rozana Bikri aur Bachat
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 text-left font-semibold">Tareekh</th>
                      <th className="py-2 text-right font-semibold">Gosht</th>
                      <th className="py-2 text-right font-semibold">Bikri</th>
                      <th className="py-2 text-right font-semibold">Kharch</th>
                      <th className="py-2 text-right font-semibold">Bachat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.dailyBreakdown.map((row) => (
                      <tr key={row.date} className="hover:bg-slate-50">
                        <td className="py-2.5 font-semibold text-slate-800 whitespace-nowrap">
                          {formatDisplayDate(row.date)}
                        </td>
                        <td className="py-2.5 text-right text-slate-600">{formatKg(row.meatKg)}</td>
                        <td className="py-2.5 text-right font-semibold text-slate-900">
                          {formatRs(row.sales)}
                        </td>
                        <td className="py-2.5 text-right text-slate-500">
                          {formatRs(row.liveCost + row.expenses)}
                        </td>
                        <td
                          className={`py-2.5 text-right font-bold whitespace-nowrap ${
                            row.profit >= 0 ? 'text-emerald-700' : 'text-[#C0392B]'
                          }`}
                        >
                          {formatRs(row.profit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 8. Top Biknay Wala Gosht */}
          <div className="rounded-2xl bg-white p-4 border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Award className="h-4 w-4 text-[#C0392B]" />
                Sab Se Zyada Biknay Wala Gosht
              </h3>
              <span className="text-[11px] font-medium text-slate-500">Wazan (KG)</span>
            </div>

            {data.topCuts.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                Abhi tak koi parchi nahi bani.
              </div>
            ) : (
              <div className="space-y-3">
                {data.topCuts.map((cut, idx) => {
                  const pct = Math.max(6, Math.round((cut.totalKg / maxTopKg) * 100));
                  return (
                    <div key={cut.cutName} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 font-semibold text-slate-800">
                          <span
                            className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                              idx === 0
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <span>{cut.cutName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-900">
                            {formatKg(cut.totalKg)}
                          </span>
                          <span className="font-bold text-emerald-700 min-w-[78px] text-right">
                            {formatRs(cut.totalRevenue)}
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            idx === 0 ? 'bg-[#C0392B]' : 'bg-slate-700'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
