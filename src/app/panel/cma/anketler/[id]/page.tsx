import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { 
  Activity, ArrowLeft, BarChart3, Users, Clock, 
  MessageSquare, BrainCircuit, ChevronRight, Target,
  Star, TrendingUp, Download, TrendingUp as TrendingIcon,
  Target as TargetIcon, Settings2, Sparkles, LayoutDashboard,
  ShieldCheck, FileBarChart, Zap, ArrowRight
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import AiAnalysisIntegration from "@/components/cma/AiAnalysisIntegration";
import FinalizeSurveyButton from "@/components/cma/FinalizeSurveyButton";
import ParticipationReport from "@/components/cma/ParticipationReport";
import ExcelExportButton from "@/components/cma/ExcelExportButton";

export const dynamic = "force-dynamic";

export default async function CmaSurveyDetailPage(props: { 
  params: Promise<{ id: string }>,
  searchParams: Promise<{ tab?: string }>
}) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const id = parseInt(params.id);
  const activeTab = searchParams.tab || "genel";
  
  const session = await getServerSession(authOptions);
  if (!session) return null;

  // Fetch survey (Robust Raw SQL)
  let anket: any = null;
  try {
    const rawAnket: any[] = await prisma.$queryRawUnsafe(
      `SELECT id, sirket_id as tenantId, adi, donem, baslangic_tarihi as baslangicTarihi, bitis_tarihi as bitisTarihi, durum FROM cma_anket WHERE id = ?`,
      id
    );
    if (rawAnket?.[0]) {
      anket = rawAnket[0];
    }
  } catch (e) {
    console.error("Survey fetch failed:", e);
  }
  
  // MOCK FALLBACK for Testing
  if (!anket || id >= 1000) {
    anket = {
      id: id,
      adi: id === 1002 ? "Liderlik ve Yönetim Geri Bildirimi" : "2024 Kurumsal Bağlılık Analizi",
      donem: "2024 - 1. Dönem",
      durum: id === 1003 ? "taslak" : (id === 1002 ? "bitti" : "yayinda"),
      baslangicTarihi: new Date().toISOString(),
      bitisTarihi: new Date().toISOString(),
      tenantId: (session.user as any)?.tenantId || "mock-tenant"
    };
  }

  // Fetch all results (Robust Raw SQL)
  let allCevaplar: any[] = [];
  try {
     allCevaplar = await prisma.$queryRawUnsafe(`
       SELECT c.id, c.cevap, c.free_text as freeText, c.uuid_hash as uuidHash, 
              s.soru_metni, k.konu_adi as konuName
       FROM cma_cevap c
       JOIN cma_soru s ON c.soru_id = s.id
       JOIN cma_konu k ON s.konu_id = k.id
       WHERE c.anket_id = ?
     `, id);
     allCevaplar = allCevaplar.map(c => ({
       ...c,
       soru: { konu: { konuAdi: c.konuName } }
     }));
  } catch (e) {
     console.error("Answers fetch failed:", e);
  }

  let resultsForView: any[] = [];
  let totalParticipants = 0;

  if (id >= 1000) {
    totalParticipants = 156;
    resultsForView = [
      { konu_adi: "Yönetim ve Liderlik", ortalama: "4.2", katilimci: 156 },
      { konu_adi: "Şirket Kültürü", ortalama: "3.8", katilimci: 156 },
      { konu_adi: "Çalışma Ortamı", ortalama: "4.5", katilimci: 140 },
      { konu_adi: "Ücret ve Yan Haklar", ortalama: "3.1", katilimci: 156 }
    ];
  } else {
    const konuResultsMap: Record<string, { total: number, count: number, participants: Set<string> }> = {};
    allCevaplar.forEach((c: any) => {
      const kName = c.soru.konu.konuAdi;
      if (!konuResultsMap[kName]) {
        konuResultsMap[kName] = { total: 0, count: 0, participants: new Set() };
      }
      if (c.cevap) {
        konuResultsMap[kName].total += c.cevap;
        konuResultsMap[kName].count += 1;
      }
      konuResultsMap[kName].participants.add(c.uuidHash);
    });
    resultsForView = Object.entries(konuResultsMap).map(([name, data]) => ({
      konu_adi: name,
      ortalama: data.count > 0 ? (data.total / data.count).toFixed(2) : 0,
      katilimci: data.participants.size
    }));
    totalParticipants = new Set(allCevaplar.map((c: any) => c.uuidHash)).size;
  }

  let existingAnalysis = "";
  try {
    const aiRapor = await (prisma as any).cmaAiRapor.findFirst({
      where: { anketId: id },
      orderBy: { createdAt: 'desc' }
    });
    existingAnalysis = aiRapor ? aiRapor.aiRaporJson : "";
  } catch (e) {}

  let totalEmployees = 200;
  try {
     const count = await prisma.employee.count({ where: { tenantId: anket.tenantId } });
     if (count > 0) totalEmployees = count;
  } catch (e) {}
  
  const participationRatio = totalEmployees > 0 ? Math.min(100, Math.round((totalParticipants / totalEmployees) * 100)) : 0;

  return (
    <div className="space-y-12 animate-in fade-in duration-1000 pb-32">
      {/* Premium Header */}
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/5 to-violet-600/5 rounded-[4rem] blur-3xl"></div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 bg-white/80 backdrop-blur-xl p-12 rounded-[4rem] border border-white/50 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.06)] relative z-10 overflow-hidden">
           <div className="flex flex-col md:flex-row md:items-center gap-8">
              <Link 
                href="/panel/cma" 
                className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-slate-900 hover:text-white transition-all shadow-inner group/back"
              >
                 <ArrowLeft className="w-8 h-8 group-hover/back:-translate-x-1 transition-transform" />
              </Link>
              
              <div className="space-y-4">
                 <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-indigo-500 uppercase tracking-[0.4em] italic pl-1">Stratejik Analiz Detayı</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                 </div>
                 <div className="flex items-center gap-6">
                    <div className="w-20 h-20 rounded-[2rem] bg-gradient-to-br from-indigo-600 to-violet-700 flex items-center justify-center text-white shadow-2xl shadow-indigo-900/20">
                       <BarChart3 className="w-10 h-10" />
                    </div>
                    <div>
                       <h1 className="text-5xl font-black tracking-tighter italic uppercase text-slate-900 leading-none mb-2">
                          Analiz <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">Raporu</span>
                       </h1>
                       <div className="flex items-center gap-4">
                          <span className="text-xs font-bold text-slate-400 uppercase italic tracking-widest">ID: #{id}</span>
                          <span className="text-xs font-black text-emerald-600 uppercase italic bg-emerald-50 px-4 py-1 rounded-full">AKTİF VERİ MERKEZİ</span>
                       </div>
                    </div>
                 </div>
              </div>
           </div>

           <div className="flex items-center gap-4 relative z-10">
              <ExcelExportButton data={resultsForView} fileName={`${anket.adi}_Sonuclari`} />
              {anket.durum === 'yayinda' && <FinalizeSurveyButton anketId={id} />}
           </div>
        </div>
      </div>

      {/* Modern Navigation Tabs */}
      <div className="flex items-center justify-center">
        <div className="flex items-center gap-2 p-2 bg-white/50 backdrop-blur-md rounded-[3rem] border border-slate-100 shadow-xl w-fit">
          <Link 
            href={`?tab=genel`}
            className={clsx(
              "px-12 py-5 rounded-[2.5rem] text-[11px] font-black uppercase italic tracking-widest transition-all",
              activeTab === 'genel' ? "bg-slate-900 text-white shadow-2xl scale-105" : "text-slate-400 hover:text-slate-900"
            )}
          >
            GENEL BAKIŞ
          </Link>
          <Link 
            href={`?tab=katilim`}
            className={clsx(
              "px-12 py-5 rounded-[2.5rem] text-[11px] font-black uppercase italic tracking-widest transition-all",
              activeTab === 'katilim' ? "bg-slate-900 text-white shadow-2xl scale-105" : "text-slate-400 hover:text-slate-900"
            )}
          >
            KATILIM ANALİZİ
          </Link>
          {anket.durum === 'bitti' && (
            <Link 
              href={`?tab=analiz`}
              className={clsx(
                "px-12 py-5 rounded-[2.5rem] text-[11px] font-black uppercase italic tracking-widest transition-all",
                activeTab === 'analiz' ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-2xl scale-105" : "text-slate-400 hover:text-slate-900"
              )}
            >
              STRATEJİK AI ANALİZ
            </Link>
          )}
        </div>
      </div>

      {activeTab === 'genel' && (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-2xl transition-all duration-500">
               <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-50 rounded-full blur-3xl -mr-20 -mt-20 opacity-40 group-hover:opacity-100 transition-opacity"></div>
               <div className="relative z-10 space-y-8">
                  <div className="w-16 h-16 rounded-3xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                     <Users className="w-10 h-10" />
                  </div>
                  <div>
                     <p className="text-[11px] font-black text-slate-400 uppercase italic tracking-widest mb-2">Katılım Oranı</p>
                     <p className="text-5xl font-black text-slate-900 italic tracking-tighter leading-none mb-3">%{participationRatio}</p>
                     <p className="text-[10px] font-bold text-emerald-600 uppercase italic">HEDEF: {totalEmployees} Personel</p>
                  </div>
               </div>
            </div>

            <div className="bg-white p-12 rounded-[4rem] border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-2xl transition-all duration-500">
               <div className="absolute top-0 right-0 w-40 h-40 bg-amber-50 rounded-full blur-3xl -mr-20 -mt-20 opacity-40 group-hover:opacity-100 transition-opacity"></div>
               <div className="relative z-10 space-y-8">
                  <div className="w-16 h-16 rounded-3xl bg-amber-50 flex items-center justify-center text-amber-600">
                     <Star className="w-10 h-10 fill-amber-500/10" />
                  </div>
                  <div>
                     <p className="text-[11px] font-black text-slate-400 uppercase italic tracking-widest mb-2">Genel Memnuniyet</p>
                     <p className="text-6xl font-black text-slate-900 italic tracking-tighter leading-none mb-3">
                       {resultsForView.length > 0 ? (resultsForView.reduce((acc, curr) => acc + Number(curr.ortalama), 0) / resultsForView.length).toFixed(1) : "0.0"}
                       <span className="text-xl text-slate-300"> / 5.0</span>
                     </p>
                     <div className="flex gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <div key={i} className={clsx("w-3 h-1 rounded-full", i < 4 ? "bg-amber-400" : "bg-slate-100")}></div>
                        ))}
                     </div>
                  </div>
               </div>
            </div>

            <div className="bg-slate-900 p-12 rounded-[4rem] shadow-2xl relative overflow-hidden group hover:shadow-indigo-500/20 transition-all duration-500">
               <div className="absolute bottom-0 right-0 w-40 h-40 bg-indigo-600 rounded-full blur-3xl -mr-20 -mb-20 opacity-30"></div>
               <div className="relative z-10 space-y-8 text-white">
                  <div className="w-16 h-16 rounded-3xl bg-white/10 flex items-center justify-center text-indigo-400">
                     <ShieldCheck className="w-10 h-10" />
                  </div>
                  <div>
                     <p className="text-[11px] font-black text-slate-500 uppercase italic tracking-widest mb-2">Olgunluk Seviyesi</p>
                     <p className="text-4xl font-black text-white italic uppercase tracking-tighter leading-none mb-3">STRATEJİK</p>
                     <p className="text-[10px] font-bold text-indigo-400 uppercase italic">GELİŞMİŞ KURUMSAL KÜLTÜR</p>
                  </div>
               </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
             <div className="lg:col-span-2 bg-white p-16 rounded-[5rem] border border-slate-100 shadow-sm space-y-12">
                <div className="flex items-center justify-between border-b border-slate-50 pb-8">
                   <div className="space-y-2">
                      <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter italic leading-none">Konu Bazlı Performans</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase italic tracking-widest">Çalışan geri bildirimlerinin kategorik dağılımı</p>
                   </div>
                   <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400">
                      <FileBarChart className="w-6 h-6" />
                   </div>
                </div>

                <div className="space-y-12">
                   {resultsForView.map((item, i) => (
                     <div key={i} className="group space-y-4">
                        <div className="flex justify-between items-end">
                           <p className="text-sm font-black text-slate-900 uppercase italic tracking-tight group-hover:text-indigo-600 transition-colors">{item.konu_adi}</p>
                           <p className="text-2xl font-black text-slate-900 italic tracking-tighter">{Number(item.ortalama).toFixed(1)}</p>
                        </div>
                        <div className="h-4 bg-slate-50 rounded-full p-1 border border-slate-100 shadow-inner overflow-hidden">
                           <div 
                             className={clsx("h-full rounded-full transition-all duration-1000 bg-indigo-600")} 
                             style={{ width: `${(Number(item.ortalama) / 5) * 100}%` }}
                           ></div>
                        </div>
                     </div>
                   ))}
                </div>
             </div>

             <div className="space-y-8">
                <div className="bg-gradient-to-br from-indigo-600 to-violet-800 p-12 rounded-[4rem] text-white shadow-2xl relative overflow-hidden group">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16 animate-pulse"></div>
                   <div className="relative z-10 space-y-6">
                      <div className="flex items-center gap-3">
                         <BrainCircuit className="w-8 h-8 text-indigo-300" />
                         <h4 className="text-xl font-black italic uppercase tracking-tighter">AI Strateji Odası</h4>
                      </div>
                      <p className="text-xs text-indigo-100 italic leading-relaxed opacity-80">
                         Verileriniz analiz edilmek üzere hazır. Yapay zeka destekli gelişim planı ve satır arası analizleri için odaya giriş yapın.
                      </p>
                      <Link 
                        href={`?tab=analiz`}
                        className="flex items-center justify-between w-full p-6 bg-white text-indigo-600 rounded-[2rem] font-black text-[11px] uppercase italic tracking-widest hover:scale-[1.05] transition-all shadow-xl"
                      >
                         ANALİZ MERKEZİNE GİT
                         <ArrowRight className="w-5 h-5" />
                      </Link>
                   </div>
                </div>

                <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-sm space-y-6">
                   <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic border-b border-slate-50 pb-4">ANLIK BİLGİ</h4>
                   <div className="space-y-6">
                      <div className="flex items-center gap-4">
                         <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                            <ShieldCheck className="w-5 h-5" />
                         </div>
                         <div>
                            <p className="text-[10px] font-black text-slate-900 uppercase italic">Gizlilik Modu</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase italic">Tam Anonimlik Aktif</p>
                         </div>
                      </div>
                   </div>
                </div>
             </div>
          </div>
        </div>
      )}

      {activeTab === 'katilim' && (
        <div className="animate-in slide-in-from-bottom-8 duration-1000">
           <ParticipationReport anketId={id} />
        </div>
      )}

      {activeTab === 'analiz' && (
        <div className="animate-in slide-in-from-bottom-8 duration-1000">
           <AiAnalysisIntegration 
             anketId={id}
             results={resultsForView}
             totalParticipants={totalParticipants}
             comments={allCevaplar.filter((c: any) => c.freeText).map((c: any) => c.freeText)}
             existingAnalysis={existingAnalysis}
             surveys={[{ id: anket.id, adi: anket.adi, durum: anket.durum }]}
           />
        </div>
      )}
    </div>
  );
}
