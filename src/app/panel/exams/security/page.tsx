import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function ExamSecurityPage() {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !session.user.tenantId) {
    redirect("/login");
  }

  const logs = await prisma.examPrintLog.findMany({
    where: { tenantId: session.user.tenantId },
    orderBy: { createdAt: "desc" },
  });

  const userIds = Array.from(new Set(logs.map((l) => l.printedByUserId)));
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, username: true, email: true },
  });

  const userMap = users.reduce((acc, user) => {
    acc[user.id] = user.username || user.email || "Bilinmiyor";
    return acc;
  }, {} as Record<string, string>);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
          🖨️ PDF Fiziksel Güvenlik Raporu
        </h1>
        <p className="text-sm text-slate-400">
          Sistem üzerinden basılan tüm soru bankası kitapçıklarının fiziksel çıktı kayıtları. 
          İnternete sızan bir kitapçıktaki QR kodu okutarak veya alt köşesindeki kodu buraya yazarak kağıdı kimin basıp çıkardığını tespit edebilirsiniz.
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/50 text-slate-400 uppercase text-xs border-b border-slate-800">
              <tr>
                <th className="px-6 py-4 font-semibold">Tarih</th>
                <th className="px-6 py-4 font-semibold">Personel</th>
                <th className="px-6 py-4 font-semibold">IP Adresi</th>
                <th className="px-6 py-4 font-semibold">Basılan Sınav Tipleri</th>
                <th className="px-6 py-4 font-semibold text-right">Takip Kodu (Trace ID)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500 italic">
                    Henüz sistemden PDF çıktısı alınmamış.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString("tr-TR")}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-200">
                      {userMap[log.printedByUserId] || log.printedByUserId}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">
                      {log.ipAddress || "Bilinmiyor"}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        {log.examTypes}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <code className="px-2 py-1 bg-slate-950 rounded border border-slate-700 text-emerald-400 font-bold select-all">
                        {log.traceId}
                      </code>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
