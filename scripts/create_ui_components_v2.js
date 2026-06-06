const fs = require('fs');
const path = require('path');

const baseDir = path.join(__dirname, '..', 'src', 'app', 'panel', 'training-needs', 'components');

// ----------------------------------------------------
// 4. TrainingsManagement.tsx
// ----------------------------------------------------
const trainingsMgmtContent = `import { useState, useEffect } from "react";
import { X, Plus, Edit2, Loader2, Save, Trash2, CheckCircle2 } from "lucide-react";

interface TrainingsManagementProps {
  onClose: () => void;
}

export default function TrainingsManagement({ onClose }: TrainingsManagementProps) {
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState<any | null>(null);

  // Form State'leri
  const [newCatName, setNewCatName] = useState("");
  const [newTrainingName, setNewTrainingName] = useState("");
  const [newTrainingDesc, setNewTrainingDesc] = useState("");
  const [newTrainingLvl, setNewTrainingLvl] = useState("Orta Seviye");
  const [newTrainingDur, setNewTrainingDur] = useState("1 Gün");

  const [editTarget, setEditTarget] = useState<any | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editLvl, setEditLvl] = useState("");
  const [editDur, setEditDur] = useState("");

  const fetchTrainings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/training-needs/trainings");
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
        if (data.length > 0 && !activeCategory) {
          setActiveCategory(data[0]);
        } else if (activeCategory) {
          setActiveCategory(data.find((c: any) => c.id === activeCategory.id) || data[0]);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrainings();
  }, []);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName) return;
    try {
      const res = await fetch("/api/training-needs/trainings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "ADD_CATEGORY", name: newCatName })
      });
      if (res.ok) {
        setNewCatName("");
        fetchTrainings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrainingName || !activeCategory) return;
    try {
      const res = await fetch("/api/training-needs/trainings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ADD_TRAINING",
          categoryId: activeCategory.id,
          name: newTrainingName,
          description: newTrainingDesc,
          level: newTrainingLvl,
          duration: newTrainingDur
        })
      });
      if (res.ok) {
        setNewTrainingName("");
        setNewTrainingDesc("");
        fetchTrainings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdate = async () => {
    if (!editTarget) return;
    try {
      const res = await fetch("/api/training-needs/trainings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: editTarget.type,
          id: editTarget.id,
          name: editName,
          description: editDesc,
          level: editLvl,
          duration: editDur
        })
      });
      if (res.ok) {
        setEditTarget(null);
        fetchTrainings();
      }
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto animate-in fade-in duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-5xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-6 flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase italic tracking-tighter">Eğitim Tanımları Yönetimi</h2>
            <p className="text-slate-400 text-xs mt-1">Sistemdeki eğitim kategorilerini, eğitim başlıklarını ve açıklamalarını ekleyin veya düzenleyin.</p>
          </div>
          <button onClick={onClose} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-indigo-600 animate-spin" /></div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 overflow-hidden min-h-0 text-xs text-slate-600">
            
            {/* 1. Kolon: Kategoriler */}
            <div className="space-y-4 flex flex-col min-h-0">
              <h3 className="text-xs font-black text-slate-800 uppercase italic tracking-wider">Kategoriler ({categories.length})</h3>
              
              <form onSubmit={handleAddCategory} className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Yeni kategori adı..."
                  value={newCatName}
                  onChange={e => setNewCatName(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500 font-bold"
                />
                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition-all">Ekle</button>
              </form>

              <div className="space-y-1.5 overflow-y-auto flex-1 pr-1">
                {categories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => { setActiveCategory(cat); setEditTarget(null); }}
                    className={\`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between font-bold \${activeCategory?.id === cat.id ? 'bg-indigo-50/50 border-indigo-200 text-indigo-700 shadow-sm' : 'bg-white border-slate-100 hover:border-slate-200 text-slate-600'}\`}
                  >
                    <span>{cat.name}</span>
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px]">{cat.trainings?.length || 0} Eğitim</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Kolon: Seçili Kategori Altındaki Eğitimler */}
            <div className="lg:col-span-2 space-y-4 flex flex-col min-h-0">
              {activeCategory ? (
                <>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-slate-800 uppercase italic tracking-wider">
                      "{activeCategory.name}" Eğitimleri ({activeCategory.trainings?.length || 0})
                    </h3>
                    <button 
                      onClick={() => {
                        setEditTarget({ type: "CATEGORY", id: activeCategory.id });
                        setEditName(activeCategory.name);
                      }}
                      className="px-3 py-1 border border-slate-200 rounded-lg hover:border-indigo-600 hover:text-indigo-600 transition-all font-bold text-[10px]"
                    >
                      Kategoriyi Düzenle
                    </button>
                  </div>

                  {/* Yeni Eğitim Ekleme Formu */}
                  {editTarget === null && (
                    <form onSubmit={handleAddTraining} className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3">
                      <strong className="text-[10px] font-bold text-slate-700 uppercase block">Kategoriye Yeni Eğitim Ekle</strong>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input 
                          type="text" 
                          placeholder="Eğitim başlığı..."
                          value={newTrainingName}
                          onChange={e => setNewTrainingName(e.target.value)}
                          className="md:col-span-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500 font-bold"
                          required
                        />
                        <select 
                          value={newTrainingLvl} 
                          onChange={e => setNewTrainingLvl(e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500"
                        >
                          <option value="Başlangıç">Başlangıç</option>
                          <option value="Orta Seviye">Orta Seviye</option>
                          <option value="İleri Seviye">İleri Seviye</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input 
                          type="text" 
                          placeholder="Eğitim kısa açıklaması ('i' bilgi butonu için)..."
                          value={newTrainingDesc}
                          onChange={e => setNewTrainingDesc(e.target.value)}
                          className="md:col-span-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500"
                          required
                        />
                        <input 
                          type="text" 
                          placeholder="Örn: 8 Saat, 2 Gün"
                          value={newTrainingDur}
                          onChange={e => setNewTrainingDur(e.target.value)}
                          className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500"
                          required
                        />
                      </div>
                      <div className="flex justify-end">
                        <button type="submit" className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all">Eğitim Ekle</button>
                      </div>
                    </form>
                  )}

                  {/* Düzenleme Formu (Edit Mode) */}
                  {editTarget && (
                    <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100 space-y-3">
                      <strong className="text-[10px] font-bold text-amber-800 uppercase block">
                        {editTarget.type === "CATEGORY" ? "Kategoriyi Düzenle" : "Eğitimi Düzenle"}
                      </strong>
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input 
                            type="text" 
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500 font-bold"
                            placeholder="Adı..."
                          />
                          {editTarget.type === "TRAINING" && (
                            <select 
                              value={editLvl} 
                              onChange={e => setEditLvl(e.target.value)}
                              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500 font-bold"
                            >
                              <option value="Başlangıç">Başlangıç</option>
                              <option value="Orta Seviye">Orta Seviye</option>
                              <option value="İleri Seviye">İleri Seviye</option>
                            </select>
                          )}
                        </div>
                        {editTarget.type === "TRAINING" && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input 
                              type="text" 
                              value={editDesc}
                              onChange={e => setEditDesc(e.target.value)}
                              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500"
                              placeholder="Açıklama..."
                            />
                            <input 
                              type="text" 
                              value={editDur}
                              onChange={e => setEditDur(e.target.value)}
                              className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 outline-none focus:border-indigo-500 font-bold"
                              placeholder="Süre..."
                            />
                          </div>
                        )}
                      </div>
                      <div className="flex justify-end gap-2">
                        <button onClick={() => setEditTarget(null)} className="px-4 py-2 border border-slate-200 rounded-xl font-bold bg-white">Vazgeç</button>
                        <button onClick={handleUpdate} className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold transition-all flex items-center gap-1.5 shadow-md shadow-indigo-100">
                          <Save className="w-3.5 h-3.5" /> Değişiklikleri Kaydet
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Eğitimler Tablosu */}
                  <div className="overflow-y-auto flex-1 pr-1 space-y-2">
                    {activeCategory.trainings?.map((t: any) => (
                      <div key={t.id} className="p-4 bg-white border border-slate-100 rounded-2xl hover:border-slate-200 shadow-sm flex items-start justify-between gap-4 transition-all">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-slate-800">{t.name}</h4>
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-bold">{t.level}</span>
                            <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-bold">{t.duration}</span>
                          </div>
                          <p className="text-slate-400 text-[10px] leading-relaxed">{t.description}</p>
                        </div>
                        <button
                          onClick={() => {
                            setEditTarget({ type: "TRAINING", id: t.id });
                            setEditName(t.name);
                            setEditDesc(t.description);
                            setEditLvl(t.level);
                            setEditDur(t.duration);
                          }}
                          className="p-2 border border-slate-100 rounded-xl hover:border-indigo-600 text-slate-400 hover:text-indigo-600 transition-all shrink-0"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-20 text-slate-400">Soldan bir kategori seçin ya da yeni kategori ekleyin.</div>
              )}
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
`;

fs.writeFileSync(path.join(baseDir, 'TrainingsManagement.tsx'), trainingsMgmtContent);
console.log('TrainingsManagement.tsx created successfully!');
