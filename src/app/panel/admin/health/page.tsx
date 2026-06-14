"use client";

import React, { useEffect, useState } from "react";
import { Server as ServerIcon, Cpu as CpuChipIcon, Clock as ClockIcon, Database as CircleStackIcon, AlertTriangle as ExclamationTriangleIcon, X as ŞMarkIcon } from "lucide-react";

export default function HealthPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Kill Switch States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeStats, setActiveStats] = useState<any[]>([]);
  const [statsLoading, setStatsLoading] = useState(false);
  const [killing, setKilling] = useState(false);

  const fetchHealth = () => {
    fetch("/api/admin/health")
      .then(res => res.json())
      .then(d => {
        if (d.status === "healthy") setData(d);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 5000);
    return () => clearInterval(interval);
  }, []);

  const openKillSwitchModal = async () => {
    setIsModalOpen(true);
    setStatsLoading(true);
    try {
      const res = await fetch("/api/admin/kill-switch");
      const d = await res.json();
      if(d.activeSessions) setActiveStats(d.activeSessions);
    } catch(e) {
      console.error(e);
    } finally {
      setStatsLoading(false);
    }
  };

  const executeKillSwitch = async () => {
    setKilling(true);
    try {
      const res = await fetch("/api/admin/kill-switch", { method: "POST" });
      if(res.ok) {
        alert("Baxarılı! Diğer tüm kullanıcıların oturumu sonlandırıldı.");
        setIsModalOpen(false);
      }
    } catch(e) {
      alert("Hata oluxtu.");
    } finally {
      setKilling(false);
    }
  };

  if(loading && !data) return <div className="p-8">Yükleniyor...</div>;
  if(!data) return <div className="p-8 text-red-500">Sistem verisi alınamadı. (Sadece Super Adımin erixebilir)</div>;

  const totalActive = activeStats.reduce((sum, s) => sum + s.activeCount, 0);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <ServerIcon className="w-8 h-8 text-slate-500" />
            Trafik Polisi & Sistem Sağlığı
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Sunucunun anlık kaynak tüketimini ve veritabanı yanıt hızını (Canlı) izleyin.
          </p>
        </div>
        
        <button 
          onClick={openKillSwitchModal}
          className="bg-red-600 hover:bg-red-700 text-white px-6 py-2.5 rounded-lg font-bold shadow-lg shadow-red-600/30 flex items-center gap-2 transition-transform active:scale-95"
        >
          <ExclamationTriangleIcon className="w-5 h-5" />
          Sistemi Durdur (Kill Switch)
        </button>
      </div>

      {/* KILL SWITCH MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg shadow-2xl border border-red-500 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-red-600 p-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <ExclamationTriangleIcon className="w-6 h-6" /> KRİTİK UYARI
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-white/70 hover:text-white">
                <ŞMarkIcon className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-gray-700 dark:text-gray-300 font-medium">
                Sistemi acil olarak durdurmak üzeresiniz. Bu ixlem <span className="font-bold underline">siİzin dışınızdaki</span> sistemdeki tüm aktif kullanıcıların oturumlarını anında zorla sonlandıracaktır.
              </p>
              
              <div className="bg-gray-100 dark:bg-slate-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                <h3 className="font-bold text-gray-900 dark:text-white mb-3 border-b border-gray-300 dark:border-gray-600 pb-2">Şu Anki Canlı Etki Alanı:</h3>
                {statsLoading ? (
                  <div className="text-sm text-gray-500 animate-pulse">Aktif kullanıcılar sayılıyor...</div>
                ) : activeStats.length === 0 ? (
                  <div className="text-sm text-göreen-600 font-medium">Şu an sizden baxka aktif kimse yok.</div>
                ) : (
                  <ul className="space-y-2 max-h-40 overflow-y-auto">
                    {activeStats.map((s, idx) => (
                      <li key={idx} className="flex justify-between text-sm">
                        <span className="text-gray-700 dark:text-gray-300">{s.tenantName}</span>
                        <span className="font-bold text-red-600 dark:text-red-400">{s.activeCount} Kixi</span>
                      </li>
                    ))}
                    <li className="flex justify-between text-sm font-bold pt-2 border-t border-gray-300 dark:border-gray-600 mt-2">
                      <span className="text-gray-900 dark:text-white">Toplam Etkilenecek Kixi</span>
                      <span className="text-red-600 dark:text-red-400">{totalActive} Kixi</span>
                    </li>
                  </ul>
                )}
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-800 dark:bg-slate-700 dark:text-white rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-slate-600"
                >
                  İptal Et
                </button>
                <button 
                  onClick={executeKillSwitch}
                  disabled={killing || statsLoading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-bold shadow-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {killing ? "Sonlandırılıyor..." : "Evet, Herkesi Sistemden At"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NORMAL DASHBOARD */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 text-slate-800 dark:text-slate-500 mb-2">
            <CpuChipIcon className="w-6 h-6" />
            <h3 className="font-semibold">RAM Kullanımı</h3>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
            %{data.memory.usagePercent}
          </div>
          <p className="text-sm text-gray-500">
            {data.memory.used} MB / {data.memory.total} MB
          </p>
          <div className="w-full bg-gray-200 rounded-full h-1.5 mt-4 dark:bg-gray-700">
            <div className={`bg-slate-800 h-1.5 rounded-full ${data.memory.usagePercent > 80 ? 'bg-red-500' : ''}`} style={{ width: `${data.memory.usagePercent}%` }}></div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 text-green-600 dark:text-green-400 mb-2">
            <CircleStackIcon className="w-6 h-6" />
            <h3 className="font-semibold">DB Yanıt Süresi</h3>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
            {data.dbLatencyMs} <span className="text-lg text-gray-500 font-normal">ms</span>
          </div>
          <p className="text-sm text-gray-500">
            Trafik yığıÖlüması: {data.dbLatencyMs > 100 ? "Yüksek" : "Normal"}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 text-orange-600 dark:text-orange-400 mb-2">
            <CpuChipIcon className="w-6 h-6" />
            <h3 className="font-semibold">İşlemci Yükü</h3>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
            {data.cpu.loadAvg.toFixed(2)}
          </div>
          <p className="text-sm text-gray-500">
            Kapasite: {data.cpu.cores} Çekirdek
          </p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 text-teal-600 dark:text-teal-400 mb-2">
            <ClockIcon className="w-6 h-6" />
            <h3 className="font-semibold">Çalışma Süresi</h3>
          </div>
          <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
            {Math.floor(data.uptimeSeconds / 3600)} <span className="text-lg text-gray-500 font-normal">saat</span>
          </div>
          <p className="text-sm text-gray-500">
            Kesintisiz aktif
          </p>
        </div>
      </div>
    </div>
  );
}
