"use client";

import { useState, useEffect } from "react";
import { 
  ShieldCheck, 
  Mail, 
  Plus, 
  Trash2, 
  Save, 
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Settings,
  UserPlus,
  Calendar,
  ArrowRight,
  X
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";

export default function ApprovalSettings() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [delegations, setDelegations] = useState<any[]>([]);
  const [mailTemplates, setMailTemplates] = useState<any[]>([]);
  const [standardReasons, setStandardReasons] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  
  const [isDelegationModalOpen, setIsDelegationModalOpen] = useState(false);
  const [newDelegation, setNewDelegation] = useState({
    fromEmployeeId: "",
    toEmployeeId: "",
    startDate: "",
    endDate: ""
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [res, delRes] = await Promise.all([
        fetch("/api/settings/approvals"),
        fetch("/api/settings/approvals/delegation")
      ]);
      const data = await res.json();
      const delData = await delRes.json();
      
      setDelegations(delData.delegations || []);
      setEmployees(delData.employees || []);
      setMailTemplates(data.mailTemplates || []);
      setStandardReasons(data.standardReasons || []);
    } catch (e) {
      console.error("Settings could not be loaded");
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveTemplates = async () => {
    setIsSaving(true);
    try {
      const res = await fetch("/api/settings/approvals", {
        method: "POST",
        body: JSON.stringify({ type: 'TEMPLATES', templates: mailTemplates })
      });
      if (res.ok) toast.success("E-posta şablonları başarıyla kaydedildi.");
    } catch (e) {
      toast.error("Şablonlar kaydedilemedi.");
    }
    setIsSaving(false);
  };

  const handleAddReason = () => {
    const reason = prompt("Yeni red nedeni:");
    const module = prompt("Modül (LEAVE, EXPENSE, OVERTIME):", "LEAVE");
    if (reason && module) {
      const newReasons = [...standardReasons, { reason, module }];
      setStandardReasons(newReasons);
      saveReasons(newReasons);
    }
  };

  const saveReasons = async (reasons: any[]) => {
    try {
      await fetch("/api/settings/approvals", {
        method: "POST",
        body: JSON.stringify({ type: 'STANDARD_REASONS', standardReasons: reasons })
      });
      toast.success("Red nedenleri güncellendi.");
    } catch (e) {
      toast.error("Hata oluştu.");
    }
  };

  const handleDeleteReason = (idx: number) => {
    const newReasons = standardReasons.filter((_, i) => i !== idx);
    setStandardReasons(newReasons);
    saveReasons(newReasons);
  };

  const handleCreateDelegation = async () => {
    if (!newDelegation.fromEmployeeId || !newDelegation.toEmployeeId || !newDelegation.startDate || !newDelegation.endDate) {
      toast.error("Lütfen tüm alanları doldurun.");
      return;
    }
    try {
      const res = await fetch("/api/settings/approvals/delegation", {
        method: "POST",
        body: JSON.stringify(newDelegation)
      });
      if (res.ok) {
        toast.success("Vekalet başarıyla oluşturuldu.");
        setIsDelegationModalOpen(false);
        fetchData();
      }
    } catch (e) {
      toast.error("Vekalet oluşturulamadı.");
    }
  };

  const handleDeleteDelegation = async (id: string) => {
    try {
      const res = await fetch(`/api/settings/approvals/delegation?id=${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        toast.success("Vekalet silindi.");
        fetchData();
      }
    } catch (e) {
      toast.error("Silinemedi.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  const templateTypes = [
    { type: 'NEW_APPROVAL', label: 'Yeni Onay Talebi', desc: 'Onaylayıcıya gider.' },
    { type: 'POKE_NOTIFICATION', label: 'Hatırlatma (Dürtme)', desc: 'Geciken onaylar için.' },
    { type: 'DECISION_FINAL', label: 'Sonuç Bildirimi', desc: 'Talep sahibine gider.' }
  ];

  return (
    <div className="space-y-8 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="ONAY SİSTEMİ AYARLARI"
          subtitle="Vekalet yönetimi, standart red nedenleri ve kurumsal e-posta şablonlarını buradan düzenleyin. Değişiklikler anında tüm sisteme yansır."
          icon={<Settings className="w-6 h-6 text-slate-500" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sol Kolon: Vekalet & Red Nedenleri */}
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
            <div className="p-8 border-b border-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6 text-indigo-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 uppercase">Onay Vekaletleri</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">Süreci aksatmamak için yetki devirleri tanımlayın.</p>
                </div>
              </div>
              <button 
                onClick={() => setIsDelegationModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-500/20"
              >
                <UserPlus className="w-4 h-4" /> Yeni Vekalet
              </button>
            </div>
            <div className="p-8">
              {delegations.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-3xl">
                  <p className="text-sm font-medium text-slate-400 italic">Henüz tanımlanmış bir vekalet bulunmuyor.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {delegations.map((del) => (
                    <div key={del.id} className="group flex items-center justify-between p-6 bg-slate-50 rounded-3xl border border-slate-100 hover:border-indigo-200 transition-all">
                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3">
                          <div className="text-sm font-bold text-slate-900">{del.fromEmployee.firstName} {del.fromEmployee.lastName}</div>
                          <ArrowRight className="w-4 h-4 text-slate-300" />
                          <div className="text-sm font-bold text-indigo-600">{del.toEmployee.firstName} {del.toEmployee.lastName}</div>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-500">
                          <Calendar className="w-3 h-3" />
                          {new Date(del.startDate).toLocaleDateString('tr-TR')} - {new Date(del.endDate).toLocaleDateString('tr-TR')}
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteDelegation(del.id)}
                        className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
            <div className="p-8 border-b border-slate-50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-50 rounded-2xl flex items-center justify-center">
                  <AlertTriangle className="w-6 h-6 text-rose-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-900 uppercase">Standart Red Nedenleri</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">Yöneticiler için hızlı seçim menüsü nedenleri.</p>
                </div>
              </div>
            </div>
            <div className="p-8 space-y-4">
              {standardReasons.map((reason, idx) => (
                <div key={idx} className="group flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:bg-white transition-all">
                  <div className="flex-1 text-sm font-bold text-slate-700">{reason.reason}</div>
                  <span className="px-2 py-1 bg-white border border-slate-200 rounded-lg text-[9px] font-black text-slate-400 uppercase tracking-widest">{reason.module}</span>
                  <button 
                    onClick={() => handleDeleteReason(idx)}
                    className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              <button 
                onClick={handleAddReason}
                className="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-xs font-bold text-slate-400 hover:border-indigo-300 hover:text-indigo-500 transition-all flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Yeni Neden Ekle
              </button>
            </div>
          </section>
        </div>

        {/* Sağ Kolon: Mailler */}
        <div className="space-y-8">
          <section className="bg-white border border-slate-100 rounded-[2.5rem] overflow-hidden shadow-sm">
            <div className="p-8 border-b border-slate-50 bg-slate-900 text-white">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                  <Mail className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold italic uppercase tracking-wider">E-Posta Şablonları</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">Kurumsal ve profesyonel onay dili.</p>
                </div>
              </div>
            </div>
            <div className="p-8 space-y-8">
              {templateTypes.map((tInfo) => {
                const template = mailTemplates.find(t => t.type === tInfo.type) || { subject: "", body: "" };
                return (
                  <div key={tInfo.type} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900 uppercase tracking-widest">{tInfo.label}</span>
                      <span className="text-[9px] font-medium text-slate-400 italic uppercase">{tInfo.desc}</span>
                    </div>
                    <input 
                      type="text" 
                      placeholder="E-posta Konusu"
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all"
                      value={template.subject}
                      onChange={(e) => {
                        const newTemplates = [...mailTemplates];
                        const idx = newTemplates.findIndex(t => t.type === tInfo.type);
                        if (idx > -1) newTemplates[idx].subject = e.target.value;
                        else newTemplates.push({ type: tInfo.type, subject: e.target.value, body: "" });
                        setMailTemplates(newTemplates);
                      }}
                    />
                    <textarea 
                      className="w-full px-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-medium text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 min-h-[120px] transition-all"
                      placeholder="E-posta içeriği (HTML desteklenir)..."
                      value={template.body}
                      onChange={(e) => {
                        const newTemplates = [...mailTemplates];
                        const idx = newTemplates.findIndex(t => t.type === tInfo.type);
                        if (idx > -1) newTemplates[idx].body = e.target.value;
                        else newTemplates.push({ type: tInfo.type, subject: "", body: e.target.value });
                        setMailTemplates(newTemplates);
                      }}
                    />
                  </div>
                );
              })}
              <button 
                onClick={handleSaveTemplates}
                disabled={isSaving}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl text-sm font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2"
              >
                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Tüm Şablonları Kaydet
              </button>
            </div>
          </section>

          <section className="bg-indigo-50 rounded-[2.5rem] p-8 border border-indigo-100/50">
            <h4 className="text-xs font-black text-indigo-900 uppercase tracking-widest flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-indigo-500" /> Dinamik Alanlar
            </h4>
            <div className="space-y-2">
              {[
                { key: '{requester_name}', desc: 'Talep eden personelin adı' },
                { key: '{request_type}', desc: 'İzin, Masraf vb. türü' },
                { key: '{approver_name}', desc: 'Onaylayacak yöneticinin adı' },
                { key: '{approval_url}', desc: 'Onay paneline giden link' }
              ].map(tag => (
                <div key={tag.key} className="flex items-center justify-between text-[10px]">
                  <code className="bg-white px-1.5 py-0.5 rounded text-indigo-600 font-bold">{tag.key}</code>
                  <span className="text-slate-500 font-medium">{tag.desc}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Vekalet Modal */}
      {isDelegationModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in slide-in-from-bottom-4 duration-300">
            <div className="p-8 border-b border-slate-50 relative">
              <h3 className="text-2xl font-black text-slate-900 uppercase">Onay Vekaleti Oluştur</h3>
              <p className="text-sm text-slate-500 font-medium mt-2">Geçici süreyle onay yetkinizi devredin.</p>
              <button onClick={() => setIsDelegationModalOpen(false)} className="absolute top-8 right-8 p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Yetki Devreden</label>
                  <select 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold"
                    value={newDelegation.fromEmployeeId}
                    onChange={(e) => setNewDelegation({...newDelegation, fromEmployeeId: e.target.value})}
                  >
                    <option value="">Seçiniz...</option>
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Vekil Kişi</label>
                  <select 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold"
                    value={newDelegation.toEmployeeId}
                    onChange={(e) => setNewDelegation({...newDelegation, toEmployeeId: e.target.value})}
                  >
                    <option value="">Seçiniz...</option>
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Başlangıç</label>
                  <input 
                    type="date" 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold"
                    value={newDelegation.startDate}
                    onChange={(e) => setNewDelegation({...newDelegation, startDate: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Bitiş</label>
                  <input 
                    type="date" 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl text-xs font-bold"
                    value={newDelegation.endDate}
                    onChange={(e) => setNewDelegation({...newDelegation, endDate: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="p-8 bg-slate-50/50 flex gap-4">
              <button 
                onClick={() => setIsDelegationModalOpen(false)}
                className="flex-1 py-4 bg-white border border-slate-200 rounded-2xl text-xs font-black text-slate-500 hover:bg-slate-50 transition-all uppercase"
              >
                Vazgeç
              </button>
              <button 
                onClick={handleCreateDelegation}
                className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl text-xs font-black hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 transition-all uppercase"
              >
                Vekaleti Tanımla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
