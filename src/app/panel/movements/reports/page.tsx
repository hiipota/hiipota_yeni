import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { FileBarChart, Clock, CalendarDays, ArrowLeft, Download, Filter, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import PromoteButton from "./PromoteButton";

export default async function MovementsReportsPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/login");

  // Yalnızca Super Admin, Company Admin ve HR Admin erişebilir
  if (!["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
    redirect("/panel/movements");
  }

  const whereClause = session.user.role === "SUPER_ADMIN" ? {} : { tenantId: session.user.tenantId };

  const instances = await (prisma.workflowInstance.findMany({
    where: whereClause as any,
    include: {
      workflowTemplate: true,
      employee: true,
      stepInstances: {
        include: { stepTemplate: true },
        orderBy: { createdAt: "asc" }
      }
    },
    orderBy: { createdAt: "desc" }
  }) as any);

  let customSteps: any[] = [];
  if (session.user.role === "SUPER_ADMIN") {
    customSteps = await prisma.workflowStepTemplate.findMany({
      where: {
        globalStepId: null,
        workflowTemplate: {
          tenantId: { not: null }
        }
      },
      include: {
        workflowTemplate: {
          include: { tenant: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });
  }

  return (
    <div className="space-y-8 relative">
      <div className="-mt-6 lg:-mt-10">
        <div className="bg-gradient-to-br from-slate-100 via-indigo-50 to-purple-50 dark:from-slate-900 dark:via-indigo-950 dark:to-purple-950 w-full rounded-b-[2.5rem] relative overflow-hidden h-[180px] border-b border-slate-200 dark:border-transparent">
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-600/30 to-purple-600/30" />
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10 mix-blend-overlay" />
          
          <div className="relative z-10 p-8 h-full flex flex-col justify-end">
            <div className="flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Link href="/panel/movements" className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors bg-white/60 dark:bg-white/10 p-1.5 rounded-lg border border-slate-200 dark:border-transparent">
                    <ArrowLeft className="w-4 h-4" />
                  </Link>
                  <span className="px-3 py-1 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 text-xs font-bold uppercase tracking-widest rounded-full border border-indigo-200 dark:border-indigo-500/30">
                    ANALİZ & RAPORLAR
                  </span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-3">
                  <FileBarChart className="w-8 h-8 text-indigo-400" />
                  Süreç Raporları
                </h1>
              </div>
              <div className="flex gap-3 hidden sm:flex">
                <button className="flex items-center gap-2 px-4 py-2 bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-slate-700 dark:text-white rounded-xl text-sm font-bold transition-colors border border-slate-200 dark:border-transparent">
                  <Filter className="w-4 h-4" /> Filtrele
                </button>
                <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-900/50 transition-colors">
                  <Download className="w-4 h-4" /> Dışa Aktar (Excel)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-sm dark:shadow-xl border border-slate-100 dark:border-white/5">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-100 dark:border-white/5">
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Süreç No</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Personel & Tür</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Durum</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Bekleyen Adım</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Başlangıç</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Tamamlanma</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-white/5 text-sm">
              {instances.map((instance: any) => {
                const pendingStep = instance.stepInstances.find((s: any) => s.status !== "COMPLETED" && s.status !== "NOT_COMPLETED" && s.status !== "REJECTED");
                const isCompleted = instance.status === "COMPLETED";
                const isCancelled = instance.status === "CANCELLED";
                
                // Toplam Süre Hesaplama (Gün)
                let durationStr = "-";
                if (isCompleted && instance.updatedAt && instance.createdAt) {
                  const diffTime = Math.abs(new Date(instance.updatedAt).getTime() - new Date(instance.createdAt).getTime());
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  durationStr = `${diffDays} gün`;
                }

                return (
                  <tr key={instance.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors group">
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md text-xs">{instance.processNumber || "Eski Süreç"}</span>
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{instance.snapFirstName || instance.employee.firstName} {instance.snapLastName || instance.employee.lastName}</p>
                      <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">
                        {instance.workflowTemplate.name}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider ${
                        isCompleted ? 'bg-emerald-100 text-emerald-700' : 
                        isCancelled ? 'bg-rose-100 text-rose-700' : 
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {isCompleted ? "Tamamlandı" : isCancelled ? "İptal Edildi" : "Devam Ediyor"}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      {isCancelled ? (
                        <span className="text-xs text-rose-500 font-medium">İptal Neden: {instance.cancelReason || "-"}</span>
                      ) : pendingStep ? (
                        <div>
                          <p className="font-medium text-slate-800 text-xs">{pendingStep.stepTemplate.questionText}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-bold uppercase tracking-wider">
                            Sorumlu: {pendingStep.stepTemplate.department || "Bilinmiyor"}
                          </p>
                        </div>
                      ) : isCompleted ? (
                        <span className="text-emerald-500 font-medium text-xs flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" /> Tümü Tamamlandı
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <CalendarDays className="w-4 h-4 text-slate-400" />
                        {new Date(instance.createdAt).toLocaleDateString('tr-TR')}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex flex-col">
                        <span className="text-slate-600">{isCompleted ? new Date(instance.updatedAt).toLocaleDateString('tr-TR') : "-"}</span>
                        {isCompleted && (
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3" /> SÜRE: {durationStr}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              
              {instances.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 italic">Henüz raporlanacak süreç bulunmuyor.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {session.user.role === "SUPER_ADMIN" && (
        <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 mt-8">
          <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-3">
            Şirketlerin Eklediği Özel Süreç Maddeleri
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-100">
                  <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Şirket</th>
                  <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Süreç (Kategori)</th>
                  <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Eklenen Madde</th>
                  <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Sorumlu Birim</th>
                  <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Ekleme Tarihi</th>
                  <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5 text-sm">
                {customSteps.map((step: any) => (
                  <tr key={step.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-4 font-bold text-slate-700">{step.workflowTemplate?.tenant?.name || "Bilinmiyor"}</td>
                    <td className="py-4 px-4 text-xs font-bold text-slate-500">{step.workflowTemplate?.name} ({step.workflowTemplate?.type})</td>
                    <td className="py-4 px-4 font-medium text-slate-900">{step.questionText}</td>
                    <td className="py-4 px-4 text-xs text-slate-500 uppercase">{step.department}</td>
                    <td className="py-4 px-4 text-xs text-slate-500">{new Date(step.createdAt).toLocaleDateString('tr-TR')}</td>
                    <td className="py-4 px-4 text-right">
                      <PromoteButton stepId={step.id} />
                    </td>
                  </tr>
                ))}
                {customSteps.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500 italic">Şirketler tarafından eklenmiş yeni bir madde bulunmuyor.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
