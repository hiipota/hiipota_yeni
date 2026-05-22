"use client";

import { useState } from "react";
import { Globe, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function PromoteButton({ stepId }: { stepId: string }) {
  const [loading, setLoading] = useState(false);

  const handlePromote = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/movements/global-steps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stepId })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Madde başarıyla Global Şablona eklendi!");
      } else {
        toast.error(data.error || "Bir hata oluştu");
      }
    } catch (e) {
      toast.error("İşlem başarısız");
    }
    setLoading(false);
  };

  return (
    <button 
      onClick={handlePromote}
      disabled={loading}
      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-50"
    >
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Globe className="w-3 h-3" />}
      Global Listeye Ekle
    </button>
  );
}
