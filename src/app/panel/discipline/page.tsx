"use client";

import { useEffect, useState } from "react";
import { Shield, AlertTriangle, FileText, Download, UserX } from "lucide-react";
import jsPDF from "jspdf";

export default function DisciplineDashboard() {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("WHISTLEBLOWING");

  useEffect(() => {
    fetch("/api/whistleblower/reports")
      .then(res => res.json())
      .then(data => {
        setReports(Array.isArray(data) ? data : []);
        setLoading(false);
      });
  }, []);

  const generateDisciplinaryPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("DISIPLIN TUTANAGI", 105, 20, { align: "center" });
    
    doc.setFontSize(12);
    doc.text("Tarih: " + new Date().toLocaleDateString('tr-TR'), 20, 40);
    doc.text("Konu: Kural Ihlali ve Uyarisi", 20, 50);
    
    doc.setFontSize(10);
    const body = "Bu tutanak, sirket ici kural ihlali nedeniyle duzenlenmistir.\nIlgili personelin eylemlerinin isyeri disiplin ve etik kurallarina\naykiri oldugu tespit edilmis olup, savunmasi alinmak uzere...\n\nIs bu tutanak imza altina alinmistir.";
    doc.text(body, 20, 70);
    
    doc.text("Imza: ....................", 20, 120);
    doc.text("Tarih: ....................", 20, 130);
    
    doc.save("disiplin_tutanagi.pdf");
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between bg-white dark:bg-slate-900 p-6 rounded-3xl shadow-sm border border-slate-200 dark:border-slate-800 relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Shield className="w-8 h-8 text-indigo-500" />
            Disiplin & İhbar Yönetimi
          </h1>
          <p className="text-slate-500 mt-1">Anonim ihbarları inceleyin ve hukuki disiplin süreçlerini yürütün.</p>
        </div>
        
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          <button 
            onClick={() => setActiveTab("WHISTLEBLOWING")}
            className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${activeTab === "WHISTLEBLOWING" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}>
            Gelen İhbarlar
          </button>
          <button 
            onClick={() => setActiveTab("DISCIPLINE")}
            className={`px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all ${activeTab === "DISCIPLINE" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600 dark:text-indigo-400" : "text-slate-500"}`}>
            Disiplin Süreçleri
          </button>
        </div>
      </div>

      {activeTab === "WHISTLEBLOWING" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div className="col-span-3 text-center text-slate-500 py-12">Yükleniyor...</div>
          ) : reports.map(report => (
            <div key={report.id} className="bg-white dark:bg-slate-800 rounded-2xl p-6 border border-slate-200 dark:border-slate-700 hover:shadow-xl transition-all group relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-rose-500" />
              <div className="flex justify-between items-start mb-4">
                <span className="px-2 py-1 bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400 text-[10px] font-black uppercase rounded-md">
                  {report.category}
                </span>
                <span className="text-[10px] font-bold text-slate-400">{new Date(report.createdAt).toLocaleDateString('tr-TR')}</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 mb-6 line-clamp-4">
                {report.description}
              </p>
              <div className="flex justify-between items-center border-t border-slate-100 dark:border-slate-700 pt-4 mt-auto">
                <span className="text-[10px] font-mono text-slate-400">Kod: {report.trackingCode}</span>
                <span className="text-[10px] font-black text-amber-500 uppercase px-2 py-1 bg-amber-50 dark:bg-amber-500/10 rounded-md">İncelemede</span>
              </div>
            </div>
          ))}
          {reports.length === 0 && !loading && (
             <div className="col-span-3 text-center text-slate-500 py-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">Henüz ihbar kaydı bulunmuyor.</div>
          )}
        </div>
      )}

      {activeTab === "DISCIPLINE" && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 border border-slate-200 dark:border-slate-700 text-center space-y-4">
          <div className="w-20 h-20 bg-indigo-50 dark:bg-indigo-900/50 text-indigo-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <UserX className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tight">Disiplin Aksiyonları</h2>
          <p className="text-sm text-slate-500 max-w-lg mx-auto">
            Hukuki geçerliliği olan uyarı, kınama veya iş akdi feshi tutanaklarını tek tıkla oluşturup yazdırabilirsiniz.
          </p>
          <div className="pt-6">
            <button 
              onClick={generateDisciplinaryPDF}
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-colors uppercase text-sm tracking-wide">
              <Download className="w-5 h-5" />
              Tutanak (PDF) Oluştur
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
