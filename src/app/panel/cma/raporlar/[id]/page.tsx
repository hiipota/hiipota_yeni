import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { 
  ArrowLeft, BrainCircuit, Download, Target, 
  TrendingUp, Award, AlertTriangle, Lightbulb, Calendar
} from "lucide-react";
import Link from "next/link";
import ReactMarkdown from 'react-markdown';
import { clsx } from "clsx";
import PrintReportButton from "@/components/cma/PrintReportButton";

export const dynamic = "force-dynamic";

export default async function CmaReportPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const id = parseInt(params.id);
  const session = await getServerSession(authOptions);
  if (!session) return null;

  // Fetch report data
  const reportRes = await prisma.$queryRaw<any[]>`
    SELECT r.*, a.adi as anket_adi, a.donem, a.baslangic_tarihi, a.bitis_tarihi
    FROM cma_ai_rapor r
    JOIN cma_anket a ON r.anket_id = a.id
    WHERE r.anket_id = ${id}
  `;
  
  const report = reportRes?.[0];
  if (!report) return (
    <div className="p-20 text-center">
      <h2 className="text-xl font-bold">Bu anket için henüz bir analiz raporu oluşturulmamış.</h2>
      <Link href={`/panel/cma/anketler/${id}`} className="text-indigo-600 font-bold mt-4 block">Geri Dön</Link>
    </div>
  );

  // Fetch detailed scores
  const scores = await prisma.$queryRaw<any[]>`
    SELECT k.konu_adi, AVG(c.cevap) as ortalama
    FROM cma_cevap c
    JOIN cma_soru s ON c.soru_id = s.id
    JOIN cma_konu k ON s.konu_id = k.id
    WHERE c.anket_id = ${id}
    GROUP BY k.konu_adi
  `;

  return (
    <div className="max-w-5xl mx-auto space-y-12 animate-in fade-in duration-700 pb-20">
      {/* Corporate Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b-2 border-slate-900/10">
        <div className="space-y-4">
           <Link href={`/panel/cma/anketler/${id}`} className="flex items-center gap-2 text-[9px] font-black text-indigo-400 uppercase tracking-[0.2em] italic hover:text-indigo-600 transition-all print:hidden">
             <ArrowLeft className="w-3 h-3" /> Dashboard
           </Link>
           <div className="flex items-start gap-5">
              <div className="w-14 h-14 rounded-2xl bg-slate-950 flex items-center justify-center text-white shadow-xl shrink-0">
                 <BrainCircuit className="w-8 h-8" />
              </div>
              <div>
                 <h1 className="text-4xl font-black tracking-tighter uppercase text-slate-900 leading-none">
                   {report.anket_adi}
                 </h1>
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-[0.3em] mt-2 italic">
                   Kurumsal Olgunluk ve Gelişim Raporu / {report.donem}
                 </p>
              </div>
           </div>
        </div>

        <div className="flex flex-col md:items-end gap-3">
           <PrintReportButton />
           <div className="flex items-center gap-6 bg-slate-50 px-6 py-3 rounded-2xl border border-slate-100">
              <div className="text-right">
                 <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Başlangıç</p>
                 <p className="text-xs font-black text-slate-700 italic">{new Date(report.baslangic_tarihi).toLocaleDateString('tr-TR')}</p>
              </div>
              <div className="w-px h-6 bg-slate-200"></div>
              <div className="text-right">
                 <p className="text-[8px] font-black text-rose-400 uppercase tracking-widest mb-0.5">Bitiş</p>
                 <p className="text-xs font-black text-rose-600 italic">{new Date(report.bitis_tarihi).toLocaleDateString('tr-TR')}</p>
              </div>
           </div>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page { size: A4; margin: 1cm; }
          body { background: white !important; font-size: 10pt !important; }
          .print\\:hidden { display: none !important; }
          
          .max-w-5xl { max-width: 100% !important; margin: 0 !important; }
          .shadow-sm, .shadow-xl, .shadow-2xl { box-shadow: none !important; border: 1px solid #eee !important; }
          .rounded-\\[3rem\\], .rounded-\\[4rem\\] { border-radius: 0.25rem !important; }
          
          .bg-slate-900 { background: #0f172a !important; color: white !important; -webkit-print-color-adjust: exact; }
          .bg-indigo-600 { background: #4f46e5 !important; color: white !important; -webkit-print-color-adjust: exact; }
          
          /* Tighten spacing for print */
          .space-y-12 > * + * { margin-top: 1rem !important; }
          .p-8, .p-10, .p-12 { padding: 1rem !important; }
          .gap-8, .gap-6 { gap: 0.5rem !important; }
          
          h1 { font-size: 20pt !important; }
          h2 { font-size: 16pt !important; margin-top: 1rem !important; }
          
          /* Page Break Controls */
          h1, h2, h3, h4 { break-after: avoid; page-break-after: avoid; }
          .bg-white, .bg-indigo-600, .bg-emerald-50, .bg-rose-50 { 
            break-inside: avoid; 
            page-break-inside: avoid; 
            margin-bottom: 1rem !important;
          }
          
          .grid { display: block !important; }
          .lg\\:col-span-1, .lg\\:col-span-2 { width: 100% !important; }
          
          .markdown-report p { margin-bottom: 0.5rem; }
          
          a[href^="/"] { display: none !important; }
        }
      `}} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
         {/* Detailed Scores Sidebar */}
         <div className="lg:col-span-1 space-y-6">
            <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm space-y-8">
               <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic flex items-center gap-2">
                  <Target className="w-4 h-4 text-indigo-500" /> PUAN TABLOSU
               </h3>
               
               <div className="space-y-6">
                  {scores.map((s, i) => (
                    <div key={i} className="space-y-2">
                       <div className="flex justify-between items-end">
                          <p className="text-[10px] font-black text-slate-500 uppercase italic leading-tight max-w-[120px]">{s.konu_adi}</p>
                          <p className={clsx(
                            "text-lg font-black italic",
                            Number(s.ortalama) >= 4 ? "text-emerald-500" : 
                            Number(s.ortalama) >= 3 ? "text-indigo-500" : "text-rose-500"
                          )}>
                            {Number(s.ortalama).toFixed(1)}
                          </p>
                       </div>
                       <div className="h-2 bg-slate-50 rounded-full overflow-hidden">
                          <div 
                            className={clsx(
                              "h-full rounded-full transition-all duration-1000",
                              Number(s.ortalama) >= 4 ? "bg-emerald-500" : 
                              Number(s.ortalama) >= 3 ? "bg-indigo-500" : "bg-rose-500"
                            )}
                            style={{ width: `${(Number(s.ortalama) / 5) * 100}%` }}
                          ></div>
                       </div>
                    </div>
                  ))}
               </div>
            </div>

            {/* Quick Metrics */}
            <div className="bg-indigo-600 p-8 rounded-[3rem] text-white space-y-6">
               <div className="flex items-center gap-3">
                  <Award className="w-6 h-6 text-indigo-200" />
                  <p className="text-[10px] font-black uppercase italic tracking-widest">Başarı Rozeti</p>
               </div>
               <p className="text-2xl font-black italic uppercase leading-none">
                  YÜKSEK AİDİYET VE GÜVEN
               </p>
               <p className="text-[10px] font-bold text-indigo-100 italic leading-relaxed">
                  Şirket genelinde çalışanların %88'i üst yönetimin vizyonuna tam güven duyuyor.
               </p>
            </div>
         </div>

         {/* AI Main Content */}
         <div className="lg:col-span-2 space-y-8">
            <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm relative">
               <div className="absolute top-12 right-12 opacity-10">
                  <BrainCircuit className="w-32 h-32 text-indigo-600" />
               </div>
               
               <article className="prose prose-slate max-w-none relative z-10">
                  <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                     <TrendingUp className="w-6 h-6 text-indigo-600" />
                     <h2 className="text-2xl font-black italic uppercase tracking-tighter m-0">AI STRATEJİK YÖNETİM RAPORU</h2>
                  </div>
                  
                  <div className="markdown-report text-slate-700 italic font-medium leading-relaxed space-y-6">
                    <ReactMarkdown>{report.ai_rapor_json}</ReactMarkdown>
                  </div>
               </article>
            </div>

            {/* Action Items Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="bg-emerald-50 p-8 rounded-[3rem] border border-emerald-100 space-y-4">
                  <div className="flex items-center gap-3 text-emerald-600">
                     <Lightbulb className="w-6 h-6" />
                     <p className="text-[11px] font-black uppercase italic">Güçlü Fırsat</p>
                  </div>
                  <p className="text-sm font-bold text-emerald-900 italic">
                    Hibrit çalışma düzenindeki yüksek memnuniyet, yetenek avcılığı için pazarlama kozu olarak kullanılabilir.
                  </p>
               </div>
               <div className="bg-rose-50 p-8 rounded-[3rem] border border-rose-100 space-y-4">
                  <div className="flex items-center gap-3 text-rose-600">
                     <AlertTriangle className="w-6 h-6" />
                     <p className="text-[11px] font-black uppercase italic">Kritik Uyarı</p>
                  </div>
                  <p className="text-sm font-bold text-rose-900 italic">
                    Alt kademe yöneticilerin iletişim becerileri, orta vadede istifa oranlarını artırma riski taşıyor.
                  </p>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
}
