"use client";

import React, { useState, useEffect } from "react";
import { Plus, Trash2, Calendar } from "lucide-react";

export default function HolidaysPanel({ tenantParam }: { tenantParam: string }) {
  const [holidays, setHolidays] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [repeatsYearly, setRepeatsYearly] = useState(false);

  const fetchHolidays = () => {
    setLoading(true);
    fetch(`/api/leave/holidays${tenantParam}`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setHolidays(data);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHolidays();
  }, [tenantParam]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !date) return;

    await fetch(`/api/leave/holidays${tenantParam}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, date, isHalfDay, repeatsYearly })
    });
    
    setName("");
    setDate("");
    setIsHalfDay(false);
    setRepeatsYearly(false);
    fetchHolidays();
  };

  const handleDelete = async (id: string) => {
    if(confirm("Bu tatili silmek istediğinize emin misiniz?")) {
      await fetch(`/api/leave/holidays${tenantParam}&id=${id}`, { method: "DELETE" });
      fetchHolidays();
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      <div className="lg:col-span-1">
        <form onSubmit={handleAdd} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
          <div>
            <h3 className="text-lg font-semibold text-slate-800 dark:text-white">Yeni Tatil Ekle</h3>
            <p className="text-xs text-slate-500 mt-1">Resmi ve idari tatilleri buradan tanımlayın.</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tatil Adı</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Örn: 29 Ekim Cumhuriyet Bayramı"
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Tarih</label>
            <input 
              type="date" 
              required
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="isHalfDay"
              checked={isHalfDay}
              onChange={e => setIsHalfDay(e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
            />
            <label htmlFor="isHalfDay" className="text-sm text-slate-700 dark:text-slate-300">Yarım Gün</label>
          </div>

          <div className="flex items-center gap-2">
            <input 
              type="checkbox" 
              id="repeatsYearly"
              checked={repeatsYearly}
              onChange={e => setRepeatsYearly(e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
            />
            <label htmlFor="repeatsYearly" className="text-sm text-slate-700 dark:text-slate-300">Her Yıl Tekrarla</label>
          </div>

          <button 
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-xl font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tatil Ekle
          </button>
        </form>
      </div>

      <div className="lg:col-span-2">
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/30">
            <h3 className="font-semibold text-slate-800 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" />
              Tatil Listesi
            </h3>
          </div>
          
          <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
            {loading ? (
              <div className="p-8 text-center text-slate-500">Yükleniyor...</div>
            ) : holidays.length === 0 ? (
              <div className="p-8 text-center text-slate-500">Kayıtlı tatil bulunmamaktadır.</div>
            ) : (
              holidays.map(h => (
                <div key={h.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div>
                    <div className="font-medium text-slate-800 dark:text-white flex items-center gap-2">
                      {h.name}
                      {h.isHalfDay && <span className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px] px-2 py-0.5 rounded-md uppercase font-bold tracking-wider">Yarım Gün</span>}
                      {h.repeatsYearly && <span className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-[10px] px-2 py-0.5 rounded-md uppercase font-bold tracking-wider">Her Yıl</span>}
                    </div>
                    <div className="text-sm text-slate-500 mt-0.5">
                      {new Date(h.date).toLocaleDateString("tr-TR", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDelete(h.id)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/30 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
