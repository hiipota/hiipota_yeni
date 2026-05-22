"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send, AlertCircle, Info, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { clsx } from "clsx";

export default function TicketCreateForm({ params }: { params: Promise<{ templateId: string }> }) {
  const { templateId } = use(params);
  const [template, setTemplate] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<any>({
    subject: "",
    description: "",
    priority: "MEDIUM",
    fieldValues: {}
  });

  const router = useRouter();

  useEffect(() => {
    fetch(`/api/tickets/templates?id=${templateId}`)
      .then(res => res.json())
      .then(data => {
        const t = Array.isArray(data) ? data.find((x: any) => x.id === templateId) : data;
        setTemplate(t);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Şablon yüklenemedi");
        setLoading(false);
      });
  }, [templateId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId,
          ...formData
        })
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || "Talep oluşturulamadı");
      }

      toast.success("Talep başarıyla oluşturuldu");
      router.push(`/panel/tickets/${result.id}`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateFieldValue = (fieldId: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      fieldValues: {
        ...prev.fieldValues,
        [fieldId]: value
      }
    }));
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-slate-500 uppercase tracking-widest italic">Şablon Hazırlanıyor...</div>;
  if (!template) return <div className="p-20 text-center text-red-500 font-black">ŞABLON BULUNAMADI</div>;

  return (
    <div className="p-6 max-w-4xl mx-auto animate-in fade-in zoom-in-95 duration-500">
      <div className="flex items-center gap-6 mb-10">
        <button 
          onClick={() => router.back()}
          className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-all"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight uppercase leading-none">{template.name}</h1>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-indigo-600 text-white uppercase tracking-widest">{template.category}</span>
            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-slate-400 uppercase tracking-widest">SLA: {template.slaHours} SAAT</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 p-8 rounded-[2.5rem] shadow-2xl">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Common Fields */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] ml-1">TALEP KONUSU *</label>
                  <input 
                    required
                    type="text"
                    placeholder="Talebinizi kısa ve net bir şekilde özetleyin"
                    className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] ml-1">ÖNCELİK</label>
                    <select 
                      className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold"
                      value={formData.priority}
                      onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                    >
                      <option value="LOW">DÜŞÜK</option>
                      <option value="MEDIUM">ORTA</option>
                      <option value="HIGH">YÜKSEK</option>
                      <option value="CRITICAL">KRİTİK</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="h-px bg-slate-800" />

              {/* Dynamic Fields */}
              <div className="space-y-6">
                <h3 className="text-sm font-black text-indigo-400 uppercase tracking-[0.3em]">ŞABLON BİLGİLERİ</h3>
                <div className="grid grid-cols-1 gap-6">
                  {template.fields.map((field: any) => (
                    <div key={field.id} className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] ml-1">
                        {field.label} {field.isRequired && <span className="text-red-500">*</span>}
                      </label>
                      
                      {field.type === "TEXT" && (
                        <input 
                          required={field.isRequired}
                          type="text"
                          className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold"
                          onChange={(e) => updateFieldValue(field.id, e.target.value)}
                        />
                      )}

                      {field.type === "NUMBER" && (
                        <input 
                          required={field.isRequired}
                          type="number"
                          className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold"
                          onChange={(e) => updateFieldValue(field.id, e.target.value)}
                        />
                      )}

                      {field.type === "DATE" && (
                        <input 
                          required={field.isRequired}
                          type="date"
                          className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold"
                          onChange={(e) => updateFieldValue(field.id, e.target.value)}
                        />
                      )}

                      {field.type === "TEXTAREA" && (
                        <textarea 
                          required={field.isRequired}
                          rows={3}
                          className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold resize-none"
                          onChange={(e) => updateFieldValue(field.id, e.target.value)}
                        />
                      )}

                      {field.type === "SELECT" && (
                        <select 
                          required={field.isRequired}
                          className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold"
                          onChange={(e) => updateFieldValue(field.id, e.target.value)}
                        >
                          <option value="">Seçiniz...</option>
                          {JSON.parse(field.optionsJson || "[]").map((opt: string) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-500 uppercase tracking-[0.2em] ml-1">EK AÇIKLAMA</label>
                <textarea 
                  rows={4}
                  placeholder="Eklemek istediğiniz notları buraya yazabilirsiniz..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-bold resize-none"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <button 
                type="submit"
                disabled={submitting}
                className={clsx(
                  "w-full py-5 rounded-2xl font-black text-lg transition-all flex items-center justify-center gap-3 shadow-xl",
                  submitting ? "bg-slate-800 text-slate-500 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/30"
                )}
              >
                {submitting ? "GÖNDERİLİYOR..." : (
                  <>
                    <Send className="w-6 h-6" />
                    TALEBİ GÖNDER
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Info Sidebar */}
        <div className="space-y-6">
          <div className="bg-indigo-600/10 border border-indigo-500/20 p-6 rounded-3xl">
            <div className="flex items-center gap-3 text-indigo-400 mb-4">
              <Info className="w-6 h-6" />
              <h4 className="font-black uppercase tracking-wider text-sm italic">REHBER & TALİMAT</h4>
            </div>
            <p className="text-slate-300 text-sm font-bold leading-relaxed whitespace-pre-line italic">
              {template.description}
            </p>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-3xl space-y-4">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">VALIDATION KURALLARI</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-xs font-bold text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Tüm zorunlu alanlar (*) eksiksiz doldurulmalıdır.</span>
              </li>
              <li className="flex items-start gap-2 text-xs font-bold text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Şablon seçimi sonrası veriler değiştirilemez.</span>
              </li>
              <li className="flex items-start gap-2 text-xs font-bold text-slate-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>SLA süresi talep anında başlar.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
