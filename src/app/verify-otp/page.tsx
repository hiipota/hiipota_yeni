"use client";

import { useState, useEffect } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  ShieldCheck, Loader2, MessageSquare, 
  Mail, RefreshCw 
} from "lucide-react";

const OTP_DURATION = 180; // 3 minutes

function DevModeModal({ data, onClose }: { data: string | null, onClose: () => void }) {
  if (!data) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-slate-900 border border-indigo-500/30 rounded-3xl p-8 max-w-sm w-full shadow-2xl shadow-indigo-500/20">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-indigo-400" />
          </div>
          <h3 className="text-xl font-black text-white tracking-tight">Gelistirici Modu</h3>
        </div>
        <p className="text-slate-400 text-sm mb-6 leading-relaxed">
          Simule edilen dogrulama kodu asagidadir. Gercek ortamda bu kod SMS veya E-posta ile gonderilir.
        </p>
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 mb-6 text-center">
          <span className="text-4xl font-mono font-black text-indigo-400 tracking-[0.2em]">{data}</span>
        </div>
        <button 
          onClick={onClose}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all active:scale-95"
        >
          Anladim
        </button>
      </div>
    </div>
  );
}

export default function VerifyOtpPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [timeLeft, setTimeLeft] = useState(OTP_DURATION);
  const [otpSent, setOtpSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [devModal, setDevModal] = useState<string | null>(null);

  const sendOtp = async () => {
    if (!session?.user?.id) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: session.user.id }),
      });
      const data = await res.json();
      if (data.success) {
        setTimeLeft(OTP_DURATION);
        setOtpSent(true);
        setResendCooldown(60);
        if (data.simulated) setDevModal(data.simulated);
      } else {
        setError(data.error ?? "OTP gonderilemedi.");
      }
    } catch {
      setError("OTP gonderilirken hata olustu.");
    } finally {
      setSending(false);
    }
  };

  // Ilk yukleme
  useEffect(() => {
    if (status === "authenticated" && (session?.user as any)?.needs2FA && !otpSent) {
      sendOtp();
    }
  }, [status]);

  // Geri sayim
  useEffect(() => {
    if (!otpSent) return;
    const interval = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [otpSent]);

  // Resend cooldown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id) return;
    setLoading(true);
    setError("");

    const res = await signIn("otp-verification", {
      redirect: false,
      userId: session.user.id,
      otpCode: code,
    });

    if (res?.error) {
      setError("Gecersiz veya suresi dolmus kod. Lutfen tekrar deneyin.");
      setLoading(false);
    } else {
      router.push("/panel");
    }
  };

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const timerPct = (timeLeft / OTP_DURATION) * 100;

  const twoFactorMode = (session?.user as any)?.twoFactorMode ?? "EMAIL";

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-blue-500 opacity-10 blur-3xl" />
        <div className="absolute top-1/2 right-10 w-[500px] h-[500px] rounded-full bg-purple-600 opacity-10 blur-[120px]" />
      </div>

      <DevModeModal data={devModal} onClose={() => setDevModal(null)} />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="bg-white/8 backdrop-blur-2xl border border-white/15 rounded-3xl shadow-2xl overflow-hidden">
          <div className="h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500" />

          <div className="p-8">
            {/* Logo */}
            <div className="flex flex-col items-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-4">
                <ShieldCheck className="w-9 h-9 text-white" />
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight">Iki Faktorlu Dogrulama</h1>
              <p className="text-indigo-200/60 mt-1.5 text-xs text-center max-w-xs">
                {twoFactorMode === "SMS"
                  ? "Telefonunuza gonderilen 6 haneli kodu girin"
                  : twoFactorMode === "EMAIL"
                  ? "E-posta adresinize gonderilen 6 haneli kodu girin"
                  : "SMS veya e-posta ile gelen 6 haneli kodu girin"}
              </p>
            </div>

            {/* Gonderim Yontemi */}
            <div className="flex gap-2 mb-5">
              {(twoFactorMode === "SMS" || twoFactorMode === "BOTH") && (
                <div className="flex-1 bg-green-500/10 border border-green-500/30 rounded-xl p-2.5 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-green-400 shrink-0" />
                  <span className="text-green-300 text-xs">SMS Gonderildi</span>
                </div>
              )}
              {(twoFactorMode === "EMAIL" || twoFactorMode === "BOTH") && (
                <div className="flex-1 bg-blue-500/10 border border-blue-500/30 rounded-xl p-2.5 flex items-center gap-2">
                  <Mail className="w-4 h-4 text-blue-400 shrink-0" />
                  <span className="text-blue-300 text-xs">Mail Gonderildi</span>
                </div>
              )}
            </div>

            {/* Timer */}
            {otpSent && (
              <div className="mb-5">
                <div className="flex justify-between text-xs text-indigo-300/60 mb-1.5">
                  <span>Kod gecerlilik suresi</span>
                  <span className={timeLeft < 60 ? "text-red-400 font-bold" : ""}>
                    {String(minutes).padStart(2, "0")}:{String(seconds).padStart(2, "0")}
                  </span>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${
                      timerPct > 40 ? "bg-blue-500" : timerPct > 15 ? "bg-amber-500" : "bg-red-500"
                    }`}
                    style={{ width: `${timerPct}%` }}
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-300 px-4 py-3 rounded-xl mb-4 text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-4">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                className="w-full bg-white/5 border border-white/10 rounded-xl py-4 px-4 text-white text-center text-3xl font-black tracking-[0.4em] placeholder:text-indigo-300/20 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all font-mono"
                autoFocus
              />

              <button
                type="submit"
                disabled={loading || code.length < 6 || timeLeft === 0}
                className="w-full flex items-center justify-center py-3.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Dogrula ve Giris Yap"}
              </button>
            </form>

            {/* Tekrar gonder */}
            <div className="mt-4 text-center">
              <button
                onClick={sendOtp}
                disabled={sending || resendCooldown > 0}
                className="text-indigo-300/60 hover:text-indigo-300 text-xs transition-colors flex items-center gap-1.5 mx-auto disabled:opacity-40"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${sending ? "animate-spin" : ""}`} />
                {resendCooldown > 0 ? `Tekrar gonder (${resendCooldown}s)` : "Kodu tekrar gonder"}
              </button>
            </div>
          </div>

          <div className="border-t border-white/5 px-8 py-3 flex justify-between">
            <p className="text-indigo-200/30 text-xs">(c) {new Date().getFullYear()} Hiipota</p>
            <p className="text-indigo-200/30 text-xs">v1.0.0</p>
          </div>
        </div>
      </div>
    </div>
  );
}
