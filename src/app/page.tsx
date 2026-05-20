"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Lock, Mail, Loader2, ShieldCheck, ChevronRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [mascotMessage, setMascotMessage] = useState("Merhaba! Giriş yapmaya hazır mısın?");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMascotMessage("Hemen kontrol ediyorum, bekle lütfen...");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        setError("E-posta veya şifre hatalı. Lütfen kontrol edip tekrar deneyin.");
        setMascotMessage("Hımm, bilgilerde bir hata var gibi...");
      } else {
        setMascotMessage("Harika! Panele yönlendiriliyorsun.");
        router.push("/panel");
      }
    } catch (err) {
      setError("Giriş yapılırken teknik bir hata oluştu.");
      setMascotMessage("Teknik bir sorun oluştu, üzgünüm.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050608] relative overflow-hidden font-sans">
      {/* Background Ornaments */}
      <div className="absolute top-0 left-0 w-full h-full z-0 overflow-hidden">
        {/* Mesh Gradients - Hareketli ve Renkli Bloblar */}
        <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse" style={{ animationDuration: '8s' }}></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-600/15 rounded-full blur-[100px] animate-pulse" style={{ animationDuration: '12s', animationDelay: '2s' }}></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[140px] animate-pulse" style={{ animationDuration: '10s', animationDelay: '1s' }}></div>

        {/* Modern Grid Overlay */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
             style={{backgroundImage: 'linear-gradient(#ffffff 1px, transparent 1px), linear-gradient(90deg, #ffffff 1px, transparent 1px)', backgroundSize: '80px 80px'}}></div>
        
        {/* Noise Texture Layer */}
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none mix-blend-overlay" 
             style={{backgroundImage: 'url("https://grainy-gradients.vercel.app/noise.svg")'}}></div>
      </div>

      <div className="relative z-10 w-full max-w-5xl px-6 flex flex-col md:flex-row items-center justify-center gap-6 lg:gap-12 py-12">
        {/* Sol Taraf: Maskot ve Marka */}
        <div className="flex flex-col items-center md:items-start animate-in fade-in slide-in-from-left-10 duration-1000">
          <div className="relative mb-6 group">
            {/* Kurumsal Konuşma Balonu (Çerçevenin Hemen Üstü - Hafif Sağda) */}
            <div className="absolute bottom-[calc(100%+12px)] left-[60%] -translate-x-1/2 w-max max-w-[210px] z-50 pointer-events-none">
              <div className="bg-slate-900/95 backdrop-blur-xl border border-white/10 px-4 py-3 rounded-2xl shadow-2xl relative animate-in fade-in slide-in-from-bottom-2 duration-500">
                <p className="text-[13px] text-slate-100 font-medium leading-relaxed text-center">
                  {mascotMessage}
                </p>
                {/* Merkezlenmiş Kuyruk */}
                <div className="absolute -bottom-1.5 left-1/2 -translate-x-[200%] md:-translate-x-[150%] w-3 h-3 bg-slate-900/95 border-r border-b border-white/10 transform rotate-45 -z-10"></div>
              </div>
            </div>

            {/* Modern Hareketli Arkaplan Efekti */}
            <div className="absolute -inset-6 bg-gradient-to-r from-indigo-500/20 via-blue-500/20 to-purple-500/20 rounded-full blur-3xl animate-spin-slow opacity-50"></div>
            <div className="absolute -inset-8 bg-indigo-500 blur-3xl opacity-20 rounded-full animate-pulse"></div>
            <div className="absolute -inset-1 bg-gradient-to-tr from-indigo-500 via-blue-400 to-purple-500 rounded-[2.5rem] opacity-20 group-hover:opacity-60 transition-opacity duration-500"></div>
            
            {/* Maskot Çerçevesi ve Görsel */}
            <div className="relative p-1.5 bg-slate-900/80 backdrop-blur-md rounded-[2.5rem] border border-white/10 shadow-2xl overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <Image 
                src="/mascot.jpg" 
                alt="Hiipota Mascot" 
                width={140} 
                height={140} 
                className="relative z-10 rounded-[2rem] object-cover transition-all duration-700 group-hover:scale-110"
                priority
              />
            </div>

            {/* Dönen Dekoratif Halka */}
            <div className="absolute -inset-3 border border-dashed border-indigo-500/30 rounded-full animate-spin" style={{ animationDuration: '15s' }}></div>
          </div>
          <div className="text-center md:text-left space-y-1">
            <h1 className="text-5xl font-black text-white tracking-tighter flex items-center justify-center md:justify-start gap-2">
              Hiipota <span className="text-indigo-500">.</span>
            </h1>
            <p className="text-slate-400 font-bold text-xs uppercase tracking-[0.4em]">Yönetim Destek Sistemi</p>
          </div>
        </div>

        {/* Sağ Taraf: Giriş Kartı ve Alt Bilgi */}
        <div className="w-full max-w-[440px] flex flex-col items-center animate-in fade-in slide-in-from-right-10 duration-1000">
          <div className="w-full bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] px-10 py-8 shadow-2xl shadow-black/50 relative overflow-hidden">
            {/* Teknoloji Tarama Efekti (Loading Sırasında) */}
            {loading && (
              <div className="absolute inset-0 z-50 pointer-events-none">
                <div className="w-full h-[3px] bg-gradient-to-r from-transparent via-indigo-500 to-transparent shadow-[0_0_20px_rgba(99,102,241,0.9)] animate-scan-line"></div>
                <div className="absolute inset-0 bg-indigo-500/5 backdrop-blur-[1px] animate-pulse"></div>
              </div>
            )}

            <div className="mb-4">
              <h2 className="text-2xl font-black text-white mb-2">Hoş Geldiniz</h2>
              <p className="text-slate-400 text-sm font-medium">Lütfen bilgilerinizi girerek oturum açın.</p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 px-5 py-4 rounded-2xl mb-8 text-xs font-bold flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 shrink-0 opacity-50" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">KURUMSAL E-POSTA</label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setMascotMessage("Kurumsal e-postanı buraya yazabilirsin.")}
                    onBlur={() => setMascotMessage("Merhaba! Giriş yapmaya hazır mısın?")}
                    className="w-full bg-slate-900/50 border-2 border-white/5 rounded-2xl py-3.5 pl-12 pr-4 text-white font-bold text-sm focus:border-indigo-500 outline-none transition-all placeholder:text-slate-700"
                    placeholder="isim.soyisim@sirket.com"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between ml-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">ŞİFRE</label>
                  <Link href="/auth/forgot-password" title="Şifremi Unuttum" className="text-[10px] font-black text-indigo-500 hover:text-indigo-400 uppercase tracking-widest transition-colors">ŞİFREMİ UNUTTUM</Link>
                </div>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-500 transition-colors" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setMascotMessage("Şifreni kimseyle paylaşma, olur mu? 😉")}
                    onBlur={() => setMascotMessage("Merhaba! Giriş yapmaya hazır mısın?")}
                    className="w-full bg-slate-900/50 border-2 border-white/5 rounded-2xl py-3.5 pl-12 pr-12 text-white font-bold text-sm focus:border-indigo-500 outline-none transition-all placeholder:text-slate-700"
                    placeholder="••••••••"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 py-1 ml-1">
                <label className="relative flex items-center cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-5 h-5 bg-slate-900 border-2 border-white/10 rounded-md peer-checked:bg-indigo-600 peer-checked:border-indigo-600 transition-all flex items-center justify-center">
                     <div className={rememberMe ? "block" : "hidden"}>
                        <ShieldCheck className="w-3 h-3 text-white" strokeWidth={4} />
                     </div>
                  </div>
                  <span className="ml-3 text-[11px] font-black text-slate-400 uppercase tracking-widest">Beni Hatırla</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center py-4 px-6 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[1.5rem] font-black text-sm uppercase tracking-widest shadow-xl shadow-indigo-900/20 active:scale-95 transition-all disabled:opacity-50 group mt-4"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    SİSTEME GİRİŞ YAP
                    <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer Below Card */}
          <div className="mt-8 text-center space-y-4">
            <div className="flex items-center justify-center gap-2">
              <div className="w-8 h-[1px] bg-white/10"></div>
              <p className="text-[9px] font-black text-slate-600 uppercase tracking-[0.3em]">Hiipota CLOUD SOLUTIONS</p>
              <div className="w-8 h-[1px] bg-white/10"></div>
            </div>
            <p className="text-[10px] text-slate-500 font-medium opacity-50">
              Hiipota Yönetim Destek Platformu © Haziran 2026 <br /> 
              Version 2.4.1 (Stable Build)
            </p>
          </div>
        </div>

        {/* Beni Hatırla Kalan Gün Gösterimi (Sağ Alt) */}
        <div className="fixed bottom-6 right-6 z-50">
           <div className="bg-slate-900/80 backdrop-blur-md border border-white/5 px-4 py-2 rounded-full flex items-center gap-2 shadow-2xl animate-in slide-in-from-right-10 duration-1000">
              <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-pulse"></div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                 Oturum Süresi: <span className="text-white">180 GÜN KALDI</span>
              </span>
           </div>
        </div>
      </div>
    </div>
  );
}
