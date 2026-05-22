"use client";

import { useState, useEffect } from "react";
import { X, Save, Loader2, UserPlus } from "lucide-react";

interface Employee { id: string; firstName: string; lastName: string; }

export function AssignAssetModal({ asset, onClose, onSuccess }: { asset: any, onClose: () => void, onSuccess: () => void }) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [assignedAt, setAssignedAt] = useState(new Date().toISOString().split('T')[0]);
  const [condition, setCondition] = useState(asset.condition || "Sıfır");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetch(`/api/employees?tenantId=${asset.tenantId}&limit=1000`)
      .then(r => r.json())
      .then(d => {
        setEmployees(d.employees ?? []);
        setFetching(false);
      });
  }, [asset.tenantId]);

  const handleAssign = async () => {
    if (!selectedId) return;
    setLoading(true);
    await fetch(`/api/assets/${asset.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...asset, status: "ASSIGNED", employeeId: selectedId, condition, assignedAt })
    });
    setLoading(false);
    onSuccess();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="bg-slate-900 p-8 text-white flex justify-between items-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
          <div className="flex items-center gap-3 relative z-10">
            <UserPlus className="w-8 h-8 text-indigo-400" />
            <h2 className="font-black text-xl">Zimmet Ataması</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-2xl transition-all relative z-10"><X className="w-6 h-6" /></button>
        </div>
        <div className="p-10 space-y-6">
          <div className="bg-indigo-50 p-6 rounded-[2rem] border-2 border-indigo-100">
            <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">ATANACAK VARLIK</p>
            <p className="font-black text-slate-800 text-lg">{asset.name}</p>
            <p className="text-xs text-slate-500 font-mono mt-1">{asset.serialNumber || "S/N Yok"}</p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Personel Seçin</label>
              {fetching ? (
                <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-indigo-500" /></div>
              ) : (
                <select 
                  value={selectedId} 
                  onChange={e => setSelectedId(e.target.value)}
                  className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-black"
                >
                  <option value="">Seçiniz...</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
                </select>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Zimmet Alınma Tarihi</label>
              <input 
                type="date"
                value={assignedAt}
                onChange={e => setAssignedAt(e.target.value)}
                className="w-full border-2 border-slate-100 rounded-2xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 block">Cihazın Güncel Durumu</label>
            <textarea 
              value={condition}
              onChange={e => setCondition(e.target.value)}
              placeholder="Örn: Yeni teslim ediliyor, kutusu açılmamış..."
              className="w-full border-2 border-slate-100 rounded-3xl px-5 py-4 text-sm focus:border-indigo-500 outline-none transition-all bg-slate-50 font-medium min-h-[80px]"
            />
          </div>

          <button 
            onClick={handleAssign} 
            disabled={loading || !selectedId} 
            className="w-full py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-sm hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 disabled:opacity-50 flex items-center justify-center gap-3"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
            Zimmetle
          </button>
        </div>
      </div>
    </div>
  );
}
