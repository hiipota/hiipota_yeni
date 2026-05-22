import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { 
  ClipboardList, Search, Plus, Filter, MoreVertical, 
  CheckCircle2, XCircle, Edit, Trash2, ArrowLeft, ShieldCheck
} from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

export const dynamic = "force-dynamic";

export default async function CmaQuestionsPage(props: { searchParams: Promise<{ tenantId?: string }> }) {
  const searchParams = await props.searchParams;
  const session = await getServerSession(authOptions);
  if (!session) return null;

  const isSuperAdmin = session.user?.role === "SUPER_ADMIN";
  const selectedTenantId = isSuperAdmin ? searchParams.tenantId : null;
  const tenantId = selectedTenantId || (session.user as any)?.tenantId;

  // Fetch settings using raw query
  const settings = await prisma.$queryRaw<any[]>`
    SELECT * FROM cma_sirket_ayar WHERE sirket_id = ${tenantId}
  `;

  // Fetch questions using raw query due to client lock
  const sorular = await prisma.$queryRaw<any[]>`
    SELECT s.*, k.konu_adi 
    FROM cma_soru s
    JOIN cma_konu k ON s.konu_id = k.id
    JOIN cma_anket a ON k.anket_id = a.id
    WHERE a.sirket_id = ${tenantId}
    ORDER BY k.sira, s.id
  `;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <Link href="/panel/cma" className="flex items-center gap-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest italic mb-4 hover:text-indigo-600 transition-all">
            <ArrowLeft className="w-3 h-3" /> Dashboard'a Dön
          </Link>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
              <ClipboardList className="w-6 h-6" />
            </div>
            <h1 className="text-3xl font-black tracking-tighter italic uppercase text-slate-900">
              SORU BANKASI (ÇMA)
            </h1>
          </div>
          <p className="text-slate-500 font-bold italic uppercase text-xs tracking-widest">
            Sistemdeki tüm CMA soruları ve yönetim paneli
          </p>
        </div>

        <button className="flex items-center gap-2 px-6 py-4 bg-indigo-600 text-white rounded-[2rem] font-black text-sm uppercase italic shadow-xl shadow-indigo-500/30 hover:scale-105 transition-all active:scale-95">
          <Plus className="w-5 h-5" />
          YENİ SORU EKLE
        </button>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="flex-1 relative w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Soru metni veya konuda ara..." 
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold italic focus:ring-2 focus:ring-indigo-500 outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <button className="p-3 bg-slate-50 rounded-2xl text-slate-400 hover:bg-slate-100 transition-all">
            <Filter className="w-5 h-5" />
          </button>
          <select className="bg-slate-50 border-none rounded-2xl text-xs font-black uppercase italic py-3 px-6 outline-none focus:ring-2 focus:ring-indigo-500">
            <option>Tüm Konular</option>
            <option>Kurumsal Strateji</option>
            <option>İK Yönetimi</option>
          </select>
        </div>
      </div>

      {/* Questions List */}
      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-slate-50">
                <th className="px-8 py-6 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Konu / Soru Metni</th>
                <th className="px-6 py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Skala</th>
                <th className="px-6 py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Zorunlu</th>
                <th className="px-6 py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Durum</th>
                <th className="px-8 py-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest italic">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {sorular.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-8 py-20 text-center">
                    <p className="text-slate-400 font-bold uppercase text-xs italic">Soru bankası henüz boş.</p>
                  </td>
                </tr>
              ) : (
                sorular.map((soru) => (
                  <tr key={soru.id} className="border-b border-slate-50 last:border-0 group hover:bg-slate-50/50 transition-all">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-[10px] font-black text-indigo-400 uppercase italic">{soru.konu_adi}</p>
                        {soru.check_soru_mu === 1 && (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-[8px] font-black uppercase italic border border-amber-200">
                            <ShieldCheck className="w-2 h-2" /> Cross-Check
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-slate-700 italic">{soru.soru_metni}</p>
                    </td>
                    <td className="px-6 py-6 text-center">
                      <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-black uppercase italic">
                        {soru.likert_skala ? 'Likert (1-5)' : 'Açık Uçlu'}
                      </span>
                    </td>
                    <td className="px-6 py-6 text-center">
                      {soru.zorunlu ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto" />
                      ) : (
                        <XCircle className="w-5 h-5 text-slate-200 mx-auto" />
                      )}
                    </td>
                    <td className="px-6 py-6 text-center">
                      <span className={clsx(
                        "text-[9px] font-black uppercase px-3 py-1 rounded-full italic",
                        soru.aktif ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                      )}>
                        {soru.aktif ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                     <td className="px-8 py-6">
                      <div className="flex items-center justify-end gap-2">
                        <button className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-all">
                          <Edit className="w-4 h-4" />
                        </button>
                        <button 
                          disabled={soru.check_soru_mu === 1}
                          className={clsx(
                            "w-8 h-8 rounded-lg flex items-center justify-center transition-all",
                            soru.check_soru_mu === 1 
                              ? "bg-slate-50 text-slate-200 cursor-not-allowed" 
                              : "bg-slate-50 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          )}
                          title={soru.check_soru_mu === 1 ? "Sistem sorusu silinemez" : "Sil"}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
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
