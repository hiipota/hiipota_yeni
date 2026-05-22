"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Bug, Copy, Check, RefreshCw, 
  Server, Send, Eye, Terminal, 
  Database, ShieldAlert, Cpu, Activity,
  Network, Search, Filter, Loader2,
  Lock
} from "lucide-react";
import { clsx } from "clsx";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

export default function DebugPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [logs, setLogs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [copied, setCopied] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [activeTab, setActiveTab] = useState<"logs" | "users">("logs");
  const [filterLevel, setFilterLevel] = useState("ALL");
  const [selectedLog, setSelectedLog] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const res = await fetch(`/api/admin/debug-logs?level=${filterLevel}`);
      if (res.ok) setLogs(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/admin/users-debug");
      if (res.ok) setUsers(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) {
      fetchLogs();
      fetchUsers();
    }
  }, [isSuperAdmin, filterLevel]);

  const toggleUserDebug = async (userId: string, currentVal: boolean) => {
    try {
      const res = await fetch("/api/admin/debug-logs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, debugEnabled: !currentVal }),
      });
      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, debugEnabled: !currentVal } : u));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const copyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(logs, null, 2)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const sendWebhook = async () => {
    if (!webhookUrl) return alert("Lütfen webhook URL girin.");
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logs }),
      });
      if (res.ok) alert("Webhook başarıyla gönderildi.");
      else alert("Webhook gönderimi başarısız oldu.");
    } catch (e) {
      alert("Hata oluştu.");
    }
  };

  if (!isSuperAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400 gap-4">
        <Lock className="w-16 h-16 text-slate-200" />
        <h2 className="text-xl font-black text-slate-400 uppercase tracking-tighter italic">Erişim Kısıtlı</h2>
        <p className="text-sm font-medium">Bu sayfa yalnızca Süper Admin yetkisine sahip kullanıcılar içindir.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="SİSTEM HATA AYIKLAMA (DEBUG)"
          subtitle="Sistem loglarını izleyin, kullanıcı sessionlarını yönetin ve webhook entegrasyonlarını test edin."
          icon={<Terminal className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-3">
              <button 
                onClick={fetchLogs}
                className="p-3 bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-xl transition-all"
              >
                <RefreshCw className={clsx("w-4 h-4", loading && "animate-spin")} />
              </button>
              <button 
                onClick={copyJSON}
                className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-black text-[10px] uppercase italic shadow-lg shadow-indigo-600/20 transition-all group"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? "Kopyalandı" : "JSON Kopyala"}</span>
              </button>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={true}
          stats={[
            {
              id: 'active_logs',
              title: 'Toplam Log',
              value: logs.length,
              subtitle: 'Son 24 Saat',
              icon: <Database className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'table'
            },
            {
              id: 'error_count',
              title: 'Hata Sayısı',
              value: logs.filter(l => l.level === 'error' || l.type === 'ERROR').length,
              subtitle: 'Kritik Durum',
              icon: <ShieldAlert className="w-5 h-5" />,
              colorClass: logs.filter(l => l.level === 'error' || l.type === 'ERROR').length > 0 ? 'bg-rose-600' : 'bg-slate-600',
              detailType: 'table'
            },
            {
              id: 'debug_users',
              title: 'Debug İzni',
              value: users.filter(u => u.debugEnabled).length,
              subtitle: 'Aktif Kullanıcı',
              icon: <Cpu className="w-5 h-5" />,
              colorClass: 'bg-amber-500',
              detailType: 'table'
            },
            {
              id: 'system_health',
              title: 'Sistem Sağlığı',
              value: '%100',
              subtitle: 'Uptime',
              icon: <Activity className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'performance',
              perfValue: 100
            }
          ]}
        />
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-slate-100/50 rounded-2xl w-fit border border-slate-100">
        <button
          onClick={() => setActiveTab("logs")}
          className={clsx(
            "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all",
            activeTab === "logs" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          SİSTEM LOGLARI
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={clsx(
            "px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all",
            activeTab === "users" ? "bg-white text-indigo-600 shadow-sm" : "text-slate-400 hover:text-slate-600"
          )}
        >
          KULLANICI İZİNLERİ
        </button>
      </div>

      {activeTab === "logs" && (
        <div className="space-y-4">
          <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div className="flex-1 w-full relative">
               <Network className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
               <input 
                 type="url" 
                 placeholder="Webhook URL ile logları dışarı aktarın (Hook.site vb.)..." 
                 value={webhookUrl}
                 onChange={(e) => setWebhookUrl(e.target.value)}
                 className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-600 transition-all"
               />
            </div>
            <button 
              onClick={sendWebhook}
              className="px-8 py-3.5 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase italic hover:bg-black transition-all shadow-lg shrink-0"
            >
              LOGLARI GÖNDER
            </button>
            <div className="md:w-64 w-full relative">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select 
                value={filterLevel}
                onChange={(e) => setFilterLevel(e.target.value)}
                className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-slate-100 rounded-2xl text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-600 appearance-none cursor-pointer"
              >
                <option value="ALL">TÜM SEVİYELER</option>
                <option value="error">HATALAR (ERROR)</option>
                <option value="DEBUG">DEBUG LOGLARI</option>
                <option value="BASIC">NORMAL</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
             <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                   <thead>
                      <tr className="bg-slate-50/50 border-b border-slate-100">
                         <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Tarih</th>
                         <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Kullanıcı / Session</th>
                         <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Seviye</th>
                         <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Veri Özeti</th>
                         <th className="px-8 py-5 text-center"></th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                      {logs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-50/50 transition-colors group">
                           <td className="px-8 py-5 whitespace-nowrap">
                              <p className="text-[11px] font-black text-slate-600">{new Date(log.createdAt).toLocaleDateString("tr-TR")}</p>
                              <p className="text-[9px] font-bold text-slate-400">{new Date(log.createdAt).toLocaleTimeString("tr-TR")}</p>
                           </td>
                           <td className="px-8 py-5">
                              <p className="text-[11px] font-black text-slate-900 uppercase italic">{log.user?.username || log.userId}</p>
                              <p className="text-[9px] font-mono text-slate-400 truncate max-w-[120px]">{log.sessionId}</p>
                           </td>
                           <td className="px-8 py-5">
                              <span className={clsx(
                                "px-3 py-1 rounded-lg text-[9px] font-black uppercase italic",
                                log.type === 'ERROR' || log.level === 'error' ? 'bg-rose-100 text-rose-700' : 
                                log.type === 'AUDIT' ? 'bg-amber-100 text-amber-700' :
                                'bg-indigo-100 text-indigo-700'
                              )}>
                                {log.type || log.level}
                              </span>
                           </td>
                           <td className="px-8 py-5 max-w-md">
                              <p className="text-[10px] font-mono text-slate-500 truncate bg-slate-50 p-2 rounded-lg border border-slate-100">
                                {log.data}
                              </p>
                           </td>
                           <td className="px-8 py-5 text-right">
                              <button 
                                onClick={() => setSelectedLog(log)}
                                className="p-3 bg-slate-50 text-slate-400 hover:bg-indigo-600 hover:text-white rounded-xl transition-all shadow-sm"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                           </td>
                        </tr>
                      ))}
                   </tbody>
                </table>
             </div>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
           <div className="p-10 border-b border-slate-100 bg-slate-50/30">
              <h3 className="text-lg font-black text-slate-900 uppercase italic tracking-tighter">Kullanıcı Bazlı Debug İzinleri</h3>
              <p className="text-xs font-medium text-slate-500 mt-1">Debug loglarının hangi kullanıcılardan toplanacağını belirleyin.</p>
           </div>
           <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                 <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100">
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Kullanıcı</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Şirket</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Rol</th>
                       <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Durum</th>
                    </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-50">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                         <td className="px-8 py-5">
                            <p className="text-sm font-black text-slate-900">{u.email}</p>
                         </td>
                         <td className="px-8 py-5">
                            <p className="text-xs font-bold text-slate-500 uppercase">{u.tenant?.name || "—"}</p>
                         </td>
                         <td className="px-8 py-5">
                            <span className="px-3 py-1 bg-slate-100 text-slate-600 text-[9px] font-black uppercase rounded-lg">
                               {u.role}
                            </span>
                         </td>
                         <td className="px-8 py-5">
                            <button 
                              onClick={() => toggleUserDebug(u.id, u.debugEnabled)}
                              className={clsx(
                                "flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase italic transition-all",
                                u.debugEnabled ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" : "bg-slate-100 text-slate-400"
                              )}
                            >
                               {u.debugEnabled ? <Check className="w-3 h-3" /> : <RefreshCw className="w-3 h-3" />}
                               {u.debugEnabled ? "DEBUG AKTİF" : "DEBUG KAPALI"}
                            </button>
                         </td>
                      </tr>
                    ))}
                 </tbody>
              </table>
           </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
           <div className="bg-white w-full max-w-4xl rounded-[4rem] shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-300">
              <div className="p-12 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                 <div>
                    <h2 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter">LOG DETAYI</h2>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">{new Date(selectedLog.createdAt).toLocaleString("tr-TR")}</p>
                 </div>
                 <button 
                  onClick={() => setSelectedLog(null)}
                  className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-slate-400 hover:text-slate-900 shadow-sm border border-slate-100 transition-all"
                 >
                    <Check className="w-6 h-6" />
                 </button>
              </div>
              <div className="flex-1 overflow-y-auto p-12 bg-white scrollbar-hide">
                 <div className="bg-slate-900 rounded-[2rem] p-8 text-indigo-400 font-mono text-xs shadow-2xl relative">
                    <div className="absolute top-4 right-6 flex gap-2">
                       <div className="w-3 h-3 rounded-full bg-rose-500" />
                       <div className="w-3 h-3 rounded-full bg-amber-500" />
                       <div className="w-3 h-3 rounded-full bg-emerald-500" />
                    </div>
                    <pre className="whitespace-pre-wrap break-all leading-relaxed">
                       {JSON.stringify(JSON.parse(selectedLog.data), null, 3)}
                    </pre>
                 </div>
              </div>
              <div className="p-10 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
                 <button 
                   onClick={() => setSelectedLog(null)}
                   className="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase italic hover:bg-black transition-all shadow-xl"
                 >
                    KAPAT
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
