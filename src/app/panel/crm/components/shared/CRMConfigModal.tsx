"use client"; 

import React, { useState, useEffect } from 'react';
import { 
  X, Shield, Bot, BarChart3, Users, Save, 
  Settings, CheckCircle2, AlertCircle, Info, Mail, Layout, QrCode, Plus, Trash2, Cpu
} from "lucide-react";
import { toast } from 'react-hot-toast';

interface CRMConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: any;
}

export default function CRMConfigModal({ isOpen, onClose, currentUser }: CRMConfigModalProps) {
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [managers, setManagers] = useState<string[]>([]);
  const [followUpBotEnabled, setFollowUpBotEnabled] = useState(false);
  const [activeTab, setActiveTab] = useState<'access' | 'pipeline' | 'email' | 'qr'>('access');
  const [pipelineStages, setPipelineStages] = useState<any[]>([]);
  const [mailTemplates, setMailTemplates] = useState<any[]>([]);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [qrSettings, setQrSettings] = useState<any>({ targetUrl: 'https://hiipota.com/p/', fields: ['name', 'title', 'phone', 'email'] });

  useEffect(() => {
    if (isOpen) {
      fetchConfig();
      fetchEmployees();
    }
  }, [isOpen]);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/admin/module-managers');
      const data = await res.json();
      setManagers(data.moduleManagers?.crm || []);
      
      const settingsRes = await fetch('/api/admin/tenant-settings');
      const settings = await settingsRes.json();
      setFollowUpBotEnabled(settings.crmFollowUpBot || false);
      setAiEnabled(settings.globalAiEnabled || false);

      const stagesRes = await fetch('/api/crm/config/pipeline');
      const stagesData = await stagesRes.json();
      setPipelineStages(stagesData);

      const mailRes = await fetch('/api/crm/config/mail');
      const mailData = await mailRes.json();
      setMailTemplates(mailData);
    } catch (error) {
      console.error(error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch('/api/employees');
      const data = await res.json();
      setEmployees(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      // 1. Save Managers
      await fetch('/api/admin/module-managers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          moduleManagers: { crm: managers } 
        })
      });

      // 2. Save Bot Setting
      await fetch('/api/admin/tenant-settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          crmFollowUpBot: followUpBotEnabled 
        })
      });

      // 3. Save Pipeline Stages
      await fetch('/api/crm/config/pipeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pipelineStages)
      });

      // 4. Save Mail Templates
      await fetch('/api/crm/config/mail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(mailTemplates)
      });

      toast.success("CRM Ayarları başarıyla güncellendi");
      onClose();
    } catch (error) {
      toast.error("Kaydedilirken bir hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQR = async (empId: string) => {
    try {
      const res = await fetch(`/api/crm/config/qr-generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ employeeId: empId, settings: qrSettings })
      });
      if (res.ok) {
        toast.success("QR Kod başarıyla oluşturuldu/güncellendi");
        fetchEmployees();
      }
    } catch (error) {
      toast.error("QR Kod oluşturulurken hata");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md transition-opacity" onClick={onClose} />
      
      <div className="relative bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[40px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-slate-900 text-white">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Settings className="w-6 h-6" />
             </div>
             <div>
                <h2 className="text-xl font-black italic tracking-tighter uppercase">CRM Komuta Merkezi</h2>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Yetki ve Otomasyon Ayarları</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex bg-slate-100 dark:bg-white/5 p-2 gap-2">
           {[
             { id: 'access', label: 'Erişim', icon: <Shield className="w-4 h-4" /> },
             { id: 'pipeline', label: 'Huni', icon: <Layout className="w-4 h-4" /> },
             { id: 'email', label: 'E-Posta', icon: <Mail className="w-4 h-4" /> },
             { id: 'qr', label: 'Satış QR', icon: <QrCode className="w-4 h-4" /> }
           ].map(tab => (
             <button
               key={tab.id}
               onClick={() => setActiveTab(tab.id as any)}
               className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${
                 activeTab === tab.id 
                 ? 'bg-white dark:bg-slate-800 text-indigo-600 shadow-sm shadow-indigo-500/10 scale-[1.02]' 
                 : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
               }`}
             >
               {tab.icon} {tab.label}
             </button>
           ))}
        </div>

        <div className="p-8 space-y-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
          
          {activeTab === 'access' && (
            <>
              {/* Section 1: Access Control */}
              <section className="space-y-4">
                 <div className="flex items-center gap-3 mb-2">
                    <Shield className="w-5 h-5 text-indigo-600" />
                    <h3 className="text-sm font-black uppercase tracking-widest italic">Erişim ve Yetkilendirme</h3>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {employees.map((emp) => {
                      if (!emp.userId) return null;
                      const isSelected = managers.includes(emp.userId);
                      return (
                        <button 
                          key={emp.id}
                          onClick={() => {
                            if (isSelected) setManagers(managers.filter(m => m !== emp.userId));
                            else setManagers([...managers, emp.userId]);
                          }}
                          className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all text-left ${
                            isSelected 
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-500/10' 
                            : 'border-gray-50 dark:border-white/5 bg-gray-50/50 dark:bg-white/2 hover:border-gray-200'
                          }`}
                        >
                           <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs ${isSelected ? 'bg-indigo-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                              {emp.firstName[0]}
                           </div>
                           <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold truncate">{emp.firstName} {emp.lastName}</p>
                              <p className="text-[9px] text-muted-foreground uppercase font-black">{emp.title || 'Personel'}</p>
                           </div>
                           {isSelected && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                        </button>
                      );
                    })}
                 </div>
              </section>

              {/* Section 2: Automation Bot */}
              <section className="p-6 bg-indigo-50 dark:bg-indigo-500/5 rounded-[2.5rem] border border-indigo-100 dark:border-indigo-500/10 space-y-4">
                 <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                       <Bot className="w-6 h-6 text-indigo-600" />
                       <div>
                          <h3 className="text-sm font-black uppercase tracking-widest italic">Takip Botu & Yapay Zeka</h3>
                          <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mt-1 italic">
                            {aiEnabled ? 'Sistem AI Entegre' : 'AI Devre Dışı'}
                          </p>
                       </div>
                    </div>
                    <button 
                      onClick={() => setFollowUpBotEnabled(!followUpBotEnabled)}
                      className={`relative w-14 h-7 rounded-full transition-colors duration-300 ${followUpBotEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
                    >
                       <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform duration-300 ${followUpBotEnabled ? 'translate-x-7' : ''}`} />
                    </button>
                 </div>
                 <div className="flex items-center gap-2 text-[11px] font-bold text-slate-500">
                    <Cpu className={`w-4 h-4 ${aiEnabled ? 'text-emerald-500' : 'text-slate-400'}`} />
                    Genel Ayarlar AI: {aiEnabled ? 'Açık' : 'Kapalı'}
                 </div>
              </section>
            </>
          )}

          {activeTab === 'pipeline' && (
            <section className="space-y-4">
               <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                     <Layout className="w-5 h-5 text-indigo-600" />
                     <h3 className="text-sm font-black uppercase tracking-widest italic">Huni Aşamaları</h3>
                  </div>
                  <button 
                    onClick={() => setPipelineStages([...pipelineStages, { name: 'Yeni Aşama', color: '#6366f1', order: pipelineStages.length }])}
                    className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all"
                  >
                     <Plus className="w-4 h-4" />
                  </button>
               </div>
               <div className="space-y-3">
                  {pipelineStages.sort((a,b) => a.order - b.order).map((stage, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-white dark:bg-white/2 border border-gray-100 dark:border-white/5 rounded-2xl group shadow-sm">
                       <div className="w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black bg-slate-100 dark:bg-white/5">
                          {idx + 1}
                       </div>
                       <input 
                         className="flex-1 bg-transparent border-none text-xs font-bold focus:ring-0" 
                         value={stage.name}
                         onChange={(e) => {
                           const newStages = [...pipelineStages];
                           newStages[idx].name = e.target.value;
                           setPipelineStages(newStages);
                         }}
                       />
                       <input 
                         type="color" 
                         className="w-6 h-6 rounded cursor-pointer border-none p-0 bg-transparent"
                         value={stage.color || '#6366f1'}
                         onChange={(e) => {
                            const newStages = [...pipelineStages];
                            newStages[idx].color = e.target.value;
                            setPipelineStages(newStages);
                         }}
                       />
                       <button 
                         onClick={() => setPipelineStages(pipelineStages.filter((_, i) => i !== idx))}
                         className="p-2 text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all"
                       >
                          <Trash2 className="w-4 h-4" />
                       </button>
                    </div>
                  ))}
               </div>
            </section>
          )}

          {activeTab === 'email' && (
            <section className="space-y-6">
               <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-sm font-black uppercase tracking-widest italic">Kurumsal E-Posta Şablonları</h3>
               </div>
               <div className="space-y-6">
                  {mailTemplates.map((template, idx) => (
                    <div key={idx} className="space-y-3 p-6 bg-slate-50 dark:bg-white/2 rounded-[2rem] border border-gray-100 dark:border-white/5">
                       <div className="flex justify-between items-center">
                          <span className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{template.type} ŞABLONU</span>
                          <div className="flex items-center gap-2">
                             <span className="text-[10px] font-black text-slate-400">AKTİF</span>
                             <button 
                               onClick={() => {
                                 const newT = [...mailTemplates];
                                 newT[idx].isActive = !newT[idx].isActive;
                                 setMailTemplates(newT);
                               }}
                               className={`w-10 h-5 rounded-full relative transition-colors ${template.isActive ? 'bg-indigo-600' : 'bg-slate-300'}`}
                             >
                                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${template.isActive ? 'translate-x-5' : ''}`} />
                             </button>
                          </div>
                       </div>
                       <div className="space-y-2">
                          <label className="text-[9px] font-black uppercase text-slate-400">Konu Satırı</label>
                          <input 
                            className="w-full bg-white dark:bg-slate-900 border border-gray-100 dark:border-white/10 rounded-xl px-4 py-2 text-xs font-bold"
                            value={template.subject}
                            onChange={(e) => {
                              const newT = [...mailTemplates];
                              newT[idx].subject = e.target.value;
                              setMailTemplates(newT);
                            }}
                          />
                       </div>
                       <div className="space-y-2">
                          <label className="text-[9px] font-black uppercase text-slate-400">Mesaj İçeriği</label>
                          <textarea 
                            rows={4}
                            className="w-full bg-white dark:bg-slate-900 border border-gray-100 dark:border-white/10 rounded-xl px-4 py-3 text-xs font-medium leading-relaxed resize-none"
                            value={template.body}
                            onChange={(e) => {
                              const newT = [...mailTemplates];
                              newT[idx].body = e.target.value;
                              setMailTemplates(newT);
                            }}
                          />
                          <p className="text-[9px] text-slate-400 italic">Değişkenler: [İlgili Kişi], [Şirket Adı], [Kullanıcı Adı]</p>
                       </div>
                    </div>
                  ))}
               </div>
            </section>
          )}

          {activeTab === 'qr' && (
            <section className="space-y-6">
               <div className="flex items-center gap-3">
                  <QrCode className="w-5 h-5 text-indigo-600" />
                  <h3 className="text-sm font-black uppercase tracking-widest italic">Satışçı QR Kod Yönetimi</h3>
               </div>
               <div className="p-6 bg-slate-900 text-white rounded-[2.5rem] space-y-4 shadow-xl">
                  <p className="text-xs font-medium leading-relaxed text-slate-300">
                    Satış temsilcilerinizin dijital kartvizit veya teklif sayfası için QR kodlarını buradan yönetebilirsiniz. Sadece yetkili personel bu işlemi gerçekleştirebilir.
                  </p>
                  <div className="space-y-3">
                     <label className="text-[9px] font-black uppercase tracking-widest text-slate-500">Hedef URL Yapısı</label>
                     <input 
                       className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-mono"
                       value={qrSettings.targetUrl}
                       onChange={(e) => setQrSettings({...qrSettings, targetUrl: e.target.value})}
                     />
                  </div>
               </div>

               <div className="space-y-3">
                  {employees.filter(e => e.userId).map((emp) => (
                    <div key={emp.id} className="flex items-center justify-between p-4 bg-white dark:bg-white/2 border border-gray-100 dark:border-white/5 rounded-2xl">
                       <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-indigo-600/10 flex items-center justify-center">
                             <Users className="w-5 h-5 text-indigo-600" />
                          </div>
                          <div>
                             <h4 className="text-xs font-black uppercase italic">{emp.firstName} {emp.lastName}</h4>
                             <p className="text-[9px] text-slate-400 font-bold uppercase">{emp.title || 'Satış Temsilcisi'}</p>
                          </div>
                       </div>
                       <div className="flex items-center gap-3">
                          {emp.qrCodeData && (
                            <div className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-lg text-[9px] font-black uppercase">
                               QR AKTİF
                            </div>
                          )}
                          <button 
                            onClick={() => handleGenerateQR(emp.id)}
                            className="p-3 bg-slate-900 text-white rounded-xl hover:bg-black transition-all shadow-lg shadow-black/10"
                            title="QR Kod Oluştur / Güncelle"
                          >
                             <QrCode className="w-4 h-4" />
                          </button>
                       </div>
                    </div>
                  ))}
               </div>
            </section>
          )}

        </div>

        <div className="p-8 border-t border-gray-100 dark:border-white/5 flex gap-4 bg-gray-50/50 dark:bg-white/2">
           <button 
             onClick={onClose}
             className="flex-1 py-4 text-sm font-black uppercase tracking-widest text-muted-foreground hover:bg-white rounded-2xl transition-all"
           >
              Vazgeç
           </button>
           <button 
             onClick={handleSave}
             disabled={loading}
             className="flex-[2] py-4 bg-slate-900 text-white text-sm font-black uppercase tracking-widest rounded-2xl shadow-xl hover:bg-black hover:scale-[1.02] active:scale-100 transition-all flex items-center justify-center gap-2"
           >
              {loading ? 'KAYDEDİLİYOR...' : 'AYARLARI KAYDET'}
           </button>
        </div>
      </div>
    </div>
  );
}
