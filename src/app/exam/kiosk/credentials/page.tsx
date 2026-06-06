"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Shield, User, Mail, Key, Keyboard, Loader2, AlertCircle } from "lucide-react";
import { Toaster, toast } from "react-hot-toast";

export default function KioskCredentialsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tokenFromUrl = searchParams.get("token");
  const isManualFromUrl = searchParams.get("manual") === "true";

  const [kioskToken, setKioskToken] = useState(tokenFromUrl || "");
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);

  const [terminalInfo, setTerminalInfo] = useState<any>(null);

  useEffect(() => {
    let localTerminalId = localStorage.getItem("hiipota_kiosk_terminal_id");
    if (!localTerminalId) {
      localTerminalId = `Terminal-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
      localStorage.setItem("hiipota_kiosk_terminal_id", localTerminalId);
    }

    const fingerprint = {
      terminalId: localTerminalId,
      userAgent: navigator.userAgent,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      language: navigator.language,
      platform: navigator.platform
    };
    setTerminalInfo(fingerprint);
  }, []);

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!kioskToken.trim()) {
      toast.error("Lütfen Kiosk QR kodunu giriniz.");
      return;
    }
    if (!candidateName.trim() || !candidateEmail.trim()) {
      toast.error("Adı, Soyadı ve E-posta girilmesi zorunludur.");
      return;
    }
    if (!otpCode.trim()) {
      toast.error("Lütfen geçici şifrenizi (OTP) giriniz.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(candidateEmail.trim())) {
      toast.error("Lütfen geçerli bir e-posta adresi giriniz.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/exams/kiosk/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateName: candidateName.trim(),
          candidateEmail: candidateEmail.trim(),
          code: otpCode.trim(),
          token: kioskToken.trim(),
          terminalId: terminalInfo ? `${terminalInfo.terminalId} (${terminalInfo.platform})` : "Bilinmiyor",
          manualMode: isManualFromUrl
        })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.isWaitingBreak) {
          toast.error(data.error);
          router.push(`/exam/take/${kioskToken}/break?otpId=${data.otpId || ""}`);
        } else {
          toast.error(data.error || "Doğrulama başarısız oldu.");
        }
      } else {
        toast.success("Bilgiler doğrulandı. Sınavınız başlatılıyor...");
        setTimeout(() => {
          router.push(`/exam/take/${kioskToken}?resultId=${data.resultId}`);
        }, 1500);
      }
    } catch (err) {
      toast.error("Bağlantı hatası oluştu. Lütfen tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden select-none">
      <Toaster position="top-right" />

      <div className="absolute top-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-emerald-500/10 blur-[120px]" />

      <div className="max-w-xl w-full bg-slate-900/60 backdrop-blur-xl border border-white/5 rounded-3xl p-8 md:p-10 shadow-2xl relative z-10">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 to-emerald-500" />

        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-emerald-500/10 rounded-2xl flex items-center justify-center border border-emerald-500/20 mx-auto mb-4">
            <Shield className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white mb-2">Aday Giriş Formu</h1>
          <p className="text-slate-400 text-xs max-w-sm mx-auto">
            Sınava giriş yapabilmek için lütfen kimlik bilgilerinizi ve şirket tarafından sağlanan tek kullanımlık süreli şifrenizi giriniz.
          </p>
        </div>

        <form onSubmit={handleStartExam} className="space-y-5">
          {isManualFromUrl && (
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400 font-bold block">Kiosk QR Kodu</label>
              <div className="relative">
                <Keyboard className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
                <input
                  type="text"
                  placeholder="Ekrandaki Kiosk Kodunu Girin"
                  value={kioskToken}
                  onChange={(e) => setKioskToken(e.target.value)}
                  className="w-full bg-slate-950 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold block">Adı Soyadı</label>
            <div className="relative">
              <User className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Örn: Ahmet Yılmaz"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                required
                className="w-full bg-slate-950 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold block">E-posta Adresi</label>
            <div className="relative">
              <Mail className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
              <input
                type="email"
                placeholder="Örn: ahmet@example.com"
                value={candidateEmail}
                onChange={(e) => setCandidateEmail(e.target.value)}
                required
                className="w-full bg-slate-950 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-slate-400 font-bold block">Geçici Sınav Şifresi (OTP)</label>
            <div className="relative">
              <Key className="absolute left-4 top-3.5 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Örn: XP92K1"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                required
                maxLength={8}
                className="w-full bg-slate-950 border border-white/10 rounded-xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all uppercase font-mono tracking-widest"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-6"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Doğrulanıyor...</span>
              </>
            ) : (
              <span>Sınavı Başlat</span>
            )}
          </button>
        </form>

        {terminalInfo && (
          <div className="text-[10px] text-slate-600 text-center mt-6">
            Tespit Edilen Kiosk Terminali: {terminalInfo.terminalId}
          </div>
        )}
      </div>
    </div>
  );
}
