"use client";

import { useState } from "react";
import { Shield, Send, Search, CheckCircle2, AlertCircle } from "lucide-react";
import MeshBackground from "@/components/animations/MeshBackground";

export default function WhistleblowerPage() {
  const [mode, setMode] = useState<"NEW" | "CHECK">("NEW");
  
  const [tenantSlug, setTenantSlug] = useState("");
  const [category, setCategory] = useState("Mobbing");
  const [description, setDescription] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/whistleblower", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantSlug, category, description })
      });
      const data = await res.json();
      if (res.ok) {
        setResult({ type: "success", code: data.trackingCode });
      } else {
        setResult({ type: "error", message: data.error });
      }
    } catch (err) {
      setResult({ type: "error", message: "Bağlantı hatası" });
    } finally {
      setLoading(false);
    }
  };

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/whistleblower/check?code=${trackingCode}`);
      const data = await res.json();
      if (res.ok) {
        setResult({ type: "status", ...data });
      } else {
        setResult({ type: "error", message: data.error });
      }
    } catch (err) {
      setResult({ type: "error", message: "Bağlantı hatası" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <MeshBackground />
      <div className="w-full max-w-xl glass dark:bg-slate-900/60 p-8 rounded-3xl shadow-2xl relative overflow-hidden">
        
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 via-indigo-500 to-purple-500" />
        
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 bg-indigo-100 dark:bg-indigo-900/50 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
            <Shield className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Güvenli İhbar Hattı</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Tamamen anonim, güvenli ve şifreli bildirim sistemi.</p>
          </div>
        </div>

        <div className="flex gap-2 mb-8 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button 
            onClick={() => { setMode("NEW"); setResult(null); }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all ${mode === "NEW" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}>
            Yeni İhbar
          </button>
          <button 
            onClick={() => { setMode("CHECK"); setResult(null); }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all ${mode === "CHECK" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}>
            Durum Sorgula
          </button>
        </div>

        {mode === "NEW" && !result?.code && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">Kurum Kodu (Slug)</label>
              <input required value={tenantSlug} onChange={e => setTenantSlug(e.target.value)} className="w-full bg-white dark:bg-slate-800 border-none px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 ring-indigo-500" placeholder="Örn: hiipota" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">İhbar Kategorisi</label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-white dark:bg-slate-800 border-none px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 ring-indigo-500">
                <option>Mobbing & Psikolojik Şiddet</option>
                <option>Yolsuzluk & Zimmet</option>
                <option>Ayrımcılık & Taciz</option>
                <option>İş Güvenliği İhlali</option>
                <option>Diğer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">Detaylı Açıklama (Kimlik bilginizi yazmayın)</label>
              <textarea required value={description} onChange={e => setDescription(e.target.value)} rows={5} className="w-full bg-white dark:bg-slate-800 border-none px-4 py-3 rounded-xl text-sm outline-none focus:ring-2 ring-indigo-500 resize-none" placeholder="Olayı, tarihi ve kişileri detaylıca anlatın..." />
            </div>
            <button disabled={loading} className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center justify-center gap-2 uppercase tracking-wide transition-colors">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send className="w-4 h-4" /> Güvenli Olarak Gönder</>}
            </button>
          </form>
        )}

        {result?.type === "success" && (
          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 p-6 rounded-2xl text-center">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-4" />
            <h3 className="text-lg font-black text-emerald-800 dark:text-emerald-400 mb-2 uppercase">İhbarınız Alındı</h3>
            <p className="text-sm text-emerald-600 dark:text-emerald-500 mb-6">Lütfen aşağıdaki takip kodunu güvenli bir yere not edin. Bu kodu kaybederseniz ihbarınızın sonucunu öğrenemezsiniz.</p>
            <div className="bg-white dark:bg-slate-800 p-4 rounded-xl font-mono text-2xl tracking-[0.2em] font-bold text-slate-900 dark:text-white border-2 border-dashed border-emerald-300 dark:border-emerald-700">
              {result.code}
            </div>
          </div>
        )}

        {mode === "CHECK" && !result?.status && (
          <form onSubmit={handleCheck} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2">Takip Kodu</label>
              <input required value={trackingCode} onChange={e => setTrackingCode(e.target.value.toUpperCase())} className="w-full bg-white dark:bg-slate-800 border-none px-4 py-3 rounded-xl font-mono text-center text-lg tracking-[0.2em] outline-none focus:ring-2 ring-indigo-500 uppercase" placeholder="XXXX-XXXX" />
            </div>
            <button disabled={loading} className="w-full py-4 bg-slate-900 dark:bg-slate-700 hover:bg-black dark:hover:bg-slate-600 text-white font-bold rounded-xl flex items-center justify-center gap-2 uppercase tracking-wide transition-colors">
              {loading ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Search className="w-4 h-4" /> Durum Sorgula</>}
            </button>
          </form>
        )}

        {result?.type === "status" && (
          <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-2xl">
            <div className="flex justify-between items-center mb-6 border-b border-slate-200 dark:border-slate-700 pb-4">
              <span className="text-xs font-bold text-slate-500 uppercase">Durum</span>
              <span className={`px-3 py-1 rounded-lg text-xs font-black uppercase ${result.status === 'OPEN' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'}`}>
                {result.status === 'OPEN' ? "İncelemede" : "Sonuçlandı"}
              </span>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-slate-500">Kategori</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{result.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-500">Tarih</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{new Date(result.createdAt).toLocaleDateString('tr-TR')}</span>
              </div>
            </div>
            <button onClick={() => setResult(null)} className="w-full mt-6 py-3 border-2 border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold uppercase text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800">Geri Dön</button>
          </div>
        )}

        {result?.type === "error" && (
          <div className="mt-4 p-4 bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-sm font-bold rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4" /> {result.message}
          </div>
        )}
      </div>
    </div>
  );
}
