"use client";

import { useState, useEffect } from "react";
import { Users, ExternalLink, Settings, History, Building2, User as UserIcon, Clock, LogOut } from "lucide-react";
import { clsx } from "clsx";

interface ActiveUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  role: string;
  lastSeenAt: string;
  currentPath: string;
  tenant: { name: string };
}

interface RecentLogout {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  lastLogoutAt: string;
  logoutReason: string;
  tenant: { name: string };
}

export default function ActiveUsersWidget() {
  const [data, setData] = useState<{ activeUsers: ActiveUser[], recentLogouts: RecentLogout[], totalActive: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [interval, setIntervalVal] = useState(30);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/admin/active-users");
      const d = await res.json();
      setData(d);
    } catch (e) {} finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/admin/system-settings");
      const d = await res.json();
      setIntervalVal(d.interval);
    } catch (e) {}
  };

  useEffect(() => {
    fetchData();
    fetchSettings();
    const t = setInterval(fetchData, 30000);
    return () => clearInterval(t);
  }, []);

  const updateInterval = async (val: number) => {
    try {
      await fetch("/api/admin/system-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interval: val })
      });
      setIntervalVal(val);
      setShowSettings(false);
    } catch (e) {}
  };

  return (
    <>
      <div className="bg-white dark:bg-white/5 rounded-[2.5rem] p-8 border border-slate-100 dark:border-white/5 shadow-2xl shadow-slate-200/50 dark:shadow-none relative overflow-hidden group">
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
              <Users className="w-7 h-7 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase italic tracking-tight">Sistemdeki Kullanıcılar</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase italic">Anlık Aktiflik Takibi</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setShowSettings(!showSettings)}
              className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-white/5 flex items-center justify-center text-slate-400 hover:text-indigo-500 transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button 
              onClick={() => setShowModal(true)}
              className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-500 hover:scale-110 transition-transform"
            >
              <ExternalLink className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="mt-8 flex items-end justify-between relative z-10">
          <div>
            <span className="text-5xl font-black text-slate-900 dark:text-white italic tracking-tighter">
              {loading ? "..." : data?.totalActive || 0}
            </span>
            <span className="ml-3 text-xs font-black text-emerald-500 uppercase italic">Aktif</span>
          </div>
          <div className="flex -space-x-3">
            {data?.activeUsers.slice(0, 5).map((u, i) => (
              <div key={i} className="w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[10px] font-black uppercase overflow-hidden">
                {u.firstName?.[0]}{u.lastName?.[0]}
              </div>
            ))}
            {(data?.totalActive || 0) > 5 && (
              <div className="w-10 h-10 rounded-full border-4 border-white dark:border-slate-900 bg-emerald-500 text-white flex items-center justify-center text-[10px] font-black">
                +{(data?.totalActive || 0) - 5}
              </div>
            )}
          </div>
        </div>

        {/* Settings Overlay */}
        {showSettings && (
          <div className="absolute inset-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm z-20 p-8 animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase italic">Heartbeat Ayarı</h4>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-rose-500"><History className="w-4 h-4" /></button>
            </div>
            <div className="space-y-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase italic">Güncelleme Aralığı (Saniye)</p>
              <div className="grid grid-cols-4 gap-2">
                {[10, 30, 60, 120].map((v) => (
                  <button 
                    key={v}
                    onClick={() => updateInterval(v)}
                    className={clsx(
                      "py-3 rounded-xl text-[10px] font-black transition-all",
                      interval === v ? "bg-indigo-600 text-white" : "bg-slate-100 dark:bg-white/5 text-slate-500"
                    )}
                  >
                    {v}s
                  </button>
                ))}
              </div>
              <p className="text-[9px] font-medium text-slate-400 italic">Daha uzun süre yoğun dönemlerde sistemi rahatlatır.</p>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-xl" onClick={() => setShowModal(false)} />
          <div className="relative bg-white dark:bg-slate-900 rounded-[3rem] w-full max-w-5xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-300">
            <div className="p-8 flex items-center justify-between border-b border-slate-100 dark:border-white/5 shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase italic tracking-tight">Kullanıcı Oturum Detayları</h3>
                  <p className="text-xs font-bold text-slate-400 uppercase italic">Anlık Aktif ve Son İşlemler</p>
                </div>
              </div>
              <button 
                onClick={() => setShowModal(false)}
                className="w-10 h-10 bg-slate-100 dark:bg-white/5 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"
              >
                <History className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-10 custom-scrollbar">
              {/* Online Section */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="relative w-2.5 h-2.5 flex items-center justify-center shrink-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 relative z-10" />
                    <span className="pulse-wave-ring text-emerald-500" />
                  </div>
                  <h4 className="text-[11px] font-black text-emerald-500 uppercase italic tracking-widest">Şu An Sistemde Olanlar</h4>
                </div>
                <div className="grid gap-4">
                  {data?.activeUsers.map((u) => (
                    <div key={u.id} className="bg-slate-50 dark:bg-white/5 rounded-[2rem] p-6 border border-slate-100 dark:border-white/5 flex items-center justify-between group hover:border-emerald-500/30 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-400">
                          <UserIcon className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-slate-900 dark:text-white uppercase italic">{u.firstName} {u.lastName}</span>
                            <span className="text-[10px] font-bold text-slate-400">@{u.username}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <div className="flex items-center gap-1 text-[9px] font-black text-indigo-500 uppercase italic">
                              <Building2 className="w-3 h-3" /> {u.tenant.name}
                            </div>
                            <div className="flex items-center gap-1 text-[9px] font-black text-emerald-500 uppercase italic">
                              <History className="w-3 h-3" /> {u.currentPath || "/"}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase italic">Son Görülme</p>
                        <p className="text-xs font-black text-slate-900 dark:text-white italic">
                          {new Date(u.lastSeenAt).toLocaleDateString('tr-TR')} {new Date(u.lastSeenAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  ))}
                  {data?.activeUsers.length === 0 && <p className="text-sm font-bold text-slate-400 italic text-center py-4">Şu an aktif kullanıcı yok.</p>}
                </div>
              </div>

              {/* History Section */}
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-slate-400" />
                  <h4 className="text-[11px] font-black text-slate-400 uppercase italic tracking-widest">Son Kapanan Oturumlar (24 Saat)</h4>
                </div>
                <div className="grid gap-4">
                  {data?.recentLogouts.map((u) => (
                    <div key={u.id} className="bg-white dark:bg-white/2 rounded-[2rem] p-6 border border-slate-100 dark:border-white/5 flex items-center justify-between opacity-70 hover:opacity-100 transition-all">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400">
                          <LogOut className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-slate-700 dark:text-slate-300 uppercase italic">{u.firstName} {u.lastName}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-1">
                            <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase">
                              <Building2 className="w-3 h-3" /> {u.tenant.name}
                            </div>
                            <div className={clsx(
                              "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest",
                              u.logoutReason === "MANUAL" ? "bg-slate-100 text-slate-600" : 
                              u.logoutReason === "AUTO" ? "bg-amber-100 text-amber-600" : "bg-rose-100 text-rose-600"
                            )}>
                              {u.logoutReason === "MANUAL" ? "ÇIKIŞ YAPILDI" : 
                               u.logoutReason === "AUTO" ? "OTOMATİK ÇIKIŞ" : "TARAYICI KAPATILDI"}
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-slate-400 uppercase italic">Çıkış Tarihi</p>
                        <p className="text-xs font-bold text-slate-600 dark:text-slate-400">
                          {u.lastLogoutAt ? `${new Date(u.lastLogoutAt).toLocaleDateString('tr-TR')} ${new Date(u.lastLogoutAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}` : "-"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
