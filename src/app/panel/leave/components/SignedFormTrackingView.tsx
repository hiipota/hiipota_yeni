"use client";

import { useState, useEffect } from "react";
import { Eye } from "lucide-react";
import { clsx } from "clsx";

interface Props {
  tenantId?: string;
  onOpenDetail: (id: string) => void;
}

export default function SignedFormTrackingView({ tenantId, onOpenDetail }: Props) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWaitingForms = async () => {
    setLoading(true);
    const res = await fetch("/api/leave/requests?status=APPROVED_WAITING_FOR_FORM");
    const d = await res.json();
    setData(d.requests || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchWaitingForms();
  }, []);

  const handleConfirm = async (id: string, isCancellation: boolean) => {
    const msg = isCancellation ? "İptal formu aslı teslim alındı mı?" : "İmzalı formun aslı teslim alındı mı? Bu işlem bakiyeyi güncelleyecektir.";
    if (!confirm(msg)) return;
    
    const action = isCancellation ? "CONFIRM_CANCEL_FORM" : "CONFIRM_SIGNED_FORM";

    const res = await fetch(`/api/leave/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action })
    });

    if (res.ok) {
      alert("Form teyit edildi.");
      fetchWaitingForms();
    } else {
      const d = await res.json();
      alert(d.error || "Hata oluştu.");
    }
  };

  return (
    <div className="space-y-6">
       <div className="flex justify-between items-center px-4">
          <h3 className="text-xs font-black uppercase italic text-slate-400 tracking-widest">Islak İmzalı Formu Beklenen İşlemler</h3>
          <div className="flex gap-2">
             <div className="px-4 py-2 bg-rose-500/10 text-rose-600 rounded-xl text-[10px] font-black uppercase italic">Toplam Beklenen: {data.length}</div>
          </div>
       </div>

       <div className="bg-slate-50 dark:bg-white/5 rounded-[3rem] border border-slate-100 dark:border-white/5 overflow-hidden">
          {loading ? (
             <div className="p-20 text-center italic text-slate-400 text-xs animate-pulse">Veriler yükleniyor...</div>
          ) : data.length === 0 ? (
             <div className="p-20 text-center italic text-slate-400 text-xs">Şu an imzalı form beklenen işlem bulunmuyor.</div>
          ) : (
             <table className="w-full text-left">
                <thead>
                   <tr className="border-b border-slate-100 dark:border-white/5 bg-slate-100/50 dark:bg-white/5">
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Personel</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">İşlem / İzin Türü</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">İzin Bakiyesi</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Tarih</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic">Durum</th>
                      <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase italic text-right">İşlem</th>
                   </tr>
                </thead>
                <tbody>
                   {data.map(item => {
                     const isCancellation = item.status === "CANCELLED";
                     return (
                      <tr key={item.id} className="border-b border-slate-50 dark:border-white/5 hover:bg-white dark:hover:bg-white/5 transition-all group">
                          <td className="px-8 py-6 font-bold italic text-slate-700 dark:text-slate-300">
                            {item.employee?.firstName} {item.employee?.lastName}
                          </td>
                          <td className="px-8 py-6 text-xs font-medium italic">
                            {isCancellation ? (
                              <span className="text-red-500 font-black tracking-tight">[İPTAL] {item.leaveType?.name}</span>
                            ) : (
                              item.leaveType?.name
                            )}
                          </td>
                          <td className="px-8 py-6">
                            <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 dark:bg-indigo-500/10 px-2.5 py-1 rounded-lg italic">
                              {item.remainingBalance !== null && item.remainingBalance !== undefined ? `${item.remainingBalance} Gün` : "-"}
                            </span>
                          </td>
                          <td className="px-8 py-6 text-xs font-bold italic text-indigo-600">
                            {new Date(item.startDate).toLocaleDateString('tr-TR')}
                          </td>
                          <td className="px-8 py-6">
                            {isCancellation ? (
                              <span className="px-3 py-1 bg-red-500/10 text-red-600 rounded-full text-[9px] font-black uppercase italic">İptal Formu Bekleniyor</span>
                            ) : (
                              <span className="px-3 py-1 bg-amber-500/10 text-amber-600 rounded-full text-[9px] font-black uppercase italic">İzin Formu Bekleniyor</span>
                            )}
                          </td>
                          <td className="px-8 py-6 text-right">
                            <div className="flex justify-end gap-2">
                                <button onClick={() => onOpenDetail(item.id)} className="p-3 bg-white dark:bg-white/10 rounded-2xl border border-slate-100 dark:border-white/5 hover:border-indigo-500 transition-all shadow-sm">
                                  <Eye className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                                </button>
                                <button 
                                  onClick={() => handleConfirm(item.id, isCancellation)}
                                  className={clsx(
                                    "px-4 py-2 rounded-xl text-[9px] font-black uppercase italic transition-all text-white",
                                    isCancellation ? "bg-red-600 hover:bg-red-500" : "bg-indigo-600 hover:bg-indigo-500"
                                  )}
                                >
                                  {isCancellation ? "İptal Onay" : "İmza Alındı"}
                                </button>
                            </div>
                          </td>
                      </tr>
                     )
                   })}
                </tbody>
             </table>
          )}
       </div>
    </div>
  );
}
