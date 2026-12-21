const STORAGE_KEY = 'bismillah_chicken_pos_v1';

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayOffsetStr(offset) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createInitialStore() {
  const d0 = dayOffsetStr(0);
  const d1 = dayOffsetStr(-1);
  const d2 = dayOffsetStr(-2);

  const cuts = [
    { id: 1, name: 'Boneless', urdu_sub: 'Chest / Fillet', category: 'Primary', retail_rate: 950, wholesale_rate: 890, sort_order: 1, active: 1 },
    { id: 2, name: 'Mix Gosht', urdu_sub: 'Curry Cut', category: 'Primary', retail_rate: 620, wholesale_rate: 580, sort_order: 2, active: 1 },
    { id: 3, name: 'Wings', urdu_sub: 'Winglets', category: 'Primary', retail_rate: 520, wholesale_rate: 480, sort_order: 3, active: 1 },
    { id: 4, name: 'Drumsticks', urdu_sub: 'Leg Piece', category: 'Primary', retail_rate: 680, wholesale_rate: 640, sort_order: 4, active: 1 },
    { id: 5, name: 'Chicken Tikka Pieces', urdu_sub: 'Chest / Leg Cut', category: 'Primary', retail_rate: 660, wholesale_rate: 620, sort_order: 5, active: 1 },
    { id: 6, name: 'Whole Dressed Chicken', urdu_sub: 'Safai Wala', category: 'Whole/Live', retail_rate: 590, wholesale_rate: 555, sort_order: 6, active: 1 },
    { id: 7, name: 'Keema', urdu_sub: 'Chicken Mince', category: 'Special', retail_rate: 980, wholesale_rate: 920, sort_order: 7, active: 1 },
    { id: 8, name: 'Kaleji', urdu_sub: 'Liver', category: 'Offal', retail_rate: 480, wholesale_rate: 440, sort_order: 8, active: 1 },
    { id: 9, name: 'Pota', urdu_sub: 'Gizzard', category: 'Offal', retail_rate: 420, wholesale_rate: 390, sort_order: 9, active: 1 },
    { id: 10, name: 'Gardan', urdu_sub: 'Neck', category: 'Offal', retail_rate: 360, wholesale_rate: 330, sort_order: 10, active: 1 },
    { id: 11, name: 'Panjay', urdu_sub: 'Feet', category: 'Offal', retail_rate: 240, wholesale_rate: 210, sort_order: 11, active: 1 },
    { id: 12, name: 'Live Chicken', urdu_sub: 'Zinda Murgi', category: 'Whole/Live', retail_rate: 440, wholesale_rate: 425, sort_order: 12, active: 1 },
  ];

  const khata_accounts = [
    { id: 1, name: 'Al-Madina Pakwan Center', category: 'Pakwan Centers', phone: '0300-4128891', address: 'Gulshan Karachi', opening_balance: 0, created_at: `${d2} 08:00:00` },
    { id: 2, name: 'Karachi Darbar Hotel', category: 'Hotels & Restaurants', phone: '0321-8451209', address: 'Tariq Road', opening_balance: 2000, created_at: `${d2} 08:00:00` },
  ];

  const crate_intakes = [
    { id: 1, intake_date: d0, supplier: 'Haji Mandi Trader', crates_count: 6, birds_count: 90, live_weight_kg: 165.0, rate_per_kg: 404, total_cost: 66660, notes: 'Morning load' },
    { id: 2, intake_date: d0, supplier: 'Sadiq Poultry', crates_count: 2, birds_count: 30, live_weight_kg: 55.0, rate_per_kg: 406, total_cost: 22330, notes: 'Afternoon load' },
    { id: 3, intake_date: d1, supplier: 'Haji Mandi Trader', crates_count: 7, birds_count: 105, live_weight_kg: 195.0, rate_per_kg: 400, total_cost: 78000, notes: 'Morning load' },
    { id: 4, intake_date: d2, supplier: 'Al-Noor Poultry', crates_count: 5, birds_count: 75, live_weight_kg: 140.0, rate_per_kg: 398, total_cost: 55720, notes: 'Morning load' },
  ];

  const daily_wastage = [
    { id: 1, entry_date: d0, wastage_kg: 2.5, closing_stock_value: 3500, notes: 'Trimmings + closing fridge stock' },
    { id: 2, entry_date: d1, wastage_kg: 3.0, closing_stock_value: 0, notes: 'Normal trimmings' },
    { id: 3, entry_date: d2, wastage_kg: 1.8, closing_stock_value: 0, notes: 'Trimmings' },
  ];

  const daily_expenses = [
    { id: 1, expense_date: d0, category: 'Ice (Baraf)', amount: 800, notes: '2 blocks' },
    { id: 2, expense_date: d0, category: 'Butcher Labor / Helper', amount: 2500, notes: 'Daily wage' },
    { id: 3, expense_date: d1, category: 'Butcher Labor / Helper', amount: 2500, notes: 'Daily wage' },
    { id: 4, expense_date: d2, category: 'Shopper Bags', amount: 600, notes: 'Bags' },
  ];

  const bills = [
    {
      id: 1, bill_number: 'BC-1001', bill_date: d0, bill_time: '09:15', sale_type: 'Khata',
      khata_account_id: 1, party_name: 'Al-Madina Pakwan Center', total_weight_kg: 60,
      total_amount: 41000, paid_amount: 15000, balance_due: 26000, status: 'Partial', notes: '',
      items: [
        { id: 1, bill_id: 1, cut_id: 2, cut_name: 'Mix Gosht', weight_kg: 40, rate_per_kg: 580, is_wholesale: 1, line_total: 23200 },
        { id: 2, bill_id: 1, cut_id: 1, cut_name: 'Boneless', weight_kg: 20, rate_per_kg: 890, is_wholesale: 1, line_total: 17800 },
      ],
    },
    {
      id: 2, bill_number: 'BC-1002', bill_date: d0, bill_time: '12:30', sale_type: 'Khata',
      khata_account_id: 2, party_name: 'Karachi Darbar Hotel', total_weight_kg: 45,
      total_amount: 26400, paid_amount: 0, balance_due: 26400, status: 'Unpaid', notes: '',
      items: [
        { id: 3, bill_id: 2, cut_id: 4, cut_name: 'Drumsticks', weight_kg: 30, rate_per_kg: 640, is_wholesale: 1, line_total: 19200 },
        { id: 4, bill_id: 2, cut_id: 3, cut_name: 'Wings', weight_kg: 15, rate_per_kg: 480, is_wholesale: 1, line_total: 7200 },
      ],
    },
    {
      id: 3, bill_number: 'BC-1003', bill_date: d0, bill_time: '17:45', sale_type: 'Walk-In',
      khata_account_id: null, party_name: 'Walk-In Customer', total_weight_kg: 43,
      total_amount: 32600, paid_amount: 32600, balance_due: 0, status: 'Paid', notes: '',
      items: [
        { id: 5, bill_id: 3, cut_id: 2, cut_name: 'Mix Gosht', weight_kg: 25, rate_per_kg: 620, is_wholesale: 0, line_total: 15500 },
        { id: 6, bill_id: 3, cut_id: 1, cut_name: 'Boneless', weight_kg: 18, rate_per_kg: 950, is_wholesale: 0, line_total: 17100 },
      ],
    },
    {
      id: 4, bill_number: 'BC-1004', bill_date: d1, bill_time: '14:20', sale_type: 'Walk-In',
      khata_account_id: null, party_name: 'Walk-In Customer', total_weight_kg: 130,
      total_amount: 82400, paid_amount: 82400, balance_due: 0, status: 'Paid', notes: '',
      items: [
        { id: 7, bill_id: 4, cut_id: 2, cut_name: 'Mix Gosht', weight_kg: 85, rate_per_kg: 620, is_wholesale: 0, line_total: 52700 },
        { id: 8, bill_id: 4, cut_id: 5, cut_name: 'Chicken Tikka Pieces', weight_kg: 45, rate_per_kg: 660, is_wholesale: 0, line_total: 29700 },
      ],
    },
    {
      id: 5, bill_number: 'BC-1005', bill_date: d2, bill_time: '16:10', sale_type: 'Walk-In',
      khata_account_id: null, party_name: 'Walk-In Customer', total_weight_kg: 95,
      total_amount: 56050, paid_amount: 56050, balance_due: 0, status: 'Paid', notes: '',
      items: [
        { id: 9, bill_id: 5, cut_id: 6, cut_name: 'Whole Dressed Chicken', weight_kg: 95, rate_per_kg: 590, is_wholesale: 0, line_total: 56050 },
      ],
    },
  ];

  const khata_payments = [
    { id: 1, khata_account_id: 1, bill_id: 1, payment_date: d0, amount: 10000, method: 'Cash', notes: 'Paid with Bill BC-1001' },
    { id: 2, khata_account_id: 1, bill_id: null, payment_date: d0, amount: 5000, method: 'JazzCash', notes: 'Evening recovery' },
  ];

  return {
    cuts,
    crate_intakes,
    daily_wastage,
    daily_expenses,
    khata_accounts,
    bills,
    khata_payments,
    nextIds: { cut: 13, crate: 5, wastage: 4, expense: 5, khata: 3, bill: 6, payment: 3 },
  };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const init = createInitialStore();
  saveStore(init);
  return init;
}

