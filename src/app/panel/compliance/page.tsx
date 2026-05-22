"use client";

import { useState, useEffect } from "react";
import { 
  ShieldCheck, FileCheck, Clock, 
  ChevronRight, CheckCircle, AlertTriangle,
  Loader2, Download, Eye, Lock,
  History, Info, FileSignature, 
  CheckCircle2, XCircle, Crown, BrainCircuit,
  Scale, BookOpen, ShieldAlert, BadgeCheck,
  Trash2, Key, FileText, Settings,
  Mail, Save, Sparkles
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

type Section = 'docs' | 'policies' | 'disciplinary' | 'osh' | 'destruction' | 'matrix' | 'nda' | 'reports' | 'logs' | 'settings';

export default function CompliancePage() {
  const [activeSection, setActiveSection] = useState<Section>('docs');
  const [data, setData] = useState<any[]>([]);
  const [settingsData, setSettingsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, [activeSection]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/compliance?section=${activeSection}`);
      const result = await res.json();
      if (activeSection === 'settings') {
        setSettingsData(result);
      } else {
        setData(result);
      }
    } catch (err) {
      toast.error("Veri yüklenemedi.");
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async (docId: string) => {
    try {
      const res = await fetch("/api/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sign", documentId: docId })
      });
      if (res.ok) {
        toast.success("Belge dijital olarak imzalandı ve mühürlendi.");
        fetchData();
        setSelectedItem(null);
      }
    } catch (err) {
      toast.error("İmza işlemi başarısız.");
    }
  };

  const updateTemplate = async (type: string, subject: string, body: string) => {
    try {
      const res = await fetch("/api/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_template", type, subject, body })
      });
      if (res.ok) {
        toast.success("E-posta şablonu güncellendi.");
        fetchData();
      }
    } catch (err) {
      toast.error("Güncelleme başarısız.");
    }
  };

  const sections = [
    { id: 'docs', label: 'KVKK Onayları', icon: <FileSignature className="w-4 h-4" /> },
    { id: 'policies', label: 'Politika Merkezi', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'disciplinary', label: 'Disiplin Süreçleri', icon: <Scale className="w-4 h-4" /> },
    { id: 'osh', label: 'İSG Sertifikaları', icon: <BadgeCheck className="w-4 h-4" /> },
    { id: 'destruction', label: 'Veri İmha', icon: <Trash2 className="w-4 h-4" /> },
    { id: 'matrix', label: 'Erişim Matrisi', icon: <Key className="w-4 h-4" /> },
    { id: 'logs', label: 'Hukuki Loglar', icon: <Clock className="w-4 h-4" /> },
    { id: 'settings', label: 'Ayarlar', icon: <Settings className="w-4 h-4" /> },
  ];

  const stats = [
    { id: 'rate', title: 'Uyum Oranı', value: '%98', subtitle: 'Genel Durum', icon: <ShieldCheck className="w-5 h-5" />, colorClass: 'bg-indigo-600' },
    { id: 'pending', title: 'Onay Bekleyen', value: '3', subtitle: 'Kritik İşlem', icon: <Clock className="w-5 h-5" />, colorClass: 'bg-amber-500' },
    { id: 'logs', title: 'Son Log', value: 'Az Önce', subtitle: 'Sistem Aktif', icon: <History className="w-5 h-5" />, colorClass: 'bg-slate-900' },
    { id: 'ai', title: 'AI Uyumluluk', value: 'Aktif', subtitle: 'Oto-Denetim', icon: <BrainCircuit className="w-5 h-5" />, colorClass: 'bg-blue-600' },
  ];

  return (
    <div className="space-y-6 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="HUKUKİ UYUM VE GÜVENLİK"
          subtitle="Kurumsal uyumluluk, veri güvenliği ve hukuki süreçlerinizi yapay zeka destekli yönetin."
          icon={<ShieldCheck className="w-6 h-6 text-indigo-500" />}
        />
      </div>

      <DashboardStats stats={stats} isSuperAdmin={true} />

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {sections.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSection(s.id as Section)}
            className={clsx(
              "px-6 py-3 rounded-2xl text-[11px] font-black uppercase italic transition-all flex items-center gap-2 whitespace-nowrap",
              activeSection === s.id 
                ? "bg-slate-900 text-white shadow-xl shadow-slate-200" 
                : "bg-white text-slate-500 hover:bg-slate-50 border border-slate-100"
            )}
          >
            {s.icon} {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Sidebar */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-gradient-to-br from-slate-900 to-indigo-950 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/20 blur-[60px] -mr-20 -mt-20" />
              <h3 className="text-[10px] font-black uppercase italic tracking-widest text-indigo-400 mb-6 flex items-center gap-2">
                <BrainCircuit className="w-5 h-5" /> AI Uyum Analizi
              </h3>
              <p className="text-[11px] text-slate-300 font-medium leading-relaxed mb-6 italic">
                Yapay zeka, tüm dökümanlarınızı ve süreçlerinizi güncel mevzuata göre denetler.
              </p>
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                 <div className="flex items-center justify-between mb-2">
                   <span className="text-[9px] font-black uppercase italic text-slate-400">Genel Skor</span>
                   <span className="text-xs font-black text-emerald-400 uppercase italic">Güvenli</span>
                 </div>
                 <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 w-[94%]" />
                 </div>
              </div>
           </div>

           <div className="bg-blue-50/50 rounded-[2.5rem] p-8 border border-blue-100">
              <h3 className="text-[10px] font-black text-blue-600 uppercase italic mb-4 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4" /> Kritik Uyarılar
              </h3>
              <ul className="space-y-4">
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-amber-500 mt-1" />
                  <p className="text-[10px] text-blue-900 font-bold leading-tight">2 Personel İSG yenilemesi bekliyor.</p>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1" />
                  <p className="text-[10px] text-blue-900 font-bold leading-tight">KVKK metni 2.0 sürümüne güncellendi.</p>
                </li>
              </ul>
           </div>
        </div>

        {/* Main Area */}
        <div className="lg:col-span-3">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 bg-white rounded-[3rem] border border-slate-100">
               <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
               <p className="text-[11px] font-black text-slate-400 uppercase italic tracking-widest">Veriler İşleniyor...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {activeSection === 'docs' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {data.map((doc) => (
                    <div key={doc.id} className="group bg-white p-8 rounded-[3rem] border border-slate-100 hover:shadow-2xl transition-all relative overflow-hidden">
                      {doc.isAccepted && <CheckCircle2 className="absolute top-6 right-6 w-10 h-10 text-emerald-500/20" />}
                      <div className={clsx(
                        "w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg mb-8 transition-transform group-hover:scale-110",
                        doc.isAccepted ? "bg-emerald-500 text-white" : "bg-slate-900 text-white"
                      )}>
                        {doc.isAccepted ? <ShieldCheck className="w-7 h-7" /> : <FileSignature className="w-7 h-7" />}
                      </div>
                      <span className="text-[9px] font-black text-indigo-600 uppercase italic tracking-widest bg-indigo-50 px-3 py-1 rounded-full mb-3 inline-block">Sürüm {doc.version}</span>
                      <h3 className="text-lg font-black text-slate-900 uppercase italic mb-3 tracking-tighter">{doc.title}</h3>
                      <p className="text-[11px] text-slate-500 font-medium leading-relaxed line-clamp-3 mb-8">{doc.content}</p>
                      <button 
                        onClick={() => setSelectedItem(doc)}
                        className={clsx(
                          "w-full py-4 rounded-2xl font-black text-[11px] uppercase italic transition-all flex items-center justify-center gap-2",
                          doc.isAccepted ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-xl shadow-indigo-200"
                        )}
                      >
                        {doc.isAccepted ? "Sertifikayı Görüntüle" : "İncele ve İmzala"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {activeSection === 'policies' && (
                <div className="bg-white rounded-[3rem] border border-slate-100 overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="p-8 border-b border-slate-50 flex items-center justify-between">
                     <h3 className="text-sm font-black text-slate-900 uppercase italic">Şirket Politikaları</h3>
                     <button className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase italic">Yeni Ekle</button>
                  </div>
                  <div className="divide-y divide-slate-50">
                    {data.map((policy) => (
                      <div key={policy.id} className="p-8 hover:bg-slate-50 transition-all flex items-center justify-between group">
                        <div className="flex items-center gap-6">
                           <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-400 flex items-center justify-center group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all">
                              <BookOpen className="w-6 h-6" />
                           </div>
                           <div>
                              <h4 className="text-sm font-black text-slate-800 uppercase italic tracking-tight">{policy.title}</h4>
                              <p className="text-[10px] font-bold text-slate-400 uppercase italic mt-1">{policy.category} • V{policy.version}</p>
                           </div>
                        </div>
                        <button className="p-3 bg-slate-100 text-slate-400 rounded-xl hover:bg-slate-900 hover:text-white transition-all"><Eye className="w-5 h-5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeSection === 'disciplinary' && (
                <div className="bg-white rounded-[3rem] border border-slate-100 overflow-hidden shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <div className="p-8 border-b border-slate-50">
                     <h3 className="text-sm font-black text-slate-900 uppercase italic">Disiplin Süreç Takibi</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-slate-50/50">
                          <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase italic">Personel</th>
                          <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase italic">İhlal Türü</th>
                          <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase italic">Tarih</th>
                          <th className="px-8 py-4 text-left text-[10px] font-black text-slate-400 uppercase italic">Durum</th>
                          <th className="px-8 py-4 text-right text-[10px] font-black text-slate-400 uppercase italic">İşlem</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {data.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50 transition-all">
                            <td className="px-8 py-6">
                               <p className="text-xs font-black text-slate-900 uppercase italic">{item.employee.firstName} {item.employee.lastName}</p>
                            </td>
                            <td className="px-8 py-6">
                               <p className="text-xs font-bold text-slate-600 italic">{item.incidentType}</p>
                            </td>
                            <td className="px-8 py-6">
                               <p className="text-[10px] font-bold text-slate-400 uppercase">{new Date(item.incidentDate).toLocaleDateString()}</p>
                            </td>
                            <td className="px-8 py-6">
                               <span className={clsx(
                                 "px-3 py-1 rounded-full text-[9px] font-black uppercase italic",
                                 item.status === 'OPEN' ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                               )}>{item.status}</span>
                            </td>
                            <td className="px-8 py-6 text-right">
                               <button className="p-2 text-slate-400 hover:text-indigo-600 transition-all"><Eye className="w-5 h-5" /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {activeSection === 'osh' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                   {data.map((cert) => (
                     <div key={cert.id} className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all group">
                        <div className="flex items-start justify-between mb-8">
                           <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                              <BadgeCheck className="w-8 h-8" />
                           </div>
                           <div className="text-right">
                              <p className="text-[10px] font-black text-slate-400 uppercase italic">Bitiş Tarihi</p>
                              <p className={clsx(
                                "text-xs font-black uppercase italic mt-1",
                                new Date(cert.expiryDate) < new Date() ? "text-red-500" : "text-emerald-500"
                              )}>{new Date(cert.expiryDate).toLocaleDateString()}</p>
                           </div>
                        </div>
                        <h4 className="text-sm font-black text-slate-900 uppercase italic mb-2 tracking-tight">{cert.name}</h4>
                        <p className="text-[11px] font-bold text-slate-400 uppercase italic mb-6">{cert.employee.firstName} {cert.employee.lastName}</p>
                        <button className="w-full py-4 bg-slate-50 text-slate-600 rounded-2xl text-[11px] font-black uppercase italic hover:bg-slate-900 hover:text-white transition-all flex items-center justify-center gap-2">
                           <Download className="w-4 h-4" /> Belgeyi İndir
                        </button>
                     </div>
                   ))}
                </div>
              )}

              {activeSection === 'logs' && (
                <div className="bg-slate-900 rounded-[3rem] p-8 text-white animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <div className="flex items-center justify-between mb-8">
                      <h3 className="text-sm font-black uppercase italic tracking-widest text-indigo-400 flex items-center gap-2"><Clock className="w-5 h-5" /> Zaman Damgalı Log Kayıtları</h3>
                      <button className="p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-all text-slate-400"><Download className="w-5 h-5" /></button>
                   </div>
                   <div className="space-y-4">
                      {data.map((log) => (
                        <div key={log.id} className="p-4 bg-white/5 rounded-2xl border border-white/5 flex items-center justify-between hover:bg-white/10 transition-all group">
                           <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center text-[10px] font-black italic border border-indigo-500/20">
                                 TS
                              </div>
                              <div>
                                 <p className="text-xs font-black uppercase italic text-slate-200">{log.action}</p>
                                 <p className="text-[10px] text-slate-500 font-medium italic mt-0.5">{log.details}</p>
                              </div>
                           </div>
                           <div className="text-right">
                              <p className="text-[10px] font-black text-slate-400 uppercase tabular-nums">{new Date(log.timestamp).toLocaleString('tr-TR')}</p>
                              <p className="text-[9px] text-indigo-400 font-bold uppercase italic mt-1 group-hover:text-indigo-300 transition-all">IP: {log.ipAddress}</p>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
              )}

              {activeSection === 'settings' && settingsData && (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                   <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
                      <h3 className="text-sm font-black text-slate-900 uppercase italic mb-8 flex items-center gap-2"><Settings className="w-5 h-5 text-indigo-600" /> Genel Uyum Ayarları</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                         <div className="space-y-4">
                            <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Veri Saklama Süresi (Yıl)</label>
                            <input 
                              type="number" 
                              defaultValue={settingsData.settings?.dataRetentionYears || 10}
                              className="w-full p-4 bg-slate-50 border-none rounded-2xl text-xs font-black focus:ring-2 ring-indigo-500 transition-all"
                            />
                         </div>
                         <div className="flex items-center justify-between p-6 bg-slate-50 rounded-[2rem]">
                            <div>
                               <p className="text-xs font-black text-slate-900 uppercase italic">Otomatik Veri İmhası</p>
                               <p className="text-[9px] font-bold text-slate-400 italic">Süresi dolan kayıtları sistemden sil.</p>
                            </div>
                            <button 
                              onClick={() => {
                                // Toggle logic
                              }}
                              className={clsx(
                                "w-12 h-6 rounded-full relative transition-all",
                                settingsData.settings?.autoDestructionEnabled ? "bg-indigo-600" : "bg-slate-300"
                              )}
                            >
                               <div className={clsx(
                                 "absolute top-1 w-4 h-4 bg-white rounded-full shadow-md transition-all",
                                 settingsData.settings?.autoDestructionEnabled ? "right-1" : "left-1"
                               )} />
                            </button>
                         </div>
                      </div>

                      {/* Reminder Settings - Flexi Design */}
                      <div className="mt-10 pt-10 border-t border-slate-50">
                         <div className="bg-indigo-50/50 p-8 rounded-[2.5rem] border border-indigo-100/50">
                            <div className="flex items-center justify-between mb-8">
                               <div className="flex items-center gap-4">
                                  <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg">
                                     <Mail className="w-6 h-6" />
                                  </div>
                                  <div>
                                     <h4 className="text-sm font-black text-indigo-900 uppercase italic leading-none">Otomatik Hatırlatıcılar</h4>
                                     <p className="text-[9px] font-bold text-indigo-400 uppercase italic mt-1">Eksik onaylar için sistem bildirimi</p>
                                  </div>
                               </div>
                               <button 
                                onClick={async () => {
                                  const newVal = !settingsData.settings?.remindersEnabled;
                                  await fetch("/api/compliance", {
                                    method: "POST",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ action: "update_settings", remindersEnabled: newVal })
                                  });
                                  fetchData();
                                }}
                                className={clsx(
                                  "w-14 h-7 rounded-full relative transition-all",
                                  settingsData.settings?.remindersEnabled ? "bg-indigo-600" : "bg-slate-300"
                                )}
                               >
                                  <div className={clsx(
                                    "absolute top-1 w-5 h-5 bg-white rounded-full shadow-md transition-all",
                                    settingsData.settings?.remindersEnabled ? "right-1" : "left-1"
                                  )} />
                               </button>
                            </div>

                            {settingsData.settings?.remindersEnabled && (
                              <div className="space-y-6 animate-in slide-in-from-top-4 duration-300">
                                 <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                       <label className="text-[10px] font-black text-slate-400 uppercase italic tracking-widest">Hatırlatma Sıklığı (Gün)</label>
                                       <span className="text-xs font-black text-indigo-600 italic">{settingsData.settings?.reminderIntervalDays || 7} Gün</span>
                                    </div>
                                    <input 
                                      type="range" 
                                      min="1" 
                                      max="30" 
                                      defaultValue={settingsData.settings?.reminderIntervalDays || 7}
                                      className="w-full accent-indigo-600 h-1.5 bg-indigo-100 rounded-full appearance-none cursor-pointer"
                                      onChange={async (e) => {
                                        // Update on release or debounce
                                      }}
                                    />
                                    <div className="flex justify-between text-[8px] font-black text-slate-300 uppercase italic">
                                       <span>1 Gün</span>
                                       <span>30 Gün</span>
                                    </div>
                                 </div>
                                 <div className="p-4 bg-indigo-600/5 rounded-2xl border border-indigo-600/10">
                                    <p className="text-[10px] text-indigo-700 font-bold italic leading-relaxed">
                                       * Seçili ise gönderilir. Sistem, henüz onaylanmamış KVKK metinleri ve politikalar için personellere kurumsal dilde hatırlatma e-postaları çıkaracaktır.
                                    </p>
                                 </div>
                              </div>
                            )}
                         </div>
                      </div>

                      <button className="mt-10 w-full py-4 bg-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase italic hover:bg-indigo-700 shadow-xl shadow-indigo-200 flex items-center justify-center gap-2">
                        <Save className="w-4 h-4" /> Değişiklikleri Kaydet
                      </button>
                   </div>

                   <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm">
                      <h3 className="text-sm font-black text-slate-900 uppercase italic mb-8 flex items-center gap-2"><Mail className="w-5 h-5 text-indigo-600" /> Kurumsal Bildirim Şablonları</h3>
                      <div className="space-y-6">
                        {settingsData.templates.map((tpl: any) => (
                          <div key={tpl.id} className="p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                             <div className="flex items-center justify-between mb-6">
                                <span className="text-[9px] font-black text-indigo-600 uppercase italic bg-indigo-50 px-3 py-1 rounded-full">{tpl.type}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase italic">Son Güncelleme: {new Date(tpl.updatedAt).toLocaleDateString()}</span>
                             </div>
                             <div className="space-y-4">
                                <input 
                                  className="w-full bg-white border-none rounded-xl p-4 text-xs font-black focus:ring-2 ring-indigo-500" 
                                  defaultValue={tpl.subject}
                                  onChange={(e) => tpl.subject = e.target.value}
                                />
                                <textarea 
                                  className="w-full bg-white border-none rounded-xl p-4 text-xs font-medium min-h-[120px] focus:ring-2 ring-indigo-500"
                                  defaultValue={tpl.body}
                                  onChange={(e) => tpl.body = e.target.value}
                                />
                             </div>
                             <button 
                                onClick={() => updateTemplate(tpl.type, tpl.subject, tpl.body)}
                                className="mt-6 px-6 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase italic hover:bg-black transition-all flex items-center gap-2"
                             >
                               <Save className="w-3.5 h-3.5" /> Şablonu Güncelle
                             </button>
                          </div>
                        ))}
                      </div>
                   </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modern Modal for Items */}
      {selectedItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[200] flex items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="bg-white w-full max-w-2xl rounded-[3.5rem] overflow-hidden shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="p-10 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-xl">
                       <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                       <h2 className="text-lg font-black text-slate-900 uppercase italic leading-none">{selectedItem.title || "Detaylar"}</h2>
                       <p className="text-[9px] font-black text-slate-400 uppercase italic mt-1 tracking-widest">Sürüm {selectedItem.version} • Hukuki Geçerlilik Sertifikası</p>
                    </div>
                 </div>
                 <button onClick={() => setSelectedItem(null)} className="p-2 hover:bg-slate-100 rounded-full transition-all text-slate-400 hover:text-slate-900">
                    <XCircle className="w-7 h-7" />
                 </button>
              </div>
              <div className="p-10 max-h-[60vh] overflow-y-auto scrollbar-hide">
                 <div className="prose prose-slate max-w-none">
                    <p className="text-sm text-slate-600 leading-relaxed font-medium whitespace-pre-wrap">{selectedItem.content}</p>
                 </div>
                 {selectedItem.isAccepted && (
                   <div className="mt-10 p-8 bg-emerald-50 rounded-[2.5rem] border border-emerald-100 flex flex-col items-center text-center">
                      <Crown className="w-10 h-10 text-emerald-600 mb-4" />
                      <h4 className="text-sm font-black text-emerald-900 uppercase italic mb-1">Mühürlendi ve Onaylandı</h4>
                      <p className="text-[10px] text-emerald-700 font-bold uppercase italic">Blockchain Verify Code: HIP-742-X9</p>
                   </div>
                 )}
              </div>
              {!selectedItem.isAccepted && (
                <div className="p-10 bg-slate-50/50 border-t border-slate-100">
                   <button 
                    onClick={() => handleSign(selectedItem.id)}
                    className="w-full py-5 bg-indigo-600 text-white rounded-2xl font-black text-sm uppercase italic hover:bg-indigo-700 shadow-2xl shadow-indigo-200 flex items-center justify-center gap-3"
                   >
                     <FileSignature className="w-5 h-5" /> Okudum, Anladım ve İmzala
                   </button>
                   <p className="text-[9px] text-center text-slate-400 font-bold uppercase italic mt-4">
                     Tıklayarak KVKK uyarınca dijital imzanızın hukuki geçerliliğini kabul edersiniz.
                   </p>
                </div>
              )}
           </div>
        </div>
      )}
    </div>
  );
}
