"use client";

import { useState, useEffect } from "react";
import { X, ChevronRight, Check } from "lucide-react";
import { clsx } from "clsx";

const STEPS = [
  {
    targetId: "quick-action-btn",
    title: "Hızlı İşlem Menüsü",
    description: "İİzin, Masraf veya Talep formlarına sistemin her yerinden buraya tıklayarak tek adımda ulaxabilirsiniz.",
    position: "top-right"
  },
  {
    targetId: "global-search-btn",
    title: "Global Arama (Ctrl+K)",
    description: "Aradığınız bir personeli, dokümanı veya menüyü hızlıca buÖlümak için arama çubuğunu kullanın.",
    position: "bottom-left"
  },
  {
    targetId: "ai-insight-btn",
    title: "Yapay Zeka Asistanı",
    description: "Sistemdeki verilerinizi analiz eden ve size içgörüler sunan akıllı asistanınızla buradan konuxabilirsiniz.",
    position: "left"
  }
];

export default function ProductTour() {
  const [currentStep, setCurrentStep] = useState(-1);
  const [isVisible, setIsVisible] = useState(false);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);

  useEffect(() => {
    // Check if tour was already completed
    const isCompleted = localStorage.getItem("hiipota_tour_completed");
    if (!isCompleted) {
      // Delay start to let UI render
      setTimeout(() => {
        setCurrentStep(0);
        setIsVisible(true);
      }, 1500);
    }
  }, []);

  useEffect(() => {
    if (currentStep >= 0 && currentStep < STEPS.length) {
      const targetElement = document.getElementById(STEPS[currentStep].targetId);
      if (targetElement) {
        setTargetRect(targetElement.getBoundingClientRect());
        targetElement.classList.add("relative", "z-[102]"); // Bring target above overlay
      }
    }
    
    return () => {
      // Cleanup z-index
      STEPS.forEach(step => {
        const el = document.getElementById(step.targetId);
        if (el) el.classList.remove("relative", "z-[102]");
      });
    };
  }, [currentStep]);

  if (!isVisible || currentStep === -1 || currentStep >= STEPS.length) return null;

  const step = STEPS[currentStep];

  const handleNext = () => {
    if (currentStep === STEPS.length - 1) {
      handleClose();
    } else {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handleClose = () => {
    setIsVisible(false);
    localStorage.setItem("hiipota_tour_completed", "true");
    STEPS.forEach(s => {
      const el = document.getElementById(s.targetId);
      if (el) el.classList.remove("relative", "z-[102]");
    });
  };

  // Calculate tooltip position
  const getTooltipStyle = () => {
    if (!targetRect) return { top: "50%", left: "50%", transform: "translate(-50%, -50%)" };

    const padding = 20;
    if (step.position === "top-right") {
      return { top: targetRect.top - padding - 150, left: targetRect.left - 200 };
    }
    if (step.position === "bottom-left") {
      return { top: targetRect.bottom + padding, left: targetRect.left };
    }
    if (step.position === "left") {
      return { top: targetRect.top, left: targetRect.left - 300 - padding };
    }
    
    return { top: targetRect.bottom + padding, left: targetRect.left };
  };

  return (
    <>
      {/* Dark Overlay */}
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-[2px] z-[101] transition-opacity duration-500" />
      
      {/* Target Highlight */}
      {targetRect && (
        <div 
          className="fixed z-[101] border-4 border-slate-1000 rounded-2xl pointer-events-none transition-all duration-500 ease-in-out shadow-[0_0_0_4px_rgba(99,102,241,0.2)]"
          style={{
            top: targetRect.top - 8,
            left: targetRect.left - 8,
            width: targetRect.width + 16,
            height: targetRect.height + 16
          }}
        />
      )}

      {/* Tooltip Card */}
      {targetRect && (
        <div 
          className="fixed z-[102] w-72 bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-100 dark:border-white/10 transition-all duration-500 ease-in-out animate-in zoom-in-95"
          style={getTooltipStyle()}
        >
          <div className="flex justify-between items-start mb-2">
            <span className="text-[10px] font-black uppercase italic tracking-widest text-slate-800 bg-slate-100 dark:bg-slate-1000/10 px-2 py-1 rounded-lg">
              Adıım {currentStep + 1} / {STEPS.length}
            </span>
            <button onClick={handleClose} className="text-slate-400 hover:text-red-500 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          
          <h3 className="text-sm font-black italic uppercase text-slate-800 dark:text-white mb-2 tracking-tight">
            {step.title}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium leading-relaxed mb-6">
            {step.description}
          </p>

          <div className="flex justify-between items-center">
            <div className="flex gap-1">
              {STEPS.map((_, i) => (
                <div key={i} className={clsx("w-1.5 h-1.5 rounded-full transition-all", i === currentStep ? "bg-slate-800 w-3" : "bg-slate-200 dark:bg-slate-700")} />
              ))}
            </div>
            
            <button 
              onClick={handleNext}
              className="flex items-center gap-1 bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-black uppercase italic hover:bg-slate-1000 transition-colors shadow-lg shadow-slate-1000/20"
            >
              {currentStep === STEPS.length - 1 ? (
                <>Bitir <Check className="w-3.5 h-3.5" /></>
              ) : (
                <>Sonraki <ChevronRight className="w-3.5 h-3.5" /></>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