function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function getAccountBalance(store, accountId) {
  const acc = store.khata_accounts.find((a) => a.id === accountId);
  if (!acc) return 0;
  const billed = store.bills
    .filter((b) => b.khata_account_id === accountId)
    .reduce((s, b) => s + b.total_amount, 0);
  const paid = store.khata_payments
    .filter((p) => p.khata_account_id === accountId)
    .reduce((s, p) => s + p.amount, 0);
  return Math.round((acc.opening_balance || 0) + billed - paid);
}

export const localStore = {
  getServerTime() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return {
      date: todayStr(),
      time: `${hh}:${mm}:${ss}`,
      time12h: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
      hour: now.getHours(),
      iso: now.toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local',
    };
  },

  getDashboard(fromArg, toArg) {
    const store = loadStore();
    const today = todayStr();
    const from = fromArg || today;
    const to = toArg || today;

    const bills = store.bills.filter((b) => b.bill_date >= from && b.bill_date <= to);
    const crates = store.crate_intakes.filter((c) => c.intake_date >= from && c.intake_date <= to);
    const wastage = store.daily_wastage.filter((w) => w.entry_date >= from && w.entry_date <= to);
    const expenses = store.daily_expenses.filter((e) => e.expense_date >= from && e.expense_date <= to);

    const totalSales = Math.round(bills.reduce((s, b) => s + b.total_amount, 0));
    const totalMeatSoldKg = Number(bills.reduce((s, b) => s + b.total_weight_kg, 0).toFixed(2));
    const walkInSales = Math.round(bills.filter((b) => b.sale_type === 'Walk-In').reduce((s, b) => s + b.total_amount, 0));
    const khataSales = Math.round(bills.filter((b) => b.sale_type === 'Khata').reduce((s, b) => s + b.total_amount, 0));

    const livePurchaseCost = Math.round(crates.reduce((s, c) => s + c.total_cost, 0));
    const liveWeightBoughtKg = Number(crates.reduce((s, c) => s + c.live_weight_kg, 0).toFixed(2));
    const totalCrates = crates.reduce((s, c) => s + c.crates_count, 0);
    const totalBirds = crates.reduce((s, c) => s + c.birds_count, 0);

    const manualWastageKg = Number(wastage.reduce((s, w) => s + w.wastage_kg, 0).toFixed(2));
    const closingStockValue = Math.round(wastage.reduce((s, w) => s + (w.closing_stock_value || 0), 0));
    const dailyExpenses = Math.round(expenses.reduce((s, e) => s + e.amount, 0));

    const netProfit = totalSales + closingStockValue - (livePurchaseCost + dailyExpenses);
    const dressOutYieldPct = liveWeightBoughtKg > 0 ? Number(((totalMeatSoldKg / liveWeightBoughtKg) * 100).toFixed(1)) : 0;
    const shrinkageKg = Number(Math.max(0, liveWeightBoughtKg - totalMeatSoldKg - manualWastageKg).toFixed(2));

    let totalMarketRecoveryDue = 0;
    for (const a of store.khata_accounts) {
      const bal = getAccountBalance(store, a.id);
      if (bal > 0) totalMarketRecoveryDue += bal;
    }

    const cutMap = {};
    for (const b of bills) {
      for (const it of b.items || []) {
        if (!cutMap[it.cut_name]) {
          cutMap[it.cut_name] = { cutName: it.cut_name, totalKg: 0, totalRevenue: 0, billIds: new Set() };
        }
        cutMap[it.cut_name].totalKg += it.weight_kg;
        cutMap[it.cut_name].totalRevenue += it.line_total;
        cutMap[it.cut_name].billIds.add(b.id);
      }
    }
    const topCuts = Object.values(cutMap)
      .map((c) => ({
        cutName: c.cutName,
        totalKg: Number(c.totalKg.toFixed(2)),
        totalRevenue: Math.round(c.totalRevenue),
        billCount: c.billIds.size,
      }))
      .sort((a, b) => b.totalKg - a.totalKg || b.totalRevenue - a.totalRevenue);

    const dateSet = new Set([
      ...bills.map((b) => b.bill_date),
      ...crates.map((c) => c.intake_date),
      ...expenses.map((e) => e.expense_date),
      ...wastage.map((w) => w.entry_date),
    ]);
    const dailyBreakdown = Array.from(dateSet)
      .sort((a, b) => b.localeCompare(a))
      .map((d) => {
        const dbills = bills.filter((b) => b.bill_date === d);
        const dcrates = crates.filter((c) => c.intake_date === d);
        const dexp = expenses.filter((e) => e.expense_date === d);
        const dwast = wastage.filter((w) => w.entry_date === d);
        const sales = Math.round(dbills.reduce((s, b) => s + b.total_amount, 0));
        const meatKg = Number(dbills.reduce((s, b) => s + b.total_weight_kg, 0).toFixed(2));
        const liveCost = Math.round(dcrates.reduce((s, c) => s + c.total_cost, 0));
        const liveKg = Number(dcrates.reduce((s, c) => s + c.live_weight_kg, 0).toFixed(2));
        const exp = Math.round(dexp.reduce((s, e) => s + e.amount, 0));
        const wKg = Number(dwast.reduce((s, w) => s + w.wastage_kg, 0).toFixed(2));
        const cVal = Math.round(dwast.reduce((s, w) => s + (w.closing_stock_value || 0), 0));
        return { date: d, sales, meatKg, liveCost, liveKg, expenses: exp, wastageKg: wKg, profit: sales + cVal - (liveCost + exp) };
      });

    const collectedOnBills = Math.round(bills.reduce((s, b) => s + b.paid_amount, 0));
    const pendingOnBills = Math.round(bills.reduce((s, b) => s + b.balance_due, 0));
    const payments = store.khata_payments.filter((p) => p.payment_date >= from && p.payment_date <= to);
    const paymentsByMethod = { Cash: 0, JazzCash: 0, EasyPaisa: 0, Bank: 0 };
    let recoveryPaymentsReceived = 0;
    for (const p of payments) {
      paymentsByMethod[p.method] = (paymentsByMethod[p.method] || 0) + Math.round(p.amount);
      recoveryPaymentsReceived += Math.round(p.amount);
    }

    const salesReport = {
      avgBillValue: bills.length > 0 ? Math.round(totalSales / bills.length) : 0,
      avgRatePerKg: totalMeatSoldKg > 0 ? Math.round(totalSales / totalMeatSoldKg) : 0,
      collectedOnBills,
      pendingOnBills,
      recoveryPaymentsReceived,
      paymentsByMethod,
      cutSalesReport: topCuts.map((c) => ({
        ...c,
        avgRatePerKg: c.totalKg > 0 ? Math.round(c.totalRevenue / c.totalKg) : 0,
        sharePct: totalSales > 0 ? Number(((c.totalRevenue / totalSales) * 100).toFixed(1)) : 0,
      })),
    };

    return {
      serverTime: this.getServerTime(),
      from,
      to,
      totalSales,
      totalMeatSoldKg,
      totalBillsCount: bills.length,
      walkInSales,
      khataSales,
      livePurchaseCost,
      liveWeightBoughtKg,
      totalCrates,
      totalBirds,
      manualWastageKg,
      closingStockValue,
      dailyExpenses,
      netProfit,
      dressOutYieldPct,
      shrinkageKg,
      totalMarketRecoveryDue,
      topCuts,
      dailyBreakdown,
      salesReport,
    };
  },

  getCuts() {
    return loadStore().cuts.filter((c) => c.active === 1).sort((a, b) => a.sort_order - b.sort_order);
  },

  createCut(body) {
    const store = loadStore();
    const id = store.nextIds.cut++;
    const cut = {
      id,
      name: body.name.trim(),
      urdu_sub: (body.urdu_sub || '').trim(),
      category: body.category || 'Primary',
      retail_rate: Number(body.retail_rate),
      wholesale_rate: Number(body.wholesale_rate || body.retail_rate),
      sort_order: store.cuts.length + 1,
      active: 1,
    };
    store.cuts.push(cut);
    saveStore(store);
    return cut;
  },

  updateCutsBulk(updates) {
    const store = loadStore();
    for (const u of updates) {
      const c = store.cuts.find((x) => x.id === Number(u.id));
      if (c) {
        c.retail_rate = Number(u.retail_rate);
        c.wholesale_rate = Number(u.wholesale_rate);
      }
    }
    saveStore(store);
    return this.getCuts();
  },

  getMandiHistory() {
    const store = loadStore();
    const dates = Array.from(
      new Set([
        ...store.crate_intakes.map((c) => c.intake_date),
        ...store.daily_wastage.map((w) => w.entry_date),
        ...store.daily_expenses.map((e) => e.expense_date),
      ])
    ).sort((a, b) => b.localeCompare(a));

    return dates.map((d) => {
      const crates = store.crate_intakes.filter((c) => c.intake_date === d).sort((a, b) => b.id - a.id);
      const wastage = store.daily_wastage.filter((w) => w.entry_date === d).sort((a, b) => b.id - a.id);
      const expenses = store.daily_expenses.filter((e) => e.expense_date === d).sort((a, b) => b.id - a.id);
      return {
        date: d,
        totalCrates: crates.reduce((s, c) => s + Number(c.crates_count || 0), 0),
        totalBirds: crates.reduce((s, c) => s + Number(c.birds_count || 0), 0),
        totalLiveKg: Number(crates.reduce((s, c) => s + Number(c.live_weight_kg || 0), 0).toFixed(2)),
        totalLiveCost: Math.round(crates.reduce((s, c) => s + Number(c.total_cost || 0), 0)),
        totalWastageKg: Number(wastage.reduce((s, w) => s + Number(w.wastage_kg || 0), 0).toFixed(2)),
        totalClosingStock: Math.round(wastage.reduce((s, w) => s + Number(w.closing_stock_value || 0), 0)),
        totalExpenses: Math.round(expenses.reduce((s, e) => s + Number(e.amount || 0), 0)),
        crates,
        wastage,
        expenses,
      };
    });
  },

  getCrates(date) {
    const rows = loadStore().crate_intakes;
    return (date ? rows.filter((c) => c.intake_date === date) : rows).sort((a, b) => b.intake_date.localeCompare(a.intake_date) || b.id - a.id);
  },

  createCrate(body) {
    const store = loadStore();
    const row = {
      id: store.nextIds.crate++,
      intake_date: body.intake_date || todayStr(),
      supplier: body.supplier || 'Mandi Trader',
      crates_count: Number(body.crates_count),
      birds_count: Number(body.birds_count),
      live_weight_kg: Number(body.live_weight_kg),
      rate_per_kg: Number(body.rate_per_kg),
      total_cost: Math.round(Number(body.live_weight_kg) * Number(body.rate_per_kg)),
      notes: body.notes || '',
    };
    store.crate_intakes.push(row);
    saveStore(store);
    return row;
  },

  deleteCrate(id) {
    const store = loadStore();
    store.crate_intakes = store.crate_intakes.filter((c) => c.id !== Number(id));
    saveStore(store);
    return { ok: true };
  },

  getWastage(date) {
    const rows = loadStore().daily_wastage;
    return (date ? rows.filter((w) => w.entry_date === date) : rows).sort((a, b) => b.entry_date.localeCompare(a.entry_date) || b.id - a.id);
  },

  createWastage(body) {
    const store = loadStore();
    const row = {
      id: store.nextIds.wastage++,
      entry_date: body.entry_date || todayStr(),
      wastage_kg: Number(body.wastage_kg || 0),
      closing_stock_value: Number(body.closing_stock_value || 0),
      notes: body.notes || '',
    };
    store.daily_wastage.push(row);
    saveStore(store);
    return row;
  },

  deleteWastage(id) {
    const store = loadStore();
    store.daily_wastage = store.daily_wastage.filter((w) => w.id !== Number(id));
    saveStore(store);
    return { ok: true };
  },

  getExpenses(date) {
    const rows = loadStore().daily_expenses;
    return (date ? rows.filter((e) => e.expense_date === date) : rows).sort((a, b) => b.expense_date.localeCompare(a.expense_date) || b.id - a.id);
  },

  createExpense(body) {
    const store = loadStore();
    const row = {
      id: store.nextIds.expense++,
      expense_date: body.expense_date || todayStr(),
      category: body.category,
      amount: Number(body.amount),
      notes: body.notes || '',
    };
    store.daily_expenses.push(row);
    saveStore(store);
    return row;
  },

  deleteExpense(id) {
    const store = loadStore();
    store.daily_expenses = store.daily_expenses.filter((e) => e.id !== Number(id));
    saveStore(store);
    return { ok: true };
  },

  getBills(params = {}) {
    let bills = [...loadStore().bills];
    if (params.status && params.status !== 'All') bills = bills.filter((b) => b.status === params.status);
    if (params.from) bills = bills.filter((b) => b.bill_date >= params.from);
    if (params.to) bills = bills.filter((b) => b.bill_date <= params.to);
    if (params.search && params.search.trim()) {
      const q = params.search.trim().toLowerCase();
      bills = bills.filter((b) => b.bill_number.toLowerCase().includes(q) || b.party_name.toLowerCase().includes(q));
    }
    return bills.sort((a, b) => b.bill_date.localeCompare(a.bill_date) || b.id - a.id);
  },

  getBill(id) {
    const store = loadStore();
    const bill = store.bills.find((b) => b.id === Number(id));
    if (!bill) throw new Error('Bill not found');
    const payments = store.khata_payments.filter((p) => p.bill_id === bill.id);
    return { ...bill, payments };
  },

  createBill(body) {
    const store = loadStore();
    const id = store.nextIds.bill++;
    const billNumber = `BC-${1000 + id}`;
    const now = new Date();
    const billTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const billDate = body.bill_date || todayStr();

    let totalKg = 0;
    let totalAmount = 0;
    const items = (body.items || []).map((it, idx) => {
      const kg = Number(Number(it.weight_kg).toFixed(3));
      const rate = Number(it.rate_per_kg);
      const lineTotal = Math.round(kg * rate);
      totalKg += kg;
      totalAmount += lineTotal;
      return {
        id: idx + 1,
        bill_id: id,
        cut_id: it.cut_id || null,
        cut_name: it.cut_name,
        weight_kg: kg,
        rate_per_kg: rate,
        is_wholesale: it.is_wholesale ? 1 : 0,
        line_total: lineTotal,
      };
    });

    totalKg = Number(totalKg.toFixed(3));
    const saleType = body.sale_type || 'Walk-In';
    const paid = saleType === 'Walk-In' ? totalAmount : Math.min(Math.max(0, Math.round(Number(body.paid_amount || 0))), totalAmount);
    const balanceDue = Math.max(0, totalAmount - paid);
    const status = balanceDue === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';

    let partyName = body.party_name || 'Walk-In Customer';
    const accId = body.khata_account_id ? Number(body.khata_account_id) : null;
    if (accId) {
      const acc = store.khata_accounts.find((a) => a.id === accId);
      if (acc) partyName = acc.name;
    }

    const bill = {
      id,
      bill_number: billNumber,
      bill_date: billDate,
      bill_time: billTime,
      sale_type: saleType,
      khata_account_id: accId,
      party_name: partyName,
      total_weight_kg: totalKg,
      total_amount: totalAmount,
      paid_amount: paid,
      balance_due: balanceDue,
      status,
      notes: body.notes || '',
      items,
    };
    store.bills.push(bill);

    if (accId && paid > 0) {
      store.khata_payments.push({
        id: store.nextIds.payment++,
        khata_account_id: accId,
        bill_id: id,
        payment_date: billDate,
        amount: paid,
        method: body.payment_method || 'Cash',
        notes: `Paid with Bill ${billNumber}`,
      });
    }

    saveStore(store);
    return bill;
  },

  getKhataAccounts(category = 'All') {
    const store = loadStore();
    const accounts = category && category !== 'All'
      ? store.khata_accounts.filter((a) => a.category === category)
      : store.khata_accounts;

    return accounts
      .map((acc) => {
        const billed = store.bills.filter((b) => b.khata_account_id === acc.id).reduce((s, b) => s + b.total_amount, 0);
        const paid = store.khata_payments.filter((p) => p.khata_account_id === acc.id).reduce((s, p) => s + p.amount, 0);
        const totalDebit = Math.round((acc.opening_balance || 0) + billed);
        const totalCredit = Math.round(paid);
        return {
          ...acc,
          totalDebit,
          totalCredit,
          balance: totalDebit - totalCredit,
          billCount: store.bills.filter((b) => b.khata_account_id === acc.id).length,
        };
      })
      .sort((a, b) => b.balance - a.balance);
  },

  createKhataAccount(body) {
    const store = loadStore();
    const acc = {
      id: store.nextIds.khata++,
      name: body.name.trim(),
      category: body.category || 'Regular Customers',
      phone: (body.phone || '').trim(),
      address: (body.address || '').trim(),
      opening_balance: Number(body.opening_balance || 0),
      created_at: `${todayStr()} 08:00:00`,
    };
    store.khata_accounts.push(acc);
    saveStore(store);
    return { ...acc, totalDebit: acc.opening_balance, totalCredit: 0, balance: acc.opening_balance, billCount: 0 };
  },

  getKhataLedger(id) {
    const store = loadStore();
    const acc = store.khata_accounts.find((a) => a.id === Number(id));
    if (!acc) throw new Error('Khata account not found');

    const bills = store.bills.filter((b) => b.khata_account_id === acc.id);
    const payments = store.khata_payments.filter((p) => p.khata_account_id === acc.id);
    const entries = [];

    if (acc.opening_balance > 0) {
      entries.push({
        id: 'opening',
        date: acc.created_at ? acc.created_at.slice(0, 10) : todayStr(),
        sortKey: '0000-00-00-0',
        type: 'Opening',
        particulars: 'Opening Balance Brought Forward',
        debit: Math.round(acc.opening_balance),
        credit: 0,
        billId: null,
      });
    }
    for (const b of bills) {
      entries.push({
        id: `bill-${b.id}`,
        date: b.bill_date,
        sortKey: `${b.bill_date}-1-${String(b.id).padStart(6, '0')}`,
        type: 'Bill',
        particulars: `Bill ${b.bill_number} (${b.total_weight_kg} kg)`,
        debit: Math.round(b.total_amount),
        credit: 0,
        billId: b.id,
        billNumber: b.bill_number,
      });
    }
    for (const p of payments) {
      entries.push({
        id: `pay-${p.id}`,
        date: p.payment_date,
        sortKey: `${p.payment_date}-2-${String(p.id).padStart(6, '0')}`,
        type: 'Payment',
        particulars: `${p.method} Received${p.notes ? ` — ${p.notes}` : ''}`,
        debit: 0,
        credit: Math.round(p.amount),
        method: p.method,
      });
    }

    entries.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    let running = 0;
    const ledger = entries.map((e) => {
      running += e.debit - e.credit;
      return { ...e, balance: running };
    });

    return {
      account: acc,
      totalDebit: entries.reduce((s, e) => s + e.debit, 0),
      totalCredit: entries.reduce((s, e) => s + e.credit, 0),
      balance: running,
      ledger: ledger.reverse(),
    };
  },

  receiveKhataPayment(id, body) {
    const store = loadStore();
    const accountId = Number(id);
    const amt = Math.round(Number(body.amount));
    const acc = store.khata_accounts.find((a) => a.id === accountId);
    if (!acc) throw new Error('Account not found');

    store.khata_payments.push({
      id: store.nextIds.payment++,
      khata_account_id: accountId,
      bill_id: null,
      payment_date: body.payment_date || todayStr(),
      amount: amt,
      method: body.method || 'Cash',
      notes: body.notes || '',
    });

    let remaining = amt;
    const openBills = store.bills
      .filter((b) => b.khata_account_id === accountId && b.balance_due > 0)
      .sort((a, b) => a.bill_date.localeCompare(b.bill_date) || a.id - b.id);
    for (const ob of openBills) {
      if (remaining <= 0) break;
      const apply = Math.min(remaining, ob.balance_due);
      ob.paid_amount += apply;
      ob.balance_due -= apply;
      ob.status = ob.balance_due <= 0 ? 'Paid' : 'Partial';
      remaining -= apply;
    }

    saveStore(store);
    return {
      ok: true,
      account: acc,
      amount: amt,
      method: body.method || 'Cash',
      payment_date: body.payment_date || todayStr(),
      newBalance: getAccountBalance(store, accountId),
    };
  },

  exportBillsCsv() {
    const store = loadStore();
    const accMap = Object.fromEntries(store.khata_accounts.map((a) => [a.id, a.category]));
    const headers = [
      'bill_number', 'bill_date', 'bill_time', 'sale_type', 'party_name', 'khata_category',
      'cut_name', 'weight_kg', 'rate_per_kg', 'is_wholesale', 'line_total', 'paid_amount', 'status', 'notes',
    ];
    const esc = (v) => {
      const s = String(v ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [headers.join(',')];
    for (const b of store.bills) {
      for (const it of b.items || []) {
        lines.push([
          b.bill_number, b.bill_date, b.bill_time, b.sale_type, b.party_name,
          b.khata_account_id ? accMap[b.khata_account_id] || '' : '',
          it.cut_name, it.weight_kg, it.rate_per_kg, it.is_wholesale, it.line_total,
          b.paid_amount, b.status, b.notes || '',
        ].map(esc).join(','));
      }
    }
    return '\uFEFF' + lines.join('\r\n');
  },

  importBillsCsv(csvText) {
    const store = loadStore();
    const rows = csvText.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim());
    if (rows.length < 2) throw new Error('CSV file has no data rows.');
    const headers = rows[0].split(',').map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
    const idx = (n) => headers.indexOf(n);
    if (idx('bill_date') === -1 || idx('cut_name') === -1 || idx('weight_kg') === -1 || idx('rate_per_kg') === -1) {
      throw new Error('Missing required CSV columns (bill_date, cut_name, weight_kg, rate_per_kg).');
    }

    const grouped = new Map();
    let seq = 1;
    for (let i = 1; i < rows.length; i++) {
      const cols = rows[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const g = (n, fb = '') => (idx(n) >= 0 && cols[idx(n)] ? cols[idx(n)] : fb);
      const cutName = g('cut_name');
      const wKg = Number(g('weight_kg', 0));
      const rKg = Number(g('rate_per_kg', 0));
      if (!cutName || wKg <= 0 || rKg <= 0) continue;
      const bNum = g('bill_number');
      const key = bNum || `AUTO-${seq++}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          bill_number: bNum || null,
          bill_date: g('bill_date', todayStr()),
          bill_time: g('bill_time', '12:00'),
          sale_type: g('sale_type', 'Walk-In') === 'Khata' ? 'Khata' : 'Walk-In',
          party_name: g('party_name', 'Walk-In Customer'),
          khata_category: g('khata_category', 'Regular Customers'),
          paid_amount: Number(g('paid_amount', -1)),
          notes: g('notes', ''),
          items: [],
        });
      }
      grouped.get(key).items.push({
        cut_name: cutName,
        weight_kg: Number(wKg.toFixed(3)),
        rate_per_kg: rKg,
        is_wholesale: Number(g('is_wholesale', 0)) ? 1 : 0,
        line_total: Number(g('line_total', 0)) || Math.round(wKg * rKg),
      });
    }

    let importedBills = 0;
    let importedItems = 0;
    let skippedBills = 0;
    let createdKhataAccounts = 0;
    let totalImportedSales = 0;
    let totalImportedKg = 0;

    for (const [, b] of grouped) {
      const billNum = b.bill_number || `BC-${1000 + store.nextIds.bill}`;
      if (store.bills.some((eb) => eb.bill_number === billNum)) {
        skippedBills++;
        continue;
      }
      const id = store.nextIds.bill++;
      const totalWeight = Number(b.items.reduce((s, it) => s + it.weight_kg, 0).toFixed(3));
      const totalAmount = Math.round(b.items.reduce((s, it) => s + it.line_total, 0));
      let accId = null;
      if (b.sale_type === 'Khata') {
        let acc = store.khata_accounts.find((a) => a.name.toLowerCase() === b.party_name.toLowerCase());
        if (!acc) {
          acc = {
            id: store.nextIds.khata++,
            name: b.party_name,
            category: b.khata_category,
            phone: '',
            address: '',
            opening_balance: 0,
            created_at: `${todayStr()} 08:00:00`,
          };
          store.khata_accounts.push(acc);
          createdKhataAccounts++;
        }
        accId = acc.id;
      }
      const paid = b.sale_type === 'Walk-In' ? totalAmount : b.paid_amount >= 0 ? Math.min(Math.round(b.paid_amount), totalAmount) : 0;
      const due = Math.max(0, totalAmount - paid);
      const status = due === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';

      store.bills.push({
        id,
        bill_number: billNum,
        bill_date: b.bill_date,
        bill_time: b.bill_time,
        sale_type: b.sale_type,
        khata_account_id: accId,
        party_name: b.party_name,
        total_weight_kg: totalWeight,
        total_amount: totalAmount,
        paid_amount: paid,
        balance_due: due,
        status,
        notes: b.notes || 'Imported via CSV',
        items: b.items.map((it, idx2) => ({ id: idx2 + 1, bill_id: id, cut_id: null, ...it })),
      });
      importedItems += b.items.length;
      if (accId && paid > 0) {
        store.khata_payments.push({
          id: store.nextIds.payment++,
          khata_account_id: accId,
          bill_id: id,
          payment_date: b.bill_date,
          amount: paid,
          method: 'Cash',
          notes: `Imported with ${billNum}`,
        });
      }
      importedBills++;
      totalImportedSales += totalAmount;
      totalImportedKg += totalWeight;
    }

    saveStore(store);
    return {
      ok: true,
      importedBills,
      importedItems,
      skippedBills,
      createdKhataAccounts,
      totalImportedSales: Math.round(totalImportedSales),
      totalImportedKg: Number(totalImportedKg.toFixed(2)),
    };
  },
};
