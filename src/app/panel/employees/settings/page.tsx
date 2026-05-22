"use client";

import { useState, useEffect } from "react";
import { 
  ArrowLeft, Mail, Save, Loader2, CheckCircle, Info, 
  Settings2, Eye, Edit3, Sparkles
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

interface Template {
  id: string;
  type: string;
  subject: string;
  body: string;
  isActive: boolean;
}

const TEMPLATE_LABELS: Record<string, string> = {
  WELCOME: "Hoş Geldin E-postası",
  OFFBOARDING_INFO: "İşten Ayrılış Bilgilendirmesi",
  BIRTHDAY: "Doğum Günü Kutlaması",
  ANNIVERSARY: "Çalışma Yılı Dönümü"
};

const TEMPLATE_DESCS: Record<string, string> = {
  WELCOME: "Yeni personel işe başladığında gönderilen kurumsal karşılama mesajı.",
  OFFBOARDING_INFO: "Personel işten ayrıldığında süreç hakkında bilgi veren resmi mesaj.",
  BIRTHDAY: "Personelin doğum gününde otomatik gönderilen kutlama mesajı.",
  ANNIVERSARY: "Şirketteki çalışma yılını dolduran personele giden tebrik mesajı."
};

export default function PersonnelSettingsPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState<string>("WELCOME");
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/employees/settings/mail-templates")
      .then(res => res.json())
      .then(data => {
        setTemplates(data.templates || []);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    const t = templates.find(temp => temp.type === selectedType);
    if (t) setEditingTemplate({ ...t });
    else setEditingTemplate(null);
  }, [selectedType, templates]);

  const handleSave = async () => {
    if (!editingTemplate) return;
    setSaving(true);
    try {
      const res = await fetch("/api/employees/settings/mail-templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingTemplate)
      });
      if (res.ok) {
        setTemplates(prev => prev.map(t => t.id === editingTemplate.id ? editingTemplate : t));
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
      }
    } catch (err) {
      console.error(err);
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-20">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/panel/employees" className="p-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-colors text-slate-500">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight italic uppercase">Personel Modülü Ayarları</h1>
          <p className="text-slate-400 text-xs font-bold uppercase">Kurumsal iletişim ve modül konfigürasyonu</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm p-6">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
               <Mail className="w-4 h-4" /> E-posta Şablonları
            </h3>
            <div className="space-y-2">
              {Object.keys(TEMPLATE_LABELS).map(type => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={clsx(
                    "w-full text-left px-4 py-3 rounded-2xl text-sm font-bold transition-all flex items-center justify-between group",
                    selectedType === type ? "bg-slate-900 text-white shadow-lg shadow-slate-200" : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  {TEMPLATE_LABELS[type]}
                  <ArrowLeft className={clsx("w-4 h-4 rotate-180 transition-transform", selectedType === type ? "translate-x-0" : "-translate-x-2 opacity-0 group-hover:opacity-100 group-hover:translate-x-0")} />
                </button>
              ))}
            </div>
          </div>

          <div className="bg-blue-600 rounded-[2rem] p-8 text-white shadow-xl shadow-blue-100 relative overflow-hidden group">
            <Sparkles className="absolute -right-4 -top-4 w-24 h-24 text-white/10 rotate-12 group-hover:scale-110 transition-transform" />
            <h4 className="text-lg font-black uppercase italic mb-2">Akıllı Şablonlar</h4>
            <p className="text-xs text-blue-100 font-medium leading-relaxed">
              Değişkenleri kullanarak mailleri kişiselleştirin:<br/>
              <code className="bg-white/10 px-1.5 py-0.5 rounded text-[10px]">{{employeeName}}</code>, 
              <code className="bg-white/10 px-1.5 py-0.5 rounded text-[10px]">{{companyName}}</code> vb.
            </p>
          </div>
        </div>

        {/* Editor Area */}
        <div className="lg:col-span-2 space-y-6">
          {editingTemplate ? (
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
              <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/50">
                 <div>
                    <h2 className="text-lg font-black text-slate-900">{TEMPLATE_LABELS[selectedType]}</h2>
                    <p className="text-[10px] text-slate-500 font-bold uppercase">{TEMPLATE_DESCS[selectedType]}</p>
                 </div>
                 <div className="flex items-center gap-3">
                    {saved && (
                      <span className="flex items-center gap-1 text-emerald-600 text-[10px] font-black uppercase italic">
                         <CheckCircle className="w-3.5 h-3.5" /> Kaydedildi
                      </span>
                    )}
                    <button 
                      onClick={handleSave}
                      disabled={saving}
                      className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-xs hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      KAYDET
                    </button>
                 </div>
              </div>

              <div className="p-8 space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">E-POSTA KONUSU</label>
                    <input 
                      type="text"
                      value={editingTemplate.subject}
                      onChange={e => setEditingTemplate({...editingTemplate, subject: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none"
                      placeholder="Konu başlığı..."
                    />
                 </div>

                 <div className="space-y-2">
                    <div className="flex items-center justify-between px-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">E-POSTA İÇERİĞİ (HTML DESTEKLİ)</label>
                       <div className="flex items-center gap-2 text-blue-600">
                          <Eye className="w-3.5 h-3.5" />
                          <span className="text-[10px] font-black uppercase italic">Önizleme Aktif</span>
                       </div>
                    </div>
                    <textarea 
                      value={editingTemplate.body}
                      onChange={e => setEditingTemplate({...editingTemplate, body: e.target.value})}
                      className="w-full bg-slate-50 border-none rounded-2xl px-6 py-4 text-sm font-medium text-slate-700 focus:ring-2 focus:ring-blue-500 outline-none min-h-[400px] font-mono"
                      placeholder="HTML içeriği buraya yazın..."
                    />
                 </div>
              </div>

              <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-50">
                 <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
                       <Info className="w-5 h-5" />
                    </div>
                    <p className="text-[10px] text-slate-500 font-bold uppercase leading-relaxed">
                       Bu alan doğrudan HTML kodu kabul eder. Kurumsal kimliğinize uygun renk ve fontları kullanabilirsiniz. 
                       <br/><span className="text-blue-600">İpucu:</span> Görsel eklemek için full URL kullanmayı unutmayın.
                    </p>
                 </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center py-20 bg-white rounded-[2.5rem] border border-slate-100 border-dashed">
               <Mail className="w-16 h-16 text-slate-200 mb-4" />
               <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Düzenlemek için bir şablon seçin</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
