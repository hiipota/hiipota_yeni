"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { 
  Star, ChevronLeft, Save, Loader2, CheckCircle2, 
  Target, ShieldCheck, Heart, Users, Briefcase
} from "lucide-react";
import { clsx } from "clsx";

const QUESTIONS = [
  { id: "q1", category: "Temel Yetkinlikler", text: "İş kalitesi ve hata payının düşüklüğü", icon: CheckCircle2 },
  { id: "q2", category: "Temel Yetkinlikler", text: "Zaman yönetimi ve teslim sürelerine uyum", icon: CheckCircle2 },
  { id: "q3", category: "Temel Yetkinlikler", text: "Problem çözme ve inisiyatif alma", icon: CheckCircle2 },
  { id: "q4", category: "Temel Yetkinlikler", text: "Sorumluluk bilinci ve iş sahiplenme", icon: CheckCircle2 },
  { id: "q5", category: "Temel Yetkinlikler", text: "Öğrenme azmi ve gelişime açıklık", icon: CheckCircle2 },

  { id: "q6", category: "Mesleki Yetkinlikler", text: "Teknik bilgi ve uzmanlık seviyesi", icon: Briefcase },
  { id: "q7", category: "Mesleki Yetkinlikler", text: "Araç ve teknoloji kullanım becerisi", icon: Briefcase },
  { id: "q8", category: "Mesleki Yetkinlikler", text: "Analitik düşünme ve raporlama", icon: Briefcase },
  { id: "q9", category: "Mesleki Yetkinlikler", text: "İş süreçlerine hakimiyet", icon: Briefcase },
  { id: "q10", category: "Mesleki Yetkinlikler", text: "Yaratıcılık ve yenilikçi yaklaşımlar", icon: Briefcase },

  { id: "q11", category: "Sosyal ve Yönetsel Yetkinlikler", text: "Takım çalışmasına yatkınlık", icon: Users },
  { id: "q12", category: "Sosyal ve Yönetsel Yetkinlikler", text: "İletişim becerileri ve ifade gücü", icon: Users },
  { id: "q13", category: "Sosyal ve Yönetsel Yetkinlikler", text: "Çatışma yönetimi ve uzlaşmacılık", icon: Users },
  { id: "q14", category: "Sosyal ve Yönetsel Yetkinlikler", text: "Başkalarına destek olma ve mentorluk", icon: Users },
  { id: "q15", category: "Sosyal ve Yönetsel Yetkinlikler", text: "Stres altında çalışma ve dayanıklılık", icon: Users },

  { id: "q16", category: "Kurumsal Uyum ve Değerler", text: "Kurumsal kültür ve değerlere uyum", icon: ShieldCheck },
  { id: "q17", category: "Kurumsal Uyum ve Değerler", text: "Etik kurallara ve prosedürlere bağlılık", icon: ShieldCheck },
  { id: "q18", category: "Kurumsal Uyum ve Değerler", text: "Kurumsal temsil ve marka bilinci", icon: ShieldCheck },
  { id: "q19", category: "Kurumsal Uyum ve Değerler", text: "Çalışma disiplini ve devamlılık", icon: ShieldCheck },
  { id: "q20", category: "Kurumsal Uyum ve Değerler", text: "Geri bildirime açıklık ve yapıcı tutum", icon: Heart },
];

