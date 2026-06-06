"use client";

import { useEffect, useState, use } from "react";
import { CheckCircle2, AlertCircle, Loader2, Monitor } from "lucide-react";

export default function KioskScanPage(props: { params: Promise<{ token: string }> }) {
  const params = use(props.params);
  const token = params.token;

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setErrorMsg("Geçersiz QR kodu.");
      return;
    }

    const verifyAndScan = async () => {
      try {
        // First check the QR validity
        const checkRes = await fetch(`/api/exams/kiosk/qr?token=${token}`);
        const checkData = await checkRes.json();

        if (checkData.isExpired) {
          setStatus("error");
          setErrorMsg(checkData.error || "Bu QR kodunun geçerlilik süresi dolmuştur. Lütfen sınav salonu görevlisi veya insan kaynakları departmanı ile iletişime geçiniz.");
          return;
        }

        if (checkData.error) {
          setStatus("error");
          setErrorMsg(checkData.error);
          return;
        }

        // Mark as scanned via PATCH
        const patchRes = await fetch("/api/exams/kiosk/qr", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token })
        });
        const patchData = await patchRes.json();

        if (patchData.success) {
          setStatus("success");
        } else {
          setStatus("error");
          setErrorMsg(patchData.error || "QR kodu doğrulanamadı.");
        }
      } catch (err) {
        setStatus("error");
        setErrorMsg("Bağlantı hatası oluştu. Lütfen tekrar deneyin.");
      }
    };

    verifyAndScan();
  }, [token]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white p-6">
        <Loader2 className="w-12 h-12 text-indigo-500 animate-spin mb-4" />
        <p className="text-sm font-semibold tracking-wider text-slate-400">QR Kodu Doğrulanıyor...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
          <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-2xl font-black mb-4 tracking-tight">QR Kod Hatası</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">{errorMsg}</p>
          <div className="text-xs text-slate-500 italic">Sınav yöneticisi veya gözetmen ile iletişime geçiniz.</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white font-sans">
      <div className="max-w-md w-full bg-slate-900 border border-emerald-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 to-indigo-500" />
        <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-emerald-500/20">
          <CheckCircle2 className="w-8 h-8 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-black mb-4 tracking-tight">Doğrulama Başarılı!</h2>
        <p className="text-slate-400 text-sm leading-relaxed mb-6">
          Kiosk ekranı başarıyla doğrulandı. Şimdi lütfen bilgisayar ekranına dönün ve kimlik bilgilerinizi girin.
        </p>
        <div className="flex items-center justify-center gap-2 text-indigo-400 text-sm font-bold">
          <Monitor className="w-5 h-5" />
          <span>Bilgisayar ekranına dönün</span>
        </div>
        <div className="text-xs text-slate-500 mt-6 italic">Bu sayfayı kapatabilirsiniz.</div>
      </div>
    </div>
  );
}