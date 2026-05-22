"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function FinalizeSurveyButton({ anketId }: { anketId: number }) {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleFinalize = async () => {
    if (!confirm("Anketi sonuçlandırmak istediğinize emin misiniz? Bu işlemden sonra anket cevaplanamaz ve AI analizi aktif olur.")) {
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch("/api/cma/anketler/status", {
        method: "POST",
        body: JSON.stringify({ id: anketId, durum: "bitti" })
      });
      if (res.ok) {
        router.refresh();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button 
      onClick={handleFinalize}
      disabled={isLoading}
      className="flex items-center gap-2 px-6 py-4 bg-emerald-600 text-white rounded-2xl font-black text-sm uppercase italic shadow-xl shadow-emerald-500/20 hover:scale-105 transition-all disabled:opacity-50"
    >
      {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
      ANKETİ SONUÇLANDIR
    </button>
  );
}
