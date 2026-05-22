import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { TrendingUp, Users, Clock, ArrowLeft } from "lucide-react";
import Link from "next/link";

export default async function AnnouncementAnalyticsPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/");

  const { id } = await params;

  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: {
      logs: {
        include: { user: { select: { username: true, email: true } } },
        orderBy: { readAt: "desc" }
      }
    }
  });

  if (!announcement) return <p>Duyuru bulunamadı.</p>;

  const tenantFilter = session.user.role === "SUPER_ADMIN" ? {} : { tenantId: session.user.tenantId! };
  const totalEmployees = await prisma.employee.count({ where: tenantFilter });

  const readCount = announcement.logs.length;
  const readRate = totalEmployees > 0 ? Math.round((readCount / totalEmployees) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/panel/announcements" className="p-2 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Okunma Analizi</h1>
          <p className="text-sm text-slate-500">{announcement.title}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-xl"><TrendingUp className="w-6 h-6" /></div>
          <div>
            <p className="text-sm text-slate-500">Okunma Oranı</p>
            <p className="text-2xl font-bold text-slate-800">%{readRate}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-purple-50 text-purple-600 rounded-xl"><Users className="w-6 h-6" /></div>
          <div>
            <p className="text-sm text-slate-500">Okuyan Kişi</p>
            <p className="text-2xl font-bold text-slate-800">{readCount} / {totalEmployees}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-4">
          <div className="p-4 bg-emerald-50 text-emerald-600 rounded-xl"><Clock className="w-6 h-6" /></div>
          <div>
            <p className="text-sm text-slate-500">Son Okunma</p>
            <p className="text-lg font-bold text-slate-800">
              {announcement.logs[0] ? new Date(announcement.logs[0].readAt!).toLocaleTimeString("tr-TR") : "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-gray-50">
          <h3 className="font-bold text-slate-800 text-sm">Okuma Geçmişi (Kişi Bazlı)</h3>
        </div>
        <table className="w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-100">
            <tr>
              <th className="px-4 py-3">Kullanıcı</th>
              <th className="px-4 py-3">Okuma Tarihi</th>
              <th className="px-4 py-3">Görüntüleme Süresi</th>
            </tr>
          </thead>
          <tbody>
            {announcement.logs.map(log => (
              <tr key={log.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-slate-900">{log.user?.username || "Silinmiş Kullanıcı"}</td>
                <td className="px-4 py-3">{new Date(log.readAt!).toLocaleString("tr-TR")}</td>
                <td className="px-4 py-3">{log.durationSeconds} saniye</td>
              </tr>
            ))}
            {announcement.logs.length === 0 && (
              <tr><td colSpan={3} className="px-4 py-8 text-center text-gray-400">Henüz okuyan yok.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
