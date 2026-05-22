import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { ShieldAlert, ArrowLeft, History, FileText } from "lucide-react";
import Link from "next/link";

export default async function MovementsAuditPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/auth/login");

  // Yalnızca Super Admin ve Company Admin erişebilir
  if (!["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session.user.role)) {
    redirect("/panel/movements");
  }

  const whereClause = session.user.role === "SUPER_ADMIN" ? {} : { tenantId: session.user.tenantId };

  const logs = await prisma.workflowActionLog.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    take: 200 // Son 200 işlem
  });

  // İlgili kullanıcıları çek
  const userIds = [...new Set(logs.map(log => log.userId))];
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, username: true, email: true, role: true }
  });
  const usersMap = new Map(users.map(u => [u.id, u]));

  return (
    <div className="space-y-8 relative">
      <div className="-mt-6 lg:-mt-10">
        <div className="bg-slate-900 w-full rounded-b-[2.5rem] relative overflow-hidden h-[180px]">
          <div className="absolute inset-0 bg-gradient-to-r from-rose-600/30 to-orange-600/30" />
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10 mix-blend-overlay" />
          
          <div className="relative z-10 p-8 h-full flex flex-col justify-end">
            <div className="flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Link href="/panel/movements" className="text-slate-400 hover:text-white transition-colors bg-white/10 p-1.5 rounded-lg">
                    <ArrowLeft className="w-4 h-4" />
                  </Link>
                  <span className="px-3 py-1 bg-rose-500/20 text-rose-200 text-xs font-bold uppercase tracking-widest rounded-full border border-rose-500/30">
                    SİSTEM GÜVENLİĞİ
                  </span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-white tracking-tight flex items-center gap-3">
                  <ShieldAlert className="w-8 h-8 text-rose-400" />
                  Audit Log & Denetim İzi
                </h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-100">
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Tarih</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Kullanıcı (IP)</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">İşlem Türü</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Hedef (Entity)</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Detay / Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {logs.map((log) => {
                const user = usersMap.get(log.userId);
                return (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <History className="w-4 h-4 text-slate-400" />
                        {new Date(log.createdAt).toLocaleString('tr-TR')}
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-bold text-slate-900">{user?.username || log.userId}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5 bg-slate-100 inline-block px-1.5 py-0.5 rounded">
                        {log.ipAddress || 'Bilinmiyor'}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs font-bold uppercase tracking-wider">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <p className="font-bold text-slate-700 text-xs">{log.entityType}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">{log.entityId}</p>
                    </td>
                    <td className="py-4 px-4 max-w-md">
                      <div className="flex items-start gap-2">
                        <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        <p className="text-xs text-slate-600 line-clamp-2" title={log.details || ""}>
                          {log.details || "-"}
                        </p>
                      </div>
                    </td>
                  </tr>
                );
              })}
              
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-500 italic">Hiçbir log kaydı bulunamadı.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
