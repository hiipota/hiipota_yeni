"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, XCircle, AlertCircle, Send, Loader2, Info } from "lucide-react";

function WorkflowActionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [allSteps, setAllSteps] = useState<any[]>([]);
  const [responses, setResponses] = useState<Record<string, { answer: string, note: string, actionType: string }>>({});

  useEffect(() => {
    if (!token) {
      setError("Token bulunamadı. Lütfen e-postanızdaki bağlantıyı kontrol edin.");
      setIsLoading(false);
      return;
    }

    fetch(`/api/movements/action?token=${token}`)
      .then(res => res.json())
      .then(resData => {
        if (resData.error) {
          setError(resData.error);
        } else {
          setData(resData);
          setAllSteps(resData.allSteps || []);
          
          // Initialize responses
          const initialResponses: any = {};
          resData.allSteps.forEach((s: any) => {
            const userAssignees = s.assignees.filter((a: any) => a.userId === resData.user.id);
            const roles = userAssignees.map((a: any) => a.role);
            
            let type = "";
            if (s.status === "PENDING_APPROVAL" && roles.includes("APPROVER")) {
              type = "APPROVAL";
            } else if ((s.status === "APPROVED" || s.status === "IN_PROGRESS") && roles.includes("EXECUTOR")) {
              type = "EXECUTION";
            }

            initialResponses[s.id] = {
              answer: "",
              note: "",
              actionType: type,
              token: s.tokens?.[0]?.token // Use the token specific to this step if available
            };
          });
          setResponses(initialResponses);
        }
      })
      .catch(() => setError("Bağlantı hatası oluştu."))
      .finally(() => setIsLoading(false));
  }, [token]);

  const handleStepResponse = (stepId: string, field: string, value: string) => {
    setResponses(prev => ({
      ...prev,
      [stepId]: { ...prev[stepId], [field]: value }
    }));
  };

  const handleBatchSubmit = async () => {
    const actionableSteps = allSteps.filter(s => responses[s.id]?.actionType && !s.tokens?.[0]?.used);
    const filledSteps = actionableSteps.filter(s => responses[s.id].answer);

    if (filledSteps.length === 0) {
      alert("Lütfen en az bir adım için seçim yapın.");
      return;
    }

    // Check mandatory notes
    for (const s of filledSteps) {
      const resp = responses[s.id];
      if ((resp.answer === "OTHER" || resp.answer === "NOT_DONE") && !resp.note.trim()) {
        alert(`"${s.stepTemplate.questionText}" adımı için açıklama zorunludur.`);
        return;
      }
    }

    setSubmitting(true);
    let successCount = 0;
    
    try {
      for (const s of filledSteps) {
        const resp = responses[s.id];
        const res = await fetch("/api/movements/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            token: resp.token || token, // Fallback to main token if specific token not found
            actionType: resp.actionType, 
            answer: resp.answer, 
            note: resp.note 
          })
        });
        if (res.ok) successCount++;
      }

      if (successCount > 0) {
        setSuccess(true);
      } else {
        alert("İşlemler gerçekleştirilemedi.");
      }
    } catch (e) {
      alert("Bir hata oluştu.");
    }
    setSubmitting(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (error && !success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-red-100">
          <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">İşlem Yapılamıyor</h2>
          <p className="text-slate-600">{error}</p>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-md w-full text-center border border-green-100">
          <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">İşlem Başarılı</h2>
          <p className="text-slate-600 mb-6">Cevaplarınız başarıyla kaydedildi.</p>
          <button 
            onClick={() => router.push("/panel/movements")} 
            className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
          >
            Panele Dön
          </button>
        </div>
      </div>
    );
  }

  const instance = data?.currentStep?.workflowInstance;
  const template = instance?.workflowTemplate;
  const employee = instance?.employee;

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 md:p-8 font-sans">
      <div className="max-w-5xl w-full space-y-6">
        
        {/* Header Card */}
        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden">
          <div className="bg-indigo-600 p-8 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-black italic uppercase tracking-tighter mb-1">{template?.name}</h1>
              <p className="text-indigo-100 text-sm flex items-center gap-2 font-medium">
                <Info className="w-4 h-4" />
                Personel: <span className="font-bold underline underline-offset-4">{employee?.firstName} {employee?.lastName}</span>
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/20">
              <span className="text-[10px] font-black uppercase tracking-widest block text-indigo-200">Süreç No</span>
              <span className="text-sm font-bold">{instance?.processNumber}</span>
            </div>
          </div>

          <div className="p-8">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                <Send className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Görev Listesi</h2>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">BU SÜREÇTEKİ TÜM GÖREVLERİNİZİ AŞAĞIDAN YÖNETEBİLİRSİNİZ</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-y-3">
                <thead>
                  <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-left">
                    <th className="px-4 pb-2">ADIM / GÖREV</th>
                    <th className="px-4 pb-2">DURUM</th>
                    <th className="px-4 pb-2">İŞLEM / SEÇİM</th>
                    <th className="px-4 pb-2">NOT & AÇIKLAMA</th>
                  </tr>
                </thead>
                <tbody>
                  {allSteps.map((step) => {
                    const resp = responses[step.id];
                    const isActionable = resp?.actionType && !step.tokens?.[0]?.used;
                    
                    return (
                      <tr key={step.id} className={`group transition-all ${isActionable ? 'bg-white' : 'bg-slate-50/50 opacity-60'}`}>
                        <td className="px-4 py-6 rounded-l-2xl border-y border-l border-slate-100 bg-inherit">
                          <div className="space-y-1">
                            <p className="text-sm font-bold text-slate-800">{step.stepTemplate.questionText}</p>
                            <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{step.stepTemplate.department}</p>
                            {step.stepTemplate.description && (
                              <p className="text-xs text-slate-500 italic mt-2">"{step.stepTemplate.description}"</p>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-6 border-y border-slate-100 bg-inherit">
                          <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                            step.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-600' :
                            step.status === 'PENDING_APPROVAL' ? 'bg-amber-100 text-amber-600 animate-pulse' :
                            step.status === 'APPROVED' ? 'bg-blue-100 text-blue-600' :
                            'bg-slate-100 text-slate-400'
                          }`}>
                            {step.status === 'PENDING_APPROVAL' ? 'ONAY BEKLİYOR' : 
                             step.status === 'COMPLETED' ? 'TAMAMLANDI' : 
                             step.status === 'APPROVED' ? 'UYGULAMA BEKLİYOR' : step.status}
                          </span>
                        </td>
                        <td className="px-4 py-6 border-y border-slate-100 bg-inherit min-w-[200px]">
                          {isActionable ? (
                            <div className="flex flex-wrap gap-2">
                              {resp.actionType === "APPROVAL" ? (
                                <>
                                  <button 
                                    onClick={() => handleStepResponse(step.id, "answer", "YES")}
                                    className={`px-3 py-2 rounded-lg text-[10px] font-black transition-all border-2 ${resp.answer === 'YES' ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-100' : 'bg-white border-slate-100 text-slate-400 hover:border-emerald-200 hover:text-emerald-500'}`}
                                  >
                                    ONAYLA
                                  </button>
                                  <button 
                                    onClick={() => handleStepResponse(step.id, "answer", "NO")}
                                    className={`px-3 py-2 rounded-lg text-[10px] font-black transition-all border-2 ${resp.answer === 'NO' ? 'bg-rose-500 border-rose-500 text-white shadow-lg shadow-rose-100' : 'bg-white border-slate-100 text-slate-400 hover:border-rose-200 hover:text-rose-500'}`}
                                  >
                                    REDDET
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button 
                                    onClick={() => handleStepResponse(step.id, "answer", "DONE")}
                                    className={`px-3 py-2 rounded-lg text-[10px] font-black transition-all border-2 ${resp.answer === 'DONE' ? 'bg-indigo-500 border-indigo-500 text-white shadow-lg shadow-indigo-100' : 'bg-white border-slate-100 text-slate-400 hover:border-indigo-200 hover:text-indigo-500'}`}
                                  >
                                    TAMAMLA
                                  </button>
                                  <button 
                                    onClick={() => handleStepResponse(step.id, "answer", "NOT_DONE")}
                                    className={`px-3 py-2 rounded-lg text-[10px] font-black transition-all border-2 ${resp.answer === 'NOT_DONE' ? 'bg-amber-500 border-amber-500 text-white shadow-lg shadow-amber-100' : 'bg-white border-slate-100 text-slate-400 hover:border-amber-200 hover:text-amber-500'}`}
                                  >
                                    YAPILAMADI
                                  </button>
                                </>
                              )}
                            </div>
                          ) : (
                            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                              {step.tokens?.[0]?.used ? "İŞLEM YAPILDI" : "SIRASI DEĞİL"}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-6 rounded-r-2xl border-y border-r border-slate-100 bg-inherit">
                          {isActionable && (
                            <input 
                              type="text"
                              placeholder="Not ekleyin..."
                              value={resp.note}
                              onChange={e => handleStepResponse(step.id, "note", e.target.value)}
                              className="w-full bg-slate-50 border border-slate-100 rounded-lg px-3 py-2 text-[11px] outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                            />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-10 flex flex-col items-center border-t border-slate-50 pt-10">
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-6">TÜM SEÇİMLERİNİZİ KONTROL EDİN VE ONAYLAYIN</p>
              <button 
                onClick={handleBatchSubmit}
                disabled={submitting || allSteps.filter(s => responses[s.id]?.answer).length === 0}
                className="group relative px-16 py-5 bg-slate-900 text-white rounded-2xl font-black text-sm uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all hover:scale-105 active:scale-95 disabled:bg-slate-200 disabled:shadow-none disabled:scale-100 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <span className="flex items-center gap-3">
                    <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    İŞLEMLERİ TAMAMLA
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Footer Info */}
        <div className="text-center space-y-2">
          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">HİPOTA PERSONEL HAREKETLERİ YÖNETİM SİSTEMİ</p>
          <p className="text-[9px] text-slate-400 font-medium tracking-tight opacity-50">Bu bağlantı size özel oluşturulmuştur. Lütfen başkalarıyla paylaşmayın.</p>
        </div>
      </div>
    </div>
  );
}

export default function WorkflowActionPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 flex items-center justify-center p-4"><Loader2 className="w-8 h-8 animate-spin text-indigo-600" /></div>}>
      <WorkflowActionContent />
    </Suspense>
  );
}
