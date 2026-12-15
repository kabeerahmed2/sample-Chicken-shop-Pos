import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'bismillah.db');

export const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function formatLocalDate(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS cuts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      urdu_sub TEXT DEFAULT '',
      category TEXT DEFAULT 'Primary',
      retail_rate REAL NOT NULL,
      wholesale_rate REAL NOT NULL,
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1,
      updated_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS crate_intakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      intake_date TEXT NOT NULL,
      supplier TEXT DEFAULT 'Mandi Trader',
      crates_count INTEGER NOT NULL,
      birds_count INTEGER NOT NULL,
      live_weight_kg REAL NOT NULL,
      rate_per_kg REAL NOT NULL,
      total_cost REAL NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS daily_wastage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_date TEXT NOT NULL,
      wastage_kg REAL NOT NULL DEFAULT 0,
      closing_stock_value REAL NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS daily_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      expense_date TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS khata_accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      opening_balance REAL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_number TEXT NOT NULL UNIQUE,
      bill_date TEXT NOT NULL,
      bill_time TEXT NOT NULL,
      sale_type TEXT NOT NULL,
      khata_account_id INTEGER REFERENCES khata_accounts(id) ON DELETE SET NULL,
      party_name TEXT NOT NULL,
      total_weight_kg REAL NOT NULL,
      total_amount REAL NOT NULL,
      paid_amount REAL NOT NULL,
      balance_due REAL NOT NULL,
      status TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS bill_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_id INTEGER NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
      cut_id INTEGER REFERENCES cuts(id) ON DELETE SET NULL,
      cut_name TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      rate_per_kg REAL NOT NULL,
      is_wholesale INTEGER DEFAULT 0,
      line_total REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS khata_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      khata_account_id INTEGER NOT NULL REFERENCES khata_accounts(id) ON DELETE CASCADE,
      bill_id INTEGER REFERENCES bills(id) ON DELETE SET NULL,
      payment_date TEXT NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now', 'localtime'))
    );
  `);

  const existingCuts = db.prepare('SELECT COUNT(*) AS cnt FROM cuts').get();
  if (existingCuts.cnt === 0) {
    seedDefaultCuts();
  }
}

function seedDefaultCuts() {
  db.exec('BEGIN TRANSACTION');
  try {
    // Seed the 12 Pakistani Chicken Cuts with realistic PKR rates (fresh deployment — zero sales/bills/crates/khata)
    const cutsData = [
      { name: 'Boneless', urdu_sub: 'Chest / Fillet', category: 'Primary', retail: 950, wholesale: 890, sort: 1 },
      { name: 'Mix Gosht', urdu_sub: 'Curry Cut', category: 'Primary', retail: 620, wholesale: 580, sort: 2 },
      { name: 'Wings', urdu_sub: 'Winglets', category: 'Primary', retail: 520, wholesale: 480, sort: 3 },
      { name: 'Drumsticks', urdu_sub: 'Leg Piece', category: 'Primary', retail: 680, wholesale: 640, sort: 4 },
      { name: 'Chicken Tikka Pieces', urdu_sub: 'Chest / Leg Cut', category: 'Primary', retail: 660, wholesale: 620, sort: 5 },
      { name: 'Whole Dressed Chicken', urdu_sub: 'Safai Wala', category: 'Whole/Live', retail: 590, wholesale: 555, sort: 6 },
      { name: 'Keema', urdu_sub: 'Chicken Mince', category: 'Special', retail: 980, wholesale: 920, sort: 7 },
      { name: 'Kaleji', urdu_sub: 'Liver', category: 'Offal', retail: 480, wholesale: 440, sort: 8 },
      { name: 'Pota', urdu_sub: 'Gizzard', category: 'Offal', retail: 420, wholesale: 390, sort: 9 },
      { name: 'Gardan', urdu_sub: 'Neck', category: 'Offal', retail: 360, wholesale: 330, sort: 10 },
      { name: 'Panjay', urdu_sub: 'Feet', category: 'Offal', retail: 240, wholesale: 210, sort: 11 },
      { name: 'Live Chicken', urdu_sub: 'Zinda Murgi', category: 'Whole/Live', retail: 440, wholesale: 425, sort: 12 },
    ];

    const insertCut = db.prepare(`
      INSERT INTO cuts (name, urdu_sub, category, retail_rate, wholesale_rate, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const c of cutsData) {
      insertCut.run(c.name, c.urdu_sub, c.category, c.retail, c.wholesale, c.sort);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    console.error('Error seeding default cuts:', err);
    throw err;
  }
}
