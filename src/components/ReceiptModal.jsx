import React, { useState } from 'react';
import { X, Printer, Share2, Check, Copy } from 'lucide-react';
import { formatRs, buildBillWhatsAppText, openWhatsApp } from '../utils/format';

export default function ReceiptModal({ bill, onClose, phone = '' }) {
  const [copied, setCopied] = useState(false);

  if (!bill) return null;

  const handleWhatsApp = () => {
    const text = buildBillWhatsAppText(bill);
    openWhatsApp(text, phone);
  };

  const handleCopy = async () => {
    const text = buildBillWhatsAppText(bill);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between bg-slate-900 px-4 py-3 text-white no-print">
          <div className="font-semibold text-sm">Parchi Receipt — {bill.bill_number}</div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Close receipt"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 bg-[#FDFBF7]">
          <div
            id="printable-receipt"
            className="mx-auto max-w-[320px] rounded-xl border border-dashed border-slate-300 bg-white p-4 font-mono text-xs text-slate-800 shadow-sm"
          >
            <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-3">
              <div className="text-base font-extrabold tracking-tight text-slate-900">
                BISMILLAH CHICKEN
              </div>
              <div className="text-[11px] text-slate-500">
                Fresh Broiler &amp; Wholesale Gosht Center
              </div>
            </div>

            <div className="space-y-1 text-[11px] border-b border-dashed border-slate-300 pb-2.5 mb-2.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Parchi #:</span>
                <span className="font-bold">{bill.bill_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tareekh:</span>
                <span>{bill.bill_date} {bill.bill_time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Party:</span>
                <span className="font-semibold text-right max-w-[180px] truncate">{bill.party_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Mode:</span>
                <span>{bill.sale_type === 'Walk-In' ? 'Naghda' : 'Khata'}</span>
              </div>
            </div>

            <table className="w-full text-[11px] mb-3">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1 text-left font-medium">Gosht</th>
                  <th className="py-1 text-right font-medium">Wazan</th>
                  <th className="py-1 text-right font-medium">Rate</th>
                  <th className="py-1 text-right font-medium">Raqam</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(bill.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-1.5 pr-1 font-medium text-slate-900">
                      {it.cut_name}
                      {it.is_wholesale ? (
                        <span className="ml-1 text-[9px] text-amber-700 font-bold">(Thok)</span>
                      ) : null}
                    </td>
                    <td className="py-1.5 text-right">{Number(it.weight_kg).toFixed(2)}kg</td>
                    <td className="py-1.5 text-right">{it.rate_per_kg}</td>
                    <td className="py-1.5 text-right font-semibold">
                      {Math.round(it.line_total).toLocaleString('en-PK')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-dashed border-slate-300 pt-2.5 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Kul Wazan:</span>
                <span className="font-semibold">{Number(bill.total_weight_kg).toFixed(2)} kg</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-1">
                <span>KUL BILL:</span>
                <span>{formatRs(bill.total_amount)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Wasool:</span>
                <span className="font-semibold">{formatRs(bill.paid_amount)}</span>
              </div>
              {bill.balance_due > 0 && (
                <div className="flex justify-between text-[#C0392B] font-bold pt-0.5">
                  <span>Udhaar Baki:</span>
                  <span>{formatRs(bill.balance_due)}</span>
                </div>
              )}
            </div>

            <div className="mt-4 pt-2 border-t border-dashed border-slate-300 text-center text-[10px] text-slate-500">
              Status: <span className="font-bold text-slate-800">{bill.status.toUpperCase()}</span>
              <div className="mt-1">Shukriya! Dobara Tashreef Layein — Bismillah Chicken</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 border-t border-slate-200 bg-white p-3 no-print">
          <button
            onClick={() => window.print()}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-3 text-xs font-semibold text-white active:scale-95 transition"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-3 text-xs font-semibold text-slate-700 active:scale-95 transition"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            onClick={handleWhatsApp}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] py-3 text-xs font-bold text-white shadow-sm active:scale-95 transition"
          >
            <Share2 className="h-4 w-4" />
            WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}
