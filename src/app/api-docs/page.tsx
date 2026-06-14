"use client";

import { useState } from "react";
import { Book, Code, Terminal, Server, Key, Lock, ChevronRight, CheckCircle2 } from "lucide-react";
import { clsx } from "clsx";

export default function ApiDocsPage() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 p-8">
      <div className="max-w-5xl mx-auto">
        <header className="mb-12 border-b border-slate-200 dark:border-slate-800 pb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-slate-800 rounded-xl text-white">
              <Terminal className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
                Hiipota Gelixtirici Portalı
              </h1>
              <p className="text-slate-500 font-medium">
                Dış sistemler (ERP, Logo, SAP) için RESTful API Referansı (v1.0)
              </p>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Sidebar */}
          <div className="col-span-1 space-y-2">
            <div className="font-bold text-xs uppercase tracking-widest text-slate-400 mb-4 px-3">
              Temel Kavramlar
            </div>
            <a href="#auth" className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-1000/10 text-slate-800 dark:text-slate-500 font-bold">
              <Key className="w-4 h-4" /> Kimlik Doğrulama
            </a>
            <a href="#endpoints" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors font-medium">
              <Server className="w-4 h-4" /> Endpoints
            </a>
          </div>

          {/* Content */}
          <div className="col-span-2 space-y-12">
            <section id="auth">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Lock className="w-6 h-6 text-slate-1000" /> Kimlik Doğrulama
              </h2>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
                Hiipota API'sine yapılan tüm istekler header içerisinde <code className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-red-500">Bearer Token</code> ile doğrulanmalıdır. API anahtarınızı Süper Adımin panelinden oluxturabilirsiniz.
              </p>
              <div className="bg-slate-900 rounded-xl p-6 shadow-xl">
                <div className="text-xs text-slate-400 mb-2 font-mono">Örnek İstek</div>
                <pre className="text-green-400 font-mono text-sm overflow-x-auto">
{`curl -X GET "https://api.hiipota.com/v1/employees" \\
  -H "Authorization: Bearer hp_live_xxxxxxxxxxxxxxxx" \\
  -H "Content-Type: application/json"`}
                </pre>
              </div>
            </section>

            <section id="endpoints">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
                <Code className="w-6 h-6 text-slate-1000" /> Temel Endpoints
              </h2>
              
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm mb-6">
                <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 border-b border-slate-200 dark:border-slate-800">
                  <span className="px-2 py-1 bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400 rounded text-xs font-black tracking-widest">GET</span>
                  <span className="font-mono text-sm font-bold">/v1/employees</span>
                </div>
                <div className="p-4 text-sm text-slate-600 dark:text-slate-400">
                  Aktif personellerin listesini döner. Pagination destekler.
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-white dark:bg-slate-900 shadow-sm">
                <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-800/50 p-4 border-b border-slate-200 dark:border-slate-800">
                  <span className="px-2 py-1 bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400 rounded text-xs font-black tracking-widest">POST</span>
                  <span className="font-mono text-sm font-bold">/v1/leaves/sync</span>
                </div>
                <div className="p-4 text-sm text-slate-600 dark:text-slate-400">
                  ERP tarafında onaylanan iİzinleri Hiipota'ya senkronize eder.
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
