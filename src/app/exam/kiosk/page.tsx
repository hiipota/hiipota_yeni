"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Shield, Smartphone, Keyboard, AlertCircle, Loader2 } from "lucide-react";
import { Toaster, toast } from "react-hot-toast";

export default function KioskPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isScanned, setIsScanned] = useState(false);
  const [scanUrl, setScanUrl] = useState("");

  useEffect(() => {
    if (!token) {
      setError("QR Kod Token'ı eksik. Lütfen bu sayfayı Admin panelinden yansıtın.");
      setLoading(false);
      return;
    }

    const origin = window.location.origin;
    setScanUrl(`${origin}/exam/kiosk/scan/${token}`);

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`/api/exams/kiosk/qr?token=${token}`);
        const data = await res.json();

        if (data.isExpired || data.error) {
          setError(data.error || "QR kod geçerliliğini yitirdi.");
          clearInterval(pollInterval);
        } else if (data.isScanned) {
          setIsScanned(true);
          clearInterval(pollInterval);
          toast.success("Mobil cihaz doğrulandı! Bilgi ekranına yönlendiriliyorsunuz...");
          setTimeout(() => {
            router.push(`/exam/kiosk/credentials?token=${token}`);
          }, 1500);
        }
      } catch (err) {
        console.error("Kiosk QR polling failed:", err);
      }
    }, 2500);

    setLoading(false);

    return () => clearInterval(pollInterval);
  }, [token, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
        <p className="text-sm font-semibold tracking-wider text-slate-400">Kiosk Oturumu Yükleniyor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
          <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-black mb-4 tracking-tight">Kiosk Hatası</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">{error}</p>
          <div className="text-xs text-slate-500 italic">Sınav yöneticisi veya gözetmen ile iletişime geçiniz.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 font-sans relative overflow-hidden select-none">
      <Toaster position="top-right" />
      {/* Arka plan ışıltıları */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-indigo-500/10 blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-emerald-500/10 blur-[120px]" />

      <div className="max-w-4xl w-full bg-slate-900/60 backdrop-blur-xl border border-white/5 rounded-3xl p-12 shadow-2xl relative z-10">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 to-emerald-500" />

        {/* Başlık */}
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center border border-indigo-500/20 mx-auto mb-4">
            <Shield className="w-8 h-8 text-indigo-400" />
          </div>
          <div className="inline-flex items-center gap-2 mb-4 bg-slate-950/60 border border-white/5 px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-indigo-400 select-none">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Kiosk Aktif • Canlı Polling</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white mb-2">Güvenli Sınav Kiosku</h1>
          <p className="text-slate-400 text-sm max-w-lg mx-auto">
            Sınava başlamak için mobil cihazınızla aşağıdaki QR kodu okutun veya cep telefonu kullanmak istemiyorsanız klavye seçeneğiyle devam edin.
          </p>
        </div>

        {/* Eylem Kartları */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
          {/* Kart 1: Mobil Tarama */}
          <div className="bg-slate-950/80 border border-white/5 rounded-2xl p-8 flex flex-col items-center justify-center text-center group transition-all duration-300 hover:border-indigo-500/20">
            <div className="flex items-center gap-2 text-indigo-400 mb-6 font-extrabold text-sm tracking-wider uppercase">
              <Smartphone className="w-5 h-5 animate-pulse" />
              <span>Mobil Tarama</span>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-xl relative overflow-hidden transition-all duration-500 group-hover:scale-[1.02]">
              {scanUrl && <QRCodeSVG value={scanUrl} size={180} />}
              <div className="absolute left-0 right-0 h-1 bg-indigo-500/80 shadow-[0_0_10px_#4f46e5] top-0 animate-[scan_3s_ease-in-out_infinite]" />
            </div>
            <p className="text-slate-400 text-xs mt-6 leading-relaxed max-w-[250px]">
              Telefonunuzun kamerasını QR koda tutarak bağlantıyı açın.
            </p>
          </div>

          {/* Kart 2: Klavye ile Giriş */}
          <div className="bg-slate-950/80 border border-white/5 rounded-2xl p-8 flex flex-col items-center justify-center text-center transition-all duration-300 hover:border-emerald-500/20">
            <div className="flex items-center gap-2 text-emerald-400 mb-6 font-extrabold text-sm tracking-wider uppercase">
              <Keyboard className="w-5 h-5" />
              <span>Klavye ile Giriş</span>
            </div>
            <div className="flex-1 flex flex-col items-center justify-center py-6">
              <p className="text-slate-400 text-xs mb-8 max-w-[250px] leading-relaxed">
                Cep telefonunuzu kullanmak istemiyorsanız, doğrudan bu bilgisayardan devam edebilirsiniz.
              </p>
              <button
                onClick={() => router.push(`/exam/kiosk/credentials?token=${token}&manual=true`)}
                className="px-8 py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-emerald-600/10 hover:shadow-emerald-600/20 flex items-center gap-2"
              >
                <span>Kod Girerek Devam Et</span>
              </button>
            </div>
            <div className="text-[10px] text-slate-600 font-mono select-all">
              Kiosk Kodu: {token?.substring(0, 8).toUpperCase()}...
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`\n        @keyframes scan {\n          0%, 100% { top: 0%; }\n          50% { top: 100%; }\n        }\n      `}</style>
    </div>
  );
}
