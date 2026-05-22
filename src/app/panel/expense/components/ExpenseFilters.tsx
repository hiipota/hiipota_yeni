"use client";

import { Filter } from "lucide-react";
import { clsx } from "clsx";

interface ExpenseFiltersProps {
  showFilters: boolean;
  setShowFilters: (show: boolean) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  category: string;
  setCategory: (category: string) => void;
  employeeId: string;
  setEmployeeId: (id: string) => void;
  employeesList: any[];
  categories: { id: string, label: string }[];
}

export default function ExpenseFilters({
  showFilters,
  setShowFilters,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  category,
  setCategory,
  employeeId,
  setEmployeeId,
  employeesList,
  categories
}: ExpenseFiltersProps) {
  
  return (
    <div className="space-y-4">
      <button 
        onClick={() => setShowFilters(!showFilters)}
        className={clsx(
          "flex items-center gap-2 px-8 py-4 rounded-[1.8rem] font-black text-xs transition-all italic tracking-[0.1em]",
          showFilters ? "bg-emerald-600 text-white" : "bg-white border-2 border-slate-100 text-slate-600 hover:border-emerald-200 shadow-sm"
        )}
      >
        <Filter className="w-4 h-4" />
        {showFilters ? 'FİLTRELERİ KAPAT' : 'GELİŞMİŞ FİLTRELEME'}
      </button>

      {showFilters && (
        <div className="bg-white p-8 rounded-[2.5rem] border-2 border-emerald-100 shadow-xl shadow-emerald-50/50 animate-in slide-in-from-top-4 duration-500 grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">BAŞLANGIÇ TARİHİ</label>
            <input 
              type="date" 
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="w-full px-5 py-3 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-sm"
            />
          </div>
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">BİTİŞ TARİHİ</label>
            <input 
              type="date" 
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="w-full px-5 py-3 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-sm"
            />
          </div>
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">KATEGORİ</label>
            <select 
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full px-5 py-3 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-sm appearance-none cursor-pointer"
            >
              <option value="ALL">Tüm Kategoriler</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="space-y-3">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">PERSONEL</label>
            <select 
              value={employeeId}
              onChange={e => setEmployeeId(e.target.value)}
              className="w-full px-5 py-3 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-emerald-500 outline-none transition-all font-bold text-sm appearance-none cursor-pointer"
            >
              <option value="ALL">Tüm Personel</option>
              {employeesList.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
            </select>
          </div>
          <div className="col-span-1 md:col-start-4 flex items-end">
            <button 
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setCategory("ALL");
                setEmployeeId("ALL");
              }}
              className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest transition-all"
            >
              TEMİZLE
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
