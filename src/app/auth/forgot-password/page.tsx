"use client";

import { useState } from "react";
import { Mail, Loader2, ArrowLeft, Send, CheckCircle2, ShieldQuestion } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Simulate API Call
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 2000);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0a0c10] relative overflow-hidden font-sans">
      <div className="absolute top-0 left-0 w-full h-full z-0 overflow-hidden">
        <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-blue-600/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-indigo-600/5 rounded-full blur-[100px]"></div>
      </div>

      <div className="relative z-10 w-full max-w-[440px] px-6 py-12">
        <div className="flex flex-col items-center mb-10">
          <div className="relative mb-6 group">
            <div className="absolute -inset-2 bg-indigo-500/20 rounded-full blur-xl group-hover:bg-indigo-500/40 transition-all duration-500"></div>
            <div className="relative p-1 bg-slate-900 rounded-2xl border border-white/10 shadow-xl overflow-hidden">
              <Image 
                src="/mascot.jpg" 
                alt="Hiipota Mascot" 
                width={70} 
                height={70} 
                className="relative z-10 rounded-xl opacity-70 group-hover:opacity-100 transition-all duration-700 group-hover:scale-110" 
              />
            </div>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tighter uppercase">Hiipota <span className="text-blue-500">GÜVENLİK</span></h1>
        </div>

        <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] p-10 shadow-2xl">
          {!submitted ? (
            <>
              <div className="mb-8">
                <Link href="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-500 transition-colors text-[10px] font-black uppercase tracking-widest mb-6">
                  <ArrowLeft className="w-4 h-4" />
                  Girişe Dön
                </Link>
                <h2 className="text-2xl font-black text-white mb-2">Şifremi Unuttum</h2>
                <p className="text-slate-400 text-sm font-medium">Sisteme kayıtlı e-posta adresinizi girin, size bir sıfırlama bağlantısı gönderelim.</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">E-POSTA ADRESİ</label>
                  <div className="relative group">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-blue-500 transition-colors" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-900/50 border-2 border-white/5 rounded-2xl py-4 pl-12 pr-4 text-white font-bold text-sm focus:border-blue-500 outline-none transition-all placeholder:text-slate-700"
                      placeholder="isim.soyisim@sirket.com"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || !email}
                  className="w-full flex items-center justify-center py-5 px-6 bg-white text-slate-900 hover:bg-blue-600 hover:text-white rounded-[1.5rem] font-black text-sm uppercase tracking-widest shadow-xl transition-all disabled:opacity-50 group"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      BAĞLANTI GÖNDER
                      <Send className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-6 animate-in zoom-in-95 duration-500">
              <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-8">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
              </div>
              <h2 className="text-2xl font-black text-white mb-4">E-posta Gönderildi!</h2>
              <p className="text-slate-400 text-sm font-medium mb-8">
                <strong className="text-white">{email}</strong> adresine şifre sıfırlama bağlantısını içeren bir e-posta gönderdik. Lütfen gelen kutunuzu kontrol edin.
              </p>
              <Link href="/" className="inline-flex items-center justify-center w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-slate-800 transition-colors">
                GİRİŞ EKRANINA DÖN
              </Link>
            </div>
          )}
        </div>

        <div className="mt-10 flex items-center justify-center gap-4 text-slate-600">
           <ShieldQuestion className="w-5 h-5 opacity-30" />
           <p className="text-[10px] font-bold uppercase tracking-widest leading-tight">
             Yardıma mı ihtiyacınız var? <br />
             <span className="text-blue-500/50">support@Hiipota.com</span>
           </p>
        </div>
      </div>
    </div>
  );
}
