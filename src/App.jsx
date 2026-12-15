import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Truck,
  BookOpen,
  Tag,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import DashboardTab from './components/DashboardTab';
import SellTab from './components/SellTab';
import CratesTab from './components/CratesTab';
import BillsKhataTab from './components/BillsKhataTab';
import RatesTab from './components/RatesTab';
import { formatDisplayDate, getTodayStr } from './utils/format';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Hisaab / Dashboard', shortLabel: 'Hisaab', icon: LayoutDashboard },
  { id: 'sell', label: 'Parchi / New Bill', shortLabel: 'Parchi', icon: ShoppingBag },
  { id: 'crates', label: 'Mandi / Crates', shortLabel: 'Crates', icon: Truck },
  { id: 'khata', label: 'Khata & Parchiyan', shortLabel: 'Khata', icon: BookOpen },
  { id: 'rates', label: 'Aaj Ka Rate', shortLabel: 'Rates', icon: Tag },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState(null);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const liveTimeStr = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2600 ? null : prev));
    }, 2800);
  };

  return (
    <div dir="ltr" className="min-h-screen bg-[#FDFBF7] text-slate-900 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 md:left-0 bg-slate-900 text-white z-30 shadow-xl">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#C0392B] font-extrabold text-base text-white shadow">
              BC
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight leading-tight">
                Bismillah Chicken
              </h1>
              <p className="text-[11px] text-slate-400 leading-tight">
                Fresh Broiler &amp; Wholesale Gosht
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-bold transition ${
                  active
                    ? 'bg-[#C0392B] text-white shadow-md'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 text-[11px] text-slate-400">
          <div className="font-semibold text-amber-300">{formatDisplayDate(getTodayStr())}</div>
          <div className="mt-0.5 flex items-center gap-1 text-slate-300 font-mono">
            <Clock className="h-3 w-3 text-emerald-400" />
            {liveTimeStr}
          </div>
          <div className="mt-1 text-slate-500">Parchi • Crates • Khata</div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Mobile/Tablet Header */}
        <header className="sticky top-0 z-20 bg-slate-900 text-white px-4 py-3 shadow-md md:bg-white md:text-slate-900 md:border-b md:border-slate-200 md:shadow-none">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 md:hidden">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C0392B] font-extrabold text-sm text-white">
                BC
              </div>
              <div>
                <h1 className="text-sm font-extrabold tracking-tight leading-tight">
                  Bismillah Chicken
                </h1>
                <p className="text-[10px] text-slate-300 leading-tight">
                  Fresh Broiler &amp; Wholesale Gosht
                </p>
              </div>
            </div>

            <div className="hidden md:block">
              <h2 className="text-lg font-extrabold text-slate-900">
                {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="rounded-full bg-white/10 md:bg-slate-100 px-3 py-1 text-[11px] font-bold text-amber-300 md:text-slate-700 flex items-center gap-1.5">
                <Clock className="h-3 w-3 text-emerald-400 md:text-emerald-600" />
                <span>{formatDisplayDate(getTodayStr())}</span>
                <span className="hidden sm:inline font-mono">• {liveTimeStr}</span>
              </span>
            </div>
          </div>
        </header>

        {/* Active View */}
        <main className="flex-1 p-3 sm:p-5 max-w-6xl w-full mx-auto pb-20 md:pb-8">
          {activeTab === 'dashboard' && <DashboardTab onNavigate={setActiveTab} onToast={showToast} />}
          {activeTab === 'sell' && <SellTab onToast={showToast} />}
          {activeTab === 'crates' && <CratesTab onToast={showToast} />}
          {activeTab === 'khata' && <BillsKhataTab onToast={showToast} />}
          {activeTab === 'rates' && <RatesTab onToast={showToast} />}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-slate-900 border-t border-slate-800 md:hidden">
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition ${
                  active ? 'text-white' : 'text-slate-400'
                }`}
              >
                <div
                  className={`rounded-xl px-3 py-1 transition ${
                    active ? 'bg-[#C0392B] text-white' : ''
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 right-4 z-50 flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-bold text-white shadow-xl border border-white/10">
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
