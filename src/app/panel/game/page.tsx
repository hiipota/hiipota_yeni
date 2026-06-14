"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Gamepad2, Search, Trophy, Timer, User, ShieldCheck, 
  Play, Check, X, RefreshCw, Star, Info
} from "lucide-react";
import { toast } from "sonner";

export default function GameLobby() {
  const router = useRouter();
  
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [lobbyData, setLobbyData] = useState<any>(null);
  const [statsData, setStatsData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("leaderboard"); // leaderboard, stats, history
  const [leaderboardTab, setLeaderboardTab] = useState("zihin"); // zihin, usta, yenilümez
  const [inviteLoading, setInviteLoading] = useState<string | null>(null);

  // Fetch all data
  const fetchData = async () => {
    try {
      setLoading(true);
      const resActive = await fetch("/api/games/active");
      if (resActive.ok) {
        const data = await resActive.json();
        setLobbyData(data);
      }

      const resUsers = await fetch("/api/games/invite");
      if (resUsers.ok) {
        const data = await resUsers.json();
        setUsers(data);
      }

      const resStats = await fetch("/api/games/stats");
      if (resStats.ok) {
        const data = await resStats.json();
        setStatsData(data);
      }
    } catch (error) {
      console.error("Fetch lobby error:", error);
      toast.error("Lobi verileri yüklenirken hata oluxtu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleInvite = async (opponentId: string) => {
    try {
      setInviteLoading(opponentId);
      const res = await fetch("/api/games/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opponentId })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Davet gönderilemedi.");
      }

      toast.success("Oyun daveti baxarıyla gönderildi!");
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setInviteLoading(null);
    }
  };

  const handleInviteResponse = async (gameId: string, action: "ACCEPT" | "DECLINE") => {
    try {
      const res = await fetch("/api/games/invite", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, action })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "İşlem baxarısız.");
      }

      if (action === "ACCEPT") {
        toast.success("Davet kabul edildi! Oyun baxlıyor...");
        router.push("/panel/game/vs-player/" + gameId);
      } else {
        toast.success("Davet reddedildi.");
        fetchData();
      }
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleStartComputerGame = async () => {
    try {
      const res = await fetch("/api/games/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opponentId: "COMPUTER" })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Bilgisayar oyunu baxlatılamadı.");
      }
      toast.success("Bilgisayar oyunu oluxturuldu!");
      router.push("/panel/game/vs-computer");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const filteredUsers = users.filter((u: any) => {
    const fullName = ((u.firstName || "") + " " + (u.lastName || "")).toLowerCase();
    const username = (u.username || "").toLowerCase();
    const query = searchQuery.toLowerCase();
    return fullName.includes(query) || username.includes(query);
  }).slice(0, 5);

  if (loading && !lobbyData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[500px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-fuchsia-500 shadow-[0_0_15px_rgba(217,70,239,0.5)]"></div>
        <p className="text-sm text-fuchsia-400 font-bold mt-4 animate-pulse">Lobi Yükleniyor...</p>
      </div>
    );
  }

  const limitStatus = lobbyData?.limitStatus;
  const isWork = limitStatus?.isWorkHours;
  const currentLimit = isWork ? limitStatus?.stats.work : limitStatus?.stats.nonWork;

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-500 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-3 sm:p-6 rounded-[2.5rem] shadow-[0_0_50px_rgba(99,102,241,0.15)]" style={{ fontFamily: "'Outfit', sans-serif" }}>
      {/* Load Google Fonts */}
      <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&family=Rajdhani:wght@600;700&family=Outfit:wght@400;600;800&display=swap" rel="stylesheet" />

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-950 via-purple-950/80 to-slate-950/80 border-2 border-cyan-400 rounded-3xl p-8 relative overflow-hidden shadow-[0_0_40px_rgba(34,211,238,0.25)]">
        <div className="absolute inset-0 bg-gradient-to-b from-slate-1000/10 to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-fuchsia-500/15 rounded-full blur-3xl pointer-events-none animate-pulse" />
        <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-cyan-500/15 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-orange-300 tracking-wider flex items-center gap-3 drop-shadow-[0_0_15px_rgba(217,70,239,0.4)]" style={{ fontFamily: "'Orbitron', sans-serif" }}>
              <Gamepad2 className="w-9 h-9 text-cyan-400 animate-bounce drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
              SAYI TAHMİN ARENASI
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              İx arkadaxlarınla veya bilgisayarla karşılıklı 4 basamaklı gizli sayıyı en az tahminde bulümaya çalış, hem exlen hem de zihnini gelixtir!
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={handleStartComputerGame}
              disabled={limitStatus && !limitStatus.canPlayNew}
              className="px-6 py-4 bg-gradient-to-r from-cyan-400 via-purple-600 to-fuchsia-500 hover:from-cyan-300 hover:via-purple-500 hover:to-fuchsia-450 disabled:opacity-40 text-slate-950 font-black text-xs uppercase tracking-widest shadow-[0_0_25px_rgba(217,70,239,0.4)] hover:shadow-[0_0_35px_rgba(34,211,238,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 rounded-2xl flex items-center gap-2"
              style={{ fontFamily: "'Rajdhani', sans-serif" }}
            >
              <Play className="w-4 h-4 fill-slate-950 stroke-slate-950 animate-pulse" />
              Bilgisayarla Oyna
            </button>
            <button
              onClick={fetchData}
              className="p-3.5 bg-slate-900 hover:bg-slate-800 border-2 border-cyan-400 text-cyan-400 hover:text-cyan-300 hover:shadow-[0_0_15px_rgba(34,211,238,0.4)] rounded-2xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.15)] transform active:scale-95"
              title="Yenile"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Limits & Invitations Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Limits & New Game Invite */}
        <div className="lg:col-span-1 space-y-8">
          
          {/* Daily limit status */}
          <div className="bg-slate-950/80 border-2 border-cyan-400 rounded-3xl p-6 space-y-6 shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-md">
            <h2 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-cyan-300 uppercase tracking-widest flex items-center gap-2" style={{ fontFamily: "'Orbitron', sans-serif" }}>
              <Timer className="w-5 h-5 text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]" />
              Mola & Oyun Limiti
            </h2>

            {limitStatus && (
              <div className="space-y-5">
                <div className="flex justify-between text-xs text-slate-300 bg-slate-900/80 p-3 rounded-xl border border-cyan-500/20 shadow-inner">
                  <span>Saat Dilimi:</span>
                  <span className="font-bold text-cyan-400">
                    {isWork ? "Mesai İçi" : "Mesai Dışı"} ({limitStatus.timeStr})
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Günlük Oyun Hakkı:</span>
                    <span className="font-bold text-white">{currentLimit.played} / {currentLimit.maxGames}</span>
                  </div>
                  <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden p-0.5 border border-white/5">
                    <div 
                      className="bg-gradient-to-r from-cyan-400 via-purple-500 to-fuchsia-500 h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(217,70,239,0.6)]"
                      style={{ width: Math.min(100, (currentLimit.played / currentLimit.maxGames) * 100) + "%" }}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-400">Aktif Oyun Süresi:</span>
                    <span className="font-bold text-white">{currentLimit.durationMin} dk / {currentLimit.maxDurationMin} dk</span>
                  </div>
                  <div className="w-full bg-slate-900 h-3 rounded-full overflow-hidden p-0.5 border border-white/5">
                    <div 
                      className="bg-gradient-to-r from-cyan-400 via-green-400 to-lime-400 h-full rounded-full transition-all duration-500 shadow-[0_0_10px_rgba(52,211,153,0.6)]"
                      style={{ width: Math.min(100, (currentLimit.durationMin / currentLimit.maxDurationMin) * 100) + "%" }}
                    />
                  </div>
                </div>

                {limitStatus.hasActiveGame ? (
                  <div className="bg-slate-1000/15 border border-slate-1000/40 text-slate-300 p-3.5 rounded-2xl text-[10px] sm:text-xs flex items-center gap-2 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
                    <Info className="w-4 h-4 shrink-0 text-slate-500 animate-pulse" />
                    <span>Aktif bir oyununuz bulunuyor. Sınırı axmış olsanız bile oyununuzu bitirebilirsiniz.</span>
                  </div>
                ) : (
                  !limitStatus.canPlayNew && (
                    <div className="bg-red-500/15 border border-red-500/40 text-red-455 p-3.5 rounded-2xl text-[10px] sm:text-xs flex items-center gap-2 animate-pulse shadow-[0_0_15px_rgba(244,63,94,0.15)]">
                      <Info className="w-4 h-4 shrink-0 text-red-400" />
                      <span>Süreniz veya limitiniz bitti! Yeni oyun baxlatamazsınız.</span>
                    </div>
                  )
                )}
              </div>
            )}
          </div>

          {/* Search coworker and Invite */}
          <div className="bg-slate-950/80 border-2 border-fuchsia-400 rounded-3xl p-6 space-y-6 shadow-[0_0_20px_rgba(217,70,239,0.15)] backdrop-blur-md">
            <h2 className="text-sm font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-fuchsia-300 uppercase tracking-widest flex items-center gap-2" style={{ fontFamily: "'Orbitron', sans-serif" }}>
              <Search className="w-5 h-5 text-fuchsia-450 drop-shadow-[0_0_5px_rgba(217,70,239,0.8)]" />
              İx Arkadaşını Davet Et
            </h2>

            <div className="relative">
              <input
                type="text"
                placeholder="İsim veya kullanıcı adı ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3.5 bg-slate-900 border-2 border-fuchsia-500/25 hover:border-fuchsia-400 focus:border-fuchsia-400 rounded-2xl text-xs text-white focus:outline-none placeholder-slate-500 transition-all shadow-inner focus:shadow-[0_0_15px_rgba(217,70,239,0.25)]"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            </div>

            {searchQuery && (
              <div className="space-y-2 mt-2 bg-slate-950/90 p-2.5 rounded-2xl border-2 border-fuchsia-500/35 shadow-2xl animate-in zoom-in-95 duration-150">
                {filteredUsers.length === 0 ? (
                  <p className="text-xs text-slate-500 p-2 text-center">Çalışan bulunamadı.</p>
                ) : (
                  filteredUsers.map((u: any) => (
                    <div key={u.id} className="flex items-center justify-between p-2.5 hover:bg-fuchsia-950/20 rounded-xl transition-all border border-transparent hover:border-fuchsia-550/30">
                      <div className="flex flex-col min-w-0 pr-2">
                        <span className="text-xs font-bold text-white truncate">
                          {((u.firstName || "") + " " + (u.lastName || "")).trim() || u.username}
                        </span>
                        <span className="text-[9px] text-slate-400 truncate">{u.email}</span>
                      </div>
                      <button
                        onClick={() => handleInvite(u.id)}
                        disabled={inviteLoading === u.id || (limitStatus && !limitStatus.canPlayNew)}
                        className="px-4 py-2 bg-gradient-to-r from-fuchsia-500 via-purple-600 to-slate-1000 hover:from-fuchsia-400 hover:via-purple-500 hover:to-slate-500 disabled:opacity-50 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all transform active:scale-95 shadow-[0_0_10px_rgba(217,70,239,0.3)]"
                        style={{ fontFamily: "'Rajdhani', sans-serif" }}
                      >
                        {inviteLoading === u.id ? "..." : "Davet"}
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

        </div>

        {/* Right Columns: Active games, Invites list, tabs for Leaderboards/History */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Active Invitations and Active Games */}
          {((lobbyData?.incomingInvites && lobbyData.incomingInvites.length > 0) || (lobbyData?.activeGames && lobbyData.activeGames.length > 0)) && (
            <div className="bg-slate-950/80 border-2 border-orange-400 rounded-3xl p-6 space-y-6 shadow-[0_0_20px_rgba(245,158,11,0.15)] backdrop-blur-md">
              
              {/* Incoming invites */}
              {lobbyData.incomingInvites.length > 0 && (
                <div className="space-y-3 animate-in slide-in-from-top duration-300">
                  <h3 className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-orange-300 uppercase tracking-widest flex items-center gap-1.5" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500 animate-ping" />
                    Gelen Oyun Davetleri
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {lobbyData.incomingInvites.map((invite: any) => (
                      <div key={invite.id} className="flex items-center justify-between bg-slate-900/90 border-2 border-orange-500 p-4 rounded-2xl shadow-[0_0_15px_rgba(245,158,11,0.2)]">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-orange-500 to-orange-400 flex items-center justify-center text-white font-black shadow-md shadow-orange-500/35">
                            {(invite.player1?.firstName?.charAt(0) || "?").toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-bold text-white truncate">
                              {((invite.player1?.firstName || "") + " " + (invite.player1?.lastName || "")).trim() || invite.player1?.username}
                            </span>
                            <span className="text-[9px] text-slate-400 font-medium">Seni düelloya davet ediyor!</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleInviteResponse(invite.id, "ACCEPT")}
                            className="p-2.5 bg-green-500/20 hover:bg-green-500/35 text-green-455 border border-green-500/40 rounded-xl transition-all shadow-md active:scale-95"
                            title="Kabul Et"
                          >
                            <Check className="w-4.5 h-4.5" />
                          </button>
                          <button
                            onClick={() => handleInviteResponse(invite.id, "DECLINE")}
                            className="p-2.5 bg-red-500/20 hover:bg-red-500/35 text-red-455 border border-red-500/40 rounded-xl transition-all shadow-md active:scale-95"
                            title="Reddet"
                          >
                            <X className="w-4.5 h-4.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Active games */}
              {lobbyData.activeGames.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-slate-500 uppercase tracking-widest" style={{ fontFamily: "'Orbitron', sans-serif" }}>Devam Eden Oyunlar</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {lobbyData.activeGames.map((game: any) => {
                      return (
                        <div key={game.id} className="flex items-center justify-between bg-slate-900/90 border-2 border-cyan-400 p-4 rounded-2xl shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 font-bold border border-cyan-500/30 shadow-inner">
                              <Gamepad2 className="w-5 h-5 text-cyan-400 animate-pulse" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold text-white truncate">
                                {game.mode === "COMPUTER" ? "Yapay Zeka" : (game.player2 ? (((game.player2.firstName || "") + " " + (game.player2.lastName || "")).trim() || game.player2.username) : "İx Arkadaşı")}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                Durum: {game.status === "SE!TUP" ? "Sayı Bekleniyor" : "Oyun Oynanıyor"}
                              </span>
                            </div>
                          </div>
                          <Link
                            href={game.mode === "COMPUTER" ? "/panel/game/vs-computer" : "/panel/game/vs-player/" + game.id}
                            className="px-5 py-2.5 bg-gradient-to-r from-cyan-400 to-fuchsia-500 hover:from-cyan-300 hover:to-fuchsia-400 text-slate-955 font-black rounded-xl text-xs transition-all active:scale-95 shadow-md shadow-cyan-500/20"
                            style={{ fontFamily: "'Rajdhani', sans-serif" }}
                          >
                            Oyna
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation Tabs */}
          <div className="bg-slate-950/80 border-2 border-purple-500/80 rounded-3xl p-6 space-y-6 shadow-[0_0_20px_rgba(168,85,247,0.15)] backdrop-blur-md">
            <div className="flex border-b border-purple-500/20">
              <button
                onClick={() => setActiveTab("leaderboard")}
                className={"pb-3 text-xs sm:text-sm font-black uppercase tracking-widest transition-all border-b-2 mr-6 " + (activeTab === "leaderboard" ? "border-cyan-400 text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]" : "border-transparent text-slate-500 hover:text-white")}
                style={{ fontFamily: "'Orbitron', sans-serif" }}
              >
                Liderlik Tabloları
              </button>
              <button
                onClick={() => setActiveTab("stats")}
                className={"pb-3 text-xs sm:text-sm font-black uppercase tracking-widest transition-all border-b-2 mr-6 " + (activeTab === "stats" ? "border-cyan-400 text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]" : "border-transparent text-slate-500 hover:text-white")}
                style={{ fontFamily: "'Orbitron', sans-serif" }}
              >
                İstatistiklerim
              </button>
              <button
                onClick={() => setActiveTab("history")}
                className={"pb-3 text-xs sm:text-sm font-black uppercase tracking-widest transition-all border-b-2 " + (activeTab === "history" ? "border-cyan-400 text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.6)]" : "border-transparent text-slate-500 hover:text-white")}
                style={{ fontFamily: "'Orbitron', sans-serif" }}
              >
                Son Oyunlar
              </button>
            </div>

            {/* Tab 1: Leaderboards */}
            {activeTab === "leaderboard" && (
              <div className="space-y-6">
                <div className="flex gap-2 p-1.5 bg-slate-900 border border-purple-500/25 rounded-xl w-fit">
                  <button
                    onClick={() => setLeaderboardTab("zihin")}
                    className={"px-4 py-2 text-[10px] font-black uppercase rounded-lg transition-all " + (leaderboardTab === "zihin" ? "bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white shadow-md shadow-fuchsia-500/30" : "text-slate-400 hover:text-white bg-slate-950")}
                    style={{ fontFamily: "'Rajdhani', sans-serif" }}
                  >
                    Zihin Bükücüler
                  </button>
                  <button
                    onClick={() => setLeaderboardTab("usta")}
                    className={"px-4 py-2 text-[10px] font-black uppercase rounded-lg transition-all " + (leaderboardTab === "usta" ? "bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white shadow-md shadow-fuchsia-500/30" : "text-slate-400 hover:text-white bg-slate-950")}
                    style={{ fontFamily: "'Rajdhani', sans-serif" }}
                  >
                    Usta Tahminciler
                  </button>
                  <button
                    onClick={() => setLeaderboardTab("yenilümez")}
                    className={"px-4 py-2 text-[10px] font-black uppercase rounded-lg transition-all " + (leaderboardTab === "yenilmez" ? "bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white shadow-md shadow-fuchsia-500/30" : "text-slate-400 hover:text-white bg-slate-950")}
                    style={{ fontFamily: "'Rajdhani', sans-serif" }}
                  >
                    Yenilümezler
                  </button>
                </div>

                {leaderboardTab === "zihin" && (
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <p className="text-[10px] text-slate-400 italic mb-2 font-medium">En az tahminde ve en kısa sürede kazananların sıralaması (İsimler maskelenmixtir).</p>
                    <div className="bg-slate-900/60 rounded-2xl overflow-hidden border border-purple-500/20">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-purple-500/30 text-cyan-400 bg-slate-950/80">
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Sıra</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Oyuncu</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">En İyi Derece</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Süre</th>
                          </tr>
                        </thead>
                        <tbody>
                          {!statsData?.leaderboards?.zihinBukuculer || statsData.leaderboards.zihinBukuculer.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="p-4 text-center text-slate-500 text-xs font-bold">Henüz veri yok.</td>
                            </tr>
                          ) : (
                            statsData.leaderboards.zihinBukuculer.map((s: any, idx: number) => {
                              let rankClass = "border-b border-white/5 hover:bg-white/5 transition-all";
                              if (idx === 0) rankClass += " bg-yellow-500/10 border-l-4 border-l-yellow-450";
                              else if (idx === 1) rankClass += " bg-slate-400/10 border-l-4 border-l-slate-400";
                              else if (idx === 2) rankClass += " bg-orange-700/10 border-l-4 border-l-orange-600";
                              
                              return (
                                <tr key={idx} className={rankClass}>
                                  <td className="p-3.5 font-bold text-slate-300">{idx + 1}</td>
                                  <td className="p-3.5 font-bold text-white flex items-center gap-1.5">
                                    {idx === 0 && <Trophy className="w-4 h-4 text-yellow-400 animate-bounce" />}
                                    {idx === 1 && <Trophy className="w-4 h-4 text-slate-300" />}
                                    {idx === 2 && <Trophy className="w-4 h-4 text-orange-600" />}
                                    {s.name}
                                  </td>
                                  <td className="p-3.5 text-cyan-400 font-extrabold" style={{ fontFamily: "'Orbitron', sans-serif" }}>{s.bestAttempts} Tahmin</td>
                                  <td className="p-3.5 text-slate-300 font-semibold">{s.bestDuration ? s.bestDuration + " sn" : "--"}</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {leaderboardTab === "usta" && (
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <p className="text-[10px] text-slate-400 italic mb-2 font-medium">ŞŞirket içinde en çok oyun kazanan çalışanlar (İsimler maskelenmixtir).</p>
                    <div className="bg-slate-900/60 rounded-2xl overflow-hidden border border-purple-500/20">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-purple-500/30 text-cyan-400 bg-slate-950/80">
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Sıra</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Oyuncu</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Toplam Galibiyet</th>
                          </tr>
                        </thead>
                        <tbody>
                          {!statsData?.leaderboards?.ustaTahminciler || statsData.leaderboards.ustaTahminciler.length === 0 ? (
                            <tr>
                              <td colSpan={3} className="p-4 text-center text-slate-500 text-xs font-bold">Henüz veri yok.</td>
                            </tr>
                          ) : (
                            statsData.leaderboards.ustaTahminciler.map((s: any, idx: number) => {
                              let rankClass = "border-b border-white/5 hover:bg-white/5 transition-all";
                              if (idx === 0) rankClass += " bg-yellow-500/10 border-l-4 border-l-yellow-450";
                              else if (idx === 1) rankClass += " bg-slate-400/10 border-l-4 border-l-slate-400";
                              else if (idx === 2) rankClass += " bg-orange-700/10 border-l-4 border-l-orange-600";
                              
                              return (
                                <tr key={idx} className={rankClass}>
                                  <td className="p-3.5 font-bold text-slate-300">{idx + 1}</td>
                                  <td className="p-3.5 font-bold text-white flex items-center gap-1.5">{s.name}</td>
                                  <td className="p-3.5 text-fuchsia-400 font-extrabold" style={{ fontFamily: "'Orbitron', sans-serif" }}>{s.wins} Galibiyet</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {leaderboardTab === "yenilmez" && (
                  <div className="space-y-2 animate-in fade-in duration-300">
                    <p className="text-[10px] text-slate-400 italic mb-2 font-medium">En az 3 oyun oynamış çalışanların kazanma oranları (İsimler maskelenmixtir).</p>
                    <div className="bg-slate-900/60 rounded-2xl overflow-hidden border border-purple-500/20">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-purple-500/30 text-cyan-400 bg-slate-950/80">
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Sıra</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Oyuncu</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Kazanma Oranı</th>
                            <th className="p-3.5 font-black text-[10px] uppercase tracking-wider">Toplam Oyun</th>
                          </tr>
                        </thead>
                        <tbody>
                          {!statsData?.leaderboards?.yenilmezler || statsData.leaderboards.yenilmezler.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="p-4 text-center text-slate-500 text-xs font-bold">Henüz yeterli oyun oynanmış veri yok.</td>
                            </tr>
                          ) : (
                            statsData.leaderboards.yenilmezler.map((s: any, idx: number) => {
                              let rankClass = "border-b border-white/5 hover:bg-white/5 transition-all";
                              if (idx === 0) rankClass += " bg-yellow-500/10 border-l-4 border-l-yellow-450";
                              else if (idx === 1) rankClass += " bg-slate-400/10 border-l-4 border-l-slate-400";
                              else if (idx === 2) rankClass += " bg-orange-700/10 border-l-4 border-l-orange-600";
                              
                              return (
                                <tr key={idx} className={rankClass}>
                                  <td className="p-3.5 font-bold text-slate-300">{idx + 1}</td>
                                  <td className="p-3.5 font-bold text-white flex items-center gap-1.5">{s.name}</td>
                                  <td className="p-3.5 text-orange-400 font-extrabold" style={{ fontFamily: "'Orbitron', sans-serif" }}>%{s.winRate}</td>
                                  <td className="p-3.5 text-slate-300 font-semibold">{s.total} Oyun</td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Personal Stats */}
            {activeTab === "stats" && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 animate-in fade-in duration-300">
                <div className="bg-slate-900/80 border-2 border-cyan-400/40 p-5 rounded-2xl space-y-1 shadow-inner hover:border-cyan-400 hover:shadow-[0_0_15px_rgba(6,182,212,0.25)] transition-all duration-300">
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Toplam Oyun</span>
                  <p className="text-3xl font-black text-cyan-400" style={{ fontFamily: "'Orbitron', sans-serif" }}>{statsData?.personal.playedAllTime || 0}</p>
                </div>
                <div className="bg-slate-900/80 border-2 border-green-500/45 p-5 rounded-2xl space-y-1 shadow-inner hover:border-green-400 hover:shadow-[0_0_15px_rgba(16,185,129,0.25)] transition-all duration-300">
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Galibiyet</span>
                  <p className="text-3xl font-black text-green-400" style={{ fontFamily: "'Orbitron', sans-serif" }}>{statsData?.personal.wins || 0}</p>
                </div>
                <div className="bg-slate-900/80 border-2 border-red-500/45 p-5 rounded-2xl space-y-1 shadow-inner hover:border-red-400 hover:shadow-[0_0_15px_rgba(244,63,94,0.25)] transition-all duration-300">
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Maxlubiyet</span>
                  <p className="text-3xl font-black text-red-455" style={{ fontFamily: "'Orbitron', sans-serif" }}>{statsData?.personal.losses || 0}</p>
                </div>
                <div className="bg-slate-900/80 border-2 border-slate-700/60 p-5 rounded-2xl space-y-1 shadow-inner hover:border-slate-500 hover:shadow-[0_0_15px_rgba(255,255,255,0.1)] transition-all duration-300">
                  <span className="text-[10px] text-slate-400 uppercase font-black tracking-wider">Beraberlik</span>
                  <p className="text-3xl font-black text-slate-300" style={{ fontFamily: "'Orbitron', sans-serif" }}>{statsData?.personal.ties || 0}</p>
                </div>

                <div className="bg-slate-900/80 border-2 border-fuchsia-500/45 p-5 rounded-2xl space-y-1 col-span-2 shadow-inner hover:border-fuchsia-400 hover:shadow-[0_0_20px_rgba(217,70,239,0.25)] transition-all duration-300">
                  <span className="text-[10px] text-fuchsia-400 uppercase font-black tracking-wider">En Hızlı Galibiyet Dereceniz</span>
                  <p className="text-xl font-black text-white" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                    {statsData?.personal.bestAttempts ? statsData.personal.bestAttempts + " Tahmin" : "--"}
                    {statsData?.personal.bestDuration ? " / " + statsData.personal.bestDuration + " sn" : ""}
                  </p>
                </div>

                <div className="bg-slate-900/80 border-2 border-cyan-500/45 p-5 rounded-2xl space-y-1 col-span-2 shadow-inner hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(6,182,212,0.25)] transition-all duration-300">
                  <span className="text-[10px] text-cyan-400 uppercase font-black tracking-wider">Zihin Bükücüler Sıranız</span>
                  <p className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                    {statsData?.personal.myRankZihin ? statsData.personal.myRankZihin + ". Sıradasınız" : "Sıralamaya girmek için kazanın"}
                  </p>
                </div>
              </div>
            )}

            {/* Tab 3: History */}
            {activeTab === "history" && (
              <div className="space-y-4 animate-in fade-in duration-300">
                {!lobbyData?.recentGames || lobbyData.recentGames.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6 font-bold">Henüz oynanmış oyun bulunmuyor.</p>
                ) : (
                  lobbyData.recentGames.map((game: any) => {
                    return (
                      <div key={game.id} className="flex items-center justify-between p-4 bg-slate-900/80 border-2 border-slate-1000/10 hover:border-cyan-500/40 rounded-2xl transition-all shadow-md">
                        <div className="flex items-center gap-3">
                          <div className={"w-10 h-10 rounded-xl flex items-center justify-center font-extrabold shadow-inner border " + (game.winnerId === "TIE" ? "bg-slate-800 text-slate-400 border-white/5" : (game.winnerId === statsData?.personal?.userId ? "bg-green-500/20 text-green-450 border-green-500/30 shadow-[0_0_10px_rgba(16,185,129,0.2)]" : "bg-red-500/20 text-red-400 border-red-500/30 shadow-[0_0_10px_rgba(244,63,94,0.2)]"))}>
                            {game.winnerId === "TIE" ? "B" : (game.winnerId === statsData?.personal?.userId ? "G" : "M")}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-xs font-bold text-white">
                              Oyun Modu: {game.mode === "COMPUTER" ? "Yapay Zeka" : "İx Arkadaşı"}
                            </span>
                            <span className="text-[9px] text-slate-400 font-medium">
                              Tarih: {new Date(game.endedAt || game.startedAt).toLocaleDateString("tr-TR")}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className={"text-xs font-black " + (game.winnerId === "TIE" ? "text-slate-400" : (game.winnerId === statsData?.personal?.userId ? "text-green-400" : "text-red-455"))}>
                            {game.winnerId === "TIE" ? "Beraberlik" : (game.winnerId === statsData?.personal?.userId ? "Kazandınız" : "Kaybettiniz")}
                          </span>
                          <p className="text-[10px] text-slate-450 font-bold">
                            {game.durationSeconds ? Math.round(game.durationSeconds / 60) + " dk sürdü" : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

          </div>

        </div>

      </div>

      {/* KVKK Notice footer */}
      <div className="bg-slate-955/80 border-2 border-slate-1000/30 rounded-3xl p-6 flex items-start gap-4 shadow-lg">
        <ShieldCheck className="w-6 h-6 text-fuchsia-400 shrink-0 mt-0.5 animate-pulse" />
        <div className="space-y-1">
          <h4 className="text-xs font-black text-white uppercase tracking-wider" style={{ fontFamily: "'Orbitron', sans-serif" }}>Kixisel Verilerin Korunması ve Aydınlatüma Metni</h4>
          <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
            Bu modül, xXirket içi çalışan motivasyonunu ve etkileximi artırmak amacıyla tasarlanmıştır. Oyun oynama sıklışınız, süreleriniz ve galibiyet istatistikleriniz veritabanında saklanır. ŞŞirket adminleri tüm oyun aktivitelerini raporlayabilir. Ancak, dixer personellerin siİzin ne kadar çok oyun oynadışınıza dair dedikodu yapmalarını engellemek amacıyla, genel liderlik tablolarında isminiz maskelenerek gösterilir (rn: A*** Y***) ve detaylı oynama adetleriniz ile oyun süreleriniz dixer çalışanlar ile paylaşılümaz.
          </p>
        </div>
      </div>
    </div>
  );
}



