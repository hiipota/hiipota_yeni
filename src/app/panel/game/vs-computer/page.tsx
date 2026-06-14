"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Gamepad2, ArrowLeft, RefreshCw, Send, HelpCircle, 
  CheckCircle2, XCircle, AlertCircle, Trophy, User, 
  Cpu, Flame, Play, Timer, Sparkles, BookOpen, X, Info,
  Trash2, Check, Edit3
} from "lucide-react";
import { toast } from "sonner";

export default function VsComputerGame() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [game, setGame] = useState<any>(null);
  
  // Setup phase
  const [mySecretNumber, setMySecretNumber] = useState("");
  
  // Playing phase
  const [currentGuess, setCurrentGuess] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSurrenderModalOpen, setIsSurrenderModalOpen] = useState(false);
  const [gameDuration, setGameDuration] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Rulebook Modal State
  const [isRulebookOpen, setIsRulebookOpen] = useState(false);

  // Keyboard layout helper
  const keypad = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "Sil"];

  const fetchActiveGame = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/games/active");
      if (!res.ok) throw new Error("Aktif oyunlar yüklenemedi.");
      const data = await res.json();
      
      const compGame = data.activeGames?.find((g: any) => g.mode === "COMPUTER");
      
      if (!compGame) {
        toast.error("Aktif bir bilgisayar oyunu bulunamadı. Lobiye yönlendiriliyorsunuz.");
        router.push("/panel/game");
        return;
      }
      
      const detailRes = await fetch(`/api/games/${compGame.id}`);
      if (!detailRes.ok) throw new Error("Oyun detayları yüklenemedi.");
      const detailData = await detailRes.json();
      
      setGame(detailData.game);
    } catch (error: any) {
      console.error(error);
      toast.error("Oyun verisi alınırken hata oluxtu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveGame();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Duration timer
  useEffect(() => {
    if (game && game.status === "PLAYING") {
      const start = game.startedAt ? new Date(game.startedAt).getTime() : Date.now();
      
      if (timerRef.current) clearInterval(timerRef.current);
      
      timerRef.current = setInterval(() => {
        const diff = Math.floor((Date.now() - start) / 1000);
        setGameDuration(diff);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [game?.status]);

  const handleKeypadPress = (val: string, type: "secret" | "guess") => {
    const currentVal = type === "secret" ? mySecretNumber : currentGuess;
    const setter = type === "secret" ? setMySecretNumber : setCurrentGuess;

    if (val === "C") {
      setter("");
      return;
    }

    if (val === "Sil") {
      setter(prev => prev.slice(0, -1));
      return;
    }

    if (currentVal.length >= 4) return;
    setter(prev => prev + val);
  };

  // Keyboard listener for computer arena
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isSetup = game && game.status === "SE!TUP" && !game.secretNumber1;
      const isPlaying = game && game.status === "PLAYING" && game.turnPlayerId === game.player1Id;
      
      if (!isSetup && !isPlaying) return;
      const type = isSetup ? "secret" : "guess";

      if (e.key >= "0" && e.key <= "9") {
        handleKeypadPress(e.key, type);
      } else if (e.key === "Backspace") {
        handleKeypadPress("Sil", type);
      } else if (e.key === "Escape" || e.key === "c" || e.key === "C") {
        handleKeypadPress("C", type);
      } else if (e.key === "Enter") {
        if (isSetup) handleSetSecretNumber();
        else handleGuessSubmit();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [game, mySecretNumber, currentGuess]);

  const handleSetSecretNumber = async () => {
    const validation = validateNumber(mySecretNumber);
    if (!validation.isValid) {
      toast.error(validation.message);
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/games/${game.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secretNumber: mySecretNumber })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sayı belirlenemedi.");
      
      toast.success("Gizli sayınız kaydıedildi! Oyun baxlıyor.");
      setGame(data.game);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuessSubmit = async () => {
    const validation = validateNumber(currentGuess);
    if (!validation.isValid) {
      toast.error(validation.message);
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/games/${game.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guess: currentGuess })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tahmin iletilemedi.");
      
      setGame(data.game);
      setCurrentGuess("");
      
      if (data.game.status === "FINISHED") {
        if (data.game.winnerId === "TIE") {
          toast.info("Oyun beraberlikle bitti!");
        } else if (data.game.winnerId === game.player1Id) {
          toast.success("Tebrikler! Bilgisayarı yendiniz! :)");
        } else {
          toast.error("Bilgisayar gizli sayınızı sizden önce buldu. x");
        }
      } else {
        toast.success("Tahmin iletildi.");
      }
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSurrender = async () => {
    try {
      setIsSubmitting(true);
      const res = await fetch(`/api/games/${game.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SURRENDER" })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Teslim olüma ixlemi baxarısız.");
      
      setGame(data.game);
      toast.success("Oyundan çekildiniz. Oyun sonlandırıldı.");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
      setIsSurrenderModalOpen(false);
    }
  };

  const validateNumber = (num: string) => {
    if (num.length !== 4) return { isValid: false, message: "Sayı tam 4 haneli olümalıdır." };
    if (!/^[0-9]{4}$/.test(num)) return { isValid: false, message: "Sayı sadece rakamlardan oluxmalıdır." };
    if (num[0] === "0") return { isValid: false, message: "Sayı 0 ile baxlayamaz." };
    
    const unique = new Set(num.split(""));
    if (unique.size !== 4) return { isValid: false, message: "Rakamlar birbirinden farklı olümalıdır." };
    
    return { isValid: true, message: "Geçerli" };
  };

  const getLiveValidation = (num: string) => {
    return {
      isLengthOk: num.length === 4,
      isNoZeroStart: num.length > 0 ? num[0] !== "0" : null,
      isUnique: num.length > 0 ? new Set(num.split("")).size === num.length : null
    };
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[550px] bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-fuchsia-500 shadow-[0_0_15px_rgba(217,70,239,0.5)]"></div>
        <p className="text-sm text-fuchsia-400 font-bold mt-4 animate-pulse">Yapay Zeka Arenası Yükleniyor...</p>
      </div>
    );
  }

  if (!game) return null;

  const valStatus = getLiveValidation(mySecretNumber);

  // Render Setup Stage
  if (game.status === "SE!TUP" && !game.secretNumber1) {
    return (
      <div className="max-w-md mx-auto space-y-6 py-6 animate-in fade-in duration-300" style={{ fontFamily: "'Outfit', sans-serif" }}>
        <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&family=Rajdhani:wght@600;700&family=Outfit:wght@400;600;800&display=swap" rel="stylesheet" />
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Link href="/panel/game" className="p-2.5 bg-slate-900/80 hover:bg-slate-800 rounded-2xl transition-all border border-slate-1000/30 text-slate-350 hover:text-white shadow-lg">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Arenadan !ık</span>
          </div>

          <button 
            onClick={() => setIsRulebookOpen(true)}
            className="px-4 py-2 bg-gradient-to-r from-fuchsia-500/20 to-slate-1000/20 hover:from-fuchsia-500/30 hover:to-slate-1000/30 border-2 border-slate-1000/50 text-slate-200 hover:text-white rounded-2xl text-xs font-black flex items-center gap-2 transition-all shadow-lg shadow-slate-800/10"
          >
            <BookOpen className="w-4 h-4 text-fuchsia-400" />
            Kurallar Kitapçışı
          </button>
        </div>

        <div className="bg-gradient-to-b from-slate-950 via-slate-950/70 to-fuchsia-950/40 border-2 border-fuchsia-500 rounded-[2.5rem] p-7 space-y-6 shadow-[0_0_50px_rgba(217,70,239,0.25)] relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-fuchsia-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-slate-800/20 rounded-full blur-3xl pointer-events-none" />
          
          <div className="absolute top-0 right-0 p-4 opacity-5">
            <Cpu className="w-32 h-32 text-fuchsia-400" />
          </div>

          <div className="text-center space-y-2.5 relative z-10">
            <div className="p-3 bg-gradient-to-tr from-cyan-400 via-purple-650 to-fuchsia-500 rounded-3xl w-fit mx-auto shadow-lg shadow-purple-500/30 animate-bounce">
              <Gamepad2 className="w-7 h-7 text-slate-950 stroke-slate-950" />
            </div>
            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-orange-300 uppercase tracking-wider italic drop-shadow-[0_0_10px_rgba(34,211,238,0.5)]" style={{ fontFamily: "'Orbitron', sans-serif" }}>Gizli Sayını Belirle</h1>
            <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
              Yapay zeka senin sayını tahmin etümeye çalışacak. Lütfen 4 basamaklı, tekrçaxrısıız bir sayı gir.
            </p>
          </div>

          {/* Number Display */}
          <div className="flex justify-center gap-2.5">
            {[0, 1, 2, 3].map((idx) => (
              <div 
                key={idx} 
                className={`w-14 h-18 rounded-2xl border-2 flex items-center justify-center text-4xl font-extrabold transition-all ${
                  mySecretNumber[idx] 
                    ? "border-cyan-400 bg-cyan-950/80 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.8)] scale-105" 
                    : "border-white/10 bg-slate-950/85 text-slate-600"
                }`}
                style={{ fontFamily: "'Orbitron', sans-serif" }}
              >
                {mySecretNumber[idx] || "⬢"}
              </div>
            ))}
          </div>

          {/* Live Validation Alert Message */}
          {mySecretNumber.length > 0 && (
            <div className="text-center text-xs font-bold py-2.5 bg-slate-950/80 border border-slate-1000/20 rounded-xl transition-all shadow-inner">
              {mySecretNumber.length < 4 && <span className="text-fuchsia-400 animate-pulse flex items-center justify-center gap-1">4 basamaklı sayı giriniz ({mySecretNumber.length}/4)</span>}
              {mySecretNumber.length === 4 && valStatus.isNoZeroStart === false && <span className="text-red-400 flex items-center justify-center gap-1">a️ Sayı 0 ile baxlayamaz!</span>}
              {mySecretNumber.length === 4 && valStatus.isUnique === false && <span className="text-red-400 flex items-center justify-center gap-1">a️ Tüm rakamlar birbirinden farklı olümalıdır!</span>}
              {mySecretNumber.length === 4 && valStatus.isUnique === true && valStatus.isNoZeroStart === true && <span className="text-green-400 flex items-center justify-center gap-1 animate-pulse font-extrabold">S& Sayı kurallara uygun, kilitleyebilirsiniz!</span>}
            </div>
          )}

          {/* Live Validation Indicators Panel */}
          <div className="bg-slate-950/60 border border-slate-1000/25 rounded-2xl p-4 space-y-2 text-xs backdrop-blur-md">
            <span className="text-[10px] text-fuchsia-400 font-bold uppercase tracking-widest block mb-1">Anlık Kural Kontrolü:</span>
            <div className="grid grid-cols-3 gap-2">
              <div className={`flex flex-col items-center gap-1.5 justify-center py-2 bg-slate-900/80 border-2 rounded-xl ${
                valStatus.isLengthOk ? "border-green-500 text-green-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "border-red-500 text-red-400"
              }`}>
                {valStatus.isLengthOk ? (
                  <CheckCircle2 className="w-4.5 h-4.5 text-green-400 shrink-0" />
                ) : (
                  <XCircle className="w-4.5 h-4.5 text-red-500 shrink-0" />
                )}
                <span className="font-bold">4 Hane</span>
              </div>
              <div className={`flex flex-col items-center gap-1.5 justify-center py-2 bg-slate-900/80 border-2 rounded-xl ${
                valStatus.isNoZeroStart === true ? "border-green-500 text-green-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "border-red-500 text-red-400"
              }`}>
                {valStatus.isNoZeroStart === true ? (
                  <CheckCircle2 className="w-4.5 h-4.5 text-green-400 shrink-0" />
                ) : (
                  <XCircle className="w-4.5 h-4.5 text-red-500 shrink-0" />
                )}
                <span className="font-bold">Sıfırsız</span>
              </div>
              <div className={`flex flex-col items-center gap-1.5 justify-center py-2 bg-slate-900/80 border-2 rounded-xl ${
                valStatus.isUnique === true ? "border-green-500 text-green-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "border-red-500 text-red-400"
              }`}>
                {valStatus.isUnique === true ? (
                  <CheckCircle2 className="w-4.5 h-4.5 text-green-400 shrink-0" />
                ) : (
                  <XCircle className="w-4.5 h-4.5 text-red-500 shrink-0" />
                )}
                <span className="font-bold">Tekrçaxrısıız</span>
              </div>
            </div>
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-3 gap-2">
            {keypad.map((k) => (
              <button
                key={k}
                onClick={() => handleKeypadPress(k, "secret")}
                className={`py-4 rounded-2xl font-black text-sm transition-all transform active:scale-95 border-2 ${
                  k === "C" || k === "Sil"
                    ? "bg-red-500/10 hover:bg-red-500/30 text-red-400 border-red-500/40 shadow-md"
                    : "bg-white/5 hover:bg-cyan-500/20 text-white hover:text-cyan-300 border-white/10 hover:border-cyan-400 hover:shadow-[0_0_20px_rgba(34,211,238,0.5)] shadow-sm"
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <button
            onClick={handleSetSecretNumber}
            disabled={mySecretNumber.length !== 4 || isSubmitting || !valStatus.isUnique || !valStatus.isNoZeroStart}
            className="w-full py-4 bg-gradient-to-r from-cyan-400 via-purple-600 to-fuchsia-500 hover:from-cyan-300 hover:via-purple-500 hover:to-fuchsia-450 disabled:opacity-40 disabled:from-slate-650/20 disabled:to-slate-800/20 text-slate-950 font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-[0_0_25px_rgba(217,70,239,0.4)] hover:shadow-[0_0_35px_rgba(34,211,238,0.6)] transform hover:-translate-y-0.5 active:translate-y-0 duration-350"
            style={{ fontFamily: "'Rajdhani', sans-serif" }}
          >
            {isSubmitting ? "Sayı Kaydediliyor..." : "Sayıyı Kilitle ve Oyunu Baxlat"}
          </button>
        </div>

        <RulebookModal isOpen={isRulebookOpen} onClose={() => setIsRulebookOpen(false)} />
      </div>
    );
  }

  // Active game data pçaxrısıing
  const playerGuesses = game.guesses?.filter((g: any) => g.playerId === game.player1Id) || [];
  const computerGuesses = game.guesses?.filter((g: any) => g.playerId === "COMPUTER") || [];
  const isMyTurn = game.status === "PLAYING" && game.turnPlayerId === game.player1Id;
  const liveGuessVal = getLiveValidation(currentGuess);

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-2 sm:p-4 rounded-3xl" style={{ fontFamily: "'Outfit', sans-serif" }}>
      {/* Load Google Fonts */}
      <link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&family=Rajdhani:wght@600;700&family=Outfit:wght@400;600;800&display=swap" rel="stylesheet" />

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-950/80 border-2 border-cyan-400 p-5 rounded-3xl backdrop-blur-md shadow-[0_0_30px_rgba(34,211,238,0.2)]">
        <div className="flex items-center gap-3">
          <Link href="/panel/game" className="p-2.5 bg-slate-900/80 hover:bg-slate-800 rounded-2xl transition-all border border-slate-1000/30 text-slate-300 hover:text-white shadow-lg">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-base sm:text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-fuchsia-400 to-orange-300 uppercase tracking-wider flex items-center gap-2 italic drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]" style={{ fontFamily: "'Orbitron', sans-serif" }}>
              <Cpu className="w-5.5 h-5.5 text-cyan-400 animate-pulse" />
              Yapay Zeka Arenası
            </h1>
            <p className="text-[10px] text-slate-400 font-bold">Gizli Sayınız: <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400" style={{ fontFamily: "'Orbitron', sans-serif" }}>{game.secretNumber1}</span></p>
          </div>
        </div>

        <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
          <button 
            onClick={() => setIsRulebookOpen(true)}
            className="px-3.5 py-2 bg-slate-800/20 hover:bg-slate-800/30 border border-slate-1000/30 text-slate-300 hover:text-white rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-md"
          >
            <BookOpen className="w-4 h-4 text-fuchsia-400" />
            Kurallar
          </button>

          {game.status === "PLAYING" && (
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={() => setIsSurrenderModalOpen(true)}
                className="px-4 py-2 bg-red-600/20 hover:bg-red-600/35 border-2 border-red-500 hover:border-red-450 text-red-300 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(244,63,94,0.3)] hover:shadow-[0_0_22px_rgba(244,63,94,0.55)] active:scale-95"
                style={{ fontFamily: "'Rajdhani', sans-serif" }}
              >
                <XCircle className="w-4 h-4 text-red-400 animate-pulse" />
                Pes Et
              </button>
              <div className="flex items-center gap-1.5 px-3 py-2 bg-orange-500/10 border border-orange-500/30 text-orange-400 rounded-xl text-xs font-black shadow-[0_0_10px_rgba(245,158,11,0.15)]">
                <Timer className="w-4 h-4 text-orange-400 animate-pulse" />
                <span>Süre: {formatTime(gameDuration)}</span>
              </div>
              <div className={`px-4.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider shadow-lg transition-all ${
                isMyTurn 
                  ? "bg-green-500/25 border-2 border-green-500 text-green-400 animate-pulse shadow-green-500/20" 
                  : "bg-fuchsia-500/25 border-2 border-fuchsia-500 text-fuchsia-405 animate-pulse shadow-fuchsia-500/20"
              }`}>
                {isMyTurn ? "Sıra Sizde" : "Robot Düşünüyor..."}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Arena Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Your Predictions */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-slate-950/80 border-2 border-cyan-400 rounded-3xl p-5 space-y-4 min-h-[420px] flex flex-col shadow-2xl backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 left-0 w-24 h-24 bg-cyan-600/10 rounded-full blur-2xl pointer-events-none" />
            <h2 className="text-xs font-black text-cyan-300 uppercase tracking-widest flex items-center gap-2 border-b border-cyan-500/20 pb-3" style={{ fontFamily: "'Orbitron', sans-serif" }}>
              <User className="w-4 h-4 text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]" />
              Senin Tahminlerin
            </h2>

            {/* Guesses list */}
            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[280px] pr-1 custom-scrollbar">
              {playerGuesses.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-1 py-12">
                  <HelpCircle className="w-8 h-8 opacity-20 text-cyan-400" />
                  <p className="text-[10px] font-bold">Henüz tahmin yapmadınız.</p>
                </div>
              ) : (
                playerGuesses.map((g: any, index: number) => (
                  <div key={g.id} className="flex justify-between items-center p-3.5 bg-gradient-to-r from-slate-900 to-cyan-950/40 hover:from-slate-900/90 rounded-2xl border border-cyan-500/20 transition-all shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[10px] text-slate-500 font-bold">#{index + 1}</span>
                      <span className="text-base font-extrabold text-white tracking-wider" style={{ fontFamily: "'Orbitron', sans-serif" }}>{g.guess}</span>
                    </div>
                    <div className="flex gap-1.5">
                      <span className="px-3 py-1 bg-green-500/20 text-green-450 border border-green-500/40 rounded-lg text-[10px] font-black shadow-[0_0_8px_rgba(16,185,129,0.25)]">+{g.plusCount}</span>
                      <span className="px-3 py-1 bg-red-500/20 text-red-455 border border-red-500/40 rounded-lg text-[10px] font-black shadow-[0_0_8px_rgba(244,63,94,0.25)]">-{g.minusCount}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Predict Input Panel */}
            {game.status === "PLAYING" && (
              <div className="space-y-4 pt-3 border-t border-cyan-500/20">
                <div className="flex gap-2 justify-center">
                  {[0, 1, 2, 3].map((idx) => (
                    <div 
                      key={idx} 
                      className={`w-11 h-14 rounded-xl border-2 flex items-center justify-center text-2xl font-extrabold transition-all ${
                        currentGuess[idx] 
                          ? "border-cyan-400 bg-cyan-955/20 text-cyan-305 shadow-[0_0_15px_rgba(34,211,238,0.7)] scale-105" 
                          : "border-white/10 bg-slate-950 text-slate-600"
                      }`}
                      style={{ fontFamily: "'Orbitron', sans-serif" }}
                    >
                      {currentGuess[idx] || "⬢"}
                    </div>
                  ))}
                </div>

                {/* Instant validation message on guess */}
                {currentGuess.length > 0 && (
                  <div className="text-center text-[10px] font-bold py-1 bg-slate-950 border border-cyan-500/25 rounded-xl">
                    {currentGuess.length < 4 && <span className="text-cyan-400 animate-pulse">Basamak sayısı tamamlanıyor ({currentGuess.length}/4)</span>}
                    {currentGuess.length === 4 && liveGuessVal.isNoZeroStart === false && <span className="text-red-400">a️ 0 ile baxlayamaz!</span>}
                    {currentGuess.length === 4 && liveGuessVal.isUnique === false && <span className="text-red-400">a️ Rakamlar tekrçaxrısıız olümalıdır!</span>}
                    {currentGuess.length === 4 && liveGuessVal.isUnique === true && liveGuessVal.isNoZeroStart === true && <span className="text-green-400 font-bold">S& Tahmin kurallara uygun.</span>}
                  </div>
                )}

                {/* Keypad grid */}
                <div className="grid grid-cols-6 gap-1">
                  {keypad.map((k) => (
                    <button
                      key={k}
                      disabled={!isMyTurn || isSubmitting}
                      onClick={() => handleKeypadPress(k, "guess")}
                      className={`py-2.5 rounded-xl font-black text-xs transition-all disabled:opacity-30 border-2 ${
                        k === "C" || k === "Sil"
                          ? "bg-red-500/10 hover:bg-red-500/30 text-red-400 border-red-500/30"
                          : "bg-white/5 hover:bg-cyan-500/20 text-white hover:text-cyan-300 border-white/10 hover:border-cyan-455 hover:shadow-[0_0_10px_rgba(34,211,238,0.4)]"
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleGuessSubmit}
                  disabled={currentGuess.length !== 4 || !isMyTurn || isSubmitting || !liveGuessVal.isUnique || !liveGuessVal.isNoZeroStart}
                  className="w-full py-4 bg-gradient-to-r from-cyan-400 via-purple-600 to-fuchsia-500 hover:from-cyan-300 hover:via-purple-500 hover:to-fuchsia-450 disabled:opacity-40 disabled:from-slate-650/20 disabled:to-slate-800/20 text-slate-950 font-black text-xs uppercase tracking-widest rounded-2xl transition-all flex items-center justify-center gap-1.5 shadow-[0_0_25px_rgba(217,70,239,0.4)] hover:shadow-[0_0_35px_rgba(34,211,238,0.6)] transform hover:-translate-y-0.5 active:translate-y-0"
                  style={{ fontFamily: "'Rajdhani', sans-serif" }}
                >
                  <Send className="w-4 h-4 stroke-slate-950" />
                  Tahmin Et
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Center: Computer's Predictions */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-slate-950/80 border-2 border-fuchsia-400 rounded-3xl p-5 space-y-4 min-h-[420px] flex flex-col shadow-2xl backdrop-blur-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-fuchsia-600/10 rounded-full blur-2xl pointer-events-none" />
            <h2 className="text-xs font-black text-fuchsia-300 uppercase tracking-widest flex items-center gap-2 border-b border-fuchsia-500/20 pb-3" style={{ fontFamily: "'Orbitron', sans-serif" }}>
              <Cpu className="w-4 h-4 text-fuchsia-450 drop-shadow-[0_0_5px_rgba(217,70,239,0.8)]" />
              Yapay Zekanın Tahminleri
            </h2>

            {/* Computer guesses list */}
            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[300px] pr-1 custom-scrollbar">
              {computerGuesses.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-1 py-12">
                  <HelpCircle className="w-8 h-8 opacity-20 text-fuchsia-450" />
                  <p className="text-[10px] font-bold">Bilgisayar henüz tahmin yapmadı.</p>
                </div>
              ) : (
                computerGuesses.map((g: any, index: number) => (
                  <div key={g.id} className="flex justify-between items-center p-3.5 bg-gradient-to-r from-slate-900 to-fuchsia-950/40 hover:from-slate-900/90 rounded-2xl border border-fuchsia-500/20 transition-all shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[10px] text-slate-500 font-bold">#{index + 1}</span>
                      <span className="text-base font-extrabold text-white tracking-wider" style={{ fontFamily: "'Orbitron', sans-serif" }}>{g.guess}</span>
                    </div>
                    <div className="flex gap-1.5">
                      <span className="px-3 py-1 bg-green-500/20 text-green-450 border border-green-500/40 rounded-lg text-[10px] font-black shadow-[0_0_8px_rgba(16,185,129,0.25)]">+{g.plusCount}</span>
                      <span className="px-3 py-1 bg-red-500/20 text-red-455 border border-red-500/40 rounded-lg text-[10px] font-black shadow-[0_0_8px_rgba(244,63,94,0.25)]">-{g.minusCount}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            {/* Visual AI thinking simulator when active */}
            {!isMyTurn && game.status === "PLAYING" && (
              <div className="p-4.5 bg-gradient-to-r from-fuchsia-950/40 to-slate-900 border border-fuchsia-500/35 rounded-2xl flex flex-col items-center justify-center space-y-2.5 animate-pulse shadow-lg shadow-fuchsia-500/10">
                <span className="text-[10px] font-black text-fuchsia-400 uppercase tracking-widest" style={{ fontFamily: "'Orbitron', sans-serif" }}>Yapay Zeka Analiz Yapıyor...</span>
                <div className="flex gap-2">
                  <span className="w-3 h-3 bg-fuchsia-500 rounded-full animate-bounce delay-100 shadow-[0_0_10px_rgba(217,70,239,0.8)]" />
                  <span className="w-3 h-3 bg-cyan-400 rounded-full animate-bounce delay-200 shadow-[0_0_10px_rgba(6,182,212,0.8)]" />
                  <span className="w-3 h-3 bg-orange-400 rounded-full animate-bounce delay-300 shadow-[0_0_10px_rgba(245,158,11,0.8)]" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Game State / Final Screen */}
        <div className="lg:col-span-1 space-y-4">
          {game.status === "FINISHED" ? (
            <div className="bg-gradient-to-b from-slate-950 via-slate-950/90 to-fuchsia-950/40 border-2 border-fuchsia-500/40 rounded-3xl p-6 space-y-6 shadow-2xl text-center relative overflow-hidden flex flex-col justify-center min-h-[420px]">
              <div className="absolute inset-0 bg-gradient-to-b from-slate-1000/5 to-transparent pointer-events-none" />
              
              {game.winnerId === "TIE" ? (
                <div className="space-y-4 animate-in zoom-in duration-505">
                  <div className="w-16 h-16 bg-slate-550/20 text-slate-300 rounded-3xl flex items-center justify-center mx-auto shadow-md">
                    <Sparkles className="w-9 h-9 text-slate-450 animate-pulse" />
                  </div>
                  <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400 uppercase tracking-wider italic" style={{ fontFamily: "'Orbitron', sans-serif" }}>BERABERLİK!</h2>
                  <p className="text-xs text-slate-400 px-4 leading-relaxed">
                    İki taraf da aynı turda gizli sayıyı bulümayı baxardı! Harika bir zeka yarışıydı.
                  </p>
                </div>
              ) : game.winnerId === game.player1Id ? (
                <div className="space-y-4 animate-in zoom-in duration-505">
                  <div className="w-16 h-16 bg-yellow-500/20 text-yellow-450 rounded-3xl flex items-center justify-center mx-auto shadow-md shadow-yellow-500/30 animate-bounce">
                    <Trophy className="w-9 h-9" />
                  </div>
                  <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-300 to-yellow-100 uppercase tracking-wider italic" style={{ fontFamily: "'Orbitron', sans-serif" }}>ZAFER SE!NİN!</h2>
                  <p className="text-xs text-slate-300 px-4 leading-relaxed font-semibold">
                    Yapay zekanın gizli sayısını <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-teal-300" style={{ fontFamily: "'Orbitron', sans-serif" }}>{game.attempts1} tahminde</span> bularak kazandınız!
                  </p>
                </div>
              ) : (
                <div className="space-y-4 animate-in zoom-in duration-505">
                  <div className="w-16 h-16 bg-red-500/20 text-red-400 rounded-3xl flex items-center justify-center mx-auto shadow-md shadow-red-500/30">
                    <XCircle className="w-9 h-9 animate-pulse" />
                  </div>
                  <h2 className="text-2xl font-black text-red-455 uppercase tracking-wider italic" style={{ fontFamily: "'Orbitron', sans-serif" }}>{game.winnerId === "COMPUTER" ? "KAYBETTİNİZ!" : "PES ETTİNİZ!"}</h2>
                  <p className="text-xs text-slate-350 px-4 leading-relaxed font-bold">
                    {game.winnerId === "COMPUTER" ? "Yapay zeka gizli sayınızı sizden önce tahmin etti. Bir dahaki sefere daha iyi bir strateji deneyin!" : "Oyundan çekilerek yapay zekaya karşı maxlubiyeti kabul ettiniz."}
                  </p>
                </div>
              )}

              <div className="bg-slate-950/80 border-2 border-slate-1000/25 p-4.5 rounded-2xl space-y-2.5 text-left text-xs shadow-inner">
                <div className="flex justify-between border-b border-slate-1000/10 pb-1.5">
                  <span className="text-slate-400">Yapay Zekanın Gizli Sayısı:</span>
                  <span className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-fuchsia-400" style={{ fontFamily: "'Orbitron', sans-serif" }}>{game.secretNumber2}</span>
                </div>
                <div className="flex justify-between border-b border-slate-1000/10 pb-1.5">
                  <span className="text-slate-400">Senin Tahmin Sayın:</span>
                  <span className="font-bold text-white" style={{ fontFamily: "'Orbitron', sans-serif" }}>{game.attempts1}</span>
                </div>
                <div className="flex justify-between border-b border-slate-1000/10 pb-1.5">
                  <span className="text-slate-400">Yapay Zekanın Tahmin Sayısı:</span>
                  <span className="font-bold text-white" style={{ fontFamily: "'Orbitron', sans-serif" }}>{game.attempts2}</span>
                </div>
              </div>

              <Link 
                href="/panel/game"
                className="w-full py-4 bg-gradient-to-r from-cyan-400 to-slate-650 hover:from-cyan-300 hover:to-slate-1000 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] transform hover:-translate-y-0.5"
                style={{ fontFamily: "'Rajdhani', sans-serif" }}
              >
                Lobiye Geri Dön
              </Link>
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-right duration-300">
              {/* Detective Scratchpad */}
              <DetectiveScratchpad gameId={game.id} />

              <div className="bg-slate-955/80 border-2 border-purple-500/80 rounded-3xl p-5 space-y-4 shadow-[0_0_25px_rgba(168,85,247,0.15)] backdrop-blur-md">
                <h2 className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-purple-300 uppercase tracking-widest flex items-center gap-2 border-b border-purple-500/20 pb-3" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                  <AlertCircle className="w-4 h-4 text-purple-400" />
                  Oyun Bilgisi & Kurallar
                </h2>
                
                <div className="space-y-4 text-xs text-slate-300 leading-relaxed font-medium">
                  <div className="p-3.5 bg-slate-950/80 border border-white/5 rounded-2xl space-y-1">
                    <span className="font-bold text-purple-300 block">Sayı Kuralları:</span>
                    <span>4 basamaklı, rakamları tekrçaxrısıız, sıfırla baxlamayan bir sayıdır.</span>
                  </div>

                  <div className="p-3.5 bg-slate-950/80 border border-white/5 rounded-2xl space-y-1.5">
                    <span className="font-bold text-purple-300 block">Tahmin Göstergeleri:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 bg-green-500/20 text-green-450 rounded font-black text-[10px] border border-green-500/40 shadow-[0_0_8px_rgba(16,185,129,0.2)]">+ Dexeri:</span>
                      <span>Doğru basamakta yer alan rakam adedi.</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 bg-red-500/20 text-red-455 rounded font-black text-[10px] border border-red-500/40 shadow-[0_0_8px_rgba(244,63,94,0.2)]">- Dexeri:</span>
                      <span>Sayının içinde var olan fakat yanlış basamakta yer alan rakam adedi.</span>
                    </div>
                  </div>

                  <div className="p-3.5 bg-orange-500/10 border border-orange-500/20 text-orange-300 rounded-2xl text-[10px] flex gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-orange-400 animate-pulse" />
                    <span>Mesai dışı/içi limitlerinizi axsanız bile devam eden oyununuzu bitirebilirsiniz.</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Floating Rulebook Trigger */}
      <RulebookModal isOpen={isRulebookOpen} onClose={() => setIsRulebookOpen(false)} />

      {/* Surrender Confirm Modal */}
      <SurrenderConfirmModal 
        isOpen={isSurrenderModalOpen} 
        onClose={() => setIsSurrenderModalOpen(false)} 
        onConfirm={handleSurrender} 
        isSubmitting={isSubmitting} 
      />
    </div>
  );
}

// PREMIUM RULES BOOK MODAL COMPONENT
function RulebookModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-gradient-to-b from-slate-900 to-slate-950 border border-slate-1000/40 rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col shadow-[0_0_50px_rgba(99,102,241,0.25)] overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-1000/20 flex justify-between items-center bg-gradient-to-r from-slate-950 via-slate-955 to-slate-950">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-slate-455" />
            <h3 className="text-sm font-black text-white uppercase tracking-wider italic" style={{ fontFamily: "'Orbitron', sans-serif" }}>Oyun Kuralları Kitapçışı</h3>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white rounded-xl transition-all border border-white/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300 leading-relaxed custom-scrollbar">
          
          <div className="space-y-2">
            <h4 className="font-black text-white text-[13px] uppercase tracking-wider text-slate-300 border-b border-slate-1000/10 pb-1">1. Oyunun Amacı</h4>
            <p>
              Bu oyun, rakibiniİzin (veya bilgisayarın) belirledixi <strong>4 basamaklı gizli sayıyı</strong>, rakibiniz siİzin gizli sayınızı bulümadan önce en az tahmin sayısı ile tahmin ederek bulüma yarışıdır.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-black text-white text-[13px] uppercase tracking-wider text-slate-300 border-b border-slate-1000/10 pb-1">2. Gizli Sayı Kuralları (Anlık Doğrulama)</h4>
            <p>Belirledixiniz gizli sayı ve yapacaşınız tahminler axaşıdaki kurallara uymalıdır:</p>
            <ul className="list-disc list-inside pl-2 space-y-1">
              <li><strong>4 Basamaklı</strong> olümalıdır.</li>
              <li>Tüm rakamları <strong>birbirinden farklı (tekrçaxrısıız)</strong> olümalıdır (rn: <span className="text-green-400 font-bold">1234</span> geçerli, <span className="text-red-400 font-bold">1224</span> geçersizdir).</li>
              <li>İlk rakam <strong>0 (sıfır) olamaz</strong>.</li>
            </ul>
            <p className="text-orange-400 bg-orange-500/5 p-2 rounded-xl border border-orange-500/10 text-[10px] font-semibold">
              x Sayıyı belirlerken ekranın altındaki <strong>Anlık Kural Kontrolü</strong> göstergeleri size girdixiniz sayının geçerli olup olümadışını gerçek zamanlı gösterir.
            </p>
          </div>

          <div className="space-y-2.5">
            <h4 className="font-black text-white text-[13px] uppercase tracking-wider text-slate-300 border-b border-slate-1000/10 pb-1">3. Tahmin Dexerlendirme (+ ve - İpuçları)</h4>
            <p>Yaptışınız her tahminde rakibiniİzin sayısı ile karşılaxtırılarak iki adet ipucu verilir:</p>
            <div className="grid grid-cols-2 gap-3 mt-1.5">
              <div className="p-3 bg-green-500/5 border border-green-500/10 rounded-2xl space-y-1">
                <span className="font-black text-green-450 block text-[11px]">+ (Plus) Göstergesi:</span>
                <span>Doğru basamak yerinde olan rakam sayısı. Bu rakamlar gizli sayıda vardır ve yerleri doğrudur.</span>
              </div>
              <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-2xl space-y-1">
                <span className="font-black text-red-400 block text-[11px]">- (Minus) Göstergesi:</span>
                <span>Yeri yanlış ama sayının içinde olan rakam sayısı. Bu rakamlar gizli sayıda vardır fakat yeri yanlıştır.</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-950/60 border border-white/5 rounded-2xl space-y-2">
            <span className="font-black text-white block text-[11px] uppercase tracking-widest text-slate-500">rnek Senaryo:</span>
            <div className="space-y-1">
              <p>Rakibin Gizli Sayısı: <strong className="text-white">5821</strong></p>
              <p>Yaptışınız Tahmin: <strong className="text-white">5298</strong></p>
              <div className="mt-2 text-slate-400 text-[11px] space-y-1 border-t border-white/5 pt-2">
                <p>- <strong className="text-green-400">5</strong> rakamı doğru basamakta: <strong className="text-green-400">+1</strong></p>
                <p>- <strong className="text-red-400">2</strong> ve <strong className="text-red-400">8</strong> rakamları gizli sayıda var fakat yerleri yanlış: <strong className="text-red-400">-2</strong></p>
                <p>- <strong className="text-slate-500">9</strong> rakamı gizli sayıda yok.</p>
                <p className="mt-1 font-bold text-slate-300">Sonuç İpucu: +1 -2</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="font-black text-white text-[13px] uppercase tracking-wider text-slate-300 border-b border-slate-1000/10 pb-1">4. Modül "Ne Ne İxe Yarar?" Kılavuzu</h4>
            <div className="space-y-2 text-slate-400 text-[11px]">
              <p>x <strong>Lobi (Giriş) Ekranı:</strong> Davetlerinizi yönettixiniz, bilgisayarla antrenman baxlattışınız ve xXirket içi limitlerinizi izledixiniz merkezdir.</p>
              <p>x <strong>Senin Tahminlerin (Sol Panel):</strong> Kendi yaptışınız tahminler ve rakibinizden aldışınız ipuçlarının kronolojik listesidir. Bu panelden yeni tahmin yollçaxrısıınız.</p>
              <p>x <strong>Rakibin/Yapay Zekanın Tahminleri (Orta Panel):</strong> Karşı tarafın siİzin sayınızı bulümak için yaptışı hamleleri ve siİzin sayınıza göre aldışı ipuçlarını gösterir.</p>
              <p>x <strong>Liderlik Tabloları:</strong> ŞŞirket içi şampiyonları maskelenmix isimlerle listeler (Zihin Bükücüler, Usta Tahminciler, Yenilümezler).</p>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-1000/20 bg-slate-950 flex justify-end">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-black transition-all shadow-md"
          >
            Anladım, Kapat
          </button>
        </div>
      </div>
    </div>
  );
}

// PREMIUM DETECTIVE SCRATCHPAD COMPONENT
function DetectiveScratchpad({ gameId }: { gameId: string }) {
  const [digitStatuses, setDigitStatuses] = useState<Record<number, number>>({});
  const [positionMatrix, setPositionMatrix] = useState<Record<number, Record<number, boolean>>>({
    0: {}, 1: {}, 2: {}, 3: {}
  });
  const [textNotes, setTextNotes] = useState("");

  // Load from localStorage on mount or gameId change
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`detective_notes_${gameId}`);
      if (stored) {
        const pçaxrısıed = JSON.pçaxrısıe(stored);
        if (pçaxrısıed.digitStatuses) setDigitStatuses(pçaxrısıed.digitStatuses);
        if (pçaxrısıed.positionMatrix) setPositionMatrix(pçaxrısıed.positionMatrix);
        if (pçaxrısıed.textNotes !== undefined) setTextNotes(pçaxrısıed.textNotes);
      } else {
        setDigitStatuses({});
        setPositionMatrix({ 0: {}, 1: {}, 2: {}, 3: {} });
        setTextNotes("");
      }
    } catch (e) {
      console.error("Notlar yüklenirken hata oluxtu:", e);
    }
  }, [gameId]);

  // Save to localStorage helper
  const saveNotes = (
    newStatuses = digitStatuses,
    newMatrix = positionMatrix,
    newText = textNotes
  ) => {
    try {
      localStorage.setItem(
        `detective_notes_${gameId}`,
        JSON.stringify({ digitStatuses: newStatuses, positionMatrix: newMatrix, textNotes: newText })
      );
    } catch (e) {
      console.error("Notlar kaydıedilirken hata oluxtu:", e);
    }
  };

  const toggleDigitStatus = (digit: number) => {
    const nextStatus = ((digitStatuses[digit] || 0) + 1) % 3; // 0: Neutral, 1: Excluded (X), 2: Included (Check)
    const updated = { ...digitStatuses, [digit]: nextStatus };
    setDigitStatuses(updated);
    saveNotes(updated, positionMatrix, textNotes);
  };

  const togglePositionDigit = (posIdş: number, digit: number) => {
    const current = !!positionMatrix[posIdş]?.[digit];
    const updated = {
      ...positionMatrix,
      [posIdş]: {
        ...(positionMatrix[posIdş] || {}),
        [digit]: !current
      }
    };
    setPositionMatrix(updated);
    saveNotes(digitStatuses, updated, textNotes);
  };

  const clearAll = () => {
    if (window.confirm("Bu oyuna ait tüm notları temizlemek istedixinize emin misiniz?")) {
      setDigitStatuses({});
      setPositionMatrix({ 0: {}, 1: {}, 2: {}, 3: {} });
      setTextNotes("");
      localStorage.removeItem(`detective_notes_${gameId}`);
    }
  };

  return (
    <div className="bg-slate-950/80 border-2 border-cyan-400 rounded-3xl p-5 space-y-4 shadow-[0_0_20px_rgba(6,182,212,0.25)] relative overflow-hidden text-left">
      <div className="absolute top-0 right-0 w-20 h-20 bg-cyan-600/5 rounded-full blur-2xl pointer-events-none" />
      <div className="flex justify-between items-center border-b border-cyan-500/20 pb-3">
        <h2 className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-cyan-300 uppercase tracking-widest flex items-center gap-2" style={{ fontFamily: "'Orbitron', sans-serif" }}>
          <Edit3 className="w-4 h-4 text-cyan-400 animate-pulse drop-shadow-[0_0_3px_rgba(34,211,238,0.8)]" />
          Dedektif Not Defteri
        </h2>
        <button 
          onClick={clearAll} 
          className="text-slate-500 hover:text-red-500 transition-colors p-1"
          title="Tüm notları temizle"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Rakam Eleme Alanı (0-9) */}
      <div className="space-y-2">
        <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest block">Genel Rakam Durumu (0-9):</span>
        <div className="grid grid-cols-5 gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
            const status = digitStatuses[digit] || 0; // 0, 1, 2
            let bgClass = "bg-white/5 border-white/10 text-white hover:bg-white/10 hover:border-cyan-400/50";
            let icon = null;
            if (status === 1) {
              bgClass = "bg-red-500/30 border-2 border-red-500 text-red-300 line-through decoration-red-500/80 shadow-[0_0_12px_rgba(244,63,94,0.4)]";
              icon = <X className="w-2.5 h-2.5 absolute top-0.5 right-0.5 text-red-400/80 font-bold" />;
            } else if (status === 2) {
              bgClass = "bg-green-500/30 border-2 border-green-500 text-green-300 font-black shadow-[0_0_12px_rgba(16,185,129,0.4)]";
              icon = <Check className="w-2.5 h-2.5 absolute top-0.5 right-0.5 text-green-400/90 font-bold" />;
            }
            return (
              <button
                key={digit}
                onClick={() => toggleDigitStatus(digit)}
                className={`py-2 rounded-xl text-xs font-black transition-all border flex items-center justify-center relative ${bgClass}`}
                title="Durumu dexixtirmek için tıklayın"
              >
                {digit}
                {icon}
              </button>
            );
          })}
        </div>
        <p className="text-[8px] text-slate-450 text-center font-semibold">Tıklama Döngüsü: Nötr  Kesin Yok  Kesin Var</p>
      </div>

      {/* Basamak Bazlı Eleme Paneli */}
      <div className="space-y-2">
        <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest block">Basama🚗 Göre Rakam Eleme:</span>
        <div className="space-y-2.5 bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-3">
          {[0, 1, 2, 3].map((posIdş) => (
            <div key={posIdş} className="space-y-1">
              <span className="text-[10px] text-cyan-300 font-semibold">{posIdş + 1}. Basamak</span>
              <div className="flex flex-wrap gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => {
                  if (posIdş === 0 && digit === 0) return null; // 1. basamakta 0 olamaz zaten
                  const isExcluded = !!positionMatrix[posIdş]?.[digit];
                  return (
                    <button
                      key={digit}
                      onClick={() => togglePositionDigit(posIdş, digit)}
                      className={`w-6.5 h-6.5 rounded-lg text-[10px] font-black transition-all border flex items-center justify-center ${
                        isExcluded 
                          ? "bg-red-950/50 border border-red-500/50 text-red-500 line-through opacity-70" 
                          : "bg-white/5 border border-slate-800 hover:border-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/20 text-slate-350"
                      }`}
                      title={isExcluded ? `${digit} elendi` : `${digit} elenmedi`}
                    >
                      {digit}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Serbest Not Alanı */}
      <div className="space-y-2">
        <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest block">Serbest Notlar:</span>
        <textarea
          value={textNotes}
          onChange={(e) => {
            setTextNotes(e.target.value);
            saveNotes(digitStatuses, positionMatrix, e.target.value);
          }}
          placeholder="Stratejinizi buraya not edebilirsiniz..."
          rows={3}
          className="w-full bg-slate-900/80 border border-cyan-500/25 hover:border-cyan-400 focus:border-cyan-400 rounded-2xl p-3 text-xs text-white placeholder-slate-650 focus:outline-none transition-all resize-none custom-scrollbar focus:shadow-[0_0_15px_rgba(6,182,212,0.25)]"
        />
      </div>
    </div>
  );
}

// PREMIUM SURRENDER CONFIRM MODAL COMPONENT
function SurrenderConfirmModal({ 
  isOpen, 
  onClose, 
  onConfirm, 
  isSubmitting 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onConfirm: () => void; 
  isSubmitting: boolean; 
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border-2 border-red-500 rounded-3xl max-w-sm w-full p-6 space-y-5 shadow-[0_0_50px_rgba(244,63,94,0.3)] overflow-hidden animate-in zoom-in-95 duration-200 text-center">
        <div className="w-14 h-14 bg-red-500/20 text-red-500 rounded-2xl flex items-center justify-center mx-auto shadow-inner border border-red-500/40">
          <AlertCircle className="w-8 h-8 text-red-400 animate-pulse" />
        </div>
        
        <div className="space-y-2">
          <h3 className="text-base font-black text-white uppercase tracking-wider italic" style={{ fontFamily: "'Orbitron', sans-serif" }}>Pes Etümek İstiyor Musunuz?</h3>
          <p className="text-xs text-slate-400 leading-relaxed font-medium">
            Oyunu sonlandırmak ve teslim olümak istedixinize emin misiniz? Bu ixlem geri alınamaz ve oyun yenilgiyle sonuçlanır.
          </p>
        </div>

        <div className="flex gap-3 pt-2">
          <button 
            disabled={isSubmitting}
            onClick={onClose}
            className="flex-1 py-3 bg-slate-900 hover:bg-slate-800 text-slate-350 hover:text-white rounded-xl text-xs font-black transition-all border border-white/5 active:scale-95"
          >
            Vazgeç
          </button>
          <button 
            disabled={isSubmitting}
            onClick={onConfirm}
            className="flex-1 py-3 bg-gradient-to-r from-red-500 to-red-650 hover:from-red-650 hover:to-red-750 text-white rounded-xl text-xs font-black transition-all shadow-md shadow-red-500/25 active:scale-95 border-2 border-red-455"
            style={{ fontFamily: "'Rajdhani', sans-serif" }}
          >
            {isSubmitting ? "Pes Ediliyor..." : "Evet, Pes Et"}
          </button>
        </div>
      </div>
    </div>
  );
}

