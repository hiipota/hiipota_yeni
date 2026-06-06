/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const [consentAccepted, setConsentAccepted] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (status === "authenticated") {
      checkConsent();
    } else if (status === "unauthenticated") {
      setLoading(false);
    }
  }, [status]);

  const checkConsent = async () => {
    try {
      const res = await fetch("/api/marketplace/consent");
      if (res.ok) {
        const data = await res.json();
        setConsentAccepted(data.accepted);
      }
    } catch {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptConsent = async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/marketplace/consent", {
        method: "POST",
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        setConsentAccepted(true);
        toast.success("Kullanım sözleşmesi kabul edildi.");
      } else {
        toast.error("Sözleşme onaylanırken bir hata oluştu.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setSubmitting(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (consentAccepted === false) {
    return (
      <div className="max-w-3xl mx-auto my-12 bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-8 shadow-xl animate-in fade-in duration-500">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black italic uppercase tracking-tighter text-slate-800 dark:text-white">Pazar Yeri Sepeti</h1>
            <p className="text-xs text-indigo-500 font-bold italic tracking-wider">ZORUNLU KULLANIM SÖZLEŞMESİ & KVKK</p>
          </div>
        </div>

        <div className="prose dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 text-sm leading-relaxed space-y-4 mb-8 max-h-[400px] overflow-y-auto pr-4 border border-slate-100 dark:border-white/5 p-4 rounded-2xl bg-slate-50 dark:bg-white/5">
          <p className="font-semibold text-slate-800 dark:text-white">
            Bu platform şirket çalışanları arasında ürün, hizmet ve ilan paylaşımı amacıyla sunulmaktadır.
          </p>
          <p>
            Platform üzerinde yayınlanan tüm ilanların içeriği, doğruluğu, fiyat bilgisi, kalite durumu, teslim süreci ve hukuki sorumluluğu tamamen ilan sahibine aittir.
          </p>
          <p className="font-semibold text-slate-800 dark:text-white">
            Şirket yönetimi, platform sağlayıcısı, süper admin, şirket adminleri ve modül sorumluları:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Ürün veya hizmet kalitesinden sorumlu değildir.</li>
            <li>Kullanıcılar arasındaki anlaşmalara taraf değildir.</li>
            <li>Ödeme süreçlerinden sorumlu değildir.</li>
            <li>Teslimat süreçlerinden sorumlu değildir.</li>
          </ul>
          <p>
            Platform içerisindeki tüm yazışmalar güvenlik, denetim ve hukuki süreçler kapsamında kayıt altına alınmaktadır.
          </p>
          <p className="font-semibold text-slate-800 dark:text-white">
            Kullanıcılar platform üzerinde:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2 text-rose-500 font-medium">
            <li>Hakaret, küfür veya kırıcı ifadeler kullanamaz.</li>
            <li>Dolandırıcılık veya yanıltıcı bilgi paylaşımı yapamaz.</li>
            <li>Yasa dışı veya yasaklı ürün satışı yapamaz.</li>
            <li>Sahte ilan veya telif hakkı ihlali yapamaz.</li>
          </ul>
          <p>
            Şirket yönetimi gerekli gördüğü ilanı veya kullanıcı ilan yetkilerini kaldırma/kısıtlama hakkına sahiptir.
          </p>
          <p className="italic">
            Kullanıcı platformu kullanarak bu şartları kabul etmiş sayılır.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <label className="flex items-center gap-3 cursor-pointer group">
            <input 
              type="checkbox" 
              id="consent-check"
              className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-0 dark:bg-slate-800 dark:border-white/10" 
            />
            <span className="text-xs font-black text-slate-600 dark:text-slate-400 group-hover:text-slate-800 transition-colors uppercase italic">
              Okudum ve kabul ediyorum
            </span>
          </label>

          <button
            onClick={() => {
              const chk = document.getElementById("consent-check") as HTMLInputElement;
              if (chk && chk.checked) {
                handleAcceptConsent();
              } else {
                toast.error("Lütfen sözleşmeyi okuyup onay kutusunu işaretleyin.");
              }
            }}
            disabled={submitting}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-black uppercase italic tracking-wider rounded-2xl shadow-lg shadow-indigo-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            {submitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <span>PLATFORMA GİRİŞ YAP</span>
            )}
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}