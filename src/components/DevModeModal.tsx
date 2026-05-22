"use client";

import { useState, useEffect, useRef } from "react";
import { X, Mail, MessageSquare, Lock, Eye, EyeOff } from "lucide-react";

interface SimulatedMessage {
  type: "EMAIL" | "SMS";
  to: string;
  subject?: string;
  body?: string;
  message?: string;
  code?: string;
  resetUrl?: string;
  tempPassword?: string;
}

interface Props {
  data: SimulatedMessage | null;
  onClose: () => void;
}

export default function DevModeModal({ data, onClose }: Props) {
  const [showHtml, setShowHtml] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  if (!data) return null;

  const isEmail = data.type === "EMAIL";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        ref={ref}
        className="relative w-full max-w-xl bg-slate-900 border border-amber-500/50 rounded-2xl shadow-2xl shadow-amber-500/10 overflow-hidden"
        style={{ maxHeight: "85vh" }}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-200 animate-pulse" />
            <span className="text-white font-bold text-sm">?? GELİŞTİRME MODU — Simülasyon</span>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto" style={{ maxHeight: "calc(85vh - 52px)" }}>
          {/* Info Banner */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 mb-4 text-amber-300 text-xs">
            ?? Bu pencere yalnızca geliştirme modunda görünür. Gerçek sistemde{" "}
            {isEmail ? "e-posta" : "SMS"} gönderilir, bu popup açılmaz.
          </div>

          {/* To */}
          <div className="flex items-center gap-2 mb-4">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isEmail ? "bg-blue-600" : "bg-green-600"}`}>
              {isEmail ? <Mail className="w-4 h-4 text-white" /> : <MessageSquare className="w-4 h-4 text-white" />}
            </div>
            <div>
              <p className="text-xs text-slate-500">Alıcı</p>
              <p className="text-white font-medium text-sm">{data.to}</p>
            </div>
            <div className="ml-auto">
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isEmail ? "bg-blue-600/20 text-blue-400 border border-blue-600/30" : "bg-green-600/20 text-green-400 border border-green-600/30"}`}>
                {data.type}
              </span>
            </div>
          </div>

          {/* SMS İçeriği */}
          {!isEmail && data.message && (
            <div className="bg-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 mb-2 font-medium">MESAJ İÇERİĞİ</p>
              <p className="text-slate-200 text-sm leading-relaxed">{data.message}</p>
            </div>
          )}

          {/* Mail Konusu */}
          {isEmail && data.subject && (
            <div className="bg-slate-800 rounded-xl p-3 mb-3">
              <p className="text-xs text-slate-500 mb-1 font-medium">KONU</p>
              <p className="text-slate-200 text-sm font-semibold">{data.subject}</p>
            </div>
          )}

          {/* Özel Alanlar */}
          {data.code && (
            <div className="bg-blue-900/30 border border-blue-600/30 rounded-xl p-4 mb-3">
              <p className="text-xs text-blue-400 mb-2 font-medium">?? DOĞRULAMA KODU</p>
              <p className="text-3xl font-black text-blue-300 font-mono tracking-[0.5em]">{data.code}</p>
            </div>
          )}

          {data.resetUrl && (
            <div className="bg-indigo-900/30 border border-indigo-600/30 rounded-xl p-4 mb-3">
              <p className="text-xs text-indigo-400 mb-2 font-medium">?? SIFIRLAMA LİNKİ</p>
              <a
                href={data.resetUrl}
                className="text-indigo-300 text-sm underline break-all hover:text-indigo-200"
              >
                {data.resetUrl}
              </a>
            </div>
          )}

          {data.tempPassword && (
            <div className="bg-emerald-900/30 border border-emerald-600/30 rounded-xl p-4 mb-3">
              <p className="text-xs text-emerald-400 mb-2 font-medium">?? GEÇİCİ ŞİFRE</p>
              <p className="text-2xl font-black text-emerald-300 font-mono tracking-widest">{data.tempPassword}</p>
            </div>
          )}

          {/* Mail HTML Önizlemesi */}
          {isEmail && data.body && (
            <div className="mt-3">
              <button
                onClick={() => setShowHtml((p) => !p)}
                className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors mb-2"
              >
                {showHtml ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                {showHtml ? "Mail önizlemesini gizle" : "Mail önizlemesini göster"}
              </button>
              {showHtml && (
                <div className="rounded-xl overflow-hidden border border-slate-700">
                  <iframe
                    srcDoc={data.body}
                    title="Mail Önizlemesi"
                    className="w-full bg-white"
                    style={{ height: 340 }}
                    sandbox="allow-same-origin"
                  />
                </div>
              )}
            </div>
          )}

          <button
            onClick={onClose}
            className="mt-4 w-full py-2.5 bg-slate-700 hover:bg-slate-600 text-white rounded-xl text-sm font-medium transition-colors"
          >
            Kapat
          </button>
        </div>
      </div>
    </div>
  );
}
