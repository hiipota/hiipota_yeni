"use client";

import { useEffect, useState } from "react";
import { Megaphone, Save, ArrowLeft, Mail, CheckCircle2, ShieldCheck, Globe, Building2 } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { clsx } from "clsx";
import { toast } from "react-hot-toast";

const TEMPLATE_TYPES = [
  { id: "NEW_ANNOUNCEMENT", label: "Yeni Duyuru Bildirimi", description: "Standart bir duyuru yayınlandığında personele gidecek mail." },
  { id: "URGENT_ANNOUNCEMENT", label: "Kritik Duyuru Bildirimi", description: "Acil/Kritik kodlu duyurularda personele gidecek mail." },
];

export default function AnnouncementSettingsPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [globalTemplates, setGlobalTemplates] = useState<any[]>([]);
  const [activeType, setActiveType] = useState("NEW_ANNOUNCEMENT");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [ccEmail, setCcEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchSettings();
  }, []);

  useEffect(() => {
    const t = templates.find(temp => temp.type === activeType) || 
              globalTemplates.find(temp => temp.type === activeType);
    if (t) {
      setSubject(t.subject);
      setBody(t.body);
      setIsActive(t.isActive);
    } else {
      setSubject("");
      setBody("");
      setIsActive(true);
    }
  }, [activeType, templates, globalTemplates]);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/announcements/settings");
      if (res.ok) {
        const data = await res.json();
        setTemplates(data.data.companyTemplates);
        setGlobalTemplates(data.data.globalTemplates);
        setCcEmail(data.data.confirmationCc || "");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/announcements/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeType,
          subject,
          body,
          isActive,
          confirmationCc: ccEmail
        })
      });

      if (res.ok) {
        toast.success("Ayarlar başarıyla kaydedildi.");
        fetchSettings();
      }
    } catch (error) {
      toast.error("Kaydedilirken bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const isCompanySpecific = templates.some(t => t.type === activeType);

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      <Link 
        href="/panel/announcements" 
        className="inline-flex items-center gap-2 text-slate-400 hover:text-indigo-600 transition-all font-black text-xs uppercase tracking-widest group"
      >
        <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100 group-hover:border-indigo-200 group-hover:bg-indigo-50">
          <ArrowLeft className="w-4 h-4" />
        </div>
        Modüle Dön
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
            <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
              <Mail className="w-8 h-8 text-white" />
            </div>
            Modül Ayarları
          </h1>
          <p className="text-slate-500 mt-2 font-medium italic">Kurumsal iletişim dilinizi ve mail şablonlarınızı buradan özelleştirin.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="space-y-4">
          {TEMPLATE_TYPES.map(type => (
            <button
              key={type.id}
              onClick={() => setActiveType(type.id)}
              className={clsx(
                "w-full p-6 rounded-[2rem] border-2 text-left transition-all relative overflow-hidden group",
                activeType === type.id ? "border-indigo-600 bg-white shadow-xl shadow-indigo-100" : "border-slate-50 bg-slate-50 hover:border-slate-200"
              )}
            >
               <div className="flex items-start justify-between relative z-10">
                  <div className="space-y-1">
                     <p className={clsx("font-black text-xs uppercase tracking-widest", activeType === type.id ? "text-indigo-600" : "text-slate-500")}>{type.label}</p>
                     <p className="text-[10px] text-slate-400 font-medium leading-relaxed italic">{type.description}</p>
                  </div>
                  {activeType === type.id && <CheckCircle2 className="w-5 h-5 text-indigo-600" />}
               </div>
               {activeType === type.id && <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-50 rounded-full -mr-12 -mt-12 group-hover:scale-110 transition-transform"></div>}
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 space-y-8">
           <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-8">
              <div className="flex items-center justify-between mb-2">
                 <div className="flex items-center gap-3">
                    {isCompanySpecific ? <Building2 className="w-5 h-5 text-indigo-500" /> : <Globe className="w-5 h-5 text-slate-400" />}
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                       {isCompanySpecific ? "ŞİRKET ÖZEL ŞABLONU AKTİF" : "GLOBAL VARSAYILAN ŞABLON KULLANILIYOR"}
                    </span>
                 </div>
                 <button 
                   onClick={() => setIsActive(!isActive)}
                   className={clsx(
                     "px-4 py-2 rounded-xl text-[10px] font-black uppercase italic tracking-widest transition-all",
                     isActive ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
                   )}
                 >
                    {isActive ? 'BİLDİRİMLER AÇIK' : 'BİLDİRİMLER KAPALI'}
                 </button>
              </div>

              <div className="space-y-6">
                 <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">E-POSTA KONUSU</label>
                    <input 
                      type="text" 
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-8 py-5 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-black text-sm"
                      placeholder="Mail konusu..."
                    />
                 </div>

                 <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">E-POSTA İÇERİĞİ (Rich Text)</label>
                    <textarea 
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      className="w-full min-h-[300px] px-8 py-8 rounded-[2.5rem] border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-medium text-slate-700 leading-relaxed resize-none"
                      placeholder="Mail içeriğini buraya yazın..."
                    ></textarea>
                  </div>

                  <div className="space-y-3 pt-6 border-t border-slate-50">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 italic">Onay Bildirimi CC Adresi (Opsiyonel)</label>
                    <input 
                      type="email" 
                      value={ccEmail}
                      onChange={(e) => setCcEmail(e.target.value)}
                      className="w-full px-8 py-4 rounded-2xl border-2 border-slate-50 bg-slate-50 focus:bg-white focus:border-indigo-500 outline-none transition-all font-bold text-sm"
                      placeholder="orn: ik@sirket.com"
                    />
                    <p className="text-[9px] text-slate-400 font-medium italic ml-2 leading-relaxed">
                      "Okudum Anladım" onayı istendiğinde, personele giden teyit mailinin bir kopyası bu adrese iletilir.
                    </p>
                  </div>
               </div>

               <div className="pt-8 border-t border-slate-50">
                 <button 
                   onClick={handleSave}
                   disabled={saving}
                   className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black rounded-3xl transition-all shadow-xl shadow-indigo-100 flex items-center justify-center gap-3 active:scale-95"
                 >
                    {saving ? <Save className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-5 h-5" />}
                    AYARLARI KAYDET VE UYGULA
                 </button>
              </div>
           </div>

           <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-4">
              <div className="flex items-center gap-3">
                 <ShieldCheck className="w-5 h-5 text-indigo-500" />
                 <h4 className="text-xs font-black uppercase tracking-widest text-slate-800">Mail Gönderim Politikası</h4>
              </div>
              <p className="text-xs text-slate-500 font-medium leading-relaxed italic">
                 Duyurular yayınlandığında, sistem otomatik olarak kuyruğa eklenir. Şirkete özel mail şablonu tanımlanmamışsa, süper admin tarafından belirlenen global kurumsal şablon kullanılır.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}
