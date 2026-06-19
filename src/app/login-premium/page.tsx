"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Loader2, ShieldCheck, ChevronRight, Eye, EyeOff, Sparkles, Fingerprint } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function PremiumLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mascotMessage, setMascotMessage] = useState("Sisteme giriş yapmaya hazır mısınız?");
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ x: e.clientŞ, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMascotMessage("Bilgilerinizi kontrol ediyorum, bir saniye...");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        setError("E-posta veya şifreniz hatalı görünüyor. Tekrar dener misiniz?");
        setMascotMessage("Hmm, bilgilerde ufak bir hata var gibi.");
      } else {
        setMascotMessage("Harika! Güvenli bağlantı kuruldu, panele alınıyorsunuz.");
        router.push("/panel");
      }
    } catch (err) {
      setError("Giriş sırasında beklenmeyen bir teknik hata oluştu.");
      setMascotMessage("Beklenmedik bir sorun oluştu, lütfen daha sonra tekrar deneyin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-950 overflow-hidden flex items-center justify-center font-sans selection:bg-indigo-500/30">
      
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div 
          className="absolute w-[800px] h-[800px] bg-indigo-500/10 rounded-full blur-[120px] mix-blend-screen pointer-events-none transition-transform duration-75 ease-out"
          style={{ transform: `translate(${mousePos.x - 400}px, ${mousePos.y - 400}px)` }}
        />
        
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-violet-600/20 blur-[150px] rounded-full animate-pulse" style={{ animationDuration: '8s' }} />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-fuchsia-600/20 blur-[150px] rounded-full animate-pulse" style={{ animationDuration: '12s', animationDelay: '2s' }} />
        <div className="absolute top-[40%] right-[20%] w-[30%] h-[30%] bg-blue-600/20 blur-[100px] rounded-full animate-pulse" style={{ animationDuration: '10s' }} />
        
        <div className="absolute inset-0 opacity-[0.03] mix-blend-overlay" style={{ backgroundImage: 'url("https://grainy-gradients.vercel.app/noise.svg")' }} />
      </div>

      <div className="relative z-10 w-full max-w-6xl px-6 py-12 flex flex-col lg:flex-row items-center justify-between gap-12 xl:gap-24">
        
        <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left animate-in fade-in slide-in-from-left-8 duration-1000">
          
          <div className="relative group mb-12">
            <div className="absolute -inset-8 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-full blur-2xl opacity-20 group-hover:opacity-40 transition-opacity duration-700 animate-spin-slow"></div>
            
            <div className="relative p-2 bg-white/5 backdrop-blur-xl rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden transform group-hover:scale-105 transition-all duration-500">
              <Image 
                src="/mascot.jpg" 
                alt="Hiipota Mascot" 
                width={160} 
                height={160} 
                className="relative z-10 rounded-[2rem] object-cover"
                priority
              />
              <div className="absolute inset-0 border border-white/20 rounded-[2.5rem] pointer-events-none mix-blend-overlay"></div>
            </div>

            <div className="absolute bottom-[calc(100%+24px)] left-1/2 -translate-x-1/2 w-max max-w-[260px] z-50 pointer-events-none animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="bg-slate-900/90 backdrop-blur-2xl border border-white/10 p-4 rounded-3xl shadow-[0_0_40px_rgba(0,0,0,0.5)] relative">
                <div className="absolute -inset-0.5 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-3xl blur-sm -z-10"></div>
                <div className="flex items-start gap-3">
                  <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                  <p className="text-[13px] text-slate-200 font-medium leading-relaxed">
                    {mascotMessage}
                  </p>
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-slate-900/90 border-r border-b border-white/10 transform rotate-45"></div>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-5xl lg:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-200 to-slate-500 tracking-tight">
              Hiipota <span className="text-indigo-500">.</span>
            </h1>
            <p className="text-slate-400 text-sm lg:text-base font-medium max-w-sm">
              Geleceğin Yönetim Destek Platformu. Operasyonlarınızı tek merkezden, güvenle ve yapay zeka gücüyle yönetin.
            </p>
          </div>
        </div>

        <div className="w-full max-w-[420px] animate-in fade-in slide-in-from-right-8 duration-1000 delay-150">
          <div className="relative group/card">
            <div className="absolute -inset-1 bg-gradient-to-br from-indigo-500/30 via-transparent to-fuchsia-500/30 rounded-[3rem] blur-xl opacity-50 group-hover/card:opacity-100 transition-opacity duration-700"></div>
            
            <div className="relative bg-slate-950/40 backdrop-blur-3xl border border-white/10 p-10 rounded-[2.5rem] shadow-2xl overflow-hidden">
              
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-50"></div>

              {loading && (
                <div className="absolute top-0 left-0 right-0 h-1 overflow-hidden bg-slate-900">
                  <div className="w-full h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 animate-pulse"></div>
                </div>
              )}

              <div className="mb-10 text-center">
                <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-inner">
                  <Fingerprint className="w-6 h-6 text-indigo-400" />
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Platforma Giriş</h2>
                <p className="text-slate-400 text-sm">Kurumsal bilgilerinizle oturum açın</p>
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-2xl mb-6 text-sm font-medium flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <p>{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider ml-1">E-Posta Adresi</label>
                  <div className="relative group/input">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl opacity-0 group-focus-within/input:opacity-100 transition-opacity blur-[2px] -z-10"></div>
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within/input:text-indigo-400 transition-colors z-10" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setMascotMessage("E-posta adresinizi eksiksiz girin lütfen.")}
                      onBlur={() => setMascotMessage("Sisteme giriş yapmaya hazır mısınız?")}
                      className="w-full bg-slate-950/80 border border-white/10 rounded-2xl py-3.5 pl-12 pr-4 text-white font-medium text-sm focus:border-indigo-500/50 outline-none transition-all placeholder:text-slate-600 shadow-inner relative z-10"
                      placeholder="isim.soyisim@sirket.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between ml-1">
                    <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Şifre</label>
                    <Link href="/auth/forgot-password" title="Şifrenizi mi unuttunuz?" className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors">Şifremi Unuttum</Link>
                  </div>
                  <div className="relative group/input">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl opacity-0 group-focus-within/input:opacity-100 transition-opacity blur-[2px] -z-10"></div>
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within/input:text-indigo-400 transition-colors z-10" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setMascotMessage("Şifrenizin gizli olduğundan emin olun.")}
                      onBlur={() => setMascotMessage("Sisteme giriş yapmaya hazır mısınız?")}
                      className="w-full bg-slate-950/80 border border-white/10 rounded-2xl py-3.5 pl-12 pr-12 text-white font-medium text-sm focus:border-indigo-500/50 outline-none transition-all placeholder:text-slate-600 shadow-inner relative z-10"
                      placeholder="••••••••"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors z-10 focus:outline-none"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center pt-2 ml-1">
                  <label className="relative flex items-center cursor-pointer group/checkbox">
                    <input 
                      type="checkbox" 
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-5 h-5 bg-slate-950 border border-white/20 rounded-[6px] peer-checked:bg-indigo-500 peer-checked:border-indigo-500 transition-all flex items-center justify-center group-hover/checkbox:border-indigo-400 shadow-inner">
                      <ShieldCheck className={`w-3.5 h-3.5 text-white transition-transform duration-300 ${rememberMe ? 'scale-100' : 'scale-0'}`} strokeWidth={3} />
                    </div>
                    <span className="ml-3 text-[12px] font-medium text-slate-400 group-hover/checkbox:text-slate-300 transition-colors">Cihazı Güvenilir Olarak İşaretle</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full relative overflow-hidden group/btn mt-6 bg-white text-slate-950 rounded-2xl py-4 font-bold text-sm transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:hover:scale-100 shadow-[0_0_40px_rgba(255,255,255,0.1)]"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/0 via-slate-400/20 to-indigo-500/0 translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-1000"></div>
                  <div className="relative flex items-center justify-center gap-2">
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <span>GÜVENLİ GİRİŞ</span>
                        <ChevronRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                      </>
                    )}
                  </div>
                </button>
              </form>
            </div>
          </div>
          
          <div className="mt-8 text-center">
            <p className="text-[11px] text-slate-500 font-medium flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-600" />
              Hiipota Secure Cloud Environment
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}