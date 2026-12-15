import React, { useEffect, useState, useRef } from 'react';
import {
  Search,
  BookOpen,
  FileText,
  Plus,
  ArrowLeft,
  Wallet,
  Phone,
  Share2,
  X,
  CheckCircle2,
  Download,
  Upload,
} from 'lucide-react';
import { api } from '../api/client';
import {
  formatRs,
  formatKg,
  formatDisplayDate,
  getTodayStr,
  buildPaymentWhatsAppText,
  openWhatsApp,
} from '../utils/format';
import ReceiptModal from './ReceiptModal';

const KHATA_CATEGORIES = [
  'All',
  'Pakwan Centers',
  'Catering Services',
  'Hotels & Restaurants',
  'Regular Customers',
];

export default function BillsKhataTab({ onToast }) {
  const [subView, setSubView] = useState('khata'); // 'khata' | 'bills'

  // Bills state
  const [bills, setBills] = useState([]);
  const [billSearch, setBillSearch] = useState('');
  const [billStatus, setBillStatus] = useState('All');
  const [billDateFilter, setBillDateFilter] = useState('');
  const [selectedBill, setSelectedBill] = useState(null);
  const [importingCsv, setImportingCsv] = useState(false);
  const csvFileRef = useRef(null);

  // Khata state
  const [accounts, setAccounts] = useState([]);
  const [khataCategory, setKhataCategory] = useState('All');
  const [activeLedger, setActiveLedger] = useState(null);
  const [showNewAccount, setShowNewAccount] = useState(false);
  const [newAcc, setNewAcc] = useState({
    name: '',
    category: 'Pakwan Centers',
    phone: '',
    address: '',
    opening_balance: '0',
  });

  // Receive Payment Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Cash');
  const [payDate, setPayDate] = useState(getTodayStr());
  const [payNotes, setPayNotes] = useState('');
  const [lastReceipt, setLastReceipt] = useState(null);

  const loadBills = () => {
    api
      .getBills({
        search: billSearch,
        status: billStatus,
        from: billDateFilter || undefined,
        to: billDateFilter || undefined,
      })
      .then(setBills)
      .catch(console.error);
  };

  const loadAccounts = () => {
    api.getKhataAccounts(khataCategory).then(setAccounts).catch(console.error);
  };

  useEffect(() => {
    loadBills();
  }, [billSearch, billStatus, billDateFilter]);

  useEffect(() => {
    loadAccounts();
  }, [khataCategory]);

  const openAccountLedger = async (accountId) => {
    try {
      const data = await api.getKhataLedger(accountId);
      setActiveLedger(data);
      setLastReceipt(null);
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    try {
      await api.createKhataAccount(newAcc);
      setNewAcc({
        name: '',
        category: 'Pakwan Centers',
        phone: '',
        address: '',
        opening_balance: '0',
      });
      setShowNewAccount(false);
      onToast('Khata account created!');
      loadAccounts();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const handleReceivePayment = async (e) => {
    e.preventDefault();
    if (!activeLedger) return;
    try {
      const res = await api.receiveKhataPayment(activeLedger.account.id, {
        amount: Number(payAmount),
        method: payMethod,
        payment_date: payDate,
        notes: payNotes,
      });
      setLastReceipt(res);
      setPayAmount('');
      setPayNotes('');
      setShowPayModal(false);
      onToast(`Received ${formatRs(res.amount)} (${res.method})`);
      openAccountLedger(activeLedger.account.id);
      loadAccounts();
      loadBills();
    } catch (err) {
      onToast(err.message, 'error');
    }
  };

  const totalCategoryDue = accounts.reduce((s, a) => s + Math.max(0, a.balance), 0);

  return (
    <div className="space-y-4 pb-6">
      {/* Top Switcher: Khata Ledgers vs Master Bills Register */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-200/70 p-1">
        <button
          onClick={() => {
            setSubView('khata');
            setActiveLedger(null);
          }}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
            subView === 'khata' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <BookOpen className="h-4 w-4 text-[#C0392B]" />
          Khata / Udhaar
        </button>
        <button
          onClick={() => setSubView('bills')}
          className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
            subView === 'bills' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
          }`}
        >
          <FileText className="h-4 w-4 text-slate-800" />
          Saari Parchiyan (Bills)
        </button>
      </div>

      {/* KHATA LEDGERS VIEW */}
      {subView === 'khata' && !activeLedger && (
        <div className="space-y-3">
          {/* Category Filter Tags */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
            {KHATA_CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setKhataCategory(cat)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  khataCategory === cat
                    ? 'bg-[#C0392B] text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Summary & New Account */}
          <div className="flex items-center justify-between rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
            <div>
              <div className="text-[11px] text-slate-400">
                Total Recovery Due ({khataCategory})
              </div>
              <div className="text-xl font-extrabold text-amber-400">
                {formatRs(totalCategoryDue)}
              </div>
            </div>
            <button
              onClick={() => setShowNewAccount(true)}
              className="flex items-center gap-1.5 rounded-xl bg-[#C0392B] px-3.5 py-2.5 text-xs font-bold text-white active:scale-95 transition"
            >
              <Plus className="h-4 w-4" />
              New Party
            </button>
          </div>

          {/* Accounts List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => openAccountLedger(acc.id)}
                className="text-left rounded-2xl border border-slate-200 bg-white p-4 shadow-sm hover:border-[#C0392B] active:scale-[0.99] transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm text-slate-900 truncate">
                      {acc.name}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {acc.category}
                      </span>
                      {acc.phone && (
                        <span className="text-[11px] text-slate-500 flex items-center gap-0.5">
                          <Phone className="h-3 w-3" /> {acc.phone}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-semibold uppercase text-slate-400">
                      Balance Due
                    </div>
                    <div
                      className={`text-base font-extrabold ${
                        acc.balance > 0 ? 'text-[#C0392B]' : 'text-emerald-700'
                      }`}
                    >
                      {formatRs(acc.balance)}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                  <span>{acc.billCount} credit bills</span>
                  <span className="font-semibold text-slate-700">Open Ledger →</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* SINGLE ACCOUNT RUNNING-BALANCE LEDGER */}
      {subView === 'khata' && activeLedger && (
        <div className="space-y-3">
          <button
            onClick={() => setActiveLedger(null)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            All Khata Accounts
          </button>

          {/* Party Header Card */}
          <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-md">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                  {activeLedger.account.category}
                </span>
                <h3 className="mt-1.5 text-lg font-extrabold">{activeLedger.account.name}</h3>
                {activeLedger.account.phone && (
                  <div className="text-xs text-slate-300 mt-0.5">
                    {activeLedger.account.phone} • {activeLedger.account.address}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-400">Remaining Balance Due</div>
                <div
                  className={`text-2xl font-extrabold ${
                    activeLedger.balance > 0 ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {formatRs(activeLedger.balance)}
                </div>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 text-xs">
              <div>
                <span className="text-slate-400">Total Billed (Debit): </span>
                <span className="font-bold">{formatRs(activeLedger.totalDebit)}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400">Total Paid (Credit): </span>
                <span className="font-bold text-emerald-400">
                  {formatRs(activeLedger.totalCredit)}
                </span>
              </div>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                onClick={() => {
                  setPayAmount(activeLedger.balance > 0 ? String(activeLedger.balance) : '');
                  setShowPayModal(true);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-3 text-xs font-extrabold text-white shadow active:scale-95 transition"
              >
                <Wallet className="h-4 w-4" />
                Receive Payment
              </button>
              <button
                onClick={() => {
                  const text = [
                    `*BISMILLAH CHICKEN — KHATA STATEMENT*`,
                    `Party: *${activeLedger.account.name}*`,
                    `Total Billed: ${formatRs(activeLedger.totalDebit)}`,
                    `Total Paid: ${formatRs(activeLedger.totalCredit)}`,
                    `*Remaining Balance Due: ${formatRs(activeLedger.balance)}*`,
                  ].join('\n');
                  openWhatsApp(text, activeLedger.account.phone);
                }}
                className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-3 text-xs font-extrabold text-white shadow active:scale-95 transition"
              >
                <Share2 className="h-4 w-4" />
                WhatsApp Statement
              </button>
            </div>
          </div>

          {/* Last Payment Confirmation Banner */}
          {lastReceipt && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs">
              <div className="flex items-center gap-2 font-bold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Payment of {formatRs(lastReceipt.amount)} ({lastReceipt.method}) recorded!
              </div>
              <button
                onClick={() =>
                  openWhatsApp(
                    buildPaymentWhatsAppText(lastReceipt),
                    activeLedger.account.phone
                  )
                }
                className="rounded-xl bg-[#25D366] px-3 py-1.5 font-bold text-white flex items-center gap-1"
              >
                <Share2 className="h-3.5 w-3.5" />
                Send WhatsApp Receipt
              </button>
            </div>
          )}

          {/* Running-Balance Ledger Table */}
          <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-semibold">Date</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Particulars</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Debit (+)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Credit (-)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeLedger.ledger.map((row) => (
                    <tr
                      key={row.id}
                      onClick={async () => {
                        if (row.billId) {
                          const b = await api.getBill(row.billId);
                          setSelectedBill(b);
                        }
                      }}
                      className={row.billId ? 'cursor-pointer hover:bg-slate-50' : ''}
                    >
                      <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">
                        {formatDisplayDate(row.date)}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {row.particulars}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-900 whitespace-nowrap">
                        {row.debit > 0 ? formatRs(row.debit) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-emerald-700 whitespace-nowrap">
                        {row.credit > 0 ? formatRs(row.credit) : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold text-[#C0392B] whitespace-nowrap">
                        {formatRs(row.balance)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MASTER BILLS REGISTER VIEW */}
      {subView === 'bills' && (
        <div className="space-y-3">
          {/* CSV Download & Upload Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-900 p-3 text-white shadow-sm">
            <div className="text-xs font-bold">
              Saari Parchiyan CSV Backup / Shift
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  window.location.href = '/api/export/bills-csv';
                  onToast('Bills CSV download ho rahi hai!');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-white/25 active:scale-95 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Download CSV
              </button>
              <button
                disabled={importingCsv}
                onClick={() => csvFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#C0392B] px-3 py-2 text-xs font-bold text-white hover:bg-[#A93226] active:scale-95 transition disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {importingCsv ? 'Uploading...' : 'Upload CSV'}
              </button>
              <input
                ref={csvFileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setImportingCsv(true);
                  try {
                    const text = await file.text();
                    const res = await api.importBillsCsv(text);
                    onToast(`${res.importedBills} parchiyan import ho gayin (${formatRs(res.totalImportedSales)})`);
                    loadBills();
                    loadAccounts();
                  } catch (err) {
                    onToast(err.message, 'error');
                  } finally {
                    setImportingCsv(false);
                    e.target.value = '';
                  }
                }}
              />
            </div>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 rounded-2xl bg-white p-3 border border-slate-200 shadow-sm">
            <div className="sm:col-span-6 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={billSearch}
                onChange={(e) => setBillSearch(e.target.value)}
                placeholder="Search Bill # (BC-1001) or Party Name..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs font-medium focus:border-[#C0392B] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={billStatus}
                onChange={(e) => setBillStatus(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 focus:border-[#C0392B] focus:outline-none"
              >
                <option value="All">All Status</option>
                <option value="Paid">Paid</option>
                <option value="Partial">Partial</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <input
                type="date"
                value={billDateFilter}
                onChange={(e) => setBillDateFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs font-semibold text-slate-700"
              />
            </div>
          </div>

          {/* Bills List */}
          <div className="space-y-2">
            {bills.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
                No matching bills found.
              </div>
            ) : (
              bills.map((bill) => (
                <button
                  key={bill.id}
                  onClick={() => setSelectedBill(bill)}
                  className="w-full text-left rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm hover:border-[#C0392B] transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">
                          {bill.bill_number}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            bill.status === 'Paid'
                              ? 'bg-emerald-100 text-emerald-800'
                              : bill.status === 'Partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-[#C0392B]'
                          }`}
                        >
                          {bill.status}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {formatDisplayDate(bill.bill_date)} • {bill.bill_time}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-bold text-slate-800">{bill.party_name}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {(bill.items || []).map((i) => `${i.cut_name} (${i.weight_kg}kg)`).join(', ')}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-slate-900">
                        {formatRs(bill.total_amount)}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        {formatKg(bill.total_weight_kg)}
                      </div>
                      {bill.balance_due > 0 && (
                        <div className="text-[11px] font-bold text-[#C0392B]">
                          Due: {formatRs(bill.balance_due)}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

      {/* New Khata Account Modal */}
      {showNewAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateAccount}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Add New Khata Party</h3>
              <button
                type="button"
                onClick={() => setShowNewAccount(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Party / Business Name *
              </label>
              <input
                required
                type="text"
                value={newAcc.name}
                onChange={(e) => setNewAcc({ ...newAcc, name: e.target.value })}
                placeholder="e.g. Butt Karahi & Tikka"
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Category
              </label>
              <select
                value={newAcc.category}
                onChange={(e) => setNewAcc({ ...newAcc, category: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
              >
                {KHATA_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Phone (WhatsApp)
                </label>
                <input
                  type="text"
                  value={newAcc.phone}
                  onChange={(e) => setNewAcc({ ...newAcc, phone: e.target.value })}
                  placeholder="0300-1234567"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Opening Balance (Rs.)
                </label>
                <input
                  type="number"
                  min="0"
                  value={newAcc.opening_balance}
                  onChange={(e) => setNewAcc({ ...newAcc, opening_balance: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Address / Area
              </label>
              <input
                type="text"
                value={newAcc.address}
                onChange={(e) => setNewAcc({ ...newAcc, address: e.target.value })}
                placeholder="e.g. Main Market, Model Town"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-2xl bg-[#C0392B] py-3.5 text-sm font-extrabold text-white shadow"
            >
              Create Khata Account
            </button>
          </form>
        </div>
      )}

      {/* Receive Payment Modal */}
      {showPayModal && activeLedger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleReceivePayment}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Receive Khata Payment</h3>
                <p className="text-xs text-slate-500">{activeLedger.account.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPayModal(false)}
                className="rounded-full bg-slate-100 p-1.5 text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Amount Received (Rs.) *
              </label>
              <input
                required
                type="number"
                min="1"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="w-full rounded-xl border-2 border-slate-300 px-3 py-2.5 text-xl font-extrabold text-emerald-700 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Payment Method
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-bold"
                >
                  <option value="Cash">Cash</option>
                  <option value="JazzCash">JazzCash</option>
                  <option value="EasyPaisa">EasyPaisa</option>
                  <option value="Bank">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2.5 text-xs font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                Note / Reference (Optional)
              </label>
              <input
                type="text"
                value={payNotes}
                onChange={(e) => setPayNotes(e.target.value)}
                placeholder="e.g. Received via rider"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-2xl bg-emerald-600 py-3.5 text-sm font-extrabold text-white shadow"
            >
              Confirm Payment
            </button>
          </form>
        </div>
      )}

      {/* Bill Receipt Modal */}
      {selectedBill && (
        <ReceiptModal bill={selectedBill} onClose={() => setSelectedBill(null)} />
      )}
    </div>
  );
}
