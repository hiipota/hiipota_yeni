"use client";

import { useEffect, useState } from "react";
import { 
  Plus, Search, Settings, Edit2, Trash2, LayoutGrid, Tag, 
  Shield, X, Save, AlertTriangle, Clock, Bell, CheckCircle2, ChevronRight, Layers
} from "lucide-react";
import { toast } from "sonner";
import { clsx } from "clsx";

export default function TemplateManager() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"templates" | "permissions" | "settings">("templates");
  const [permissions, setPermissions] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [showPermModal, setShowPermModal] = useState(false);
  const [newPerm, setNewPerm] = useState({ userId: "", category: "ALL" });
  const [moduleSettings, setModuleSettings] = useState({
    reminderHours: 24,
    enableApproval: true,
    notifyRequesterOnStatusChange: true
  });

  useEffect(() => {
    fetchTemplates();
    fetchPermissions();
    fetchEmployees();
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/tickets/settings");
      const data = await res.json();
      if (data && !data.error) setModuleSettings(data);
    } catch (e) {}
  };

  const saveSettings = async () => {
    try {
      const res = await fetch("/api/tickets/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(moduleSettings)
      });
      if (res.ok) toast.success("Ayarlar kaydedildi");
    } catch (e) { toast.error("Hata oluştu"); }
  };

  const fetchPermissions = async () => {
    try {
      const res = await fetch("/api/tickets/templates/permissions");
      const data = await res.json();
      if (Array.isArray(data)) {
        setPermissions(data);
      } else {
        setPermissions([]);
      }
    } catch (e) {
      setPermissions([]);
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await fetch("/api/employees");
      const data = await res.json();
      setEmployees(data.employees || []);
    } catch (e) {}
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch("/api/tickets/templates?manageable=true");
      const data = await res.json();
      if (Array.isArray(data)) {
        setTemplates(data);
      } else {
        setTemplates([]);
      }
    } catch (err) {
      toast.error("Şablonlar yüklenemedi");
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (template: any = null) => {
    setEditingTemplate(template || {
      name: "",
      description: "",
      category: "BT",
      slaHours: 24,
      isGlobal: false,
      defaultAssigneeId: "",
      defaultApproverId: "",
      fields: [{ name: "", label: "", type: "TEXT", isRequired: false, order: 0 }]
    });
    setIsModalOpen(true);
  };

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight uppercase leading-none italic">TALEP SİSTEMİ YÖNETİMİ</h1>
          <p className="text-slate-400 text-sm mt-1 font-medium italic opacity-70">Şablonlar, yetkilendirmeler ve modül ayarları.</p>
        </div>
        <div className="flex items-center gap-2 bg-slate-900/50 p-1.5 rounded-2xl border border-slate-800">
          <button 
            onClick={() => setActiveTab("templates")}
            className={clsx("px-4 py-2 rounded-xl font-bold text-[10px] uppercase transition-all tracking-widest", activeTab === "templates" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" : "text-slate-500 hover:text-white")}
          >
            Şablonlar
          </button>
          <button 
            onClick={() => setActiveTab("permissions")}
            className={clsx("px-4 py-2 rounded-xl font-bold text-[10px] uppercase transition-all tracking-widest", activeTab === "permissions" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" : "text-slate-500 hover:text-white")}
          >
            Yetkiler
          </button>
          <button 
            onClick={() => setActiveTab("settings")}
            className={clsx("px-4 py-2 rounded-xl font-bold text-[10px] uppercase transition-all tracking-widest", activeTab === "settings" ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20" : "text-slate-500 hover:text-white")}
          >
            <Settings className="w-3 h-3 inline-block mr-1" />
            Ayarlar
          </button>
          {activeTab !== "settings" && (
            <>
              <div className="w-px h-4 bg-slate-800 mx-2" />
              <button 
                onClick={() => activeTab === "templates" ? handleOpenModal() : setShowPermModal(true)}
                className="bg-white text-black px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-500 hover:text-white transition-all shadow-xl"
              >
                {activeTab === "templates" ? "YENİ ŞABLON" : "YENİ YETKİ"}
              </button>
            </>
          )}
        </div>
      </div>

      {activeTab === "templates" ? (
        /* Templates Grid */
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {loading ? (
            [1, 2, 3, 4, 5].map(i => <div key={i} className="h-40 bg-slate-800/20 rounded-3xl animate-pulse border border-slate-700" />)
          ) : Array.isArray(templates) && templates.map(template => (
            <div 
              key={template.id}
              className="bg-slate-800/40 border border-slate-700/50 p-0 rounded-[1.2rem] flex flex-col group hover:border-white transition-all hover:bg-slate-800/90 hover:-translate-y-1 shadow-lg hover:shadow-white/5 relative"
            >
              <div className="p-4 flex-1">
                <div className="flex items-center justify-between mb-3">
                  <span className={clsx(
                    "px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest",
                    template.tenantId ? "bg-amber-500 text-black" : "bg-indigo-600 text-white"
                  )}>
                    {template.tenantId ? "Özel" : "Global"}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button 
                      onClick={() => handleOpenModal(template)} 
                      className="w-7 h-7 bg-white/5 hover:bg-white hover:text-black rounded-lg flex items-center justify-center text-white/70 transition-all shadow-sm"
                      title="Düzenle"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      className="w-7 h-7 bg-white/5 hover:bg-rose-600 hover:text-white rounded-lg flex items-center justify-center text-white/70 transition-all shadow-sm"
                      title="Sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                
                <h3 className="text-[13px] font-black text-white uppercase tracking-tight line-clamp-1 mb-1.5 group-hover:text-indigo-400 transition-colors">
                  {template.name}
                </h3>
                
                <div className="flex items-center gap-1.5 text-[9px] font-black text-white/80 uppercase tracking-widest italic mb-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]"></div>
                  {template.category}
                </div>
                
                {/* Expanded Description on Hover */}
                <div className="relative">
                   <p className="text-slate-100 text-[11px] font-medium italic leading-relaxed opacity-90 line-clamp-2 group-hover:line-clamp-none transition-all duration-300">
                    {template.description || "Açıklama belirtilmemiş."}
                  </p>
                </div>
              </div>
              
              <div className="bg-slate-900/60 px-4 py-3 border-t border-slate-700/30 flex items-center justify-between mt-auto">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 text-[9px] font-black text-white">
                    <Layers className="w-3 h-3 text-indigo-400" />
                    {template.fields?.length || 0} ALAN
                  </div>
                  <div className="flex items-center gap-1 text-[9px] font-black text-white">
                    <Clock className="w-3 h-3 text-amber-400" />
                    {template.slaHours}H SLA
                  </div>
                </div>
                <button 
                  onClick={() => handleOpenModal(template)}
                  className="w-6 h-6 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-indigo-600 transition-all"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === "permissions" ? (
        /* Permissions Table */
        <div className="bg-slate-900/50 border border-slate-800 rounded-[2.5rem] overflow-hidden shadow-2xl">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/30">
                <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">YÖNETİCİ</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">KATEGORİ</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">TARİH</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] text-right">İŞLEM</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {Array.isArray(permissions) && permissions.map(perm => (
                <tr key={perm.id} className="hover:bg-indigo-600/5 transition-colors group cursor-default">
                  <td className="px-8 py-4">
                    <div className="font-bold text-white uppercase italic">{perm.user?.firstName} {perm.user?.lastName}</div>
                    <div className="text-[10px] text-slate-400 font-bold">{perm.user?.email}</div>
                  </td>
                  <td className="px-8 py-4">
                    <span className="px-2 py-1 rounded bg-indigo-500/10 text-indigo-400 text-[10px] font-black uppercase tracking-widest border border-indigo-500/20">
                      {perm.category}
                    </span>
                  </td>
                  <td className="px-8 py-4 text-[10px] font-black text-slate-400 italic">
                    {new Date(perm.createdAt).toLocaleDateString("tr-TR")}
                  </td>
                  <td className="px-8 py-4 text-right">
                    <button 
                      onClick={async () => {
                        if (confirm("Bu yetkiyi kaldırmak istediğinize emin misiniz?")) {
                          await fetch(`/api/tickets/templates/permissions?id=${perm.id}`, { method: "DELETE" });
                          fetchPermissions();
                          toast.success("Yetki kaldırıldı");
                        }
                      }}
                      className="p-2 hover:bg-red-500/10 text-slate-400 hover:text-red-500 transition-all rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {(!Array.isArray(permissions) || permissions.length === 0) && (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center text-slate-400 font-black uppercase tracking-widest italic opacity-50">Yetkili yönetici bulunmuyor</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        /* Settings Tab */
        <div className="max-w-2xl mx-auto space-y-6 animate-in slide-in-from-bottom-4">
          <div className="bg-slate-900/50 border border-slate-800 rounded-[2.5rem] p-8 space-y-8">
            <div className="flex items-center gap-4 text-indigo-400 mb-2">
              <Bell className="w-6 h-6" />
              <h2 className="text-xl font-black uppercase italic tracking-tight">Hatırlatma & Bildirim Ayarları</h2>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">HATIRLATMA SÜRESİ (SAAT)</label>
                <div className="flex items-center gap-4">
                  <input 
                    type="number"
                    className="w-32 bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white font-bold focus:ring-2 focus:ring-indigo-500/50"
                    value={moduleSettings.reminderHours}
                    onChange={(e) => setModuleSettings({...moduleSettings, reminderHours: parseInt(e.target.value)})}
                  />
                  <span className="text-xs font-bold text-slate-300 italic">
                    Talep oluşturulduktan sonra işlem yapılmazsa hem onaycıya hem de işi yapacak kişiye hatırlatma maili/pop-up'ı gider.
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-2xl border border-slate-800/50">
                <div>
                  <div className="text-sm font-black text-white uppercase mb-1">ONAY SİSTEMİNİ ETKİNLEŞTİR</div>
                  <div className="text-[10px] text-slate-400 font-bold">Şablonlarda onaycı tanımlandığında onay süreci otomatik başlar.</div>
                </div>
                <input 
                  type="checkbox"
                  className="w-6 h-6 rounded border-slate-800 bg-slate-950 text-indigo-600"
                  checked={moduleSettings.enableApproval}
                  onChange={(e) => setModuleSettings({...moduleSettings, enableApproval: e.target.checked})}
                />
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-950/50 rounded-2xl border border-slate-800/50">
                <div>
                  <div className="text-sm font-black text-white uppercase mb-1">DURUM DEĞİŞİKLİĞİ BİLDİRİMİ</div>
                  <div className="text-[10px] text-slate-400 font-bold">Talep çözüldüğünde veya kapatıldığında kullanıcıya pop-up bildirimi gider.</div>
                </div>
                <input 
                  type="checkbox"
                  className="w-6 h-6 rounded border-slate-800 bg-slate-950 text-indigo-600"
                  checked={moduleSettings.notifyRequesterOnStatusChange}
                  onChange={(e) => setModuleSettings({...moduleSettings, notifyRequesterOnStatusChange: e.target.checked})}
                />
              </div>
            </div>

            <button 
              onClick={saveSettings}
              className="w-full py-4 bg-white text-black font-black rounded-2xl shadow-xl transition-all hover:bg-indigo-500 hover:text-white uppercase text-xs tracking-[0.2em]"
            >
              MODÜL AYARLARINI KAYDET
            </button>
          </div>
        </div>
      )}

      {/* Template Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-md animate-in fade-in duration-300">
           <div className="bg-slate-900 border border-slate-800 w-full max-w-4xl max-h-[95vh] overflow-y-auto rounded-[3rem] shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="p-8 border-b border-slate-800 flex items-center justify-between sticky top-0 bg-slate-900 z-10">
                <div>
                  <h2 className="text-2xl font-black text-white uppercase tracking-tight italic">
                    {editingTemplate?.id ? "ŞABLONU GÜNCELLE" : "YENİ ŞABLON TASARLA"}
                  </h2>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Dinamik alanlar ve süreç sorumluları.</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="w-10 h-10 rounded-full hover:bg-slate-800 flex items-center justify-center text-slate-400 transition-all">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-8 space-y-8">
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">ŞABLON ADI</label>
                    <input 
                      type="text"
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white font-bold focus:ring-2 focus:ring-indigo-500/50 transition-all"
                      value={editingTemplate.name}
                      onChange={(e) => setEditingTemplate({...editingTemplate, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">KATEGORİ (ÖRN: BT, İK)</label>
                    <input 
                      type="text"
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white font-bold focus:ring-2 focus:ring-indigo-500/50 transition-all"
                      value={editingTemplate.category}
                      onChange={(e) => setEditingTemplate({...editingTemplate, category: e.target.value.toUpperCase()})}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">KULLANICI REHBERİ (AÇIKLAMA)</label>
                  <textarea 
                    rows={2}
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white font-bold focus:ring-2 focus:ring-indigo-500/50 transition-all resize-none italic"
                    value={editingTemplate.description}
                    onChange={(e) => setEditingTemplate({...editingTemplate, description: e.target.value})}
                  />
                </div>

                {/* Assignment & SLA */}
                <div className="grid grid-cols-3 gap-6 bg-slate-950/30 p-6 rounded-[2rem] border border-slate-800/50">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest ml-1">İŞİ YAPACAK KİŞİ</label>
                    <select 
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 px-4 text-xs text-white font-bold"
                      value={editingTemplate.defaultAssigneeId || ""}
                      onChange={(e) => setEditingTemplate({...editingTemplate, defaultAssigneeId: e.target.value})}
                    >
                      <option value="">OTOMATİK ATAMA YOK</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-amber-400 uppercase tracking-widest ml-1">ONAYLAYACAK KİŞİ</label>
                    <select 
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 px-4 text-xs text-white font-bold"
                      value={editingTemplate.defaultApproverId || ""}
                      onChange={(e) => setEditingTemplate({...editingTemplate, defaultApproverId: e.target.value})}
                    >
                      <option value="">ONAY SÜRECİ YOK</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">SLA (SAAT)</label>
                    <input 
                      type="number"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-3 px-4 text-xs text-white font-bold"
                      value={editingTemplate.slaHours}
                      onChange={(e) => setEditingTemplate({...editingTemplate, slaHours: e.target.value})}
                    />
                  </div>
                </div>

                {/* Fields Builder */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.3em] italic">Dinamik Veri Alanları</h3>
                    <button 
                      onClick={() => setEditingTemplate({
                        ...editingTemplate, 
                        fields: [...(editingTemplate.fields || []), { name: "", label: "", type: "TEXT", isRequired: false, order: (editingTemplate.fields?.length || 0) }]
                      })}
                      className="text-[9px] font-black text-black bg-white px-4 py-2 rounded-xl hover:bg-indigo-500 hover:text-white transition-all flex items-center gap-2"
                    >
                      <Plus className="w-3 h-3" /> YENİ ALAN EKLE
                    </button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {editingTemplate.fields?.map((field: any, idx: number) => (
                      <div key={idx} className="flex gap-2 bg-slate-950/50 p-4 rounded-2xl border border-slate-800/50 items-center">
                        <div className="flex-1 space-y-3">
                          <input 
                            placeholder="Etiket (Örn: Ekipman Adı)"
                            className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-[10px] text-white font-bold"
                            value={field.label}
                            onChange={(e) => {
                              const newFields = [...editingTemplate.fields];
                              newFields[idx].label = e.target.value;
                              newFields[idx].name = e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "_");
                              setEditingTemplate({...editingTemplate, fields: newFields});
                            }}
                          />
                          <div className="flex items-center gap-2">
                            <select 
                              className="flex-1 bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-[9px] text-slate-400 font-black"
                              value={field.type}
                              onChange={(e) => {
                                const newFields = [...editingTemplate.fields];
                                newFields[idx].type = e.target.value;
                                setEditingTemplate({...editingTemplate, fields: newFields});
                              }}
                            >
                              <option value="TEXT">METİN</option>
                              <option value="NUMBER">SAYI</option>
                              <option value="DATE">TARİH</option>
                              <option value="TEXTAREA">PARAGRAF</option>
                              <option value="SELECT">SEÇİM</option>
                            </select>
                            <label className="flex items-center gap-2 cursor-pointer bg-slate-900 px-3 py-2 rounded-xl border border-slate-800">
                              <input 
                                type="checkbox"
                                checked={field.isRequired}
                                onChange={(e) => {
                                  const newFields = [...editingTemplate.fields];
                                  newFields[idx].isRequired = e.target.checked;
                                  setEditingTemplate({...editingTemplate, fields: newFields});
                                }}
                              />
                              <span className="text-[9px] font-black text-slate-400 uppercase">ZORUNLU</span>
                            </label>
                          </div>
                        </div>
                        <button 
                          onClick={() => {
                            const newFields = editingTemplate.fields.filter((_: any, i: number) => i !== idx);
                            setEditingTemplate({...editingTemplate, fields: newFields});
                          }}
                          className="w-8 h-8 flex items-center justify-center bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <div className="flex items-center gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
                    <input 
                      type="checkbox"
                      id="isGlobal"
                      className="w-5 h-5 rounded border-slate-800 bg-slate-900 text-indigo-600"
                      checked={editingTemplate.isGlobal}
                      onChange={(e) => setEditingTemplate({...editingTemplate, isGlobal: e.target.checked})}
                    />
                    <label htmlFor="isGlobal" className="text-[10px] font-black text-white uppercase tracking-widest cursor-pointer">GLOBAL ŞABLON OLARAK KAYDET</label>
                  </div>
                  <button 
                    onClick={async () => {
                      try {
                        const res = await fetch("/api/tickets/templates", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(editingTemplate)
                        });
                        if (!res.ok) throw new Error("Kaydedilemedi");
                        toast.success("Şablon başarıyla kaydedildi");
                        setIsModalOpen(false);
                        fetchTemplates();
                      } catch (err) {
                        toast.error("Kaydetme sırasında bir hata oluştu");
                      }
                    }}
                    className="flex-1 py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-xl shadow-indigo-600/40 transition-all flex items-center justify-center gap-3 uppercase text-xs tracking-widest italic"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    Şablonu Yayınla
                  </button>
                </div>
              </div>
           </div>
        </div>
      )}

      {/* Permission Modal */}
      {showPermModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden">
              <div className="p-6 border-b border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-black text-white uppercase tracking-widest italic">KATEGORİ YÖNETİCİSİ ATA</h2>
                <button onClick={() => setShowPermModal(false)} className="text-slate-400 hover:text-white transition-all"><X /></button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">PERSONEL</label>
                  <select 
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-xs text-white font-bold"
                    value={newPerm.userId || ""}
                    onChange={(e) => setNewPerm({...newPerm, userId: e.target.value})}
                  >
                    <option value="">Seçiniz...</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">YÖNETECEĞİ KATEGORİ</label>
                  <input 
                    type="text"
                    placeholder="Örn: BT veya ALL"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-xs text-white font-bold"
                    value={newPerm.category}
                    onChange={(e) => setNewPerm({...newPerm, category: e.target.value.toUpperCase()})}
                  />
                </div>
                <button 
                  onClick={async () => {
                    if (!newPerm.userId) return toast.error("Personel seçin");
                    try {
                      await fetch("/api/tickets/templates/permissions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(newPerm)
                      });
                      toast.success("Yetki atandı");
                      setShowPermModal(false);
                      fetchPermissions();
                    } catch (e) { toast.error("Hata"); }
                  }}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-xl shadow-xl transition-all uppercase text-[10px] tracking-widest"
                >
                  YETKİYİ AKTİF ET
                </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
