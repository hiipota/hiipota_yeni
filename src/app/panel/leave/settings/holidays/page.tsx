"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { CalendarDays, Plus, Trash2, ChevronLeft, Loader2, CheckCircle2, Save } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

interface Holiday { id: string; name: string; date: string; isRecurring: boolean; year: number | null; }

const MONTH_NAMES = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export default function HolidaysSettingsPage() {
  const { data: session } = useSession();
  const isAdmin = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");
  const currentYear = new Date().getFullYear();

  const [year, setYear] = useState(currentYear);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newHoliday, setNewHoliday] = useState({ name: "", date: "", isRecurring: true });
  const [successMsg, setSuccessMsg] = useState("");

  const fetchHolidays = async () => {
    setLoading(true);
    const res = await fetch(`/api/leave/holidays?year=${year}`);
    const d = await res.json();
    setHolidays(d.holidays ?? []);
    setLoading(false);
  };

  useEffect(() => { if (isAdmin) fetchHolidays(); }, [year, isAdmin]);

  const addHoliday = async () => {
    if (!newHoliday.name || !newHoliday.date) return;
    setAdding(true);
    const res = await fetch("/api/leave/holidays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newHoliday, year: newHoliday.isRecurring ? null : year }),
    });
    if (res.ok) {
      setNewHoliday({ name: "", date: "", isRecurring: true });
      setSuccessMsg("Tatil eklendi!");
      setTimeout(() => setSuccessMsg(""), 2000);
      fetchHolidays();
    }
    setAdding(false);
  };

  const deleteHoliday = async (id: string) => {
    if (!confirm("Bu tatili silmek istediğinize emin misiniz?")) return;
    await fetch(`/api/leave/holidays?id=${id}`, { method: "DELETE" });
    fetchHolidays();
  };

  // Aylara göre grupla
  const grouped = MONTH_NAMES.map((name, i) => ({
    month: name,
    items: holidays.filter((h) => new Date(h.date).getMonth() === i),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/panel/leave/settings" className="p-2 rounded-xl hover:bg-slate-100 text-slate-500">
          <ChevronLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-red-500" />
            Resmi Tatil Takvimi
          </h1>
          <p className="text-slate-500 text-sm">İzin hesaplamasına dahil edilmeyen günler</p>
        </div>
      </div>

      {/* Yıl Seçimi */}
      <div className="flex gap-2">
        {[currentYear - 1, currentYear, currentYear + 1].map((y) => (
          <button key={y} onClick={() => setYear(y)} className={clsx("px-4 py-2 rounded-xl text-sm font-bold transition-colors", year === y ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50")}>
            {y}
          </button>
        ))}
      </div>

      {/* Yeni Tatil Ekle */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h2 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-indigo-600" />
          Tatil Ekle
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input type="text" value={newHoliday.name} onChange={(e) => setNewHoliday((p) => ({ ...p, name: e.target.value }))}
            placeholder="Tatil Adı" className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <input type="date" value={newHoliday.date} onChange={(e) => setNewHoliday((p) => ({ ...p, date: e.target.value }))}
            className="border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <div className="flex gap-2">
            <button onClick={() => setNewHoliday((p) => ({ ...p, isRecurring: !p.isRecurring }))}
              className={clsx("flex-1 py-2.5 rounded-xl text-xs font-bold transition-colors", newHoliday.isRecurring ? "bg-green-100 text-green-700 border border-green-200" : "bg-slate-100 text-slate-600 border border-slate-200")}>
              {newHoliday.isRecurring ? "Her Yıl" : "Tek Seferlik"}
            </button>
            <button onClick={addHoliday} disabled={adding || !newHoliday.name || !newHoliday.date}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-sm transition-colors disabled:opacity-50">
              {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {successMsg && <p className="text-xs text-emerald-600 font-semibold mt-2 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {successMsg}</p>}
      </div>

      {/* Tatil Listesi */}
      {loading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-indigo-500 animate-spin" /></div>
      ) : grouped.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-10 text-center">
          <CalendarDays className="w-8 h-8 text-slate-200 mx-auto mb-3" />
          <p className="text-slate-500 font-medium">{year} yılı için tatil tanımlanmamış</p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <div key={group.month} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-700">{group.month}</h3>
              </div>
              <div className="divide-y divide-slate-50">
                {group.items.map((holiday) => (
                  <div key={holiday.id} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors">
                    <div className="w-9 text-center shrink-0">
                      <p className="text-xl font-black text-slate-900 leading-none">{new Date(holiday.date).getDate()}</p>
                      <p className="text-[9px] text-slate-400 font-semibold uppercase">{MONTH_NAMES[new Date(holiday.date).getMonth()].slice(0, 3)}</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-800">{holiday.name}</p>
                    </div>
                    <span className={clsx("text-[10px] font-bold px-2 py-0.5 rounded-full", holiday.isRecurring ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700")}>
                      {holiday.isRecurring ? "Her Yıl" : "Tek Seferlik"}
                    </span>
                    <button onClick={() => deleteHoliday(holiday.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
