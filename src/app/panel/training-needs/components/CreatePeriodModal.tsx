import { useState } from "react";
import { X, Calendar, Users, AlertCircle, Save, Check, Loader2 } from "lucide-react";

interface CreatePeriodModalProps {
  tenantId: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreatePeriodModal({ tenantId, onClose, onSuccess }: CreatePeriodModalProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [scope, setScope] = useState("ALL");
  const [scopeValue, setScopeValue] = useState("");
  const [priorityTypes, setPriorityTypes] = useState<string[]>([]);
  const [managerDescription, setManagerDescription] = useState("");
  const [reminderInterval, setReminderInterval] = useState(5);
  const [participationStatus, setParticipationStatus] = useState("EXPECTED");

  const prioritiesList = ["Teknik gelişim", "Liderlik gelişimi", "Uyum eğitimleri", "Dijital dönüşüm", "Genel gelişim"];

  const handlePriorityToggle = (type: string) => {
    setPriorityTypes(prev => 
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !startDate || !endDate || !managerDescription) return;

    setLoading(true);
    try {
      // scopeValue parse
      let parsedScopeValue: any[] = [];
      if (scopeValue) {
        parsedScopeValue = scopeValue.split(",").map(v => v.trim());
      }

      const res = await fetch("/api/training-needs/periods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          startDate,
          endDate,
          scope,
          scopeValue: parsedScopeValue,
          priorityTypes,
          managerDescription,
          reminderInterval,
          participationStatus,
          tenantId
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

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto animate-in fade-in duration-300">
      <div className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-6 animate-in zoom-in-95 duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase italic tracking-tighter">Yeni Analiz Dönemi Başlat</h2>
            <p className="text-slate-400 text-xs mt-1">Eğitim İhtiyaç Analizi sürecinin kapsam ve kurallarını belirleyin.</p>
          </div>
          <button onClick={onClose} className="p-2.5 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 hover:text-slate-600 transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5 text-xs text-slate-600">
          
          {/* Adı */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700">Analiz Dönemi Adı *</label>
            <input 
              type="text" 
              placeholder="Örn: 2026 Q3 Eğitim İhtiyaç Analizi"
              value={name} 
              onChange={e => setName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
              required 
            />
          </div>

          {/* Tarihler */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Başlangıç Tarihi *</label>
              <div className="relative">
                <input 
                  type="date" 
                  value={startDate} 
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
                  required 
                />
                <Calendar className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Bitiş Tarihi *</label>
              <div className="relative">
                <input 
                  type="date" 
                  value={endDate} 
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-11 pr-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
                  required 
                />
                <Calendar className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              </div>
            </div>
          </div>

          {/* Katılımcı Kapsamı */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Katılımcı Kapsamı *</label>
              <select 
                value={scope} 
                onChange={e => setScope(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
              >
                <option value="ALL">Tüm Şirket</option>
                <option value="DEPARTMENT">Departman Bazlı</option>
                <option value="LOCATION">Lokasyon Bazlı</option>
                <option value="TITLE">Unvan Bazlı</option>
              </select>
            </div>

            {scope !== "ALL" && (
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700">Kapsam Değerleri (Virgülle Ayırın)</label>
                <input 
                  type="text" 
                  placeholder="Örn: Yazılım, Pazarlama, İstanbul"
                  value={scopeValue} 
                  onChange={e => setScopeValue(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
                />
              </div>
            )}
          </div>

          {/* Eğitim Öncelik Türleri */}
          <div className="space-y-2">
            <label className="font-bold text-slate-700 block">Eğitim Öncelik Türü *</label>
            <div className="flex flex-wrap gap-2">
              {prioritiesList.map(type => (
                <button
                  type="button"
                  key={type}
                  onClick={() => handlePriorityToggle(type)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 ${priorityTypes.includes(type) ? 'bg-indigo-50 border-indigo-600 text-indigo-600 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'}`}
                >
                  {priorityTypes.includes(type) && <Check className="w-3.5 h-3.5" />}
                  {type}
                </button>
              ))}
            </div>
          </div>

          {/* Hatırlatma Sıklığı & Zorunluluk */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Hatırlatma Sıklığı *</label>
              <select 
                value={reminderInterval} 
                onChange={e => setReminderInterval(parseInt(e.target.value))}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
              >
                <option value={3}>3 günde bir</option>
                <option value={5}>5 günde bir</option>
                <option value={7}>7 günde bir</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Zorunlu Katılım Durumu *</label>
              <select 
                value={participationStatus} 
                onChange={e => setParticipationStatus(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-bold transition-all"
              >
                <option value="INFO">Bilgilendirme amaçlı</option>
                <option value="EXPECTED">Beklenen katılım</option>
                <option value="REQUIRED">Zorunlu katılım</option>
              </select>
            </div>
          </div>

          {/* Yönetici Açıklaması */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700">Yönetici Açıklaması (Personel Ekranında Görünür) *</label>
            <textarea 
              rows={4}
              placeholder="Personellerin anket ekranında göreceği açıklama alanı..."
              value={managerDescription} 
              onChange={e => setManagerDescription(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-800 outline-none focus:border-indigo-500 font-medium transition-all"
              required 
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button 
              type="button" 
              onClick={onClose}
              className="px-6 py-3 border border-slate-200 hover:border-slate-300 rounded-xl font-bold transition-all"
            >
              Vazgeç
            </button>
            <button 
              type="submit" 
              disabled={loading}
              className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold transition-all flex items-center gap-2 shadow-xl shadow-indigo-100"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Kaydet ve Başlat
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
