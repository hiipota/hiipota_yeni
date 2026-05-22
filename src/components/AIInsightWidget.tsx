"use client";

import { useState, useEffect, useRef } from "react";
import { Sparkles, X, ChevronRight, BrainCircuit, Zap, Target, Send, Bot, User } from "lucide-react";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";

export default function AIInsightWidget() {
  const { data: session } = useSession();
  const aiEnabled = (session?.user as any)?.aiAssistantEnabled;

  const [isOpen, setIsOpen] = useState(false);
  const [insights, setInsights] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatMode, setChatMode] = useState(false);
  const [messages, setMessages] = useState<any[]>([
    { role: "bot", content: "Merhaba! Ben Hiipota AI. Şirket verilerini analiz ettim, size nasıl yardımcı olabilirim?" }
  ]);
  const [input, setInput] = useState("");
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      fetchInsights();
    }
  }, [isOpen]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchInsights = async () => {
    try {
      const res = await fetch("/api/ai/insights");
      const data = await res.json();
      if (Array.isArray(data)) {
        setInsights(data);
      } else {
        setInsights([]);
      }
    } catch (err) {
      console.error(err);
      setInsights([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMsg = input;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMsg }]);
    
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: "bot", content: data.response }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: "bot", content: "Şu an bağlantı kuramıyorum." }]);
    }
  };

  if (!aiEnabled) return null;

  return (
    <>
      {/* Floating Toggle Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-br from-indigo-600 via-blue-600 to-indigo-700 text-white rounded-full shadow-2xl flex items-center justify-center hover:scale-110 transition-all z-[100] group overflow-hidden border-4 border-white/20"
      >
        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
        <Sparkles className="w-8 h-8 animate-pulse" />
      </button>

      {/* Insight Panel */}
      {isOpen && (
        <div className="fixed bottom-8 right-8 w-[400px] h-[600px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-2xl border border-white/20 dark:border-slate-800 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.3)] rounded-[2.5rem] overflow-hidden z-[101] animate-in slide-in-from-bottom-8 slide-in-from-right-8 fade-in flex flex-col">
          {/* Header */}
          <div className="p-6 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase italic tracking-tighter">Hiipota AI Assistant</h3>
                <div className="flex items-center gap-1.5">
                   <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                   <p className="text-[9px] font-black uppercase tracking-widest text-white/70">Online & Analyzing</p>
                </div>
              </div>
            </div>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-white/10 rounded-full transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toggle Tabs */}
          <div className="flex p-2 bg-slate-100/50 dark:bg-slate-800/50 m-4 rounded-2xl shrink-0">
            <button 
              onClick={() => setChatMode(false)}
              className={clsx(
                "flex-1 py-2 text-[10px] font-black uppercase italic rounded-xl transition-all",
                !chatMode ? "bg-white dark:bg-slate-900 shadow-sm text-indigo-600" : "text-slate-400"
              )}
            >
              Akıllı Öneriler
            </button>
            <button 
              onClick={() => setChatMode(true)}
              className={clsx(
                "flex-1 py-2 text-[10px] font-black uppercase italic rounded-xl transition-all",
                chatMode ? "bg-white dark:bg-slate-900 shadow-sm text-indigo-600" : "text-slate-400"
              )}
            >
              Soru-Cevap
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 scrollbar-hide">
            {!chatMode ? (
              <>
                {loading ? (
                  <div className="py-20 text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-[10px] font-black text-slate-400 uppercase italic">Veriler İşleniyor...</p>
                  </div>
                ) : (
                  insights.map((insight, idx) => (
                    <div 
                      key={idx} 
                      className={clsx(
                        "p-5 rounded-3xl border transition-all hover:scale-[1.02] cursor-default",
                        insight.priority === "HIGH" 
                          ? "bg-red-50/50 border-red-100 dark:bg-red-900/10 dark:border-red-900/20" 
                          : "bg-white/50 border-slate-100 dark:bg-slate-800/50 dark:border-slate-800 shadow-sm"
                      )}
                    >
                      <div className="flex items-start gap-4">
                        <div className={clsx(
                          "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                          insight.type === "WARNING" ? "bg-red-500 text-white" : "bg-indigo-600 text-white"
                        )}>
                          {insight.type === "WARNING" ? <Zap className="w-4 h-4" /> : <Target className="w-4 h-4" />}
                        </div>
                        <div className="flex-1">
                          <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase italic mb-1">{insight.title}</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                            {insight.content}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </>
            ) : (
              <div className="space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={clsx("flex gap-3", msg.role === "user" ? "flex-row-reverse" : "flex-row")}>
                    <div className={clsx(
                      "w-8 h-8 rounded-xl flex items-center justify-center shrink-0",
                      msg.role === "bot" ? "bg-indigo-600 text-white" : "bg-slate-200 text-slate-600"
                    )}>
                      {msg.role === "bot" ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                    </div>
                    <div className={clsx(
                      "max-w-[80%] p-4 rounded-3xl text-xs font-medium leading-relaxed",
                      msg.role === "bot" 
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none" 
                        : "bg-indigo-600 text-white rounded-tr-none"
                    )}>
                      {msg.content}
                    </div>
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>

          {/* Footer / Input */}
          <div className="p-6 bg-slate-50/50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 shrink-0">
             <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm focus-within:ring-2 focus-within:ring-indigo-500 transition-all">
               <input 
                 type="text" 
                 value={input}
                 onChange={(e) => setInput(e.target.value)}
                 onKeyDown={(e) => e.key === "Enter" && handleSend()}
                 placeholder="Hiipota'ya bir şey sor..." 
                 className="flex-1 bg-transparent border-none focus:ring-0 text-xs font-medium text-slate-700 dark:text-slate-300"
               />
               <button 
                 onClick={handleSend}
                 className="p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all"
               >
                 <Send className="w-4 h-4" />
               </button>
             </div>
          </div>
        </div>
      )}
    </>
  );
}
