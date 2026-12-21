import { localStore } from './localStore';

const BASE = '/api';

async function request(path, options = {}, fallbackFn) {
  try {
    const res = await fetch(`${BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // Static host (e.g., Netlify) returned HTML/404 instead of API JSON
      if (fallbackFn) return fallbackFn();
      throw new Error(`Unexpected response (${res.status})`);
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  } catch (err) {
    if (fallbackFn && (err.name === 'TypeError' || err.message.includes('Unexpected response') || err.message.includes('Failed to fetch'))) {
      return fallbackFn();
    }
    throw err;
  }
}

export const api = {
  getServerTime: () => request('/server-time', {}, () => localStore.getServerTime()),
  getDashboard: (from, to) => {
    const qs = from && to ? `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : '';
    return request(`/dashboard${qs}`, {}, () => localStore.getDashboard(from, to));
  },
  getCuts: () => request('/cuts', {}, () => localStore.getCuts()),
  createCut: (body) => request('/cuts', { method: 'POST', body: JSON.stringify(body) }, () => localStore.createCut(body)),
  updateCutsBulk: (updates) =>
    request('/cuts/bulk', { method: 'PUT', body: JSON.stringify({ updates }) }, () => localStore.updateCutsBulk(updates)),

  getMandiHistory: () => request('/mandi-history', {}, () => localStore.getMandiHistory()),
  getCrates: (date) => request(`/crates${date ? `?date=${encodeURIComponent(date)}` : ''}`, {}, () => localStore.getCrates(date)),
  createCrate: (body) => request('/crates', { method: 'POST', body: JSON.stringify(body) }, () => localStore.createCrate(body)),
  deleteCrate: (id) => request(`/crates/${id}`, { method: 'DELETE' }, () => localStore.deleteCrate(id)),

  getWastage: (date) => request(`/wastage${date ? `?date=${encodeURIComponent(date)}` : ''}`, {}, () => localStore.getWastage(date)),
  createWastage: (body) => request('/wastage', { method: 'POST', body: JSON.stringify(body) }, () => localStore.createWastage(body)),
  deleteWastage: (id) => request(`/wastage/${id}`, { method: 'DELETE' }, () => localStore.deleteWastage(id)),

  getExpenses: (date) => request(`/expenses${date ? `?date=${encodeURIComponent(date)}` : ''}`, {}, () => localStore.getExpenses(date)),
  createExpense: (body) => request('/expenses', { method: 'POST', body: JSON.stringify(body) }, () => localStore.createExpense(body)),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }, () => localStore.deleteExpense(id)),

  getBills: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    return request(`/bills?${qs.toString()}`, {}, () => localStore.getBills(params));
  },
  getBill: (id) => request(`/bills/${id}`, {}, () => localStore.getBill(id)),
  createBill: (body) => request('/bills', { method: 'POST', body: JSON.stringify(body) }, () => localStore.createBill(body)),

  getKhataAccounts: (category = 'All') =>
    request(`/khata${category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : ''}`, {}, () =>
      localStore.getKhataAccounts(category)
    ),
  createKhataAccount: (body) =>
    request('/khata', { method: 'POST', body: JSON.stringify(body) }, () => localStore.createKhataAccount(body)),
  getKhataLedger: (id) => request(`/khata/${id}`, {}, () => localStore.getKhataLedger(id)),
  receiveKhataPayment: (id, body) =>
    request(`/khata/${id}/payments`, { method: 'POST', body: JSON.stringify(body) }, () =>
      localStore.receiveKhataPayment(id, body)
    ),

  importBillsCsv: (csvText) =>
    request('/import/bills-csv', { method: 'POST', body: JSON.stringify({ csvText }) }, () =>
      localStore.importBillsCsv(csvText)
    ),

  async downloadBillsCsv(filenameDate) {
    try {
      const res = await fetch(`${BASE}/export/bills-csv`);
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('text/csv')) {
        const blob = await res.blob();
        triggerCsvDownload(blob, `bismillah-chicken-bills-${filenameDate}.csv`);
        return;
      }
    } catch {
      // fall back to localStore
    }
    const csv = localStore.exportBillsCsv();
    triggerCsvDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `bismillah-chicken-bills-${filenameDate}.csv`);
  },
};

function triggerCsvDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
