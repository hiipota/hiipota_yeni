"use client";

import { useState } from "react";
import { X, Mail, MessageSquare, Send, Loader2, Users, Search, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface Props {
  type: "email" | "sms";
  employees: { id: string; firstName: string; lastName: string; email: string; phone?: string | null; department?: string | null }[];
  onClose: () => void;
}

export default function SendMessageModal({ type, employees, onClose }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const departments = [...new Set(employees.map(e => e.department).filter(Boolean))];
  const filtered = employees.filter(e => {
    const matchSearch = `${e.firstName} ${e.lastName} ${e.email}`.toLowerCase().includes(search.toLowerCase());
    const matchDept = !filterDept || e.department === filterDept;
    return matchSearch && matchDept;
  });

  const toggleAll = () => {
    if (selectAll) { setSelected([]); setSelectAll(false); }
    else { setSelected(filtered.map(e => e.id)); setSelectAll(true); }
  };

  const toggle = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSend = async () => {
    if (selected.length === 0) { toast.error("Personel seçilmedi"); return; }
    if (type === "email" && !subject) { toast.error("Konu giriniz"); return; }
    if (!body) { toast.error("Mesaj içeriği giriniz"); return; }

    setSending(true);
    try {
      const res = await fetch("/api/employees/send-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, employeeIds: selected, subject, body }),
      });
      const data = await res.json();
      if (data.success) {
        setSent(true);
        toast.success(`${selected.length} kişiye ${type === "email" ? "e-posta" : "SMS"} gönderildi (simülasyon)`);
        setTimeout(onClose, 2000);
      } else {
        toast.error(data.error || "Gönderim başarısız");
      }
    } catch { toast.error("Bağlantı hatası"); }
    finally { setSending(false); }
  };

  const isEmail = type === "email";
  const Icon = isEmail ? Mail : MessageSquare;
  const color = isEmail ? "sky" : "emerald";

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className={`p-6 ${isEmail ? "bg-sky-50 border-b border-sky-100" : "bg-emerald-50 border-b border-emerald-100"} flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${isEmail ? "bg-sky-600" : "bg-emerald-600"} rounded-xl flex items-center justify-center text-white shadow-lg`}>
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 uppercase">{isEmail ? "Toplu E-Posta" : "Toplu SMS"}</h2>
              <p className="text-xs text-slate-500">{selected.length} kişi seçili</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/50 rounded-xl transition-colors"><X className="w-5 h-5 text-slate-400" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {sent ? (
            <div className="flex flex-col items-center justify-center py-12 gap-4">
              <CheckCircle className={`w-16 h-16 ${isEmail ? "text-sky-500" : "text-emerald-500"}`} />
              <p className="text-lg font-black text-slate-700">Gönderim Tamamlandı!</p>
              <p className="text-sm text-slate-400">{selected.length} kişiye {isEmail ? "e-posta" : "SMS"} gönderildi (simülasyon)</p>
            </div>
          ) : (
            <>
              {/* Personel Seçimi */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black text-slate-600 uppercase">Alıcılar</p>
                  <button onClick={toggleAll} className="text-[10px] font-black text-indigo-600 uppercase hover:underline">
                    {selectAll ? "Seçimi Kaldır" : "Tümünü Seç"}
                  </button>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Personel ara..."
                      className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  </div>
                  <select value={filterDept} onChange={e => setFilterDept(e.target.value)}
                    className="border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none">
                    <option value="">Tüm Departmanlar</option>
                    {departments.map(d => <option key={d} value={d!}>{d}</option>)}
                  </select>
                </div>
                <div className="max-h-40 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-50">
                  {filtered.map(emp => (
                    <label key={emp.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer transition-colors">
                      <input type="checkbox" checked={selected.includes(emp.id)} onChange={() => toggle(emp.id)}
                        className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-700 truncate">{emp.firstName} {emp.lastName}</p>
                        <p className="text-[10px] text-slate-400">{isEmail ? emp.email : (emp.phone || "Tel yok")} • {emp.department || "-"}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Mesaj İçeriği */}
              {isEmail && (
                <div>
                  <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase">Konu</label>
                  <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="E-posta konusu..."
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>
              )}
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1.5 block uppercase">
                  {isEmail ? "E-posta İçeriği" : "SMS Mesajı"}
                </label>
                <textarea value={body} onChange={e => setBody(e.target.value)}
                  rows={isEmail ? 6 : 3} placeholder={isEmail ? "Mesajınızı yazın..." : "SMS metnini yazın... (max 160 karakter önerilir)"}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none" />
              </div>
            </>
          )}
        </div>

        {!sent && (
          <div className="p-6 border-t border-slate-100 flex items-center justify-between shrink-0">
            <p className="text-[10px] text-slate-400 font-bold uppercase">Simülasyon Modu • Gerçek gönderim yapılmaz</p>
            <button onClick={handleSend} disabled={sending || selected.length === 0}
              className={`flex items-center gap-2 px-6 py-3 text-white rounded-xl font-black text-sm transition-all shadow-sm disabled:opacity-40 ${isEmail ? "bg-sky-600 hover:bg-sky-700" : "bg-emerald-600 hover:bg-emerald-700"}`}>
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {sending ? "Gönderiliyor..." : `${selected.length} Kişiye Gönder`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
