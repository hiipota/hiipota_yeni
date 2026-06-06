import { useState, useEffect } from "react";
import { X, Check, AlertTriangle, MessageSquare, Loader2, ChevronUp, ChevronDown } from "lucide-react";

interface ManagerReviewModalProps {
  response: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ManagerReviewModal({ response, onClose, onSuccess }: ManagerReviewModalProps) {
  const [loading, setLoading] = useState(false);
  const [decisions, setDecisions] = useState<Record<string, {
    isApprovedByManager: boolean | null;
    managerAlternativeTrainingId: string | null;
    managerReasonDropdown: string | null;
    managerFreeText: string | null;
  }>>({});
  
  const [trainingsList, setTrainingsList] = useState<any[]>([]);
  const [selections, setSelections] = useState<any[]>([]);

  const divergenceReasons = [
    "Öncelik farklılığı",
    "Teknik yeterlilik mevcut",
    "Daha kritik ihtiyaç bulunuyor",
    "Pozisyon ihtiyacı farklı",
    "Eğitim seviyesi uygun değil",
    "Operasyonel öncelik farklı",
    "Bütçe önceliği farklı",
    "Departman stratejisi farklı"
  ];

  useEffect(() => {
    // Tüm eğitim listesini getir (Alternatif seçebilmek için)
    fetch("/api/training-needs/trainings")
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        const flatList = data.flatMap((cat: any) => cat.trainings || []);
        setTrainingsList(flatList);
      });

    // Varsayılan kararları "onaylı (true)" olarak doldur (hızlı onay)
    const initialDecisions: Record<string, any> = {};
    response.selections.forEach((sel: any) => {
      initialDecisions[sel.id] = {
        isApprovedByManager: sel.isApprovedByManager !== null ? sel.isApprovedByManager : true,
        managerAlternativeTrainingId: sel.managerAlternativeTrainingId || null,
        managerReasonDropdown: sel.managerReasonDropdown || null,
        managerFreeText: sel.managerFreeText || null
      };
    });
    setDecisions(initialDecisions);
    setSelections(response.selections || []);
  }, [response]);

  const handleApprove = (selectionId: string) => {
    setDecisions(prev => ({
      ...prev,
      [selectionId]: {
        isApprovedByManager: true,
        managerAlternativeTrainingId: null,
        managerReasonDropdown: null,
        managerFreeText: null
      }
    }));
  };

  const handleAlternative = (selectionId: string) => {
    setDecisions(prev => ({
      ...prev,
      [selectionId]: {
        isApprovedByManager: false,
        managerAlternativeTrainingId: prev[selectionId]?.managerAlternativeTrainingId || "",
        managerReasonDropdown: prev[selectionId]?.managerReasonDropdown || divergenceReasons[0],
        managerFreeText: prev[selectionId]?.managerFreeText || ""
      }
    }));
  };

  const handleDecisionFieldChange = (selectionId: string, field: string, value: any) => {
    setDecisions(prev => ({
      ...prev,
      [selectionId]: {
        ...prev[selectionId],
        [field]: value
      }
    }));
  };

  const moveUp = (index: number) => {
    if (index === 0) return;
    setSelections(prev => {
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index - 1];
      updated[index - 1] = temp;
      return updated;
    });
  };

  const moveDown = (index: number) => {
    setSelections(prev => {
      if (index === prev.length - 1) return prev;
      const updated = [...prev];
      const temp = updated[index];
      updated[index] = updated[index + 1];
      updated[index + 1] = temp;
      return updated;
    });
  };

  const handleSubmit = async () => {
    // Doğrulama: Eğer amir farklı düşünüyorsa alternatif eğitim, gerekçe seçimi ve serbest açıklama zorunludur.
    for (const selId of Object.keys(decisions)) {
      const dec = decisions[selId];
      if (dec.isApprovedByManager === false) {
        if (!dec.managerAlternativeTrainingId) {
          alert("Lütfen alternatif bir eğitim seçiniz.");
          return;
        }
        if (!dec.managerReasonDropdown) {
          alert("Lütfen ayrışma nedenini seçiniz.");
          return;
        }
        if (!dec.managerFreeText || dec.managerFreeText.trim().length < 10) {
          alert("Lütfen en az 10 karakterlik serbest açıklama alanını doldurunuz.");
          return;
        }
      }
    }

    setLoading(true);
    try {
      const payload = selections.map((sel, idx) => ({
        selectionId: sel.id,
        ...decisions[sel.id],
        order: idx
      }));

      const res = await fetch("/api/training-needs/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          responseId: response.id,
          approvals: payload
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

  const isViewOnly = response.status === "COMPLETED";

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto animate-in fade-in duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-6 animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase italic tracking-tighter">Personel Eğitim Talebi Değerlendirmesi</h2>
            <p className="text-slate-400 text-xs mt-1">{response.employee.firstName} {response.employee.lastName} ({response.employee.department} - {response.employee.title})</p>
          </div>
          <button onClick={onClose} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Seçilen Eğitimler Listesi */}
        <div className="space-y-4">
          {selections.map((sel: any, idx: number) => {
            const dec = decisions[sel.id] || { isApprovedByManager: true };
            return (
              <div key={sel.id} className="p-5 bg-slate-50 rounded-[2rem] border border-slate-100 space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                  {!isViewOnly && (
                    <div className="flex flex-col gap-0.5 shrink-0 bg-white p-1 rounded-lg border border-slate-100 shadow-sm">
                      <button
                        type="button"
                        onClick={() => moveUp(idx)}
                        disabled={idx === 0}
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                        title="Yukarı Taşı"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveDown(idx)}
                        disabled={idx === selections.length - 1}
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 disabled:opacity-30 disabled:hover:bg-transparent"
                        title="Aşağı Taşı"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <div className="space-y-1">
                    <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-black uppercase inline-block">
                      {sel.trainingItem.level} / {sel.trainingItem.duration}
                    </span>
                    <h3 className="text-xs font-bold text-slate-800">{sel.trainingItem.name}</h3>
                    <p className="text-slate-500 text-[11px] leading-relaxed italic">Personel Gerekçesi: "{sel.reason}"</p>
                  </div>
                </div>

                  {!isViewOnly && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => handleApprove(sel.id)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all flex items-center gap-1.5 ${dec.isApprovedByManager === true ? 'bg-emerald-600 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-300'}`}
                      >
                        <Check className="w-3.5 h-3.5" /> Değerlendirmeye Katılıyorum
                      </button>
                      <button
                        onClick={() => handleAlternative(sel.id)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all flex items-center gap-1.5 ${dec.isApprovedByManager === false ? 'bg-rose-600 text-white shadow-md' : 'bg-white border border-slate-200 text-slate-500 hover:border-slate-300'}`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5" /> Farklı Düşünüyorum
                      </button>
                    </div>
                  )}
                </div>

                {/* Eğer amir farklı düşünüyor seçtiyse (veya eski kararı bu yöndeyse) */}
                {dec.isApprovedByManager === false && (
                  <div className="p-4 bg-white rounded-2xl border border-slate-100 space-y-3 text-xs">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Önerilen Alternatif Eğitim *</label>
                      {isViewOnly ? (
                        <p className="font-bold text-slate-800">{sel.managerAlternativeTraining?.name || 'Belirtilmemiş'}</p>
                      ) : (
                        <select 
                          value={dec.managerAlternativeTrainingId || ""} 
                          onChange={e => handleDecisionFieldChange(sel.id, "managerAlternativeTrainingId", e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-800 outline-none focus:border-indigo-500"
                        >
                          <option value="">Alternatif eğitim seçin...</option>
                          {trainingsList.map(t => (
                            <option key={t.id} value={t.id}>{t.name} ({t.level})</option>
                          ))}
                        </select>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700">Personelin Önerisini Neden Uygun Bulmadınız? *</label>
                        {isViewOnly ? (
                          <p className="text-slate-800">{dec.managerReasonDropdown}</p>
                        ) : (
                          <select 
                            value={dec.managerReasonDropdown || ""} 
                            onChange={e => handleDecisionFieldChange(sel.id, "managerReasonDropdown", e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-800 outline-none focus:border-indigo-500"
                          >
                            {divergenceReasons.map(r => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-700">Serbest Açıklama *</label>
                        {isViewOnly ? (
                          <p className="text-slate-600 italic">"{dec.managerFreeText}"</p>
                        ) : (
                          <input 
                            type="text" 
                            placeholder="Detaylı açıklama giriniz (Min 10 karakter)..."
                            value={dec.managerFreeText || ""}
                            onChange={e => handleDecisionFieldChange(sel.id, "managerFreeText", e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-slate-800 outline-none focus:border-indigo-500"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Salt Okunur Modda Onay Görünümü */}
                {isViewOnly && dec.isApprovedByManager === true && (
                  <div className="p-3 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-center gap-2 text-emerald-700 text-xs">
                    <Check className="w-4 h-4" />
                    <span>Personel talebi amir tarafından onaylandı.</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Ek Eğitim Talebi Görünümü */}
        {response.additionalRequest && (
          <div className="p-5 bg-indigo-50/30 rounded-[2rem] border border-indigo-100 space-y-2">
            <h4 className="text-xs font-black text-indigo-900 uppercase italic">Çalışanın Ek Eğitim Talebi:</h4>
            <p className="text-slate-600 text-xs italic">"{response.additionalRequest}"</p>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
          <button 
            type="button" 
            onClick={onClose}
            className="px-6 py-3 border border-slate-200 hover:border-slate-300 rounded-xl font-bold transition-all text-xs"
          >
            Kapat
          </button>
          {!isViewOnly && (
            <button 
              type="button" 
              disabled={loading}
              onClick={handleSubmit}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-xl shadow-indigo-100 text-xs"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Değerlendirmeyi Tamamla
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
