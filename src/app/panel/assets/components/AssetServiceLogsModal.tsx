"use client";

import { useState, useEffect } from "react";
import { X, Plus, Wrench, Calendar, DollarSign, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function AssetServiceLogsModal({ asset, onClose }: { asset: any, onClose: () => void }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    type: "MAINTENANCE",
    description: "",
    cost: 0,
    serviceDate: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    fetchLogs();
  }, [asset.id]);

  const fetchLogs = async () => {
    setLoading(true);
    const res = await fetch(`/api/assets/${asset.id}/logs`);
    const data = await res.json();
    setLogs(data.logs || []);
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch(`/api/assets/${asset.id}/logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    if (res.ok) {
      toast.success("Kayıt eklendi.");
      setShowAddForm(false);
      fetchLogs();
    } else {
      toast.error("Hata oluştu.");
    }
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="bg-indigo-600 p-8 text-white flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Wrench className="w-8 h-8" />
            <div>
              <h2 className="font-black text-xl">Bakım & Onarım Geçmişi</h2>
              <p className="text-indigo-100 text-xs font-bold uppercase">{asset.name} - {asset.serialNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-2xl transition-all"><X className="w-6 h-6" /></button>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
           {!showAddForm ? (
             <button 
               onClick={() => setShowAddForm(true)}
               className="w-full py-4 border-2 border-dashed border-indigo-200 rounded-2xl flex items-center justify-center gap-2 text-indigo-600 font-black text-xs uppercase hover:bg-indigo-50 transition-all mb-6"
             >
               <Plus className="w-4 h-4" /> Yeni Kayıt Ekle
             </button>
           ) : (
             <form onSubmit={handleSubmit} className="p-6 bg-slate-50 rounded-3xl border border-slate-100 mb-6 space-y-4 animate-in slide-in-from-top-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">İşlem Tipi</label>
                    <select value={form.type} onChange={e => setForm({...form, type: e.target.value})}
                      className="w-full px-4 py-3 border-2 border-white rounded-2xl text-xs font-bold outline-none">
                      <option value="MAINTENANCE">Periyodik Bakım</option>
                      <option value="REPAIR">Onarım / Tamir</option>
                      <option value="UPGRADE">Yükseltme</option>
                      <option value="DAMAGE">Hasar Bildirimi</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1">İşlem Tarihi</label>
                    <input type="date" value={form.serviceDate} onChange={e => setForm({...form, serviceDate: e.target.value})}
                      className="w-full px-4 py-3 border-2 border-white rounded-2xl text-xs font-bold outline-none" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Maliyet (₺)</label>
                  <input type="number" value={form.cost} onChange={e => setForm({...form, cost: parseFloat(e.target.value) || 0})}
                    className="w-full px-4 py-3 border-2 border-white rounded-2xl text-xs font-bold outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-1">Açıklama</label>
                  <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})}
                    placeholder="Yapılan işlemin detayı..."
                    className="w-full px-4 py-3 border-2 border-white rounded-2xl text-xs font-medium outline-none min-h-[80px]" />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowAddForm(false)} className="px-6 py-3 text-[10px] font-black uppercase text-slate-400 hover:text-slate-600">İptal</button>
                  <button type="submit" disabled={submitting} className="px-8 py-3 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase italic shadow-lg shadow-indigo-200">
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Kaydet"}
                  </button>
                </div>
             </form>
           )}

           <div className="space-y-4">
              {loading ? (
                <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-slate-300" /></div>
              ) : logs.length === 0 ? (
                <div className="text-center py-10 text-slate-400 font-medium">Henüz bir kayıt bulunmuyor.</div>
              ) : logs.map((log) => (
                <div key={log.id} className="p-5 border border-slate-100 rounded-3xl flex gap-4 hover:bg-slate-50 transition-all group">
                   <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                     log.type === 'MAINTENANCE' ? 'bg-emerald-50 text-emerald-600' :
                     log.type === 'REPAIR' ? 'bg-indigo-50 text-indigo-600' :
                     log.type === 'DAMAGE' ? 'bg-rose-50 text-rose-600' : 'bg-slate-50 text-slate-600'
                   }`}>
                     {log.type === 'MAINTENANCE' ? <CheckCircle2 className="w-6 h-6" /> :
                      log.type === 'DAMAGE' ? <AlertTriangle className="w-6 h-6" /> : <Wrench className="w-6 h-6" />}
                   </div>
                   <div className="flex-1 space-y-1">
                      <div className="flex justify-between items-start">
                         <h4 className="text-xs font-black text-slate-800 uppercase italic">
                           {log.type === 'MAINTENANCE' ? 'Periyodik Bakım' :
                            log.type === 'REPAIR' ? 'Tamir / Onarım' :
                            log.type === 'UPGRADE' ? 'Yükseltme' : 'Hasar Bildirimi'}
                         </h4>
                         <span className="text-[10px] font-black text-slate-400 uppercase italic">{new Date(log.serviceDate).toLocaleDateString('tr-TR')}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-medium leading-relaxed">{log.description}</p>
                      {log.cost > 0 && (
                        <div className="flex items-center gap-1 text-[10px] font-black text-indigo-600">
                           <DollarSign className="w-3 h-3" /> {log.cost.toLocaleString('tr-TR')} ₺
                        </div>
                      )}
                   </div>
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
}
