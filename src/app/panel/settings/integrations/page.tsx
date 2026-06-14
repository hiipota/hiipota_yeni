"use client";
import React, { useState, useEffect } from "react";
import { MessageSquare, Save } from "lucide-react";
import { toast } from "react-hot-toast";

export default function IntegrationsPage() {
  const [webhookUrl, setWebhookUrl] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/tenant/me")
      .then(r => r.json())
      .then(d => {
         let s: any = {};
         try { s = JSON.parse(d.settingsJson || "{}"); } catch(e){}
         if (s.slackWebhook) setWebhookUrl(s.slackWebhook);
      });
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      const r1 = await fetch("/api/tenant/me");
      const d = await r1.json();
      let s: any = {};
      try { s = JSON.parse(d.settingsJson || "{}"); } catch(e){}
      
      s.slackWebhook = webhookUrl;
      
      const res = await fetch("/api/admin/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: d.id, settingsJson: JSON.stringify(s) }),
      });
      if(res.ok) toast.success("Entegrasyon ayarları kaydıedildi");
    } catch(e) {}
    setLoading(false);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <MessageSquare className="w-8 h-8 text-purple-600" /> Slack / Microsoft Teams
        </h1>
        <p className="text-slate-500 mt-2">Sistemdeki onay bekleyen taleplerin otomatik mesaj olarak düşeceği kanalı ayarlayın.</p>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm space-y-6">
        <div className="bg-purple-50 border border-purple-100 p-4 rounded-xl">
          <p className="text-sm text-purple-900 leading-relaxed">
            <strong>BİLDİRİM MERKEZİ:</strong> Sistemdeki onay bekleyen iİzin ve masraf taleplerinin direkt olarak şŞirketiniİzin Slack veya Teams kanalına düşmesi için ilgili Webhook (Bağlantı) adresini buraya yapıştırın.
          </p>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-2">Webhook URL Adıresi</label>
          <input 
            type="text" 
            placeholder="https://hooks.slack.com/services/T00000000/B00000000/ŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞŞ"
            value={webhookUrl}
            onChange={e => setWebhookUrl(e.target.value)}
            className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-purple-500"
          />
        </div>

        <button 
          onClick={handleSave} 
          disabled={loading}
          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-bold transition-all disabled:opacity-50"
        >
          <Save className="w-5 h-5" /> {loading ? "Kaydediliyor..." : "Kaydet ve Bağla"}
        </button>
      </div>
    </div>
  );
}