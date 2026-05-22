"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import { Mail, X, Send, User, Calendar } from "lucide-react";
import { clsx } from "clsx";

interface MockEmail {
  id: string;
  to: string;
  subject: string;
  body: string;
  sentAt: Date;
}

interface MockEmailContextType {
  sendMockEmail: (email: Omit<MockEmail, "id" | "sentAt">) => void;
}

const MockEmailContext = createContext<MockEmailContextType | undefined>(undefined);

export function MockEmailProvider({ children }: { children: ReactNode }) {
  const [emails, setEmails] = useState<MockEmail[]>([]);
  const [activeEmail, setActiveEmail] = useState<MockEmail | null>(null);

  const sendMockEmail = (email: Omit<MockEmail, "id" | "sentAt">) => {
    const newEmail = {
      ...email,
      id: Math.random().toString(36).substr(2, 9),
      sentAt: new Date(),
    };
    setEmails((prev) => [newEmail, ...prev]);
    setActiveEmail(newEmail); // Otomatik popup aç
  };

  return (
    <MockEmailContext.Provider value={{ sendMockEmail }}>
      {children}
      
      {/* Mock Email Popup */}
      {activeEmail && (
        <div className="fixed bottom-6 right-6 z-[9999] w-[400px] bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in slide-in-from-bottom-10 duration-500">
          <div className="bg-indigo-600 p-4 flex items-center justify-between text-white">
            <div className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              <span className="font-black text-sm uppercase tracking-widest">Yeni E-Posta (Test Modu)</span>
            </div>
            <button onClick={() => setActiveEmail(null)} className="p-1 hover:bg-white/20 rounded-lg transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="p-6 space-y-4">
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase">Alıcı</p>
              <p className="text-sm font-bold text-slate-700 flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-400" /> {activeEmail.to}
              </p>
            </div>
            
            <div className="space-y-1">
              <p className="text-[10px] font-black text-slate-400 uppercase">Konu</p>
              <p className="text-sm font-black text-slate-900">{activeEmail.subject}</p>
            </div>

            <div className="pt-4 border-t border-slate-50">
              <div className="bg-slate-50 rounded-2xl p-4 text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-wrap">
                {activeEmail.body}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4">
              <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-400 uppercase">
                <Calendar className="w-3.5 h-3.5" /> {activeEmail.sentAt.toLocaleTimeString('tr-TR')}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                <Send className="w-3.5 h-3.5" /> GÖNDERİLDİ
              </div>
            </div>
          </div>
        </div>
      )}
    </MockEmailContext.Provider>
  );
}

export const useMockEmail = () => {
  const context = useContext(MockEmailContext);
  if (!context) throw new Error("useMockEmail must be used within MockEmailProvider");
  return context;
};
