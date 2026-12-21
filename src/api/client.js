const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  getServerTime: () => request('/server-time'),
  getDashboard: (from, to) => {
    const qs = from && to ? `?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}` : '';
    return request(`/dashboard${qs}`);
  },
  getCuts: () => request('/cuts'),
  createCut: (body) => request('/cuts', { method: 'POST', body: JSON.stringify(body) }),
  updateCutsBulk: (updates) => request('/cuts/bulk', { method: 'PUT', body: JSON.stringify({ updates }) }),

  getMandiHistory: () => request('/mandi-history'),
  getCrates: (date) => request(`/crates${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  createCrate: (body) => request('/crates', { method: 'POST', body: JSON.stringify(body) }),
  deleteCrate: (id) => request(`/crates/${id}`, { method: 'DELETE' }),

  getWastage: (date) => request(`/wastage${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  createWastage: (body) => request('/wastage', { method: 'POST', body: JSON.stringify(body) }),
  deleteWastage: (id) => request(`/wastage/${id}`, { method: 'DELETE' }),

  getExpenses: (date) => request(`/expenses${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  createExpense: (body) => request('/expenses', { method: 'POST', body: JSON.stringify(body) }),
  deleteExpense: (id) => request(`/expenses/${id}`, { method: 'DELETE' }),

  getBills: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set('search', params.search);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.from) qs.set('from', params.from);
    if (params.to) qs.set('to', params.to);
    return request(`/bills?${qs.toString()}`);
  },
  getBill: (id) => request(`/bills/${id}`),
  createBill: (body) => request('/bills', { method: 'POST', body: JSON.stringify(body) }),

  getKhataAccounts: (category = 'All') =>
    request(`/khata${category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : ''}`),
  createKhataAccount: (body) => request('/khata', { method: 'POST', body: JSON.stringify(body) }),
  getKhataLedger: (id) => request(`/khata/${id}`),
  receiveKhataPayment: (id, body) =>
    request(`/khata/${id}/payments`, { method: 'POST', body: JSON.stringify(body) }),
  importBillsCsv: (csvText) =>
    request('/import/bills-csv', { method: 'POST', body: JSON.stringify({ csvText }) }),
};
