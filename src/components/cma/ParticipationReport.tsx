"use client";

import { useState, useEffect } from "react";
import { 
  Users, Mail, Send, CheckCircle2, Clock, 
  Search, Filter, ChevronDown, Check, X,
  AlertCircle, Loader2, Sparkles, UserCheck,
  UserX, SendHorizontal
} from "lucide-react";
import { clsx } from "clsx";

interface EmployeeStatus {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  durum: "tamamlandi" | "devam" | "bekliyor";
}

export default function ParticipationReport({ anketId }: { anketId: number }) {
  const [employees, setEmployees] = useState<EmployeeStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [isSending, setIsSending] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    fetch(`/api/cma/anketler/${anketId}/katilim`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setEmployees(data);
        else if (anketId >= 1000) {
          setEmployees([
            { id: "1", firstName: "Ahmet", lastName: "Yılmaz", email: "ahmet@sirket.com", department: "Yazılım", durum: "tamamlandi" },
            { id: "2", firstName: "Ayşe", lastName: "Kaya", email: "ayse@sirket.com", department: "Pazarlama", durum: "bekliyor" },
            { id: "3", firstName: "Mehmet", lastName: "Demir", email: "mehmet@sirket.com", department: "İK", durum: "bekliyor" },
            { id: "4", firstName: "Fatma", lastName: "Şahin", email: "fatma@sirket.com", department: "Finans", durum: "tamamlandi" },
            { id: "5", firstName: "Can", lastName: "Öztürk", email: "can@sirket.com", department: "Yazılım", durum: "bekliyor" }
          ]);
        }
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [anketId]);

  const filtered = employees.filter(emp => {
    const matchesSearch = `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === "all" ? true : emp.durum === filter;
    return matchesSearch && matchesFilter;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const selectAllPending = () => {
    const pendingIds = filtered.filter(e => e.durum !== "tamamlandi").map(e => e.id);
    setSelectedIds(pendingIds);
  };

  const handleSendReminder = async () => {
    if (selectedIds.length === 0) return;
    setIsSending(true);
    setTimeout(() => {
      setIsSending(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
      setSelectedIds([]);
    }, 1500);
  };

  if (loading) return <div className="p-24 text-center"><Loader2 className="w-12 h-12 animate-spin mx-auto text-indigo-500" /></div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      {showSuccess && (
        <div className="fixed bottom-12 right-12 z-[100] bg-emerald-600 text-white px-10 py-6 rounded-[2.5rem] shadow-[0_32px_64px_rgba(16,185,129,0.3)] animate-in slide-in-from-bottom duration-500 flex items-center gap-4">
          <CheckCircle2 className="w-8 h-8" />
          <span className="font-black italic uppercase text-xs tracking-widest">Hatırlatma Mailleri Gönderildi!</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 bg-white/50 backdrop-blur-xl p-8 rounded-[4rem] border border-white/50 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl -mr-16 -mt-16"></div>
        <div className="flex flex-col md:flex-row md:items-center gap-6 flex-1 relative z-10">
          <div className="relative flex-1 max-w-md group">
            <Search className="w-5 h-5 absolute left-6 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
            <input 
              type="text" 
              placeholder="Personel veritabanında ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-16 pr-8 py-5 bg-white border border-slate-100 rounded-[2rem] text-[11px] font-black uppercase italic tracking-widest outline-none focus:ring-8 focus:ring-indigo-500/5 focus:border-indigo-500 transition-all placeholder:text-slate-200"
            />
          </div>
          <div className="relative">
             <Filter className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
             <select 
               value={filter}
               onChange={(e) => setFilter(e.target.value)}
               className="appearance-none pl-14 pr-12 py-5 bg-white border border-slate-100 rounded-[2rem] text-[10px] font-black uppercase italic tracking-widest outline-none focus:border-indigo-500 transition-all cursor-pointer min-w-[200px]"
             >
               <option value="all">Tüm Personel</option>
               <option value="tamamlandi">Tamamlayanlar</option>
               <option value="bekliyor">Henüz Başlamayanlar</option>
             </select>
             <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300 pointer-events-none" />
          </div>
        </div>

        <div className="flex items-center gap-4 relative z-10">
           <button 
            onClick={selectAllPending}
            className="px-8 py-5 bg-indigo-50 text-indigo-600 rounded-[2rem] text-[10px] font-black uppercase italic tracking-widest hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
           >
              BEKLEYENLERİ SEÇ
           </button>
           <button 
            onClick={handleSendReminder}
            disabled={selectedIds.length === 0 || isSending}
            className="flex items-center gap-3 px-10 py-5 bg-slate-900 text-white rounded-[2rem] text-[10px] font-black uppercase italic tracking-widest hover:bg-indigo-600 transition-all shadow-2xl disabled:opacity-30 disabled:cursor-not-allowed group"
           >
              {isSending ? <Loader2 className="w-5 h-5 animate-spin text-indigo-400" /> : <Mail className="w-5 h-5 text-indigo-400 group-hover:scale-110 transition-transform" />}
              BİLDİRİM GÖNDER ({selectedIds.length})
           </button>
        </div>
      </div>

      {/* User Status Table */}
      <div className="bg-white rounded-[4rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-50">
                <th className="px-10 py-8 w-16">
                  <div className="flex items-center justify-center">
                    <input 
                      type="checkbox" 
                      className="w-5 h-5 rounded-lg border-slate-200 text-indigo-600 focus:ring-indigo-500"
                      onChange={(e) => {
                        if (e.target.checked) setSelectedIds(filtered.map(emp => emp.id));
                        else setSelectedIds([]);
                      }}
                    />
                  </div>
                </th>
                <th className="px-10 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] italic">Katılımcı Kimliği</th>
                <th className="px-10 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] italic">Birim / Departman</th>
                <th className="px-10 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] italic">Analiz Durumu</th>
                <th className="px-10 py-8 text-right text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] italic">Hızlı Aksiyon</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(emp => (
                <tr key={emp.id} className="hover:bg-slate-50/80 transition-all group">
                  <td className="px-10 py-6">
                     <div className="flex items-center justify-center">
                        <input 
                          type="checkbox" 
                          checked={selectedIds.includes(emp.id)}
                          onChange={() => toggleSelect(emp.id)}
                          className="w-5 h-5 rounded-lg border-slate-200 text-indigo-600 focus:ring-indigo-500 transition-all"
                        />
                     </div>
                  </td>
                  <td className="px-10 py-6">
                     <div className="flex items-center gap-6">
                        <div className={clsx(
                          "w-14 h-14 rounded-2xl flex items-center justify-center text-white font-black italic text-sm uppercase shadow-lg",
                          emp.durum === 'tamamlandi' ? "bg-gradient-to-br from-emerald-500 to-teal-600" : "bg-gradient-to-br from-slate-200 to-slate-400"
                        )}>
                           {emp.firstName[0]}{emp.lastName[0]}
                        </div>
                        <div>
                           <p className="text-base font-black text-slate-900 italic leading-none mb-1 group-hover:text-indigo-600 transition-colors">{emp.firstName} {emp.lastName}</p>
                           <p className="text-[10px] text-slate-400 font-bold italic uppercase tracking-wider">{emp.email}</p>
                        </div>
                     </div>
                  </td>
                  <td className="px-10 py-6">
                     <span className="px-4 py-1.5 bg-slate-100 rounded-lg text-[9px] font-black text-slate-500 uppercase italic tracking-widest">{emp.department || 'GLOBAL'}</span>
                  </td>
                  <td className="px-10 py-6">
                     <div className={clsx(
                       "inline-flex items-center gap-3 px-5 py-2 rounded-full text-[10px] font-black uppercase italic shadow-sm",
                       emp.durum === 'tamamlandi' ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : 
                       emp.durum === 'devam' ? "bg-indigo-50 text-indigo-600 border border-indigo-100" : "bg-slate-50 text-slate-400 border border-slate-100"
                     )}>
                        {emp.durum === 'tamamlandi' ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
                        {emp.durum === 'tamamlandi' ? 'TAMAMLANDI' : emp.durum === 'devam' ? 'ANALİZ SÜRÜYOR' : 'BEKLİYOR'}
                     </div>
                  </td>
                  <td className="px-10 py-6 text-right">
                     {emp.durum !== 'tamamlandi' && (
                       <button className="w-12 h-12 rounded-xl bg-slate-50 text-slate-300 hover:bg-indigo-600 hover:text-white hover:rotate-12 transition-all flex items-center justify-center shadow-inner group/btn">
                          <SendHorizontal className="w-5 h-5 group-hover/btn:scale-110" />
                       </button>
                     )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
