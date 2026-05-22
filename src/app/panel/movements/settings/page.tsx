"use client";

import { useState, useEffect } from "react";
import { 
  Mail, 
  Save, 
  RotateCcw, 
  Info,
  Type,
  Layout,
  Eye,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";

interface EmailTemplate {
  id?: string;
  type: string;
  subject: string;
  body: string;
}

const TEMPLATE_TYPES = [
  { id: "ONBOARDING_ACTION", label: "İşe Giriş İşlem Bildirimi", description: "Onaylayıcı veya uygulayıcıya giden ilk bildirim." },
  { id: "OFFBOARDING_ACTION", label: "İşten Çıkış İşlem Bildirimi", description: "İşten çıkış sürecindeki görev bildirimleri." },
  { id: "REMINDER", label: "Hatırlatma Maili", description: "Geciken işlemler için gönderilen periyodik mail." },
  { id: "COMPLETED", label: "Süreç Tamamlandı", description: "Tüm adımlar bittiğinde ilgili birimlere giden bilgi maili." }
];

export default function WorkflowSettingsPage() {
  const { data: session } = useSession();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [activeType, setActiveType] = useState(TEMPLATE_TYPES[0].id);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  
  // Form state for current active template
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/movements/settings/emails");
      const data = await res.json();
      if (data.templates) {
        setTemplates(data.templates);
        const active = data.templates.find((t: any) => t.type === activeType);
        if (active) {
          setSubject(active.subject);
          setBody(active.body);
        } else {
          setSubject("");
          setBody("");
        }
      }
    } catch (e) {
      toast.error("Ayarlar yüklenirken hata oluştu");
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    const active = templates.find(t => t.type === activeType);
    if (active) {
      setSubject(active.subject);
      setBody(active.body);
    } else {
      // Default templates if not found
      setSubject(getDefaultSubject(activeType));
      setBody(getDefaultBody(activeType));
    }
  }, [activeType, templates]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/movements/settings/emails", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: activeType, subject, body })
      });
      const data = await res.json();
      if (data.success) {
        toast.success("E-posta şablonu kaydedildi");
        fetchTemplates();
      }
    } catch (e) {
      toast.error("Kaydedilirken hata oluştu");
    }
    setIsSaving(false);
  };

  const getDefaultSubject = (type: string) => {
    if (type.includes("ONBOARDING")) return "Yeni Personel İşe Giriş Süreci: {{employee_name}}";
    if (type.includes("OFFBOARDING")) return "Personel İşten Ayrılış Süreci: {{employee_name}}";
    if (type === "REMINDER") return "HATIRLATMA: Bekleyen İşleminiz Bulunmaktadır";
    return "Bilgilendirme: Personel Hareket Süreci Tamamlandı";
  };

  const getDefaultBody = (type: string) => {
    return `
<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
  <h2 style="color: #4f46e5;">İşlem Bildirimi</h2>
  <p>Sayın <strong>{{recipient_name}}</strong>,</p>
  <p><strong>{{employee_name}}</strong> isimli personelimiz için devam eden <strong>{{workflow_name}}</strong> kapsamında aşağıdaki adımın tamamlanması gerekmektedir:</p>
  
  <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
    <p style="margin: 0; font-weight: bold; color: #1e293b;">{{step_name}}</p>
    <p style="margin: 5px 0 0 0; color: #64748b; font-size: 14px;">{{step_instruction}}</p>
  </div>

  <p>İşlemi onaylamak veya durumunu güncellemek için lütfen aşağıdaki butona tıklayınız:</p>
  
  <div style="text-align: center; margin: 30px 0;">
    <a href="{{action_url}}" style="background: #4f46e5; color: white; padding: 12px 25px; border-radius: 6px; text-decoration: none; font-weight: bold;">İşlemi Görüntüle</a>
  </div>

  <p style="font-size: 12px; color: #94a3b8; border-top: 1px solid #eee; pt: 20px; mt: 40px;">
    Bu e-posta <strong>Hiipota Yönetim Destek Sistemi</strong> tarafından otomatik olarak oluşturulmuştur.
  </p>
</div>
    `.trim();
  };

  return (
    <div className="space-y-8 max-w-[1200px] mx-auto pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Mail className="w-8 h-8 text-indigo-600" />
            E-posta Bildirim Ayarları
          </h1>
          <p className="text-slate-500 text-sm font-medium">Süreç bildirimlerini ve kurumsal yazışma dilini özelleştirin</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sol Menü: Şablon Tipleri */}
        <div className="lg:col-span-4 space-y-3">
          <div className="bg-white p-4 rounded-[2rem] border border-slate-100 shadow-sm">
             <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 ml-2">ŞABLON SEÇİMİ</h3>
             {TEMPLATE_TYPES.map(type => (
               <button
                 key={type.id}
                 onClick={() => setActiveType(type.id)}
                 className={`w-full text-left p-4 rounded-2xl transition-all border ${
                   activeType === type.id 
                   ? 'bg-indigo-600 text-white border-indigo-600 shadow-lg shadow-indigo-100' 
                   : 'bg-white text-slate-600 border-transparent hover:bg-slate-50 hover:border-slate-100'
                 }`}
               >
                 <div className="font-bold text-sm">{type.label}</div>
                 <div className={`text-[10px] mt-1 ${activeType === type.id ? 'text-indigo-100' : 'text-slate-400'}`}>
                   {type.description}
                 </div>
               </button>
             ))}
          </div>

          <div className="bg-indigo-50 p-6 rounded-[2rem] border border-indigo-100">
             <div className="flex items-center gap-2 text-indigo-600 mb-3">
                <Info className="w-4 h-4" />
                <span className="text-xs font-black uppercase tracking-wider">Değişkenler</span>
             </div>
             <div className="space-y-2">
                {[
                  { key: "{{recipient_name}}", desc: "Alıcı Ad Soyad" },
                  { key: "{{employee_name}}", desc: "Personel Ad Soyad" },
                  { key: "{{workflow_name}}", desc: "Süreç Adı" },
                  { key: "{{step_name}}", desc: "Adım/Soru Metni" },
                  { key: "{{step_instruction}}", desc: "Özel Talimatlar" },
                  { key: "{{action_url}}", desc: "İşlem Linki" },
                ].map(v => (
                  <div key={v.key} className="flex items-center justify-between group">
                    <code className="text-[10px] bg-white px-1.5 py-0.5 rounded border border-indigo-100 font-mono text-indigo-600">{v.key}</code>
                    <span className="text-[10px] text-indigo-400 font-medium">{v.desc}</span>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* Sağ Panel: Editör */}
        <div className="lg:col-span-8 space-y-6">
           <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">E-POSTA KONUSU</label>
                <div className="relative">
                  <Type className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-4 py-3 text-sm focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-bold"
                    placeholder="E-posta konusu girin..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">E-POSTA İÇERİĞİ (HTML)</label>
                <div className="relative">
                  <Layout className="absolute left-4 top-4 w-4 h-4 text-slate-400" />
                  <textarea 
                    value={body}
                    onChange={e => setBody(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-12 pr-4 py-4 text-sm font-mono focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none transition-all h-[400px] resize-none"
                    placeholder="HTML formatında içerik..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                 <button 
                   onClick={() => {
                     setSubject(getDefaultSubject(activeType));
                     setBody(getDefaultBody(activeType));
                   }}
                   className="flex items-center gap-2 px-4 py-2 text-slate-400 hover:text-slate-600 text-xs font-bold transition-all"
                 >
                   <RotateCcw className="w-4 h-4" />
                   VARSAYILANA DÖN
                 </button>
                 <button 
                   onClick={handleSave}
                   disabled={isSaving}
                   className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white rounded-2xl text-sm font-black hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
                 >
                   {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                   DEĞİŞİKLİKLERİ KAYDET
                 </button>
              </div>
           </div>

           {/* Önizleme (Basit) */}
           <div className="bg-slate-900 rounded-[2.5rem] p-8 overflow-hidden">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-white font-bold flex items-center gap-2">
                  <Eye className="w-5 h-5 text-indigo-400" />
                  Canlı Önizleme
                </h3>
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">GÖRÜNÜM TASLAĞI</span>
              </div>
              <div 
                className="bg-white rounded-2xl p-6 min-h-[300px] overflow-auto text-slate-800"
                dangerouslySetInnerHTML={{ 
                  __html: body
                    .replace(/{{recipient_name}}/g, "Ahmet Yılmaz")
                    .replace(/{{employee_name}}/g, "Murat Aydın")
                    .replace(/{{workflow_name}}/g, "İşe Giriş Süreci")
                    .replace(/{{step_name}}/g, "Personel Dosyası Oluşturuldu mu?")
                    .replace(/{{step_instruction}}/g, "Lütfen fiziksel dosyayı hazırlayıp İK odasına teslim edin.")
                    .replace(/{{action_url}}/g, "#")
                }}
              />
           </div>
        </div>
      </div>
    </div>
  );
}
