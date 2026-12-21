import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { db, initDatabase, formatLocalDate } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
initDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Helper: auto-detect current server date, time, and shop shift
function getServerDateTimeInfo() {
  const now = new Date();
  const date = formatLocalDate(now);
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const hour = now.getHours();
  const time = `${hh}:${mm}:${ss}`;
  const time12h = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  let shift = 'Night';
  if (hour >= 6 && hour < 12) shift = 'Morning';
  else if (hour >= 12 && hour < 17) shift = 'Afternoon';
  else if (hour >= 17 && hour < 21) shift = 'Evening';

  return {
    date,
    time,
    time12h,
    hour,
    shift,
    iso: now.toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local',
  };
}

// Helper: compute live Khata account balances
function getAccountBalance(accountId) {
  const acc = db.prepare('SELECT opening_balance FROM khata_accounts WHERE id = ?').get(accountId);
  if (!acc) return 0;
  const billed = db
    .prepare('SELECT COALESCE(SUM(total_amount), 0) AS total FROM bills WHERE khata_account_id = ?')
    .get(accountId).total;
  const paid = db
    .prepare('SELECT COALESCE(SUM(amount), 0) AS total FROM khata_payments WHERE khata_account_id = ?')
    .get(accountId).total;
  return Math.round((acc.opening_balance || 0) + billed - paid);
}

