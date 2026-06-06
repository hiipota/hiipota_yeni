import { useState, useEffect } from "react";
import { Loader2, History, User } from "lucide-react";

export default function AuditLogsTab() {
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    setLoading(true);
    fetch("/api/training-needs/audit-logs")
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setLogs(data);
      })
      .finally(() => setLoading(false));
  }, []);

  const getActionLabel = (action: string) => {
    switch(action) {
      case "CREATE_PERIOD": return { label: "Süreç Oluşturma", color: "bg-indigo-50 text-indigo-700" };
      case "UPDATE_PERIOD_STATUS": return { label: "Statü Değişikliği", color: "bg-amber-50 text-amber-700" };
      case "SUBMIT_RESPONSE": return { label: "Form Gönderimi", color: "bg-purple-50 text-purple-700" };
      case "APPROVE_RESPONSE": return { label: "Amir Onay/Değerlendirme", color: "bg-emerald-50 text-emerald-700" };
      default: return { label: action, color: "bg-slate-50 text-slate-700" };
    }
  };

  return (
    <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-4 text-xs text-slate-600">
      <h3 className="text-sm font-black text-slate-800 uppercase italic flex items-center gap-2">
        <History className="w-4 h-4 text-indigo-500" />
        Sistem Audit Log Kayıtları
      </h3>

      {loading ? (
        <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-indigo-600" /></div>
      ) : logs.length === 0 ? (
        <div className="text-center py-10 text-slate-400">Herhangi bir işlem log kaydı bulunmuyor.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-wider">
                <th className="pb-3 font-medium">İşlem Yapan Kullanıcı</th>
                <th className="pb-3 font-medium">İşlem Türü</th>
                <th className="pb-3 font-medium">Değişiklik Detayları</th>
                <th className="pb-3 font-medium">Tarih / Saat</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {logs.map((log) => {
                const badge = getActionLabel(log.action);
                const details = JSON.parse(log.details || '{}');
                return (
                  <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 font-bold text-slate-800 flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      {log.user ? `${log.user.firstName} ${log.user.lastName} (${log.user.username})` : 'Sistem'}
                    </td>
                    <td className="py-4">
                      <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase ${badge.color}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="py-4 text-slate-500 font-medium max-w-sm truncate">
                      {log.action === "CREATE_PERIOD" && `"${details.name}" süreci oluşturuldu.`}
                      {log.action === "UPDATE_PERIOD_STATUS" && `Süreç statüsü ${details.oldStatus} -> ${details.newStatus} olarak güncellendi.`}
                      {log.action === "SUBMIT_RESPONSE" && `Personel ${details.selectionCount} eğitim seçimi ile formunu gönderdi.`}
                      {log.action === "APPROVE_RESPONSE" && `Yönetici personel eğitim seçimlerini onayladı/güncelledi.`}
                    </td>
                    <td className="py-4 text-slate-400">
                      {new Date(log.createdAt).toLocaleString("tr-TR")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
