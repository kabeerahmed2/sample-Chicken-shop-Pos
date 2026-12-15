export function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDaysAgoStr(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatRs(amount) {
  const num = Math.round(Number(amount || 0));
  const sign = num < 0 ? '-' : '';
  return `${sign}Rs. ${Math.abs(num).toLocaleString('en-PK')}`;
}

export function formatKg(kg) {
  const num = Number(kg || 0);
  return `${num.toFixed(2).replace(/\.00$/, '')} kg`;
}

export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function openWhatsApp(text, phone = '') {
  const cleanPhone = phone ? phone.replace(/[^0-9]/g, '').replace(/^0/, '92') : '';
  const base = cleanPhone ? `https://wa.me/${cleanPhone}` : 'https://wa.me/';
  const url = `${base}?text=${encodeURIComponent(text)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function buildBillWhatsAppText(bill) {
  const lines = [
    `*BISMILLAH CHICKEN*`,
    `Fresh Broiler & Wholesale Gosht Center`,
    `--------------------------------`,
    `Parchi #: *${bill.bill_number}*`,
    `Tareekh: ${bill.bill_date} ${bill.bill_time || ''}`,
    `Party: *${bill.party_name}* (${bill.sale_type === 'Walk-In' ? 'Naghda' : 'Khata'})`,
    `--------------------------------`,
    ...(bill.items || []).map(
      (it) =>
        `• ${it.cut_name}: ${Number(it.weight_kg).toFixed(2)} kg × Rs.${it.rate_per_kg} = *Rs.${Math.round(it.line_total).toLocaleString('en-PK')}*`
    ),
    `--------------------------------`,
    `Kul Wazan: *${Number(bill.total_weight_kg).toFixed(2)} kg*`,
    `Kul Bill: *Rs. ${Math.round(bill.total_amount).toLocaleString('en-PK')}*`,
    `Wasool: Rs. ${Math.round(bill.paid_amount).toLocaleString('en-PK')}`,
    bill.balance_due > 0
      ? `Udhaar Baki: *Rs. ${Math.round(bill.balance_due).toLocaleString('en-PK')}*`
      : `Status: *WASOOL (PAID)*`,
    `--------------------------------`,
    `Shukriya! JazakAllah Khair`,
  ];
  return lines.join('\n');
}

export function buildPaymentWhatsAppText({ account, amount, method, payment_date, newBalance }) {
  return [
    `*BISMILLAH CHICKEN — WASOOLI RECEIPT*`,
    `Fresh Broiler & Wholesale Gosht Center`,
    `--------------------------------`,
    `Khata Party: *${account.name}*`,
    `Tareekh: ${payment_date}`,
    `Wasool Raqam: *Rs. ${Math.round(amount).toLocaleString('en-PK')}* (${method})`,
    `Baki Khata Balance: *Rs. ${Math.round(newBalance).toLocaleString('en-PK')}*`,
    `--------------------------------`,
    `Shukriya!`,
  ].join('\n');
}

export function buildRatesWhatsAppText(cuts, dateStr) {
  const lines = [
    `*BISMILLAH CHICKEN — AAJ KA RATE*`,
    `Fresh Broiler & Wholesale Gosht Center`,
    `Tareekh: ${formatDisplayDate(dateStr)}`,
    `--------------------------------`,
    ...cuts.map(
      (c) =>
        `• *${c.name}* (${c.urdu_sub}): Parchoon Rs.${c.retail_rate}/kg | Thok Rs.${c.wholesale_rate}/kg`
    ),
    `--------------------------------`,
    `Ghar, Hotel aur Pakwan Delivery ke liye rabta karein!`,
  ];
  return lines.join('\n');
}