export default function ReviewDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [review, setReview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    fetch(`/api/performance/reviews/${id}`)
      .then(r => r.json())
      .then(d => {
        setReview(d.review);
        if (d.review?.surveyData) {
          setAnswers(JSON.parse(d.review.surveyData));
        }
        setFeedback(d.review?.feedback || "");
        setLoading(false);
      });
  }, [id]);

  const handleScoreChange = (qId: string, score: number) => {
    if (review?.status === "FINALIZED") return;
    setAnswers(prev => ({ ...prev, [qId]: score }));
  };

  const handleSave = async (isFinal = false) => {
    setSaving(true);
    const res = await fetch(`/api/performance/reviews/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        surveyData: JSON.stringify(answers),
        feedback,
        status: isFinal ? "FINALIZED" : "DRAFT"
      })
    });
    if (res.ok) {
      if (isFinal) router.push("/panel/performance");
      else alert("Taslak kaydedildi.");
    }
    setSaving(false);
  };

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-emerald-500 animate-spin" /></div>;

  const categories = Array.from(new Set(QUESTIONS.map(q => q.category)));
  const progress = (Object.keys(answers).length / QUESTIONS.length) * 100;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Header Card */}
      <div className="bg-white rounded-[3rem] p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-full translate-x-10 -translate-y-10" />
        <div className="flex items-center gap-6 relative z-10">
          <button onClick={() => router.back()} className="p-3 bg-gray-50 hover:bg-gray-100 rounded-2xl transition-colors">
            <ChevronLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl flex items-center justify-center text-white text-3xl font-black shadow-lg">
            {review.employee.firstName[0]}{review.employee.lastName[0]}
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 leading-tight">
              {review.employee.firstName} {review.employee.lastName}
            </h1>
            <p className="text-emerald-600 font-bold text-sm">{review.period} Değerlendirme Formu</p>
          </div>
        </div>
        <div className="text-center md:text-right relative z-10">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">TAMAMLANMA</p>
          <div className="flex items-center gap-3">
             <div className="w-32 bg-gray-100 h-2 rounded-full overflow-hidden">
               <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${progress}%` }} />
             </div>
             <span className="text-sm font-black text-slate-700">%{Math.round(progress)}</span>
          </div>
        </div>
      </div>

      {/* Survey Questions */}
      <div className="space-y-12">
        {categories.map((cat, catIdx) => (
          <div key={cat} className="space-y-6">
            <div className="flex items-center gap-3 px-4">
              <span className="w-8 h-8 bg-slate-900 text-white rounded-xl flex items-center justify-center font-black text-sm">{catIdx + 1}</span>
              <h2 className="text-xl font-black text-slate-800">{cat}</h2>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              {QUESTIONS.filter(q => q.category === cat).map((q) => (
                <div key={q.id} className="bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm hover:border-emerald-200 transition-all group">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
                        <q.icon className="w-5 h-5" />
                      </div>
                      <p className="font-bold text-slate-700 leading-snug">{q.text}</p>
                    </div>
                    
                    <div className="flex items-center gap-1 bg-gray-50 p-1.5 rounded-2xl">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <button
                          key={score}
                          onClick={() => handleScoreChange(q.id, score)}
                          className={clsx(
                            "w-10 h-10 rounded-xl font-black text-sm transition-all",
                            answers[q.id] === score 
                              ? "bg-emerald-600 text-white shadow-md shadow-emerald-200 scale-110" 
                              : "text-slate-400 hover:bg-white hover:text-emerald-600"
                          )}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Feedback Section */}
      <div className="space-y-4 px-4">
        <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
          Görüş ve Öneriler
        </h2>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Personelin güçlü yanları ve gelişim alanları hakkında notlarınızı buraya yazabilirsiniz..."
          className="w-full h-40 p-6 bg-white border-2 border-gray-100 rounded-[2rem] text-slate-700 focus:border-emerald-500 outline-none transition-all resize-none shadow-sm"
        />
      </div>

      {/* Footer Actions */}
      <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-lg px-4 flex gap-4">
        <button 
          onClick={() => handleSave(false)}
          disabled={saving || review.status === "FINALIZED"}
          className="flex-1 py-4 bg-white border-2 border-slate-200 text-slate-700 rounded-2xl font-black text-sm hover:bg-gray-50 transition-all shadow-xl disabled:opacity-50"
        >
          Taslağı Kaydet
        </button>
        <button 
          onClick={() => handleSave(true)}
          disabled={saving || review.status === "FINALIZED" || Object.keys(answers).length < QUESTIONS.length}
          className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl font-black text-sm hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Değerlendirmeyi Tamamla
        </button>
      </div>
    </div>
  );
}
