"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Gamepad2, ArrowLeft, ShieldAlert, Settings, BarChart3, 
  Search, Users, Cpu, Clock, Trophy, Save, RefreshCw, CheckCircle2,
  Lock, AlertTriangle
} from "lucide-react";
import { toast } from "sonner";

export default function AdıminGameReports() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  
  // Data states
  const [reportData, setReportData] = useState<any>(null);
  const [settings, setSettings] = useState<any>({
    workStartHour: "09:00",
    workEndHour: "18:00",
    workMaxGames: 3,
    workMaxDurationMin: 30,
    nonWorkMaxGames: 10,
    nonWorkMaxDurationMin: 120
  });

  // UI States
  const [searchQuery, setSearchQuery] = useState("");
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const checkAuthAndFetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch stats to verify role
      const resStats = await fetch("/api/games/stats");
      if (!resStats.ok) throw new Error("Yetkilendirme kontrolü baxarısız.");
      const statsData = await resStats.json();
      
      // Let's check if the role is allowed
      const resReport = await fetch("/api/games/admin-report");
      if (resReport.status === 403 || resReport.status === 401) {
        setAuthorized(false);
        setLoading(false);
        return;
      }
      
      if (resReport.ok) {
        const data = await resReport.json();
        setReportData(data);
        setAuthorized(true);
      }

      // Fetch current settings
      const resSettings = await fetch("/api/games/admin-settings");
      if (resSettings.ok) {
        const settingsData = await resSettings.json();
        if (settingsData) {
          setSettings({
            workStartHour: settingsData.workStartHour || "09:00",
            workEndHour: settingsData.workEndHour || "18:00",
            workMaxGames: settingsData.workMaxGames ?? 3,
            workMaxDurationMin: settingsData.workMaxDurationMin ?? 30,
            nonWorkMaxGames: settingsData.nonWorkMaxGames ?? 10,
            nonWorkMaxDurationMin: settingsData.nonWorkMaxDurationMin ?? 120
          });
        }
      }
    } catch (error) {
      console.error("Fetch admin data error:", error);
      setAuthorized(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuthAndFetchData();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSavingSettings(true);
      const res = await fetch("/api/games/admin-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ayarlar kaydıedilemedi.");
      
      toast.success("Mola dostu limit ayarları baxarıyla güncellendi!");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSettingChange = (field: string, value: any) => {
    setSettings((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "PENDING": return "Davet Edildi";
      case "DECLINED": return "Reddedildi";
      case "SE!TUP": return "Sayı Belirleniyor";
      case "PLAYING": return "Oynanıyor";
      case "FINISHED": return "Tamamlandı";
      default: return status;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950/60">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-fuchsia-500 shadow-[0_0_15px_rgba(217,70,239,0.4)]"></div>
        <p className="text-sm text-fuchsia-400 font-bold mt-4 animate-pulse">Yönetici paneli yükleniyor...</p>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-6 animate-in fade-in duration-300">
        <div className="bg-red-500/10 border-2 border-red-500/30 rounded-3xl p-8 space-y-6 shadow-2xl">
          <ShieldAlert className="w-16 h-16 text-red-500 mx-auto animate-pulse" />
          <h2 className="text-xl font-black text-white uppercase tracking-wider">Yetkisiz Erixim</h2>
          <p className="text-xs text-slate-350 px-4 leading-relaxed">
            Bu sayfa yalnızca ŞŞirket Yöneticileri, İK Yöneticileri ve Süper Adıminlerin eriximine açıktır. Lütfen lobiye veya ana sayfaya geri dönün.
          </p>
          <Link href="/panel/game" className="inline-block px-6 py-3.5 bg-gradient-to-r from-fuchsia-500 to-slate-1000 hover:from-fuchsia-600 hover:to-slate-800 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-slate-800/20 active:scale-95">
            Lobiye Geri Dön
          </Link>
        </div>
      </div>
    );
  }

  // Filter logs based on player names
  const filteredGames = reportData?.games?.filter((game: any) => {
    const p1Name = ((game.player1?.firstName || "") + " " + (game.player1?.lastName || "") + " " + (game.player1?.username || "")).toLowerCase();
    const p2Name = game.mode === "COMPUTER" 
      ? "bilgisayar" 
      : ((game.player2?.firstName || "") + " " + (game.player2?.lastName || "") + " " + (game.player2?.username || "")).toLowerCase();
    
    const query = searchQuery.toLowerCase();
    return p1Name.includes(query) || p2Name.includes(query);
  }) || [];

  const summary = reportData?.summary || {
    totalGames: 0,
    totalVSComputer: 0,
    totalVSPlayer: 0,
    completedGamesCount: 0,
    avgDurationMin: 0
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-500 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950/20 p-3 sm:p-6 rounded-[2.5rem]">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-950/60 border border-slate-1000/30 p-5 rounded-3xl backdrop-blur-md shadow-[0_0_30px_rgba(99,102,241,0.1)]">
        <div className="flex items-center gap-3">
          <Link href="/panel/game" className="p-2.5 bg-slate-900/85 hover:bg-slate-800 rounded-2xl transition-all border border-slate-1000/30 text-slate-300 hover:text-white shadow-lg active:scale-95">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-sm sm:text-base font-black text-transparent bg-clip-text bg-gradient-to-r from-fuchsia-400 to-slate-500 uppercase tracking-wider flex items-center gap-2 italic">
              <Settings className="w-6 h-6 text-fuchsia-400 animate-pulse" />
              OYUN AYARLARI & RAPORLAR
            </h1>
            <p className="text-[10px] text-slate-450">ŞŞirket içi sayı tahmin oyunu aktiviteleri ve mesai mola limit yönetimi.</p>
          </div>
        </div>

        <button 
          onClick={checkAuthAndFetchData}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border-2 border-slate-1000/30 text-fuchsia-400 hover:text-fuchsia-350 rounded-2xl transition-all flex items-center gap-2 text-xs font-black uppercase tracking-wider shadow-md transform active:scale-95"
        >
          <RefreshCw className="w-4 h-4 animate-spin-slow" />
          Yenile
        </button>
      </div>

      {/* Analytics Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="bg-slate-950/60 border border-slate-1000/20 p-5 rounded-3xl space-y-2 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-slate-1000/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest block">Toplam Oyun</span>
          <div className="flex justify-between items-end">
            <p className="text-3xl font-black text-white">{summary.totalGames}</p>
            <Gamepad2 className="w-5 h-5 text-slate-500 opacity-60 mb-1" />
          </div>
        </div>
        <div className="bg-slate-950/60 border border-slate-1000/20 p-5 rounded-3xl space-y-2 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-fuchsia-500/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest block">Robot Arenası</span>
          <div className="flex justify-between items-end">
            <p className="text-3xl font-black text-white">{summary.totalVSComputer}</p>
            <Cpu className="w-5 h-5 text-fuchsia-400 opacity-60 mb-1" />
          </div>
        </div>
        <div className="bg-slate-950/60 border border-slate-1000/20 p-5 rounded-3xl space-y-2 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-slate-1000/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest block">Çalışan Düelloları</span>
          <div className="flex justify-between items-end">
            <p className="text-3xl font-black text-white">{summary.totalVSPlayer}</p>
            <Users className="w-5 h-5 text-slate-500 opacity-60 mb-1" />
          </div>
        </div>
        <div className="bg-slate-950/60 border border-slate-1000/20 p-5 rounded-3xl space-y-2 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-16 h-16 bg-orange-500/5 rounded-full blur-xl pointer-events-none" />
          <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest block">Ortalama Süre</span>
          <div className="flex justify-between items-end">
            <p className="text-3xl font-black text-white">{summary.avgDurationMin} <span className="text-xs font-bold text-slate-400">dk</span></p>
            <Clock className="w-5 h-5 text-orange-500 opacity-60 mb-1" />
          </div>
        </div>
      </div>

      {/* Settings Form & Detailed Activity Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Settings Panel */}
        <div className="lg:col-span-1">
          <div className="bg-slate-950/60 border border-slate-1000/20 rounded-3xl p-6 space-y-6 backdrop-blur-md shadow-2xl">
            <h2 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-300 uppercase tracking-wider flex items-center gap-2 border-b border-slate-1000/20 pb-3">
              <Settings className="w-5 h-5 text-slate-500" />
              Mola Dostu Oyun Limitleri
            </h2>

            <form onSubmit={handleSaveSettings} className="space-y-6">
              {/* Working Hours Settings */}
              <div className="space-y-4">
                <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-slate-500 rounded-full animate-pulse" />
                  Mesai Saatleri İçi
                </h3>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Baxlangıç Saati</label>
                    <input
                      type="text"
                      placeholder="09:00"
                      value={settings.workStartHour}
                      onChange={(e) => handleSettingChange("workStartHour", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-slate-1000 placeholder-slate-600 shadow-inner"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Bitiş Saati</label>
                    <input
                      type="text"
                      placeholder="18:00"
                      value={settings.workEndHour}
                      onChange={(e) => handleSettingChange("workEndHour", e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-slate-1000 placeholder-slate-600 shadow-inner"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Günlük Maksimum Oyun Sayısı</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.workMaxGames}
                    onChange={(e) => handleSettingChange("workMaxGames", pçaxrısıeInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-slate-1000 shadow-inner"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Maksimum Süre Limiti (Dakika)</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.workMaxDurationMin}
                    onChange={(e) => handleSettingChange("workMaxDurationMin", pçaxrısıeInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-slate-1000 shadow-inner"
                    required
                  />
                </div>
              </div>

              {/* Non-working Hours Settings */}
              <div className="space-y-4 pt-4 border-t border-slate-1000/20">
                <h3 className="text-xs font-black text-fuchsia-300 uppercase tracking-widest flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-fuchsia-400 rounded-full animate-pulse" />
                  Mesai Saatleri Dışı
                </h3>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Günlük Maksimum Oyun Sayısı</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.nonWorkMaxGames}
                    onChange={(e) => handleSettingChange("nonWorkMaxGames", pçaxrısıeInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-slate-1000 shadow-inner"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Maksimum Süre Limiti (Dakika)</label>
                  <input
                    type="number"
                    min="0"
                    value={settings.nonWorkMaxDurationMin}
                    onChange={(e) => handleSettingChange("nonWorkMaxDurationMin", pçaxrısıeInt(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-slate-900 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-slate-1000 shadow-inner"
                    required
                  />
                </div>
              </div>

              {/* Informative alerts */}
              <div className="bg-slate-1000/10 border border-slate-1000/20 p-3.5 rounded-2xl text-[10px] text-slate-300 flex gap-2 shadow-inner">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-fuchsia-400" />
                <span>Mesai saat aralıkları standart GMT+3 saat dilimine göre dexerlendirilir. Belirtilen limitler aşıldışında kullanıcı yeni oyun baxlatamaz.</span>
              </div>

              <button
                type="submit"
                disabled={isSavingSettings}
                className="w-full py-3.5 bg-gradient-to-r from-fuchsia-500 via-purple-600 to-slate-1000 hover:from-fuchsia-600 hover:via-purple-700 hover:to-slate-800 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-fuchsia-500/25 active:scale-95 transform"
              >
                <Save className="w-4 h-4" />
                {isSavingSettings ? "Kaydediliyor..." : "Limit Ayarlarını Kaydet"}
              </button>
            </form>
          </div>
        </div>

        {/* Detailed Logs Tab */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-slate-950/60 border border-slate-1000/20 rounded-3xl p-6 space-y-6 backdrop-blur-md min-h-[500px] flex flex-col shadow-2xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-1000/15 pb-3">
              <h2 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-fuchsia-300 uppercase tracking-wider flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-fuchsia-400" />
                ŞŞirket İçi Oyun Aktivite Günlüşü
              </h2>

              <div className="relative w-full sm:w-64">
                <input
                  type="text"
                  placeholder="Personel ismi ara..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-900 border border-white/5 focus:border-fuchsia-500/50 rounded-xl text-xs text-white focus:outline-none placeholder-slate-500 shadow-inner"
                />
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
              </div>
            </div>

            {/* Logs Table */}
            <div className="flex-1 overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-1000/10 text-slate-400 bg-slate-950/80 font-bold">
                    <th className="p-3 font-black text-[10px] uppercase">Oyuncu 1</th>
                    <th className="p-3 font-black text-[10px] uppercase">Oyuncu 2</th>
                    <th className="p-3 font-black text-[10px] uppercase">Mod</th>
                    <th className="p-3 font-black text-[10px] uppercase">Durum</th>
                    <th className="p-3 font-black text-[10px] uppercase">Tahmin / Süre</th>
                    <th className="p-3 font-black text-[10px] uppercase">Kazanan</th>
                    <th className="p-3 font-black text-[10px] uppercase">Baxlangıç</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGames.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-500 text-xs">Arama kriterlerine uygun oyun aktivitesi bulunamadı.</td>
                    </tr>
                  ) : (
                    filteredGames.map((game: any) => {
                      const p1Name = game.player1 ? (((game.player1.firstName || "") + " " + (game.player1.lastName || "")).trim() || game.player1.username) : "Bilinmiyor";
                      const p2Name = game.mode === "COMPUTER" 
                        ? "x Bilgisayar" 
                        : (game.player2 ? (((game.player2.firstName || "") + " " + (game.player2.lastName || "")).trim() || game.player2.username) : "İx Arkadaşı");

                      let winnerName = "--";
                      if (game.status === "FINISHED") {
                        if (game.winnerId === "TIE") {
                          winnerName = "Beraberlik";
                        } else if (game.winnerId === game.player1Id) {
                          winnerName = p1Name;
                        } else if (game.winnerId === game.player2Id || game.winnerId === "COMPUTER") {
                          winnerName = game.mode === "COMPUTER" ? "Bilgisayar" : p2Name;
                        }
                      }

                      return (
                        <tr key={game.id} className="border-b border-white/5 hover:bg-white/5 transition-all text-slate-300">
                          <td className="p-3 font-bold text-white max-w-[120px] truncate">{p1Name}</td>
                          <td className="p-3 font-bold text-white max-w-[120px] truncate">{p2Name}</td>
                          <td className="p-3 text-[10px] uppercase tracking-wider">{game.mode === "COMPUTER" ? "Robot" : "Arkadaş"}</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold ${
                              game.status === "FINISHED" 
                                ? "bg-green-500/20 text-green-400 border border-green-500/30" 
                                : game.status === "PLAYING"
                                  ? "bg-slate-1000/20 text-slate-500 border border-slate-1000/30 animate-pulse"
                                  : "bg-slate-800 text-slate-400 border border-white/5"
                            }`}>
                              {getStatusText(game.status)}
                            </span>
                          </td>
                          <td className="p-3">
                            {game.status === "FINISHED" ? (
                              <div className="flex flex-col text-[10px]">
                                <span className="font-bold text-white">{game.attempts1} / {game.attempts2} Tahmin</span>
                                <span className="text-slate-500">{game.durationSeconds ? formatTime(game.durationSeconds) : "--"}</span>
                              </div>
                            ) : (
                              "--"
                            )}
                          </td>
                          <td className="p-3 font-bold text-slate-300 max-w-[120px] truncate">{winnerName}</td>
                          <td className="p-3 text-[10px] text-slate-500">
                            {new Date(game.startedAt || game.createdAt).toLocaleString("tr-TR", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

