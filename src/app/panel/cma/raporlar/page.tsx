import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { 
  BarChart3, Users, FileText, Calendar, 
  ArrowLeft, Search, Download, Filter,
  Building2, MessageSquare, BrainCircuit, Sparkles,
  ArrowRight, ShieldCheck, LayoutDashboard, Database,
  Cpu
} from "lucide-react";
import Link from "next/link";
import TenantSelector from "@/components/TenantSelector";

export const dynamic = "force-dynamic";

export default async function CmaReportsPage(props: { searchParams: Promise<{ tenantId?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const isSuperAdmin = session.user?.role === "SUPER_ADMIN";
  const selectedTenantId = isSuperAdmin ? (searchParams.tenantId || null) : null;
  const tenantId = selectedTenantId || (session.user as any)?.tenantId;

  // Extra Questions Report (Raw SQL for robustness)
  let extraQuestions: any[] = [];
  try {
    extraQuestions = await prisma.$queryRawUnsafe(`
      SELECT s.id, s.soru_metni as soruMetni, k.konu_adi as konuAdi, k.created_at as createdAt,
             sh.name as sirketName, a.adi as anketAdi, a.donem
      FROM cma_soru s
      JOIN cma_konu k ON s.konu_id = k.id
      JOIN sirket sh ON k.sirket_id = sh.id
      LEFT JOIN cma_anket a ON k.anket_id = a.id
      WHERE s.sistem_soru = 0
      ${tenantId ? `AND k.sirket_id = '${tenantId}'` : ''}
      ORDER BY s.id DESC
    `);
  } catch (err) {
    console.error("Extra Questions Fetch Error:", err);
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 pb-32">
      {/* Premium Header */}
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/5 to-violet-600/5 rounded-[4rem] blur-3xl"></div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 bg-white/80 backdrop-blur-xl p-12 rounded-[4rem] border border-white/50 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.06)] relative z-10 overflow-hidden">
           <div className="flex items-center gap-8">
              <Link 
                href="/panel/cma" 
                className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-slate-900 hover:text-white transition-all shadow-inner group/back"
              >
                 <ArrowLeft className="w-8 h-8 group-hover/back:-translate-x-1 transition-transform" />
              </Link>
              <div>
                 <div className="flex items-center gap-3 mb-2">
                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em] italic pl-1">Veri & İçgörü Arşivi</span>
                    <Sparkles className="w-3 h-3 text-amber-500 animate-pulse" />
                 </div>
                 <h1 className="text-5xl font-black tracking-tighter italic uppercase text-slate-900 leading-none">
                    Analiz <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Raporları</span>
                 </h1>
              </div>
           </div>
           
           <div className="flex items-center gap-6">
              {isSuperAdmin && (
                <div className="bg-slate-50 p-2 rounded-[2rem] border border-slate-100">
                   <TenantSelector selectedTenantId={selectedTenantId} onSelect={() => {}} />
                </div>
              )}
           </div>
        </div>
      </div>

      {!tenantId ? (
        <div className="bg-white p-24 rounded-[5rem] border-2 border-dashed border-slate-100 text-center space-y-8 animate-in zoom-in duration-700">
           <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
              <Building2 className="w-12 h-12" />
           </div>
           <div className="space-y-2">
              <p className="text-xl font-black text-slate-900 uppercase italic tracking-tighter">Şirket Seçimi Bekleniyor</p>
              <p className="text-xs font-bold text-slate-400 uppercase italic tracking-widest">Raporları görüntülemek için yukarıdan bir kurum seçiniz.</p>
           </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-12 animate-in fade-in duration-1000">
           {/* Custom Questions Insights */}
           <div className="bg-white p-12 rounded-[5rem] border border-slate-100 shadow-sm space-y-10 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full blur-[100px] -mr-32 -mt-32 opacity-40"></div>
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 relative z-10">
                 <div className="flex items-center gap-6">
                    <div className="w-16 h-16 rounded-[2rem] bg-indigo-50 flex items-center justify-center text-indigo-600">
                       <MessageSquare className="w-8 h-8" />
                    </div>
                    <div>
                       <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter leading-none mb-2">Özel Soru Analizi</h3>
                       <p className="text-[10px] font-bold text-slate-400 uppercase italic tracking-widest">Anketlere eklenen özelleştirilmiş veri dökümü</p>
                    </div>
                 </div>
                 <button className="px-10 py-5 bg-slate-900 text-white rounded-[2.5rem] text-[10px] font-black uppercase italic tracking-widest hover:bg-indigo-600 transition-all shadow-2xl shadow-indigo-900/20 flex items-center gap-3">
                    <Download className="w-5 h-5" /> VERİLERİ AKTAR (EXCEL)
                 </button>
              </div>

              <div className="relative z-10 overflow-hidden rounded-[3rem] border border-slate-100 bg-white">
                 <table className="w-full text-left">
                    <thead className="bg-slate-50/50 border-b border-slate-50">
                       <tr>
                          <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic tracking-widest">SORU METNİ</th>
                          <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic tracking-widest text-center">KURUM / ANKET</th>
                          <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase italic tracking-widest text-right">DÖNEM & TARİH</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                       {extraQuestions.length === 0 ? (
                         <tr>
                            <td colSpan={3} className="px-10 py-32 text-center">
                               <div className="space-y-4">
                                  <Database className="w-12 h-12 text-slate-100 mx-auto" />
                                  <p className="text-xs font-black text-slate-300 italic uppercase tracking-widest">Henüz özel soru kaydı bulunmamaktadır.</p>
                               </div>
                            </td>
                         </tr>
                       ) : (
                         extraQuestions.map((q: any) => (
                           <tr key={q.id} className="hover:bg-slate-50/80 transition-all group">
                              <td className="px-10 py-8">
                                 <p className="text-base font-black text-slate-900 italic leading-snug group-hover:text-indigo-600 transition-colors">{q.soruMetni}</p>
                                 <div className="flex items-center gap-3 mt-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                    <p className="text-[10px] font-black text-indigo-400 uppercase italic">{q.konuAdi}</p>
                                 </div>
                              </td>
                              <td className="px-10 py-8 text-center">
                                 <p className="text-xs font-black text-slate-900 uppercase italic mb-1">{q.sirketName}</p>
                                 <span className="inline-flex px-3 py-1 bg-slate-100 rounded-lg text-[9px] font-black text-slate-500 uppercase italic">
                                    {q.anketAdi || 'Genel Değerlendirme'}
                                 </span>
                              </td>
                              <td className="px-10 py-8 text-right">
                                 <p className="text-sm font-black text-slate-900 italic">{q.donem || '2024'}</p>
                                 <p className="text-[10px] font-bold text-slate-400 italic mt-1">
                                    {q.createdAt ? new Date(q.createdAt).toLocaleDateString('tr-TR') : '-'}
                                 </p>
                              </td>
                           </tr>
                         ))
                       )}
                    </tbody>
                 </table>
              </div>
           </div>

           {/* AI Reports Vault */}
           <div className="bg-slate-950 p-16 rounded-[5rem] text-white shadow-2xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-[40rem] h-[40rem] bg-indigo-600/10 rounded-full blur-[120px] -mr-48 -mt-48 transition-all duration-1000 group-hover:bg-indigo-600/20"></div>
              
              <div className="relative z-10 space-y-12">
                 <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
                    <div className="flex items-center gap-6">
                       <div className="w-20 h-20 rounded-[2.5rem] bg-indigo-600 flex items-center justify-center shadow-[0_0_40px_rgba(79,70,229,0.4)]">
                          <BrainCircuit className="w-10 h-10 text-white" />
                       </div>
                       <div>
                          <div className="flex items-center gap-3 mb-2">
                             <span className="text-[10px] font-black uppercase tracking-[0.4em] italic text-indigo-400">Intelligence Archive</span>
                             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                          </div>
                          <h3 className="text-3xl font-black italic uppercase tracking-tighter text-white leading-none">Stratejik AI <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">Arşivi</span></h3>
                       </div>
                    </div>
                    <button className="px-10 py-5 bg-white/5 hover:bg-white/10 text-white rounded-[2.5rem] text-[10px] font-black uppercase italic tracking-widest border border-white/10 transition-all flex items-center gap-3">
                       <Cpu className="w-5 h-5 text-indigo-400" /> TÜMÜNÜ LİSTELE
                    </button>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[
                      { title: "Kültür & Bağlılık Analizi", date: "12.03.2024", label: "2024 - 1. Dönem" },
                      { title: "Yönetim Performans Raporu", date: "05.02.2024", label: "2023 - 4. Dönem" },
                      { title: "Çalışma Ortamı İyileştirme", date: "15.01.2024", label: "2023 - Yıllık" }
                    ].map((report, i) => (
                       <div key={i} className="p-10 bg-white/5 rounded-[3.5rem] border border-white/5 space-y-6 hover:bg-white/10 transition-all cursor-pointer group/card relative overflow-hidden">
                          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/10 rounded-full blur-2xl -mr-12 -mt-12 opacity-0 group-hover/card:opacity-100 transition-opacity"></div>
                          <div className="flex items-center justify-between relative z-10">
                             <span className="px-4 py-1.5 bg-indigo-500/10 text-indigo-400 rounded-full text-[9px] font-black uppercase italic tracking-widest">{report.label}</span>
                             <FileText className="w-5 h-5 text-slate-500 group-hover/card:text-indigo-400 transition-colors" />
                          </div>
                          <p className="text-xl font-black italic uppercase leading-tight text-white group-hover/card:text-indigo-400 transition-colors">{report.title}</p>
                          <div className="flex items-center justify-between pt-6 border-t border-white/5 relative z-10">
                             <div className="flex items-center gap-2 text-slate-500">
                                <Calendar className="w-3.5 h-3.5" />
                                <span className="text-[10px] font-bold">{report.date}</span>
                             </div>
                             <div className="flex items-center gap-2 text-indigo-400 opacity-0 group-hover/card:opacity-100 transition-all -translate-x-2 group-hover/card:translate-x-0">
                                <span className="text-[10px] font-black uppercase italic">GÖRÜNTÜLE</span>
                                <ArrowRight className="w-4 h-4" />
                             </div>
                          </div>
                       </div>
                    ))}
                 </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
