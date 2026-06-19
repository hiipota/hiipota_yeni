"use client";
export const dynamic = 'force-dynamic';

import { useEffect, useState, useRef, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Shield, AlertTriangle, Clock, Flag, ArrowLeft, ArrowRight, CheckCircle, Monitor, BookOpen } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";

interface Question {
  id: string;
  questionText: string;
  paragraphText: string | null;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  optionE: string;
  difficulty: string;
  orderNo: number;
}

export default function ExamTakePage(props: { params: Promise<{ token: string }> }) {
  const params = use(props.params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = params.token;
  const resultId = searchParams.get("resultId");

  const [loading, setLoading] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  
  // Adayın Cevapları: questionId -> { selectedOption: string | null, timeSpent: number }
  const [answers, setAnswers] = useState<Record<string, { selectedOption: string | null; timeSpent: number }>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<string[]>([]);
  
  // Sure Takibi (Saniye)
  const [timeLeft, setTimeLeft] = useState(50 * 60); // 50 dakika
  const [maxDuration, setMaxDuration] = useState(50);
  
  // Güvenlik & İİhlal Takibi
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [violations, setViolations] = useState<any[]>([]);
  const [tabViolationCount, setTabViolationCount] = useState(0);
  const [isTerminated, setIsTerminated] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [warningMessage, setWarningMessage] = useState("");
  const [hasShownTimeWarning, setHasShownTimeWarning] = useState(false);

  // Soru bazlı sure analizi icin referanslar
  const currentQuestionStartTime = useRef<number>(Date.now());
  const mouseMoveTimeout = useRef<any>(null);
  const lastMouseMoveTime = useRef<number>(Date.now());

  // 1. Soruları ve Sınav Oturumunu yukle
  useEffect(() => {
    if (!resultId) {
      router.push(`/exam/start/${token}`);
      return;
    }

    fetch(`/api/exams/questions?resultId=${resultId}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          toast.error(data.error);
          router.push(`/exam/start/${token}`);
        } else {
          setQuestions(data.questions);
          // Kaydedilmiy cevapları yukle (resume destegi)
          const initialAnswers: any = {};
          data.questions.forEach((q: Question) => {
            const saved = data.savedAnswers?.find((a: any) => a.questionId === q.id);
            initialAnswers[q.id] = {
              selectedOption: saved ? saved.selectedOption : null,
              timeSpent: saved ? saved.timeSpentSeconds : 0
            };
          });
          setAnswers(initialAnswers);

          // Kalan sureyi dinamik olarak hesapla
          const maxDur = data.maxDuration || 50;
          setMaxDuration(maxDur);
          const elapsed = data.durationMinutes || 0;
          const remainingSec = Math.max(0, (maxDur - elapsed) * 60);
          setTimeLeft(remainingSec);

          setLoading(false);
          
          // Fullscreen tetikle
          triggerFullscreen();
        }
      })
      .catch(() => {
        toast.error("Sorular yuklenemedi.");
      });
  }, [token, resultId]);

  // 2. Fullscreen Zorunlulugu Kontrolu
  const triggerFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {
          toast.error("Sınav icin tam ekran modu gereklidir.");
        });
      }
    } catch (e) {}
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFull = !!document.fullscreenElement;
      setIsFullscreen(isFull);
      if (!isFull && !isFinished && !isTerminated && !isConfirming) {
        // İİhlal logla
        const log = {
          violationType: "FULLSCREEN_EXIT",
          details: "Kullanıcı tam ekran modundan cıktı.",
          createdAt: new Date().toISOString()
        };
        setViolations(prev => [...prev, log]);
        toast.error("Lutfen sınavı tam ekran modunda cozunuz!");
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [isFinished, isTerminated, isConfirming]);

  // 3. Tab Degiyimi & Odak Kaybı Kontrolleri
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && !isFinished && !isTerminated && !isConfirming) {
        handleTabViolation("Sekme degiytirildi.");
      }
    };

    const handleWindowBlur = () => {
      if (!isFinished && !isTerminated) {
        handleTabViolation("Sınav penceresi odağı kaybetti.");
      }
    };

    const handleTabViolation = (details: string) => {
      setTabViolationCount(prev => {
        const nextCount = prev + 1;
        const log = {
          violationType: "TAB_CHANGE",
          warningNumber: nextCount,
          details: `Güvenlik İİhlali: ${details} (İİhlal No: ${nextCount})`,
          createdAt: new Date().toISOString()
        };
        setViolations(current => [...current, log]);

        if (nextCount === 1) {
          setWarningMessage("Lutfen sınav ekranından ayrılmayınız. 1. güvenlik uyarısı verildi.");
          setShowWarningModal(true);
        } else if (nextCount === 2) {
          setWarningMessage("Tekrar sınav ekranından ayrıldınız. Son bir hakkınız kaldı. Bir sonraki ihlalde sınavınız otomatik olarak sonlandırılacaktır.");
          setShowWarningModal(true);
        } else if (nextCount >= 3) {
          // Otomatik sonlandır
          setIsTerminated(true);
          submitExam(true, nextCount, [...violations, log]);
        }

        return nextCount;
      });
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [violations, isFinished, isTerminated, isConfirming]);

  // 4. Kopya Engelleme (Klavye & Fare Olayları)
  useEffect(() => {
    const preventContextMenu = (e: MouseEvent) => e.preventDefault();
    const preventCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      logCopyPasteViolation("KOPyALAMA", "Kullanıcı metin kopyalamaya calıytı.");
    };
    const preventPaste = (e: ClipboardEvent) => {
      e.preventDefault();
      logCopyPasteViolation("yAPIYTIRMA", "Kullanıcı metin yapıytırmaya calıytı.");
    };

    const logCopyPasteViolation = (type: string, msg: string) => {
      const log = {
        violationType: type === "KOPyALAMA" ? "COPy" : "PASTE",
        details: msg,
        createdAt: new Date().toISOString()
      };
      setViolations(prev => [...prev, log]);
      toast.error(`${type} iylemi bu sayfada engellenmiytir!`);
    };

    // F12, Print Screen, Ctrl+P Engelleme
    const handleKeyDown = (e: KeyboardEvent) => {
      // F12 veya Ctrl+Shift+I (DevTools)
      if (e.key === "F12" || (e.ctrlKey && e.shiftKey && e.key === "I")) {
        e.preventDefault();
        const log = {
          violationType: "DEV_TOOLS",
          details: "Kullanıcı geliytirici araclarını (DevTools) acmaya calıytı.",
          createdAt: new Date().toISOString()
        };
        setViolations(prev => [...prev, log]);
        toast.error("Geliytirici araclarını acmak yasaktır!");
      }

      // Ctrl + P (yazdırma)
      if (e.ctrlKey && e.key === "p") {
        e.preventDefault();
        const log = {
          violationType: "PRINT_SCREEN",
          details: "Kullanıcı sayfayı yazdırmaya calıytı.",
          createdAt: new Date().toISOString()
        };
        setViolations(prev => [...prev, log]);
        toast.error("yazdırma iylemi engellendi.");
      }

      // Print Screen
      if (e.key === "PrintScreen") {
        navigator.clipboard.writeText(""); // Clipboard temizle
        const log = {
          violationType: "PRINT_SCREEN",
          details: "Kullanıcı ekran görüntüsü (Print Screen) almaya calıytı.",
          createdAt: new Date().toISOString()
        };
        setViolations(prev => [...prev, log]);
        toast.error("Ekran görüntüsü almak yasaktır!");
      }
    };

    document.addEventListener("contextmenu", preventContextMenu);
    document.addEventListener("copy", preventCopy);
    document.addEventListener("paste", preventPaste);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("contextmenu", preventContextMenu);
      document.removeEventListener("copy", preventCopy);
      document.removeEventListener("paste", preventPaste);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // 5. Pasif Güvenlik (Fare Hareketleri / Hareketsizlik)
  useEffect(() => {
    const handleMouseMove = () => {
      const now = Date.now();
      lastMouseMoveTime.current = now;
      clearTimeout(mouseMoveTimeout.current);

      mouseMoveTimeout.current = setTimeout(() => {
        // Hareketsizlik Algılama (120 saniye)
        const log = {
          logType: "IDLE",
          details: "Kullanıcı 120 saniye boyunca fareyi oynatumadı veya iylem yapmadı.",
          createdAt: new Date().toISOString()
        };
        // Arka plana pasif log at
        fetch("/api/exams/submit-passive-log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resultId, log })
        }).catch(() => {});
      }, 120 * 1000);
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      clearTimeout(mouseMoveTimeout.current);
    };
  }, [resultId]);

  // 6. Sınav Suresi Geri Sayım
  useEffect(() => {
    if (loading || isFinished || isTerminated) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          // Sure bitti, otomatik teslim et
          submitExam(false, tabViolationCount, violations);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, isFinished, isTerminated, violations, tabViolationCount, hasShownTimeWarning, maxDuration]);

  // 7. Soru Bazlı Sure Olcumu
  useEffect(() => {
    currentQuestionStartTime.current = Date.now();
  }, [currentIdx]);

  const saveAnswer = async (qId: string, opt: string | null, timeSpent: number) => {
    try {
      await fetch("/api/exams/save-progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resultId,
          token,
          answer: {
            questionId: qId,
            selectedOption: opt,
            timeSpentSeconds: timeSpent
          }
        })
      });
    } catch (e) {
      console.error("Autosave error:", e);
    }
  };

  // Periyodik sure senkronizasyonu (her 15 saniyede bir)
  useEffect(() => {
    if (loading || isFinished || isTerminated || !resultId) return;

    const interval = setInterval(async () => {
      try {
        const elapsedMinutes = (maxDuration * 60 - timeLeft) / 60;
        await fetch("/api/exams/save-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resultId,
            token,
            elapsedMinutes: Math.max(0, elapsedMinutes)
          })
        });
      } catch (e) {
        console.error("Duration sync error:", e);
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [timeLeft, loading, isFinished, isTerminated, resultId, maxDuration]);

  const updateTimeSpentOnCurrentQuestion = () => {
    if (questions.length === 0) return;
    const currentQ = questions[currentIdx];
    const duration = Math.round((Date.now() - currentQuestionStartTime.current) / 1000);
    
    setAnswers(prev => {
      const existing = prev[currentQ.id];
      const newTimeSpent = (existing?.timeSpent || 0) + duration;
      const updated = {
        ...prev,
        [currentQ.id]: {
          selectedOption: existing?.selectedOption || null,
          timeSpent: newTimeSpent
        }
      };
      saveAnswer(currentQ.id, existing?.selectedOption || null, newTimeSpent);
      return updated;
    });
    currentQuestionStartTime.current = Date.now();
  };

  const selectOption = (opt: string) => {
    if (questions.length === 0) return;
    const currentQ = questions[currentIdx];
    
    setAnswers(prev => {
      const updated = {
        ...prev,
        [currentQ.id]: {
          selectedOption: opt,
          timeSpent: prev[currentQ.id]?.timeSpent || 0
        }
      };
      saveAnswer(currentQ.id, opt, prev[currentQ.id]?.timeSpent || 0);
      return updated;
    });

    setTimeout(() => {
      updateTimeSpentOnCurrentQuestion();
      setCurrentIdx(prev => {
        if (prev < questions.length - 1) {
          return prev + 1;
        }
        return prev;
      });
    }, 300);
  };

  const handleNext = () => {
    updateTimeSpentOnCurrentQuestion();
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    updateTimeSpentOnCurrentQuestion();
    if (currentIdx > 0) {
      setCurrentIdx(prev => prev - 1);
    }
  };

  const toggleFlag = () => {
    if (questions.length === 0) return;
    const qId = questions[currentIdx].id;
    setFlaggedQuestions(prev => 
      prev.includes(qId) ? prev.filter(id => id !== qId) : [...prev, qId]
    );
  };

  // 8. Sınavı Teslim Etume / Bitirme
  const submitExam = async (terminated = false, finalTabViolations = tabViolationCount, finalViolations = violations) => {
    updateTimeSpentOnCurrentQuestion();
    setLoading(true);

    // Cevapları ve sureleri listele
    const formattedAnswers = Object.entries(answers).map(([qId, data]) => ({
      questionId: qId,
      selectedOption: data.selectedOption,
      timeSpentSeconds: data.timeSpent
    }));

    // Sınav suresi analizi (harcanan toplam dakika)
    const elapsedMinutes = (maxDuration * 60 - timeLeft) / 60;

    try {
      const res = await fetch("/api/exams/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resultId,
          token,
          answers: formattedAnswers,
          securityLogs: finalViolations,
          passiveLogs: [],
          elapsedMinutes
        })
      });
      const data = await res.json();

      if (data.error) {
        toast.error(data.error);
        setLoading(false);
      } else {
        // Sınav bittiginde tam ekrandan otomatik cıkılmaması tercih edilmiytir.
        // Sınav bittikten sonra tam ekranda kalmaya devam et
        if (data.hasNextExam) {
          toast.success("Sï¿½nav baï¿½arï¿½yla tamamlandï¿½. Dinlenme sayfasï¿½na yï¿½nlendiriliyorsunuz...");
          setTimeout(() => {
            router.push('/exam/take/' + token + '/break?otpId=' + data.otpId);
          }, 1500);
        } else {
          setIsFinished(true);
        }
      }
    } catch (e) {
      toast.error("Sınav teslim edilirken hata oluytu. Lutfen tekrar deneyiniz.");
      setLoading(false);
    }
  };

  // 9. Sure Formatlama
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading && !isFinished && !isTerminated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <p className="text-sm font-semibold tracking-wider text-slate-400">Veriler Kaydediliyor / Yükleniyor...</p>
      </div>
    );
  }

  // Sınav Sonlandırıldı Arayuzu (3 İİhlal Sonucu)
  if (isTerminated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-900 border border-red-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-red-500" />
          <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
            <AlertTriangle className="w-8 h-8 text-red-500 animate-pulse" />
          </div>
          <h2 className="text-2xl font-black mb-4 tracking-tight">Sınav İptal Edildi</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Güvenlik kontrolleri kapsamında üst üste 3 kez sınav sayfasından ayrıldığınız tespit edilmiştir. Sınavınız güvenlik politikaları gereğince otomatik olarak sonlandırılmıştır.
          </p>
          <div className="text-xs text-slate-500 italic">Sınav durumunuz ve iİhlal loglarınız İK departmanına raporlanmıştır.</div>
        </div>
      </div>
    );
  }

  // Sınav Tamamlandı Arayuzu
  if (isFinished) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-white font-sans">
        <div className="max-w-md w-full bg-slate-900 border border-emerald-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500" />
          <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-emerald-500/20">
            <CheckCircle className="w-8 h-8 text-emerald-500" />
          </div>
          <h2 className="text-2xl font-black mb-4 tracking-tight">Sınav Tamamlandı</h2>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            Sınavınız başarıyla tamamlanmıştır. Cevaplarınız ve davranışsal loglarınız kaydedilmiştir. Sınav değerlendirme sonuçları İnsan Kaynakları ekibimize iletilmiştir.
          </p>
          <div className="text-xs text-slate-500 italic">Katılımınız için teşekkür ederiz. Sayfayı kapatabilirsiniz.</div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];
  const isLastQuestion = currentIdx === questions.length - 1;
  const isTimeCritical = timeLeft <= 5 * 60; // 5 dakikadan az

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-sans select-none">
      <Toaster position="top-right" />

      {/* Ust Bar */}
      <header className="h-20 bg-slate-900 border-b border-white/5 flex items-center justify-between px-8 shrink-0">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-indigo-400" />
          <span className="font-extrabold text-sm tracking-wider uppercase">İK Sınav Modülü</span>
        </div>
        
        {/* Sure Sayacı */}
        <div className="flex items-center gap-6">
          <div className="text-xs text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
            <span>Geçen Süre:</span>
            <span className="font-mono text-white text-sm bg-slate-950 border border-white/5 px-3 py-1.5 rounded-xl">{formatTime(Math.max(0, (maxDuration * 60) - timeLeft))}</span>
          </div>
          <div className={`flex items-center gap-3 px-4 py-2 rounded-xl border transition-all duration-300 ${isTimeCritical ? 'bg-red-500/10 border-red-500/30 text-red-500 animate-pulse' : 'bg-slate-950 border-white/5 text-slate-300'}`}>
            <Clock className="w-4 h-4" />
            <span className="font-mono font-black text-sm tracking-widest">{formatTime(timeLeft)}</span>
          </div>
        </div>
      </header>

      {/* Ana Grid */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Sol Soru Navigasyonu */}
        <aside className="w-64 bg-slate-900 border-r border-white/5 p-6 flex flex-col overflow-y-auto shrink-0">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Sorular ({questions.length})</h3>
          <div className="grid grid-cols-5 gap-2.5">
            {questions.map((q, idx) => {
              const hasAnswer = !!answers[q.id]?.selectedOption;
              const isCurrent = idx === currentIdx;
              const isFlagged = flaggedQuestions.includes(q.id);

              return (
                <button
                  key={q.id}
                  onClick={() => {
                    updateTimeSpentOnCurrentQuestion();
                    setCurrentIdx(idx);
                  }}
                  className={`w-9 h-9 rounded-lg font-bold text-xs flex items-center justify-center relative transition-all duration-200 ${
                    isCurrent ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' :
                    hasAnswer ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
                    'bg-slate-950 text-slate-400 border border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {idx + 1}
                  {isFlagged && (
                    <span className="absolute -top-1.5 -right-1.5 text-amber-500 bg-slate-900 rounded-full p-0.5 border border-white/5">
                      <Flag className="w-2.5 h-2.5 fill-amber-500" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Orta Soru CoCozume Alanı */}
        <main className="flex-1 flex flex-col overflow-y-auto bg-slate-950 p-8">
          {currentQuestion && (
            <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full">
              
              {/* Soru İcerigi - İki Sutunlu (Paragraf Varsa) veya Tek Sutunlu */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8 items-start">
                
                {/* Sol Sutun: Paragraf Metni (Eger Varsa) */}
                {currentQuestion.paragraphText && (
                  <div className="bg-slate-900/60 border border-white/5 rounded-3xl p-6 leading-relaxed text-sm text-slate-300 max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800">
                    <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs uppercase tracking-wider mb-4">
                      <BookOpen className="w-4 h-4" />
                      <span>Okuma Parçası / Paragraf</span>
                    </div>
                    {currentQuestion.paragraphText}
                  </div>
                )}

                {/* Sag Sutun: Soru ve Yıklar */}
                <div className={`space-y-6 ${currentQuestion.paragraphText ? '' : 'lg:col-span-2'}`}>
                  {/* Soru Baylıgı */}
                  <div className="flex items-center gap-2">
                    <span className="text-indigo-400 font-black text-sm">Soru {currentQuestion.orderNo}</span>
                    <span className="text-xs text-slate-500">â€¢ Zorluk: {currentQuestion.difficulty}</span>
                  </div>
                  
                  {/* Soru Metni */}
                  <h2 className="text-lg font-bold leading-relaxed text-white">
                    {currentQuestion.questionText}
                  </h2>

                  {/* Yıklar */}
                  <div className="space-y-3">
                    {currentQuestion.options?.map((opt: any) => {
                      const isSelected = answers[currentQuestion.id]?.selectedOption === opt.key;

                      return (
                        <button
                          key={opt.key}
                          onClick={() => selectOption(opt.key)}
                          className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center gap-4 ${
                            isSelected ? 'bg-indigo-600/10 border-indigo-500 text-indigo-300' :
                            'bg-slate-900 border-white/5 hover:border-slate-800 hover:bg-slate-900/80 text-slate-300'
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-lg border flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelected ? 'bg-indigo-500 border-indigo-500 text-white' :
                            'border-slate-700 bg-slate-950 text-slate-400'
                          }`}>
                            {opt.key}
                          </div>
                          <span className="text-sm font-semibold">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Alt Butonlar */}
              <div className="h-20 border-t border-white/5 flex items-center justify-between shrink-0">
                <div className="flex gap-3">
                  <button
                    onClick={handlePrev}
                    disabled={currentIdx === 0}
                    className="flex items-center gap-2 bg-slate-900 border border-white/5 hover:border-slate-800 text-slate-300 px-5 py-3 rounded-xl font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ArrowLeft className="w-4 h-4" /> Önceki
                  </button>
                  <button
                    onClick={handleNext}
                    disabled={isLastQuestion}
                    className="flex items-center gap-2 bg-slate-900 border border-white/5 hover:border-slate-800 text-slate-300 px-5 py-3 rounded-xl font-bold text-xs disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    Sonraki <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <button
                  onClick={toggleFlag}
                  className={`flex items-center gap-2 border px-5 py-3 rounded-xl font-bold text-xs transition-all ${
                    flaggedQuestions.includes(currentQuestion.id) ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' : 'bg-slate-900 border-white/5 text-slate-400 hover:text-slate-300'
                  }`}
                >
                  <Flag className="w-4 h-4" /> Soruyu İşaretle
                </button>

                <button
                  onClick={() => {
                      setIsConfirming(true);
                      setTimeout(() => {
                        if (confirm("Sınavı bitirmek istediğinize emin misiniz? Boş bıraktığınız sorular sonradan puanlanmayacaktır.")) {
                          submitExam(false);
                        } else {
                          setIsConfirming(false);
                        }
                      }, 50);
                    }}
                  className="bg-red-600 hover:bg-red-500 text-white px-6 py-3 rounded-xl font-bold text-xs shadow-lg shadow-red-600/20 hover:shadow-red-600/30 transition-all"
                >
                  Sınavı Bitir
                </button>
              </div>

            </div>
          )}
        </main>
      </div>

      {/* Güvenlik İİhlali Uyarı Modalı */}
      {showWarningModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 select-none">
          <div className="max-w-md w-full bg-slate-900 border border-amber-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-amber-500" />
            <div className="w-16 h-16 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-amber-500/20">
              <AlertTriangle className="w-8 h-8 text-amber-500" />
            </div>
            <h2 className="text-xl font-black mb-4 tracking-tight text-white">Güvenlik Uyarısı</h2>
            <p className="text-slate-300 text-sm leading-relaxed mb-6">{warningMessage}</p>
            <button
              onClick={() => {
                setShowWarningModal(false);
                triggerFullscreen();
              }}
              className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3.5 rounded-xl shadow-lg shadow-amber-500/20 transition-all"
            >
              Tam Ekrana Dön ve Sınava Devam Et
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Dıyı Kalma Engeli Modalı */}
      {!isFullscreen && !showWarningModal && !isFinished && !isTerminated && !loading && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-6 select-none">
          <div className="max-w-md w-full bg-slate-900 border border-indigo-500/20 rounded-3xl p-8 text-center shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-indigo-500" />
            <div className="w-16 h-16 bg-indigo-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-indigo-500/20">
              <Monitor className="w-8 h-8 text-indigo-400" />
            </div>
            <h2 className="text-xl font-black mb-4 tracking-tight text-white">Tam Ekran Zorunlu</h2>
            <p className="text-slate-300 text-sm leading-relaxed mb-6">
              Sınav güvenliği gereği tam ekran modundan çıktığınız tespit edilmiştir. Sınava devam edebilmek icin lütfen aşağıdaki butona basarak tam ekran moduna geri dönünüz.
            </p>
            <button
              onClick={triggerFullscreen}
              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
            >
              Tam Ekran Modunu Başlat
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
