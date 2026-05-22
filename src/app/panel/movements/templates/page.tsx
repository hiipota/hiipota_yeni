"use client";

import { useState, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  Calendar, 
  LayoutTemplate, 
  Edit3, 
  Search, 
  ChevronDown, 
  ChevronUp,
  Save,
  X,
  Building2,
  Globe,
  Settings2,
  Workflow,
  List as ListIcon,
  GitBranch,
  ArrowDown,
  Users,
  XCircle,
  Loader2
} from "lucide-react";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";

interface Step {
  id?: string;
  questionText: string;
  description: string;
  approverDescription: string;
  executorDescription: string;
  department: string;
}

interface Template {
  id: string;
  name: string;
  type: string;
  tenantId: string | null;
  isActive: boolean;
  steps: Step[];
  createdAt: string;
}

export default function TemplatesPage() {
  const { data: session } = useSession();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("ONBOARDING");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Table Customization State
  const [sortConfig, setSortConfig] = useState<{ key: string, direction: 'asc' | 'desc' } | null>(null);
  const [colWidths, setColWidths] = useState<Record<string, number>>({});
  const [visibleColumns, setVisibleColumns] = useState<string[]>(['order', 'questionText', 'approverDescription', 'executorDescription', 'department', 'actions']);
  const [columnOrder, setColumnOrder] = useState<string[]>(['order', 'questionText', 'approverDescription', 'executorDescription', 'department', 'actions']);
  const [showConfigModal, setShowConfigModal] = useState(false);

  // Form state
  const [isEditing, setIsEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState("ONBOARDING");
  const [steps, setSteps] = useState<Step[]>([{ questionText: "", description: "", approverDescription: "", executorDescription: "", department: "" }]);

  const ALL_COLUMNS = [
    { id: 'order', label: '#' },
    { id: 'questionText', label: 'BAŞLIK' },
    { id: 'approverDescription', label: 'ONAYCI TALİMATI' },
    { id: 'executorDescription', label: 'UYGULAYICI TALİMATI' },
    { id: 'department', label: 'SORUMLU BİRİM' },
    { id: 'actions', label: 'İŞLEM' }
  ];

  useEffect(() => {
    const userPrefix = `tpl_v2_${session?.user?.email}`;
    const savedWidths = localStorage.getItem(`${userPrefix}_widths`);
    const savedVisible = localStorage.getItem(`${userPrefix}_visible`);
    const savedOrder = localStorage.getItem(`${userPrefix}_order`);
    
    if (savedWidths) setColWidths(JSON.parse(savedWidths));
    if (savedVisible) setVisibleColumns(JSON.parse(savedVisible));
    if (savedOrder) setColumnOrder(JSON.parse(savedOrder));
    
    fetchTemplates();
  }, [session?.user?.email]);

  const saveSettings = (visible: string[], order: string[]) => {
    const userPrefix = `tpl_v2_${session?.user?.email}`;
    localStorage.setItem(`${userPrefix}_visible`, JSON.stringify(visible));
    localStorage.setItem(`${userPrefix}_order`, JSON.stringify(order));
  };

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/movements/templates");
      const data = await res.json();
      if (data.templates) {
        setTemplates(data.templates);
        const firstOfCat = data.templates.find((t: any) => t.type === activeCategory);
        if (firstOfCat) setSelectedTemplateId(firstOfCat.id);
      }
    } catch (e) {
      toast.error("Şablonlar yüklenirken hata oluştu");
    }
    setIsLoading(false);
  };

  const handleWidthChange = (col: string, width: number) => {
    const newWidths = { ...colWidths, [col]: width };
    setColWidths(newWidths);
    localStorage.setItem(`tpl_v2_${session?.user?.email}_widths`, JSON.stringify(newWidths));
  };

  const handleAddStep = (index?: number) => {
    const newStep = { questionText: "", description: "", approverDescription: "", executorDescription: "", department: "" };
    if (index !== undefined) {
      const newSteps = [...steps];
      newSteps.splice(index + 1, 0, newStep);
      setSteps(newSteps);
    } else {
      setSteps([...steps, newStep]);
    }
  };

  const handleRemoveStep = (index: number) => {
    if (steps.length === 1) return;
    const newSteps = [...steps];
    newSteps.splice(index, 1);
    setSteps(newSteps);
  };

  const handleStepChange = (index: number, field: keyof Step, value: string) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setSteps(newSteps);
  };

  const handleMoveStep = (index: number, direction: 'up' | 'down') => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === steps.length - 1) return;
    
    const newSteps = [...steps];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]];
    setSteps(newSteps);
  };

  const handleSave = async () => {
    if (!name || steps.some(s => !s.questionText)) {
      toast.error("Lütfen şablon adını ve tüm soru metinlerini doldurun");
      return;
    }

    try {
      const url = isEditing ? `/api/movements/templates/${isEditing}` : "/api/movements/templates";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, type, steps, isActive: true })
      });
      const data = await res.json();

      if (data.success) {
        toast.success(isEditing ? "Şablon güncellendi" : "Şablon oluşturuldu");
        resetForm();
        fetchTemplates();
      } else {
        toast.error(data.error || "Bir hata oluştu");
      }
    } catch (e) {
      toast.error("İşlem sırasında hata oluştu");
    }
  };

  const handleEdit = (tpl: Template) => {
    setIsEditing(tpl.id);
    setName(tpl.name);
    setType(tpl.type);
    setSteps(tpl.steps.map(s => ({
      questionText: s.questionText,
      description: s.description || "",
      approverDescription: s.approverDescription || "",
      executorDescription: s.executorDescription || "",
      department: s.department || ""
    })));
    const element = document.getElementById('designer-section');
    if (element) element.scrollIntoView({ behavior: 'smooth' });
  };

  const resetForm = () => {
    const tpl = templates.find(t => t.id === selectedTemplateId);
    if (tpl) {
      handleEdit(tpl);
    } else {
      setIsEditing(null);
      setName("");
      setType(activeCategory);
      setSteps([{ questionText: "", description: "", approverDescription: "", executorDescription: "", department: "" }]);
    }
  };

  useEffect(() => {
    if (selectedTemplateId) {
      const tpl = templates.find(t => t.id === selectedTemplateId);
      if (tpl) handleEdit(tpl);
    }
  }, [selectedTemplateId, templates]);

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId);
  const sortedSteps = [...(selectedTemplate?.steps || [])].sort((a: any, b: any) => {
    if (!sortConfig) return 0;
    const aVal = a[sortConfig.key] || "";
    const bVal = b[sortConfig.key] || "";
    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  return (
    <div className="space-y-8 max-w-[1800px] mx-auto pb-20 p-6">
      {/* Table Customization Modal */}
      {showConfigModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-[3rem] shadow-2xl w-full max-w-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-10 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black italic uppercase tracking-tighter text-slate-900">Tabloyu Kişiselleştir</h3>
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">GÖRÜNÜR KOLONLARI VE SIRALAMAYI YÖNETİN</p>
              </div>
              <button onClick={() => setShowConfigModal(false)} className="w-12 h-12 bg-slate-50 text-slate-400 hover:text-rose-500 rounded-2xl flex items-center justify-center transition-all">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-10 space-y-8">
              <div className="space-y-4">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block">KOLON YÖNETİMİ</label>
                <div className="space-y-2">
                  {columnOrder.map((colId, index) => {
                    const col = ALL_COLUMNS.find(c => c.id === colId);
                    if (!col) return null;
                    return (
                      <div key={colId} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group">
                        <div className="flex items-center gap-4">
                          <span className="text-xs font-black text-slate-700 uppercase tracking-widest">{col.label}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => {
                              const newOrder = [...columnOrder];
                              if (index > 0) {
                                [newOrder[index], newOrder[index-1]] = [newOrder[index-1], newOrder[index]];
                                setColumnOrder(newOrder);
                                saveSettings(visibleColumns, newOrder);
                              }
                            }}
                            className="p-1.5 hover:bg-white rounded-lg text-slate-400 hover:text-indigo-600 transition-all"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => {
                              const newOrder = [...columnOrder];
                              if (index < columnOrder.length - 1) {
                                [newOrder[index], newOrder[index+1]] = [newOrder[index+1], newOrder[index]];
                                setColumnOrder(newOrder);
                                saveSettings(visibleColumns, newOrder);
                              }
                            }}
                            className="p-1.5 hover:bg-white rounded-lg text-slate-400 hover:text-indigo-600 transition-all"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                          <div className="h-6 w-px bg-slate-200 mx-2" />
                          <button 
                            onClick={() => {
                              const newVisible = visibleColumns.includes(colId) 
                                ? visibleColumns.filter(id => id !== colId)
                                : [...visibleColumns, colId];
                              setVisibleColumns(newVisible);
                              saveSettings(newVisible, columnOrder);
                            }}
                            className={clsx(
                              "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                              visibleColumns.includes(colId) ? "bg-emerald-500 text-white shadow-lg shadow-emerald-100" : "bg-slate-200 text-slate-400"
                            )}
                          >
                            {visibleColumns.includes(colId) ? <div className="w-2 h-2 bg-white rounded-full animate-pulse" /> : <X className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            
            <div className="p-10 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button onClick={() => setShowConfigModal(false)} className="px-10 py-4 bg-slate-900 text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-black transition-all shadow-xl">AYARLARI UYGULA</button>
            </div>
          </div>
        </div>
      )}

      {/* 3 Main Category Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { id: "ONBOARDING", label: "İşe Giriş", icon: <Users className="w-8 h-8" />, color: "emerald", desc: "Yeni personel karşılama süreçleri" },
          { id: "OFFBOARDING", label: "İşten Çıkış", icon: <XCircle className="w-8 h-8" />, color: "rose", desc: "Kurumsal ayrılma prosedürleri" },
          { id: "INTERNAL", label: "Şirket İçi Hareket", icon: <GitBranch className="w-8 h-8" />, color: "amber", desc: "Terfi, transfer ve departman değişikliği" }
        ].map(cat => (
          <button
            key={cat.id}
            onClick={() => {
              setActiveCategory(cat.id);
              const first = templates.find(t => t.type === cat.id);
              if (first) {
                setSelectedTemplateId(first.id);
              } else {
                setSelectedTemplateId(null);
                resetForm();
              }
            }}
            className={clsx(
              "relative overflow-hidden p-8 rounded-[2.5rem] border-2 transition-all text-left group",
              activeCategory === cat.id 
                ? `bg-${cat.color}-600 border-${cat.color}-600 text-white shadow-2xl shadow-${cat.color}-200 scale-[1.02]` 
                : "bg-white border-slate-100 text-slate-600 hover:border-slate-200 hover:shadow-xl"
            )}
          >
            <div className={clsx(
              "w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110",
              activeCategory === cat.id ? "bg-white/20" : `bg-${cat.color}-50 text-${cat.color}-600`
            )}>
              {cat.icon}
            </div>
            <h3 className="text-2xl font-black italic uppercase tracking-tighter mb-2">{cat.label}</h3>
            <p className={clsx("text-xs font-medium opacity-70", activeCategory === cat.id ? "text-white" : "text-slate-400")}>{cat.desc}</p>
          </button>
        ))}
      </div>

      {/* Main Table Section */}
      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden min-h-[500px] flex flex-col">
        <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-50/30">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-3">
              {activeCategory === 'ONBOARDING' ? 'İşe Giriş' : activeCategory === 'OFFBOARDING' ? 'İşten Çıkış' : 'Şirket İçi Hareket'} Süreç Maddeleri
            </h2>
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">AKTİF ŞABLON:</span>
              <select 
                value={selectedTemplateId || ""} 
                onChange={e => setSelectedTemplateId(e.target.value)}
                className="bg-transparent border-none p-0 text-xs font-black text-indigo-600 outline-none cursor-pointer hover:underline"
              >
                {templates.filter(t => t.type === activeCategory).map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4">
             <button 
                onClick={() => setShowConfigModal(true)}
                className="px-6 py-3 bg-white border-2 border-slate-100 text-slate-600 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:border-indigo-200 hover:text-indigo-600 transition-all flex items-center gap-2"
              >
                <Settings2 className="w-4 h-4" /> Şablon Tablosunu Düzenle
              </button>
             <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Maddelerde ara..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="bg-white border border-slate-200 rounded-2xl pl-12 pr-6 py-3 text-sm outline-none transition-all w-48"
                />
             </div>
          </div>
        </div>

        <div className="flex-1 overflow-x-auto relative">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="bg-slate-50/50">
                {columnOrder.map(colId => {
                  if (!visibleColumns.includes(colId)) return null;
                  const col = ALL_COLUMNS.find(c => c.id === colId);
                  if (!col) return null;
                  
                  const defaultWidths: Record<string, number> = { order: 50, questionText: 250, approverDescription: 350, executorDescription: 350, department: 150, actions: 80 };
                  
                  return (
                    <th 
                      key={colId}
                      style={{ width: colWidths[colId] || defaultWidths[colId] }}
                      className="group relative px-4 py-3 text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100"
                    >
                      <div 
                        className="flex items-center gap-2 cursor-pointer hover:text-indigo-600 transition-colors"
                        onClick={() => colId !== 'actions' && setSortConfig({
                          key: colId,
                          direction: sortConfig?.key === colId && sortConfig.direction === 'asc' ? 'desc' : 'asc'
                        })}
                      >
                        {col.label}
                        {sortConfig?.key === colId && (
                          sortConfig.direction === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                        )}
                      </div>
                      <div 
                        onMouseDown={(e) => {
                          const startX = e.pageX;
                          const startWidth = colWidths[colId] || defaultWidths[colId];
                          const onMouseMove = (m: MouseEvent) => handleWidthChange(colId, Math.max(40, startWidth + (m.pageX - startX)));
                          const onMouseUp = () => { document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); };
                          document.addEventListener('mousemove', onMouseMove);
                          document.addEventListener('mouseup', onMouseUp);
                        }}
                        className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-indigo-400 opacity-0 group-hover:opacity-100" 
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {isLoading ? (
                <tr>
                  <td colSpan={visibleColumns.length} className="py-20 text-center">
                    <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mx-auto" />
                  </td>
                </tr>
              ) : sortedSteps.length > 0 ? sortedSteps.map((step: any, idx: number) => (
                <tr 
                  key={step.id || idx} 
                  onDoubleClick={() => selectedTemplate && handleEdit(selectedTemplate)}
                  className="hover:bg-slate-50 transition-colors group cursor-pointer"
                >
                  {columnOrder.map(colId => {
                    if (!visibleColumns.includes(colId)) return null;
                    return (
                      <td key={colId} className="px-4 py-1 border-b border-slate-50/50">
                        {colId === 'order' && <span className="text-[9px] font-black text-slate-300">{(idx + 1).toString().padStart(2, '0')}</span>}
                        {colId === 'questionText' && <p className="text-[10px] font-bold text-slate-800 truncate">{step.questionText}</p>}
                        {colId === 'approverDescription' && <p className="text-[9px] text-slate-500 truncate max-w-full">{step.approverDescription}</p>}
                        {colId === 'executorDescription' && <p className="text-[9px] text-slate-500 truncate max-w-full">{step.executorDescription}</p>}
                        {colId === 'department' && <span className="px-2 py-0.5 bg-slate-50 text-slate-500 text-[8px] font-black rounded border border-slate-100 uppercase tracking-widest">{step.department}</span>}
                        {colId === 'actions' && (
                          <div className="flex justify-end">
                            <button onClick={(e) => { e.stopPropagation(); selectedTemplate && handleEdit(selectedTemplate); }} className="p-1 text-slate-300 hover:text-indigo-600 transition-all opacity-0 group-hover:opacity-100">
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              )) : (
                <tr>
                  <td colSpan={visibleColumns.length} className="py-20 text-center">
                    <div className="max-w-md mx-auto space-y-4">
                      <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center mx-auto text-slate-300">
                         <LayoutTemplate className="w-8 h-8" />
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">BU KATEGORİDE MADDE BULUNAMADI</p>
                      <button 
                        onClick={() => handleAddStep()}
                        className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-100"
                      >
                        YENİ SÜREÇ OLUŞTUR
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Designer Section (Synced with selected template) */}
      <div id="designer-section" className="w-full">
        <div className="bg-white border-2 border-indigo-100 rounded-[4rem] p-10 lg:p-16 shadow-2xl shadow-indigo-100/50 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-50/30 rounded-full -mr-48 -mt-48 pointer-events-none" />
          
          <div className="flex items-center justify-between mb-12 relative z-10">
            <div>
              <h2 className="text-3xl font-black text-slate-900 italic uppercase tracking-tighter">
                Madde Düzenleme & Güncelleme
              </h2>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-2 bg-slate-100 inline-block px-3 py-1 rounded-full">
                SÜREÇ MADDELERİNİ (ADIMLARI) DÜZENLİYORSUNUZ
              </p>
            </div>
            {isEditing && (
              <button onClick={resetForm} className="px-6 py-3 bg-rose-50 hover:bg-rose-100 text-rose-500 rounded-2xl transition-all border border-rose-100 font-black text-xs uppercase tracking-widest flex items-center gap-2">
                <X className="w-5 h-5" /> DÜZENLEMEYİ İPTAL ET
              </button>
            )}
          </div>
          
          <div className="space-y-12 relative z-10">
            <div className="pt-10 border-t border-slate-100">
              <div className="flex items-center justify-between mb-10">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                  <div className="w-1.5 h-6 bg-indigo-500 rounded-full" />
                  SÜREÇ ADIMLARI
                </h3>
                <button onClick={() => handleAddStep()} className="flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 transition-all font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100">
                  <Plus className="w-5 h-5" /> YENİ SÜREÇ OLUŞTUR
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                {steps.map((step, index) => (
                  <div key={index} className="relative group">
                    <div className="flex flex-col h-full bg-slate-50/50 border-2 border-slate-100 rounded-[2.5rem] p-6 hover:bg-white hover:border-indigo-200 hover:shadow-2xl transition-all duration-500 relative">
                      <div className="absolute -top-4 -left-4 w-10 h-10 bg-white border-2 border-indigo-100 rounded-xl flex items-center justify-center text-md font-black text-indigo-600 shadow-xl group-hover:bg-indigo-600 group-hover:text-white transition-all">
                        {index + 1}
                      </div>
                      
                      {steps.length > 1 && (
                        <div className="absolute -top-4 -right-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                          {index > 0 && (
                            <button 
                              onClick={() => handleMoveStep(index, 'up')}
                              className="p-2.5 bg-white text-slate-400 hover:text-indigo-600 rounded-xl border-2 border-slate-100 hover:border-indigo-100 shadow-xl transition-all"
                            >
                              <ChevronUp className="w-4 h-4" />
                            </button>
                          )}
                          {index < steps.length - 1 && (
                            <button 
                              onClick={() => handleMoveStep(index, 'down')}
                              className="p-2.5 bg-white text-slate-400 hover:text-indigo-600 rounded-xl border-2 border-slate-100 hover:border-indigo-100 shadow-xl transition-all"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>
                          )}
                          <button 
                            onClick={() => handleRemoveStep(index)}
                            className="p-2.5 bg-white text-slate-400 hover:text-rose-500 rounded-xl border-2 border-slate-100 hover:border-rose-100 shadow-xl transition-all"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
 
                      <input 
                        type="text" 
                        placeholder="Adım Başlığı"
                        value={step.questionText}
                        onChange={e => handleStepChange(index, "questionText", e.target.value)}
                        className="w-full bg-transparent border-none p-0 text-lg font-black text-slate-900 placeholder:text-slate-200 outline-none focus:ring-0 mb-4"
                      />
                      
                      <div className="space-y-4 flex-1">
                        <div className="grid grid-cols-1 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-blue-500 uppercase tracking-widest ml-1">Onaycı Talimatı</label>
                            <textarea 
                              value={step.approverDescription}
                              onChange={e => handleStepChange(index, "approverDescription", e.target.value)}
                              className="w-full bg-white border-2 border-slate-100 rounded-xl p-4 text-xs text-slate-600 focus:border-blue-200 focus:ring-4 focus:ring-blue-50/50 resize-none h-20 outline-none transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-emerald-500 uppercase tracking-widest ml-1">Uygulayıcı Talimatı</label>
                            <textarea 
                              value={step.executorDescription}
                              onChange={e => handleStepChange(index, "executorDescription", e.target.value)}
                              className="w-full bg-white border-2 border-slate-100 rounded-xl p-4 text-xs text-slate-600 focus:border-emerald-200 focus:ring-4 focus:ring-emerald-50/50 resize-none h-20 outline-none transition-all"
                            />
                          </div>
                        </div>
                        <div className="pt-2">
                          <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 block mb-1.5">Sorumlu Birim</label>
                          <input 
                            type="text" 
                            value={step.department}
                            onChange={e => handleStepChange(index, "department", e.target.value)}
                            className="w-full bg-white border-2 border-slate-100 rounded-xl px-5 py-3 text-xs font-black outline-none focus:border-indigo-200"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center pt-10">
              <button 
                onClick={handleSave}
                className={clsx(
                  "px-16 py-6 font-black rounded-[2.5rem] transition-all shadow-2xl flex items-center justify-center gap-4 text-lg tracking-tight hover:scale-105 active:scale-95",
                  isEditing ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-white'
                )}
              >
                {isEditing ? <Edit3 className="w-6 h-6" /> : <Save className="w-6 h-6" />}
                DEĞİŞİKLİKLERİ KAYDET
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
