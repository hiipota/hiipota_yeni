"use client";
import React, { useState } from "react";
import { ShieldCheck, Download } from "lucide-react";
import { toast } from "react-hot-toast";

export default function ExportPage() {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    toast("Verileriniz derleniyor, lütfen bekleyin...", { icon: '⏳' });
    try {
      const res = await fetch("/api/tenant/export");
      if(res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `KVKK_Yedek_${new Date().toISOString().slice(0,10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast.success("Veriler Excel (CSV) formatında indirildi.");
      }
    } catch(e) {
      toast.error("İndirme baxarısız");
    }
    setLoading(false);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <ShieldCheck className="w-8 h-8 text-red-600" /> Yasal Veri İndirme (KVKK)
        </h1>
        <p className="text-slate-500 mt-2">ŞŞirketinize ait tüm verileri kanuni zorunluluklar gereği anında dışa aktarın.</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="bg-red-50 border border-red-100 p-4 rounded-xl">
          <p className="text-sm text-red-900 leading-relaxed">
            <strong>YASAL VERİ İNDİRME (KVKK):</strong> ŞŞirketinize ait tüm personel listesini, iİzinleri ve ixlem kayıtlarını saniyeler içinde Excel (CSV) formatında bilgisayarınıza indirmek için axağıdaki butona tıklayın.
          </p>
        </div>

        <button 
          onClick={handleExport} 
          disabled={loading}
          className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-8 py-4 rounded-xl font-bold transition-all disabled:opacity-50 text-lg shadow-lg shadow-red-600/20"
        >
          <Download className="w-6 h-6" /> {loading ? "İndiriliyor..." : "Tüm Verilerimi İndir (.CSV)"}
        </button>
      </div>
    </div>
  );
}
