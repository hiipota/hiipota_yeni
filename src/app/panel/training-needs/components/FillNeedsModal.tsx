import { useState, useEffect, useMemo } from "react";
import { X, Search, Info, Loader2, Check, ChevronDown, ChevronUp, AlertCircle, Sparkles } from "lucide-react";

interface FillNeedsModalProps {
  period: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function FillNeedsModal({ period, onClose, onSuccess }: FillNeedsModalProps) {
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedCategories, setExpandedCategories] = useState<string[]>([]);
  const [selectedTrainings, setSelectedTrainings] = useState<any[]>([]);
  const [additionalRequest, setAdditionalRequest] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [activeInfo, setActiveInfo] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/training-needs/trainings")
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        setCategories(data);
        if (data.length > 0) {
          setExpandedCategories([data[0].id]); // İlk kategoriyi açık getir
        }
      });
  }, []);

  const toggleCategory = (catId: string) => {
    setExpandedCategories(prev => 
      prev.includes(catId) ? prev.filter(id => id !== catId) : [...prev, catId]
    );
  };

  const handleSelectTraining = (training: any) => {
    setSelectedTrainings(prev => {
      const exists = prev.find(t => t.id === training.id);
      if (exists) {
        return prev.filter(t => t.id !== training.id);
      } else {
        if (prev.length >= 5) {
          setErrorMessage("Maksimum 5 eğitim seçebilirsiniz.");
          setTimeout(() => setErrorMessage(""), 3000);
          return prev;
        }
        return [...prev, {
          id: training.id,
          trainingItemId: training.id,
          name: training.name,
          reason: ""
        }];
      }
    });
  };

  const handleReasonChange = (trainingId: string, reason: string) => {
    setSelectedTrainings(prev => prev.map(t => 
      t.id === trainingId ? { ...t, reason } : t
    ));
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    setSelectedTrainings(prev => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
      return updated;
    });
  };

  const moveDown = (index: number) => {
    setSelectedTrainings(prev => {
      if (index === prev.length - 1) return prev;
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
      return updated;
    });
  };

  const handleSubmit = async (isDraft: boolean) => {
    const selectedCount = selectedTrainings.length;

    if (!isDraft && selectedCount === 0) {
      alert("Henüz eğitim seçimi yapmadınız. İşinizde ihtiyaç duyduğunuz gelişim alanlarını belirtmeniz önerilir.");
      return;
    }

        // Gerekçe doğrulaması
    if (!isDraft) {
      for (let i = 0; i < selectedTrainings.length; i++) {
        const sel = selectedTrainings[i];
        if (!sel.reason || sel.reason.trim().length < 15) {
          setErrorMessage(`"${sel.name}" eğitimi için lütfen en az 15 karakterlik detaylı bir gerekçe yazınız.`);
          setTimeout(() => setErrorMessage(""), 5000);
          return;
        }
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/training-needs/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodId: period.id,
          selections: selectedTrainings,
          isDraft,
          additionalRequest
        })
      });

      if (res.ok) {
        onSuccess();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Canlı arama ve filtreleme
  const filteredCategories = useMemo(() => {
    if (!searchQuery) return categories;
    return categories.map(cat => {
      const filtered = cat.trainings.filter((t: any) => 
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        t.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
      return { ...cat, trainings: filtered };
    }).filter(cat => cat.trainings.length > 0);
  }, [categories, searchQuery]);

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto animate-in fade-in duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-4xl w-full max-h-[95vh] overflow-y-auto p-6 md:p-8 space-y-6 flex flex-col animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase italic tracking-tighter flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-500" />
              Eğitim Taleplerinizi Girin
            </h2>
            <p className="text-slate-400 text-xs mt-1">{period.name}</p>
          </div>
          <button onClick={onClose} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Kurumsal Bilgilendirme Kartı */}
        <div className="bg-indigo-50/50 rounded-3xl p-5 border border-indigo-100 text-slate-600 text-xs leading-relaxed space-y-3 relative overflow-hidden shrink-0">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <strong className="text-indigo-900 block font-bold">Önemli Bilgilendirme</strong>
              <p>Lütfen eğitim seçimlerinizi yaparken iş süreçlerinizdeki gerçek ihtiyaçlarınızı, yaşadığınız zorlukları ve verimliliğinizi artıracağını düşündüğünüz gelişim alanlarını <strong>detaylı gerekçelerle</strong> belirtiniz.</p>
              <p>Talepler değerlendirme amaçlı toplanmakta olup, eğitimlerin kesin açılacağı veya planlanacağı anlamına gelmemektedir. Planlamalar; <strong>bütçe, operasyonel uygunluk, şirket öncelikleri ve eğitmen uygunluğu</strong> gibi kriterlere göre ayrıca değerlendirilecektir.</p>
            </div>
          </div>
        </div>

        {/* Hata Mesajı */}
        {errorMessage && (
          <div className="p-4 bg-rose-50 text-rose-700 rounded-2xl border border-rose-100 flex items-center gap-3 text-xs font-bold animate-pulse">
            <AlertCircle className="w-4 h-4" />
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 overflow-hidden min-h-0">
          
          {/* Sol Kolon: Eğitim Seçim Havuzu */}
          <div className="space-y-4 flex flex-col min-h-0 overflow-y-auto">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <input 
                type="text" 
                placeholder="Eğitim veya kategori arayın..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-11 pr-4 py-3 text-xs text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
              />
            </div>

            <div className="space-y-2 overflow-y-auto flex-1 pr-1.5 scroll-smooth">
              {filteredCategories.map(cat => (
                <div key={cat.id} className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm">
                  <button
                    onClick={() => toggleCategory(cat.id)}
                    className="w-full p-4 bg-slate-50/50 hover:bg-slate-50 flex items-center justify-between text-xs font-black text-slate-700 uppercase italic tracking-wider transition-colors"
                  >
                    <span>{cat.name} ({cat.trainings.length})</span>
                    {expandedCategories.includes(cat.id) ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  
                  {expandedCategories.includes(cat.id) && (
                    <div className="p-2 divide-y divide-slate-50">
                      {cat.trainings.map((t: any) => {
                        const isSelected = selectedTrainings.some(sel => sel.id === t.id);
                        return (
                          <div key={t.id} className="p-3 flex items-start justify-between gap-4 text-xs">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-bold text-slate-800">{t.name}</h4>
                                <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-bold">{t.level}</span>
                                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-bold">{t.duration}</span>
                              </div>
                              <p className="text-slate-400 text-[10px] leading-relaxed">{t.description}</p>
                            </div>
                            
                            <button
                              type="button"
                              onClick={() => handleSelectTraining(t)}
                              className={`p-2 rounded-xl transition-all flex items-center justify-center shrink-0 ${isSelected ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600'}`}
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Sağ Kolon: Gerekçeler ve Ek Talepler */}
          <div className="space-y-4 min-h-0 overflow-y-auto flex flex-col">
            <h3 className="text-xs font-black text-slate-800 uppercase italic tracking-wider">Seçtiğiniz Eğitimler ({selectedTrainings.length}/5)</h3>
            
            <div className="space-y-4 overflow-y-auto flex-1 pr-1.5">
              {selectedTrainings.length === 0 ? (
                <div className="text-center py-12 bg-slate-50 rounded-[2rem] border border-slate-100 text-slate-400 text-xs">
                  Sol taraftan eğitim seçerek başlayabilirsiniz.
                </div>
              ) : (
                selectedTrainings.map((sel, idx) => {
                  return (
                    <div key={sel.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="flex flex-col gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveUp(idx)}
                              disabled={idx === 0}
                              className="p-1 hover:bg-slate-200 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                              title="Yukarı Taşı"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveDown(idx)}
                              disabled={idx === selectedTrainings.length - 1}
                              className="p-1 hover:bg-slate-200 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                              title="Aşağı Taşı"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <strong className="text-xs text-slate-800 font-bold">{sel.name}</strong>
                        </div>
                        <button 
                          onClick={() => handleSelectTraining({ id: sel.id })}
                          className="text-slate-400 hover:text-rose-600 transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-indigo-700 uppercase">Bu eğitime işinizde neden ihtiyaç duyuyorsunuz? *</label>
                        <textarea
                          rows={3}
                          value={sel.reason}
                          onChange={e => handleReasonChange(sel.id, e.target.value)}
                          placeholder="Bu eğitimin hangi iş süreçlerinde size katkı sağlayacağını detaylı şekilde açıklayın (Min 15 karakter)."
                          className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs outline-none focus:border-indigo-500 font-medium transition-all"
                        />
                        <span className="text-[9px] font-bold text-slate-400 float-right">{sel.reason.length} karakter</span>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Ek Eğitim Talebi */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <label className="text-xs font-black text-slate-800 uppercase italic tracking-wider block">Ek Eğitim Talebi (Opsiyonel)</label>
                <textarea
                  rows={3}
                  value={additionalRequest}
                  onChange={e => setAdditionalRequest(e.target.value)}
                  placeholder="Yukarıdaki eğitimler dışında almak istediğiniz eğitimler varsa belirtiniz..."
                  className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs outline-none focus:border-indigo-500 font-medium transition-all"
                />
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 shrink-0">
              
              <button 
                type="button" 
                onClick={onClose}
                className="px-6 py-3 border border-slate-200 hover:border-slate-300 rounded-xl font-bold transition-all text-xs"
              >
                Vazgeç
              </button>
              <button 
                type="button" 
                disabled={loading}
                onClick={() => handleSubmit(true)}
                className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-all text-xs"
              >
                Taslak Olarak Kaydet
              </button>

              <button 
                type="button" 
                disabled={loading}
                onClick={() => handleSubmit(false)}
                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-xl shadow-indigo-100 text-xs"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Eğitim İhtiyaçlarımı Gönder
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
