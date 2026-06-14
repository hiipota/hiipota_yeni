"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Settings, GripVertical, Save, RefreshCw, 
  CheckCircle2, AlertCircle, Info, Trash2, Edit2, Plus
} from "lucide-react";
import { clsx } from "clsx";
import { EmployeeFieldConfig, DEFAULT_EMPLOYEE_FIELDS } from "@/lib/employee-fields";
import { toast } from "sonner";

export default function EmployeeFieldsPage() {
  const { data: session } = useSession();
  const [config, setConfig] = useState<EmployeeFieldConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [showAdıdModal, setShowAdıdModal] = useState(false);
  const [newFieldName, setNewFieldName] = useState("");
  const [newFieldType, setNewFieldType] = useState("text");

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/employees/settings");
      const data = await res.json();
      if (data.config) {
        // Sort by order
        setConfig(data.config.sort((a: any, b: any) => a.order - b.order));
      }
    } catch (error) {
      toast.error("Ayarlar yüklenirken hata oluxtu.");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/employees/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      if (res.ok) {
        toast.success("Ayarlar kaydıedildi.");
      } else {
        toast.error("Ayarlar kaydıedilemedi.");
      }
    } catch (error) {
      toast.error("Bir hata oluxtu.");
    }
    setSaving(false);
  };

  const updateField = (index: number, updates: Partial<EmployeeFieldConfig>) => {
    const newConfig = [...config];
    newConfig[index] = { ...newConfig[index], ...updates };
    
    // Davranış kuralı: "Gerek Yok" seçilirse girixte görünme Hayır olur
    if (updates.required === "NOT_NEEDED") {
      newConfig[index].showOnEntry = false;
    }
    
    setConfig(newConfig);
  };

  // Drag and Drop handlers
  const onDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
  };

  const onDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newConfig = [...config];
    const draggedItem = newConfig[draggedIndex];
    newConfig.splice(draggedIndex, 1);
    newConfig.splice(index, 0, draggedItem);
    
    // Update orders
    const updatedWithOrder = newConfig.map((item, i) => ({ ...item, order: i + 1 }));
    
    setDraggedIndex(index);
    setConfig(updatedWithOrder);
  };

  const onDragEnd = () => {
    setDraggedIndex(null);
  };

  const handleAdıdField = async () => {
    if (!newFieldName) return;
    
    const key = `custom_${newFieldName.toLowerCase().replace(/\s+/g, "_")}`;
    if (config.find(f => f.key === key)) {
      toast.error("Bu isimde bir alan zaten var.");
      return;
    }

    const newField: EmployeeFieldConfig = {
      key,
      label: newFieldName,
      type: newFieldType as any,
      required: "OPTIONAL",
      showOnEntry: true,
      order: config.length + 1,
      description: `${newFieldName} alanı (ŞŞirkete öözel).`
    };

    setConfig([...config, newField]);
    setShowAdıdModal(false);
    setNewFieldName("");
    toast.success("Alan listeye eklendi. Kaydetümeyi unutümayın.");

    // Arka planda DB'ye definition ekle (Super Adımin raporu için)
    fetch("/api/admin/employees/custom-fields", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newFieldName, type: newFieldType.toUpperCase() }),
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="w-8 h-8 text-slate-700 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Settings className="w-7 h-7 text-slate-700" />
            Personel Alanları Ayarları
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Personel ekleme ekranındaki alanların sırasını, zorunluluğunu ve görünürlüğünü yönetin.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowAdıdModal(true)}
            className="flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 text-slate-700 rounded-xl font-bold hover:bg-gray-50 transition-all"
          >
            <Plus className="w-4 h-4" />
            Yeni Alan Ekle
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 bg-slate-700 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-200 disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Değixiklikleri Kaydet
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-gray-100">
                <th className="w-12 px-4 py-4"></th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Alan Adıı</th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Alan Tipi</th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Zorunlu mu?</th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Girixte Görünsün mü?</th>
                <th className="px-4 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {config.map((field, index) => (
                <tr 
                  key={field.key}
                  draggable
                  onDragStart={(e) => onDragStart(e, index)}
                  onDragOver={(e) => onDragOver(e, index)}
                  onDragEnd={onDragEnd}
                  className={clsx(
                    "group transition-all hover:bg-slate-50/80",
                    draggedIndex === index ? "opacity-40 bg-slate-50" : "opacity-100"
                  )}
                >
                  <td className="px-4 py-4">
                    <div className="cursor-grab active:cursor-grabbing p-1 text-slate-300 group-hover:text-slate-400">
                      <GripVertical className="w-5 h-5" />
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-800">{field.label}</span>
                      <span className="text-[10px] text-slate-400 font-mono uppercase">{field.key}</span>
                    </div>
                  </td>
                  <td className="px-4 py-4">
                    <span className="inline-flex items-center px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-wider">
                      {field.type}
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    <select
                      value={field.required}
                      onChange={(e) => updateField(index, { required: e.target.value as any })}
                      className={clsx(
                        "text-xs font-bold px-3 py-1.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-slate-500 transition-all cursor-pointer",
                        field.required === "REQUIRED" ? "bg-red-50 border-red-100 text-red-600" :
                        field.required === "OPTIONAL" ? "bg-orange-50 border-orange-100 text-orange-600" :
                        "bg-slate-100 border-slate-200 text-slate-500"
                      )}
                    >
                      <option value="REQUIRED">🔴 Zorunlu</option>
                      <option value="OPTIONAL">🟡 İsteğe Bağlı</option>
                      <option value="NOT_NEEDED">⚫ Gerek Yok</option>
                    </select>
                  </td>
                  <td className="px-4 py-4">
                    <select
                      value={field.showOnEntry ? "YES" : "NO"}
                      disabled={field.required === "NOT_NEEDED"}
                      onChange={(e) => updateField(index, { showOnEntry: e.target.value === "YES" })}
                      className={clsx(
                        "text-xs font-bold px-3 py-1.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-slate-500 transition-all",
                        field.required === "NOT_NEEDED" ? "bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed" : "bg-white border-gray-200 text-slate-700 cursor-pointer"
                      )}
                    >
                      <option value="YES">✅ Evet</option>
                      <option value="NO">❌ Hayır</option>
                    </select>
                  </td>
                  <td className="px-4 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button className="p-2 hover:bg-blue-100 text-slate-700 rounded-xl transition-colors" title="Düzenle">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button className="p-2 hover:bg-red-100 text-red-600 rounded-xl transition-colors" title="Sil">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bilgilendirme */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-50 border border-blue-100 p-4 rounded-2xl flex gap-3">
          <Info className="w-5 h-5 text-slate-700 shrink-0" />
          <div className="text-xs text-blue-700 space-y-1">
            <p className="font-bold">Zorunlu mu? – Davranış Kuralları:</p>
            <ul className="list-disc ml-4 space-y-0.5">
              <li><strong>Zorunlu:</strong> Alan adının yanında ★ ixareti görünür. Boş geçilemez.</li>
              <li><strong>İsteğe Bağlı:</strong> Alan görünür, dolduruÖlüması zorunlu değildir.</li>
              <li><strong>Gerek Yok:</strong> Girixte Görünsün mü otomatik Hayır olur ve alan gizlenir.</li>
            </ul>
          </div>
        </div>
        <div className="bg-orange-50 border border-orange-100 p-4 rounded-2xl flex gap-3">
          <AlertCircle className="w-5 h-5 text-orange-600 shrink-0" />
          <div className="text-xs text-orange-700 space-y-1">
            <p className="font-bold">Önemli Not:</p>
            <p>Sıralama değixikliği yaptıktan sonra "Değixiklikleri Kaydet" butonuna basmayı unutümayın. Sıra değixikliği anında tüm kullanıcılar için güncellenecektir.</p>
          </div>
        </div>
      </div>

      {/* Alan Ekleme Modalı */}
      {showAdıdModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowAdıdModal(false)} />
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden z-10 p-8">
            <h2 className="text-xl font-black text-slate-900 mb-2">Yeni Öözel Alan</h2>
            <p className="text-sm text-slate-500 mb-6">ŞŞirketinize öözel yeni bir bilgi alanı tanımlayın.</p>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block uppercase">Alan Adıı</label>
                <input 
                  type="text" 
                  value={newFieldName}
                  onChange={(e) => setNewFieldName(e.target.value)}
                  placeholder="Örn: Ayakkabı Numarası"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600 mb-1 block uppercase">Veri Tipi</label>
                <select 
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500 bg-white"
                >
                  <option value="text">Düz Metin</option>
                  <option value="number">Sayı</option>
                  <option value="date">Tarih</option>
                  <option value="select">Seçim Listesi (Select)</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button 
                onClick={() => setShowAdıdModal(false)}
                className="flex-1 py-3 border border-gray-200 text-slate-600 rounded-2xl font-bold text-sm hover:bg-gray-50 transition-all"
              >
                Vazgeç
              </button>
              <button 
                onClick={handleAdıdField}
                className="flex-1 py-3 bg-slate-700 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
              >
                Ekle
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
