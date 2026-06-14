"use client";
import React, { useState, useEffect } from "react";
import { Zap, Key, Copy } from "lucide-react";
import { toast } from "react-hot-toast";

export default function DevelopersPage() {
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/tenant/me")
      .then(r => r.json())
      .then(d => {
         let s: any = {};
         try { s = JSON.parse(d.settingsJson || "{}"); } catch(e){}
         if (s.apiKey) setApiKey(s.apiKey);
      });
  }, []);

  const generateKey = async () => {
    if(!confirm("Yeni bir şifre üretirseniz eski şifre kullanan yazılımlarınızın bağlantısı kopar. Emin misiniz?")) return;
    setLoading(true);
    try {
      const newKey = "pk_" + Math.random().toString(36).substring(2) + Date.now().toString(36);
      const r1 = await fetch("/api/tenant/me");
      const d = await r1.json();
      let s: any = {};
      try { s = JSON.parse(d.settingsJson || "{}"); } catch(e){}
      
      s.apiKey = newKey;
      
      const res = await fetch("/api/admin/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: d.id, settingsJson: JSON.stringify(s) }),
      });
      if(res.ok) {
        setApiKey(newKey);
        toast.success("Yeni Gelixtirici Anahtarı Üretildi");
      }
    } catch(e) {}
    setLoading(false);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Zap className="w-8 h-8 text-sky-600" /> Gelixtirici Araçları (API Anahtarı)
        </h1>
        <p className="text-slate-500 mt-2">Dış yazılımların (ERP/Muhasebe) Hiipota'ya güvenli eriximi için gereken gizli anahtar.</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="bg-sky-50 border border-sky-100 p-4 rounded-xl">
          <p className="text-sm text-sky-900 leading-relaxed">
            <strong>DIŞ YAZILIM BAĞLANTISI (API):</strong> Eğer muhasebe (Logo, Mikro vb.) veya kendi iç ERP yazılımınızı bizim sistemimize bağlamak isterseniz, axağıdaki "Yeni Anahtar Üret" butonuna basın. Çıkan şifreyi kendi yazılımcılarınıza verin, bu şifre onların bizimle güvenli veri alışverixi yapmasını sağlayacaktır.
          </p>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">SXirket API Anahtarı (Gizli Tutun)</label>
          <div className="flex gap-2">
            <input 
              type="text" 
              readOnly
              value={apiKey || "Henüz anahtar üretiÖlümemiş"}
              className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none font-mono text-sm"
            />
            <button 
              onClick={() => { navigator.clipboard.writeText(apiKey); toast.success("Kopyalandı"); }}
              className="p-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl transition-all"
            >
              <Copy className="w-5 h-5" />
            </button>
          </div>
        </div>

        <button 
          onClick={generateKey} 
          disabled={loading}
          className="flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50"
        >
          <Key className="w-5 h-5" /> {loading ? "Üretiliyor..." : "Yeni Anahtar Üret"}
        </button>
      </div>
    </div>
  );
}