// 1. DASHBOARD SUMMARY
app.get('/api/dashboard', (req, res) => {
  try {
    const today = formatLocalDate();
    const from = req.query.from || today;
    const to = req.query.to || today;

    const billStats = db.prepare(`
      SELECT
        COALESCE(SUM(total_amount), 0) AS totalSales,
        COALESCE(SUM(total_weight_kg), 0) AS totalMeatSoldKg,
        COUNT(*) AS totalBillsCount,
        COALESCE(SUM(CASE WHEN sale_type = 'Walk-In' THEN total_amount ELSE 0 END), 0) AS walkInSales,
        COALESCE(SUM(CASE WHEN sale_type = 'Khata' THEN total_amount ELSE 0 END), 0) AS khataSales
      FROM bills
      WHERE bill_date >= ? AND bill_date <= ?
    `).get(from, to);

    const crateStats = db.prepare(`
      SELECT
        COALESCE(SUM(total_cost), 0) AS livePurchaseCost,
        COALESCE(SUM(live_weight_kg), 0) AS liveWeightBoughtKg,
        COALESCE(SUM(crates_count), 0) AS totalCrates,
        COALESCE(SUM(birds_count), 0) AS totalBirds
      FROM crate_intakes
      WHERE intake_date >= ? AND intake_date <= ?
    `).get(from, to);

    const wastageStats = db.prepare(`
      SELECT
        COALESCE(SUM(wastage_kg), 0) AS manualWastageKg,
        COALESCE(SUM(closing_stock_value), 0) AS closingStockValue
      FROM daily_wastage
      WHERE entry_date >= ? AND entry_date <= ?
    `).get(from, to);

    const expenseStats = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) AS dailyExpenses
      FROM daily_expenses
      WHERE expense_date >= ? AND expense_date <= ?
    `).get(from, to);

    const totalSales = Math.round(billStats.totalSales);
    const totalMeatSoldKg = Number(billStats.totalMeatSoldKg.toFixed(2));
    const livePurchaseCost = Math.round(crateStats.livePurchaseCost);
    const liveWeightBoughtKg = Number(crateStats.liveWeightBoughtKg.toFixed(2));
    const manualWastageKg = Number(wastageStats.manualWastageKg.toFixed(2));
    const closingStockValue = Math.round(wastageStats.closingStockValue);
    const dailyExpenses = Math.round(expenseStats.dailyExpenses);

    const netProfit = (totalSales + closingStockValue) - (livePurchaseCost + dailyExpenses);
    const dressOutYieldPct = liveWeightBoughtKg > 0
      ? Number(((totalMeatSoldKg / liveWeightBoughtKg) * 100).toFixed(1))
      : 0;
    const shrinkageKg = Number(Math.max(0, liveWeightBoughtKg - totalMeatSoldKg - manualWastageKg).toFixed(2));

    // Global Market Recovery / Udhaar Due across all Khata accounts
    const accounts = db.prepare('SELECT id FROM khata_accounts').all();
    let totalMarketRecoveryDue = 0;
    for (const a of accounts) {
      const bal = getAccountBalance(a.id);
      if (bal > 0) totalMarketRecoveryDue += bal;
    }

    // Most-Selling Items Leaderboard
    const topCuts = db.prepare(`
      SELECT
        bi.cut_name AS cutName,
        ROUND(SUM(bi.weight_kg), 2) AS totalKg,
        ROUND(SUM(bi.line_total), 0) AS totalRevenue,
        COUNT(DISTINCT bi.bill_id) AS billCount
      FROM bill_items bi
      JOIN bills b ON b.id = bi.bill_id
      WHERE b.bill_date >= ? AND b.bill_date <= ?
      GROUP BY bi.cut_name
      ORDER BY totalKg DESC, totalRevenue DESC
    `).all(from, to);

    // Day-by-day breakdown for multi-day views
    const datesRows = db.prepare(`
      SELECT DISTINCT d FROM (
        SELECT bill_date AS d FROM bills WHERE bill_date >= ? AND bill_date <= ?
        UNION
        SELECT intake_date AS d FROM crate_intakes WHERE intake_date >= ? AND intake_date <= ?
        UNION
        SELECT expense_date AS d FROM daily_expenses WHERE expense_date >= ? AND expense_date <= ?
        UNION
        SELECT entry_date AS d FROM daily_wastage WHERE entry_date >= ? AND entry_date <= ?
      )
      ORDER BY d DESC
    `).all(from, to, from, to, from, to, from, to);

    const dailyBreakdown = datesRows.map(({ d }) => {
      const b = db.prepare(`
        SELECT COALESCE(SUM(total_amount), 0) AS sales, COALESCE(SUM(total_weight_kg), 0) AS meatKg
        FROM bills WHERE bill_date = ?
      `).get(d);
      const c = db.prepare(`
        SELECT COALESCE(SUM(total_cost), 0) AS liveCost, COALESCE(SUM(live_weight_kg), 0) AS liveKg
        FROM crate_intakes WHERE intake_date = ?
      `).get(d);
      const e = db.prepare(`
        SELECT COALESCE(SUM(amount), 0) AS expenses FROM daily_expenses WHERE expense_date = ?
      `).get(d);
      const w = db.prepare(`
        SELECT COALESCE(SUM(wastage_kg), 0) AS wastageKg, COALESCE(SUM(closing_stock_value), 0) AS closingVal
        FROM daily_wastage WHERE entry_date = ?
      `).get(d);

      const dayProfit = (Math.round(b.sales) + Math.round(w.closingVal)) - (Math.round(c.liveCost) + Math.round(e.expenses));
      return {
        date: d,
        sales: Math.round(b.sales),
        meatKg: Number(b.meatKg.toFixed(2)),
        liveCost: Math.round(c.liveCost),
        liveKg: Number(c.liveKg.toFixed(2)),
        expenses: Math.round(e.expenses),
        wastageKg: Number(w.wastageKg.toFixed(2)),
        profit: dayProfit,
      };
    });

    const serverTime = getServerDateTimeInfo();

    // Sales Report Backend Calculations (averages, collections, shift breakdown, cut share)
    const billCollectionStats = db.prepare(`
      SELECT
        COALESCE(SUM(paid_amount), 0) AS collectedOnBills,
        COALESCE(SUM(balance_due), 0) AS pendingOnBills
      FROM bills
      WHERE bill_date >= ? AND bill_date <= ?
    `).get(from, to);

    const paymentMethodRows = db.prepare(`
      SELECT method, COALESCE(SUM(amount), 0) AS total
      FROM khata_payments
      WHERE payment_date >= ? AND payment_date <= ?
      GROUP BY method
    `).all(from, to);

    const paymentsByMethod = { Cash: 0, JazzCash: 0, EasyPaisa: 0, Bank: 0 };
    let recoveryPaymentsReceived = 0;
    for (const pm of paymentMethodRows) {
      const amt = Math.round(pm.total);
      paymentsByMethod[pm.method] = (paymentsByMethod[pm.method] || 0) + amt;
      recoveryPaymentsReceived += amt;
    }

    const billsForShift = db.prepare(`
      SELECT bill_time, total_amount, total_weight_kg
      FROM bills
      WHERE bill_date >= ? AND bill_date <= ?
    `).all(from, to);

    const shiftBuckets = {
      Morning: { shift: 'Morning', window: '06:00 – 12:00', billsCount: 0, meatKg: 0, sales: 0 },
      Afternoon: { shift: 'Afternoon', window: '12:00 – 17:00', billsCount: 0, meatKg: 0, sales: 0 },
      Evening: { shift: 'Evening', window: '17:00 – 21:00', billsCount: 0, meatKg: 0, sales: 0 },
      Night: { shift: 'Night', window: '21:00 – 06:00', billsCount: 0, meatKg: 0, sales: 0 },
    };

    for (const bf of billsForShift) {
      const hr = parseInt((bf.bill_time || '12:00').split(':')[0], 10);
      let key = 'Night';
      if (hr >= 6 && hr < 12) key = 'Morning';
      else if (hr >= 12 && hr < 17) key = 'Afternoon';
      else if (hr >= 17 && hr < 21) key = 'Evening';
      shiftBuckets[key].billsCount += 1;
      shiftBuckets[key].meatKg += bf.total_weight_kg;
      shiftBuckets[key].sales += bf.total_amount;
    }

    const shiftBreakdown = Object.values(shiftBuckets).map((s) => ({
      ...s,
      meatKg: Number(s.meatKg.toFixed(2)),
      sales: Math.round(s.sales),
    }));

    const cutSalesReport = topCuts.map((c) => ({
      cutName: c.cutName,
      totalKg: c.totalKg,
      totalRevenue: c.totalRevenue,
      billCount: c.billCount,
      avgRatePerKg: c.totalKg > 0 ? Math.round(c.totalRevenue / c.totalKg) : 0,
      sharePct: totalSales > 0 ? Number(((c.totalRevenue / totalSales) * 100).toFixed(1)) : 0,
    }));

    const salesReport = {
      avgBillValue: billStats.totalBillsCount > 0 ? Math.round(totalSales / billStats.totalBillsCount) : 0,
      avgRatePerKg: totalMeatSoldKg > 0 ? Math.round(totalSales / totalMeatSoldKg) : 0,
      collectedOnBills: Math.round(billCollectionStats.collectedOnBills),
      pendingOnBills: Math.round(billCollectionStats.pendingOnBills),
      recoveryPaymentsReceived,
      paymentsByMethod,
      shiftBreakdown,
      cutSalesReport,
    };

    res.json({
      serverTime,
      from,
      to,
      totalSales,
      totalMeatSoldKg,
      totalBillsCount: billStats.totalBillsCount,
      walkInSales: Math.round(billStats.walkInSales),
      khataSales: Math.round(billStats.khataSales),
      livePurchaseCost,
      liveWeightBoughtKg,
      totalCrates: crateStats.totalCrates,
      totalBirds: crateStats.totalBirds,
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
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/server-time', (req, res) => {
  res.json(getServerDateTimeInfo());
});

// 2. CUTS & DAILY RATES
app.get('/api/cuts', (req, res) => {
  const cuts = db.prepare('SELECT * FROM cuts WHERE active = 1 ORDER BY sort_order ASC, id ASC').all();
  res.json(cuts);
});

app.post('/api/cuts', (req, res) => {
  const { name, urdu_sub = '', category = 'Primary', retail_rate, wholesale_rate } = req.body;
  if (!name || !retail_rate) {
    return res.status(400).json({ error: 'Cut name and retail rate are required.' });
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM cuts').get().m;
  const result = db.prepare(`
    INSERT INTO cuts (name, urdu_sub, category, retail_rate, wholesale_rate, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(name.trim(), urdu_sub.trim(), category, Number(retail_rate), Number(wholesale_rate || retail_rate), maxOrder + 1);
  const created = db.prepare('SELECT * FROM cuts WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

app.put('/api/cuts/bulk', (req, res) => {
  const { updates } = req.body;
  if (!Array.isArray(updates)) {
    return res.status(400).json({ error: 'updates array is required' });
  }
  const stmt = db.prepare(`
    UPDATE cuts
    SET retail_rate = ?, wholesale_rate = ?, updated_at = datetime('now', 'localtime')
    WHERE id = ?
  `);
  db.exec('BEGIN TRANSACTION');
  try {
    for (const u of updates) {
      stmt.run(Number(u.retail_rate), Number(u.wholesale_rate), Number(u.id));
    }
    db.exec('COMMIT');
    const cuts = db.prepare('SELECT * FROM cuts WHERE active = 1 ORDER BY sort_order ASC, id ASC').all();
    res.json(cuts);
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// 3. DAILY MANDI / CRATES INTAKE, WASTAGE & EXPENSES
app.get('/api/mandi-history', (req, res) => {
  try {
    const dates = db.prepare(`
      SELECT DISTINCT d FROM (
        SELECT intake_date AS d FROM crate_intakes
        UNION
        SELECT entry_date AS d FROM daily_wastage
        UNION
        SELECT expense_date AS d FROM daily_expenses
      )
      ORDER BY d DESC
    `).all();

    const cratesStmt = db.prepare('SELECT * FROM crate_intakes WHERE intake_date = ? ORDER BY id DESC');
    const wastageStmt = db.prepare('SELECT * FROM daily_wastage WHERE entry_date = ? ORDER BY id DESC');
    const expensesStmt = db.prepare('SELECT * FROM daily_expenses WHERE expense_date = ? ORDER BY id DESC');

    const history = dates.map(({ d }) => {
      const crates = cratesStmt.all(d);
      const wastage = wastageStmt.all(d);
      const expenses = expensesStmt.all(d);

      const totalCrates = crates.reduce((s, c) => s + Number(c.crates_count || 0), 0);
      const totalBirds = crates.reduce((s, c) => s + Number(c.birds_count || 0), 0);
      const totalLiveKg = Number(crates.reduce((s, c) => s + Number(c.live_weight_kg || 0), 0).toFixed(2));
      const totalLiveCost = Math.round(crates.reduce((s, c) => s + Number(c.total_cost || 0), 0));
      const totalWastageKg = Number(wastage.reduce((s, w) => s + Number(w.wastage_kg || 0), 0).toFixed(2));
      const totalClosingStock = Math.round(wastage.reduce((s, w) => s + Number(w.closing_stock_value || 0), 0));
      const totalExpenses = Math.round(expenses.reduce((s, ex) => s + Number(ex.amount || 0), 0));

      return {
        date: d,
        totalCrates,
        totalBirds,
        totalLiveKg,
        totalLiveCost,
        totalWastageKg,
        totalClosingStock,
        totalExpenses,
        crates,
        wastage,
        expenses,
      };
    });

    res.json(history);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/crates', (req, res) => {
  const date = req.query.date;
  const rows = date
    ? db.prepare('SELECT * FROM crate_intakes WHERE intake_date = ? ORDER BY id DESC').all(date)
    : db.prepare('SELECT * FROM crate_intakes ORDER BY intake_date DESC, id DESC LIMIT 50').all();
  res.json(rows);
});

app.post('/api/crates', (req, res) => {
  const {
    intake_date = formatLocalDate(),
    supplier = 'Mandi Trader',
    crates_count,
    birds_count,
    live_weight_kg,
    rate_per_kg,
    notes = '',
  } = req.body;

  if (!crates_count || !birds_count || !live_weight_kg || !rate_per_kg) {
    return res.status(400).json({ error: 'Crates, birds count, live weight, and rate are required.' });
  }

  const total_cost = Math.round(Number(live_weight_kg) * Number(rate_per_kg));
  const result = db.prepare(`
    INSERT INTO crate_intakes (intake_date, supplier, crates_count, birds_count, live_weight_kg, rate_per_kg, total_cost, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    intake_date,
    supplier || 'Mandi Trader',
    Number(crates_count),
    Number(birds_count),
    Number(live_weight_kg),
    Number(rate_per_kg),
    total_cost,
    notes
  );
  const created = db.prepare('SELECT * FROM crate_intakes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

app.delete('/api/crates/:id', (req, res) => {
  db.prepare('DELETE FROM crate_intakes WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/wastage', (req, res) => {
  const date = req.query.date;
  const rows = date
    ? db.prepare('SELECT * FROM daily_wastage WHERE entry_date = ? ORDER BY id DESC').all(date)
    : db.prepare('SELECT * FROM daily_wastage ORDER BY entry_date DESC, id DESC LIMIT 50').all();
  res.json(rows);
});

app.post('/api/wastage', (req, res) => {
  const {
    entry_date = formatLocalDate(),
    wastage_kg = 0,
    closing_stock_value = 0,
    notes = '',
  } = req.body;

  const result = db.prepare(`
    INSERT INTO daily_wastage (entry_date, wastage_kg, closing_stock_value, notes)
    VALUES (?, ?, ?, ?)
  `).run(entry_date, Number(wastage_kg), Number(closing_stock_value || 0), notes);
  const created = db.prepare('SELECT * FROM daily_wastage WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

app.delete('/api/wastage/:id', (req, res) => {
  db.prepare('DELETE FROM daily_wastage WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/expenses', (req, res) => {
  const date = req.query.date;
  const rows = date
    ? db.prepare('SELECT * FROM daily_expenses WHERE expense_date = ? ORDER BY id DESC').all(date)
    : db.prepare('SELECT * FROM daily_expenses ORDER BY expense_date DESC, id DESC LIMIT 50').all();
  res.json(rows);
});

app.post('/api/expenses', (req, res) => {
  const {
    expense_date = formatLocalDate(),
    category,
    amount,
    notes = '',
  } = req.body;
  if (!category || !amount) {
    return res.status(400).json({ error: 'Expense category and amount are required.' });
  }
  const result = db.prepare(`
    INSERT INTO daily_expenses (expense_date, category, amount, notes)
    VALUES (?, ?, ?, ?)
  `).run(expense_date, category, Number(amount), notes);
  const created = db.prepare('SELECT * FROM daily_expenses WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

app.delete('/api/expenses/:id', (req, res) => {
  db.prepare('DELETE FROM daily_expenses WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// 4. BILLS & POS CHECKOUT
app.get('/api/bills', (req, res) => {
  const { search = '', status = 'All', from, to } = req.query;
  let sql = 'SELECT * FROM bills WHERE 1=1';
  const params = [];

  if (status && status !== 'All') {
    sql += ' AND status = ?';
    params.push(status);
  }
  if (from) {
    sql += ' AND bill_date >= ?';
    params.push(from);
  }
  if (to) {
    sql += ' AND bill_date <= ?';
    params.push(to);
  }
  if (search.trim()) {
    sql += ' AND (bill_number LIKE ? OR party_name LIKE ?)';
    params.push(`%${search.trim()}%`, `%${search.trim()}%`);
  }
  sql += ' ORDER BY bill_date DESC, id DESC LIMIT 150';

  const bills = db.prepare(sql).all(...params);
  const itemsStmt = db.prepare('SELECT * FROM bill_items WHERE bill_id = ?');
  const enriched = bills.map((b) => ({
    ...b,
    items: itemsStmt.all(b.id),
  }));
  res.json(enriched);
});

app.get('/api/bills/:id', (req, res) => {
  const bill = db.prepare('SELECT * FROM bills WHERE id = ?').get(req.params.id);
  if (!bill) return res.status(404).json({ error: 'Bill not found' });
  const items = db.prepare('SELECT * FROM bill_items WHERE bill_id = ?').all(bill.id);
  const payments = db.prepare('SELECT * FROM khata_payments WHERE bill_id = ? ORDER BY id ASC').all(bill.id);
  res.json({ ...bill, items, payments });
});

app.post('/api/bills', (req, res) => {
  const {
    bill_date = formatLocalDate(),
    sale_type = 'Walk-In',
    khata_account_id = null,
    party_name = 'Walk-In Customer',
    paid_amount = 0,
    payment_method = 'Cash',
    notes = '',
    items = [],
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'At least one meat item is required.' });
  }
  if (sale_type === 'Khata' && !khata_account_id) {
    return res.status(400).json({ error: 'Please select a Khata account for credit billing.' });
  }

  db.exec('BEGIN TRANSACTION');
  try {
    const lastIdRow = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM bills').get();
    const billNumber = `BC-${1001 + lastIdRow.maxId}`;
    const now = new Date();
    const billTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    let totalWeightKg = 0;
    let totalAmount = 0;
    const preparedItems = items.map((it) => {
      const kg = Number(Number(it.weight_kg).toFixed(3));
      const rate = Number(it.rate_per_kg);
      const lineTotal = Math.round(kg * rate);
      totalWeightKg += kg;
      totalAmount += lineTotal;
      return {
        cut_id: it.cut_id || null,
        cut_name: it.cut_name,
        weight_kg: kg,
        rate_per_kg: rate,
        is_wholesale: it.is_wholesale ? 1 : 0,
        line_total: lineTotal,
      };
    });

    totalWeightKg = Number(totalWeightKg.toFixed(3));
    const paid = sale_type === 'Walk-In' ? totalAmount : Math.min(Math.max(0, Math.round(Number(paid_amount || 0))), totalAmount);
    const balanceDue = Math.max(0, totalAmount - paid);
    const status = balanceDue === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';

    let finalPartyName = party_name;
    if (khata_account_id) {
      const acc = db.prepare('SELECT name FROM khata_accounts WHERE id = ?').get(khata_account_id);
      if (acc) finalPartyName = acc.name;
    }

    const billRes = db.prepare(`
      INSERT INTO bills (bill_number, bill_date, bill_time, sale_type, khata_account_id, party_name, total_weight_kg, total_amount, paid_amount, balance_due, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      billNumber,
      bill_date,
      billTime,
      sale_type,
      khata_account_id || null,
      finalPartyName,
      totalWeightKg,
      totalAmount,
      paid,
      balanceDue,
      status,
      notes
    );
    const billId = Number(billRes.lastInsertRowid);

    const itemStmt = db.prepare(`
      INSERT INTO bill_items (bill_id, cut_id, cut_name, weight_kg, rate_per_kg, is_wholesale, line_total)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const pi of preparedItems) {
      itemStmt.run(billId, pi.cut_id, pi.cut_name, pi.weight_kg, pi.rate_per_kg, pi.is_wholesale, pi.line_total);
    }

    if (khata_account_id && paid > 0) {
      db.prepare(`
        INSERT INTO khata_payments (khata_account_id, bill_id, payment_date, amount, method, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(khata_account_id, billId, bill_date, paid, payment_method, `Paid with Bill ${billNumber}`);
    }

    db.exec('COMMIT');

    const createdBill = db.prepare('SELECT * FROM bills WHERE id = ?').get(billId);
    const createdItems = db.prepare('SELECT * FROM bill_items WHERE bill_id = ?').all(billId);
    res.status(201).json({ ...createdBill, items: createdItems });
  } catch (err) {
    db.exec('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// 5. KHATA ACCOUNTS & LEDGER
app.get('/api/khata', (req, res) => {
  const { category = 'All' } = req.query;
  const accounts = category && category !== 'All'
    ? db.prepare('SELECT * FROM khata_accounts WHERE category = ? ORDER BY name ASC').all(category)
    : db.prepare('SELECT * FROM khata_accounts ORDER BY name ASC').all();

  const enriched = accounts.map((acc) => {
    const billed = db.prepare('SELECT COALESCE(SUM(total_amount), 0) AS t FROM bills WHERE khata_account_id = ?').get(acc.id).t;
    const paid = db.prepare('SELECT COALESCE(SUM(amount), 0) AS t FROM khata_payments WHERE khata_account_id = ?').get(acc.id).t;
    const totalDebit = Math.round((acc.opening_balance || 0) + billed);
    const totalCredit = Math.round(paid);
    const balance = totalDebit - totalCredit;
    const billCount = db.prepare('SELECT COUNT(*) AS c FROM bills WHERE khata_account_id = ?').get(acc.id).c;
    return {
      ...acc,
      totalDebit,
      totalCredit,
      balance,
      billCount,
    };
  });

  // Sort highest outstanding balance first
  enriched.sort((a, b) => b.balance - a.balance);
  res.json(enriched);
});

app.post('/api/khata', (req, res) => {
  const { name, category = 'Regular Customers', phone = '', address = '', opening_balance = 0 } = req.body;
  if (!name) return res.status(400).json({ error: 'Account name is required.' });
  const resInsert = db.prepare(`
    INSERT INTO khata_accounts (name, category, phone, address, opening_balance)
    VALUES (?, ?, ?, ?, ?)
  `).run(name.trim(), category, phone.trim(), address.trim(), Number(opening_balance || 0));
  const created = db.prepare('SELECT * FROM khata_accounts WHERE id = ?').get(resInsert.lastInsertRowid);
  res.status(201).json({
    ...created,
    totalDebit: Number(opening_balance || 0),
    totalCredit: 0,
    balance: Number(opening_balance || 0),
    billCount: 0,
  });
});

app.get('/api/khata/:id', (req, res) => {
  const acc = db.prepare('SELECT * FROM khata_accounts WHERE id = ?').get(req.params.id);
  if (!acc) return res.status(404).json({ error: 'Khata account not found' });

  const bills = db.prepare('SELECT * FROM bills WHERE khata_account_id = ? ORDER BY bill_date ASC, id ASC').all(acc.id);
  const payments = db.prepare('SELECT * FROM khata_payments WHERE khata_account_id = ? ORDER BY payment_date ASC, id ASC').all(acc.id);

  // Build chronological running ledger
  const entries = [];
  if (acc.opening_balance > 0) {
    entries.push({
      id: 'opening',
      date: acc.created_at ? acc.created_at.slice(0, 10) : formatLocalDate(),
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

  res.json({
    account: acc,
    totalDebit: entries.reduce((s, e) => s + e.debit, 0),
    totalCredit: entries.reduce((s, e) => s + e.credit, 0),
    balance: running,
    ledger: ledger.reverse(), // newest first for UI
  });
});

app.post('/api/khata/:id/payments', (req, res) => {
  const accountId = Number(req.params.id);
  const { amount, method = 'Cash', payment_date = formatLocalDate(), notes = '' } = req.body;
  const amt = Math.round(Number(amount));
  if (!amt || amt <= 0) {
    return res.status(400).json({ error: 'Valid payment amount is required.' });
  }

  const acc = db.prepare('SELECT * FROM khata_accounts WHERE id = ?').get(accountId);
  if (!acc) return res.status(404).json({ error: 'Account not found' });

  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare(`
      INSERT INTO khata_payments (khata_account_id, bill_id, payment_date, amount, method, notes)
      VALUES (?, NULL, ?, ?, ?, ?)
    `).run(accountId, payment_date, amt, method, notes);

    // Allocate payment FIFO to unpaid/partial bills so Master Bills Register statuses stay accurate
    let remainingToAllocate = amt;
    const openBills = db.prepare(`
      SELECT id, total_amount, paid_amount, balance_due
      FROM bills
      WHERE khata_account_id = ? AND balance_due > 0
      ORDER BY bill_date ASC, id ASC
    `).all(accountId);

    const updateBill = db.prepare(`
      UPDATE bills SET paid_amount = ?, balance_due = ?, status = ? WHERE id = ?
    `);
    for (const ob of openBills) {
      if (remainingToAllocate <= 0) break;
      const apply = Math.min(remainingToAllocate, ob.balance_due);
      const newPaid = ob.paid_amount + apply;
      const newDue = ob.balance_due - apply;
      const newStatus = newDue <= 0 ? 'Paid' : 'Partial';
      updateBill.run(newPaid, newDue, newStatus, ob.id);
      remainingToAllocate -= apply;
    }

    db.exec('COMMIT');
    const newBalance = getAccountBalance(accountId);
    res.status(201).json({
      ok: true,
      account: acc,
      amount: amt,
      method,
      payment_date,
      newBalance,
    });
  } catch (err) {
    db.exec('ROLLBACK');
    res.status(500).json({ error: err.message });
  }
});

// 6. CSV EXPORT & IMPORT FOR BILLS (DATA SHIFT / BACKUP)
function csvEscape(val) {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const clean = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && next === '\n') i++;
        row.push(cell.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

app.get('/api/export/bills-csv', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT
        b.bill_number,
        b.bill_date,
        b.bill_time,
        b.sale_type,
        b.party_name,
        COALESCE(ka.category, '') AS khata_category,
        bi.cut_name,
        bi.weight_kg,
        bi.rate_per_kg,
        bi.is_wholesale,
        bi.line_total,
        b.paid_amount,
        b.status,
        b.notes
      FROM bills b
      JOIN bill_items bi ON bi.bill_id = b.id
      LEFT JOIN khata_accounts ka ON ka.id = b.khata_account_id
      ORDER BY b.bill_date DESC, b.id DESC, bi.id ASC
    `).all();

    const headers = [
      'bill_number',
      'bill_date',
      'bill_time',
      'sale_type',
      'party_name',
      'khata_category',
      'cut_name',
      'weight_kg',
      'rate_per_kg',
      'is_wholesale',
      'line_total',
      'paid_amount',
      'status',
      'notes',
    ];

    const lines = [headers.join(',')];
    for (const r of rows) {
      lines.push(headers.map((h) => csvEscape(r[h])).join(','));
    }

    const today = formatLocalDate();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="bismillah-chicken-bills-${today}.csv"`);
    res.send('\uFEFF' + lines.join('\r\n'));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/import/bills-csv', (req, res) => {
  try {
    const { csvText } = req.body;
    if (!csvText || typeof csvText !== 'string') {
      return res.status(400).json({ error: 'CSV file content is required.' });
    }

    const parsed = parseCsvRows(csvText);
    if (parsed.length < 2) {
      return res.status(400).json({ error: 'CSV file has no data rows.' });
    }

    const headerRow = parsed[0].map((h) => h.toLowerCase().trim());
    const idxOf = (name) => headerRow.indexOf(name);

    const required = ['bill_date', 'cut_name', 'weight_kg', 'rate_per_kg'];
    for (const col of required) {
      if (idxOf(col) === -1) {
        return res.status(400).json({ error: `Missing required CSV column: ${col}` });
      }
    }

    const getVal = (row, col, fallback = '') => {
      const idx = idxOf(col);
      return idx >= 0 && row[idx] !== undefined && row[idx] !== '' ? row[idx] : fallback;
    };

    // Group rows by bill_number (or auto-assign per row if bill_number is blank)
    const grouped = new Map();
    let autoSeq = 1;
    for (let i = 1; i < parsed.length; i++) {
      const r = parsed[i];
      const billDate = getVal(r, 'bill_date', formatLocalDate());
      const cutName = getVal(r, 'cut_name');
      const weightKg = Number(getVal(r, 'weight_kg', 0));
      const ratePerKg = Number(getVal(r, 'rate_per_kg', 0));
      if (!cutName || weightKg <= 0 || ratePerKg <= 0) continue;

      const rawBillNum = getVal(r, 'bill_number');
      const key = rawBillNum || `AUTO-${billDate}-${autoSeq++}`;
      if (!grouped.has(key)) {
        grouped.set(key, {
          bill_number: rawBillNum || null,
          bill_date: billDate,
          bill_time: getVal(r, 'bill_time', '12:00'),
          sale_type: getVal(r, 'sale_type', 'Walk-In') === 'Khata' ? 'Khata' : 'Walk-In',
          party_name: getVal(r, 'party_name', 'Walk-In Customer'),
          khata_category: getVal(r, 'khata_category', 'Regular Customers'),
          paid_amount: Number(getVal(r, 'paid_amount', -1)),
          notes: getVal(r, 'notes', ''),
          items: [],
        });
      }
      grouped.get(key).items.push({
        cut_name: cutName,
        weight_kg: Number(weightKg.toFixed(3)),
        rate_per_kg: ratePerKg,
        is_wholesale: Number(getVal(r, 'is_wholesale', 0)) ? 1 : 0,
        line_total: Number(getVal(r, 'line_total', 0)) || Math.round(weightKg * ratePerKg),
      });
    }

    if (grouped.size === 0) {
      return res.status(400).json({ error: 'No valid bill rows found in CSV.' });
    }

    db.exec('BEGIN TRANSACTION');
    let importedBills = 0;
    let importedItems = 0;
    let skippedBills = 0;
    let createdKhataAccounts = 0;
    let totalImportedSales = 0;
    let totalImportedKg = 0;

    const findBill = db.prepare('SELECT id FROM bills WHERE bill_number = ?');
    const findCut = db.prepare('SELECT id FROM cuts WHERE LOWER(name) = LOWER(?)');
    const findAccount = db.prepare('SELECT id FROM khata_accounts WHERE LOWER(name) = LOWER(?)');
    const insertAccount = db.prepare(`
      INSERT INTO khata_accounts (name, category, opening_balance) VALUES (?, ?, 0)
    `);
    const insertBill = db.prepare(`
      INSERT INTO bills (bill_number, bill_date, bill_time, sale_type, khata_account_id, party_name, total_weight_kg, total_amount, paid_amount, balance_due, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertItem = db.prepare(`
      INSERT INTO bill_items (bill_id, cut_id, cut_name, weight_kg, rate_per_kg, is_wholesale, line_total)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertPayment = db.prepare(`
      INSERT INTO khata_payments (khata_account_id, bill_id, payment_date, amount, method, notes)
      VALUES (?, ?, ?, ?, 'Cash', ?)
    `);

    try {
      let maxIdRow = db.prepare('SELECT COALESCE(MAX(id), 0) AS maxId FROM bills').get();
      let nextNum = 1001 + maxIdRow.maxId;

      for (const [, b] of grouped) {
        const billNum = b.bill_number || `BC-${nextNum++}`;
        if (findBill.get(billNum)) {
          skippedBills++;
          continue;
        }

        const totalWeight = Number(b.items.reduce((s, it) => s + it.weight_kg, 0).toFixed(3));
        const totalAmount = Math.round(b.items.reduce((s, it) => s + it.line_total, 0));

        let khataAccountId = null;
        if (b.sale_type === 'Khata') {
          const existingAcc = findAccount.get(b.party_name);
          if (existingAcc) {
            khataAccountId = existingAcc.id;
          } else {
            const accRes = insertAccount.run(b.party_name, b.khata_category || 'Regular Customers');
            khataAccountId = Number(accRes.lastInsertRowid);
            createdKhataAccounts++;
          }
        }

        const paid =
          b.sale_type === 'Walk-In'
            ? totalAmount
            : b.paid_amount >= 0
            ? Math.min(Math.round(b.paid_amount), totalAmount)
            : 0;
        const balanceDue = Math.max(0, totalAmount - paid);
        const status = balanceDue === 0 ? 'Paid' : paid > 0 ? 'Partial' : 'Unpaid';

        const billRes = insertBill.run(
          billNum,
          b.bill_date,
          b.bill_time,
          b.sale_type,
          khataAccountId,
          b.party_name,
          totalWeight,
          totalAmount,
          paid,
          balanceDue,
          status,
          b.notes || 'Imported via CSV'
        );
        const billId = Number(billRes.lastInsertRowid);

        for (const it of b.items) {
          const cutRow = findCut.get(it.cut_name);
          insertItem.run(
            billId,
            cutRow ? cutRow.id : null,
            it.cut_name,
            it.weight_kg,
            it.rate_per_kg,
            it.is_wholesale,
            it.line_total
          );
          importedItems++;
        }

        if (khataAccountId && paid > 0) {
          insertPayment.run(khataAccountId, billId, b.bill_date, paid, `Imported with ${billNum}`);
        }

        importedBills++;
        totalImportedSales += totalAmount;
        totalImportedKg += totalWeight;
      }

      db.exec('COMMIT');
      res.json({
        ok: true,
        importedBills,
        importedItems,
        skippedBills,
        createdKhataAccounts,
        totalImportedSales: Math.round(totalImportedSales),
        totalImportedKg: Number(totalImportedKg.toFixed(2)),
      });
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    console.error('CSV import error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Serve built frontend in production if dist exists
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store');
        }
      },
    })
  );
  app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Bismillah Chicken POS Server running on http://localhost:${PORT}`);
});
