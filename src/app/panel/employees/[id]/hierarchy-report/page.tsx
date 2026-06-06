"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, Eye, Users, ShieldCheck, UserCheck, Star, Loader2, X, Building2, Briefcase 
} from "lucide-react";
import EmployeeCV from "@/components/EmployeeCV";
import { clsx } from "clsx";

interface EmployeeSummary {
  id: string;
  firstName: string;
  lastName: string;
  title?: string;
  department?: string;
  photoUrl?: string | null;
  isFirstManagerSub: boolean;
  isReportingManagerSub: boolean;
  isLeaveApprovalsSub: boolean;
}

function Avatar({ name, size = "md", photoUrl }: { name: string; size?: "sm" | "md" | "lg"; photoUrl?: string | null }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase();
  const colors = ["from-blue-500 to-indigo-600", "from-purple-500 to-pink-600", "from-emerald-500 to-teal-600", "from-amber-500 to-orange-600", "from-rose-500 to-red-600"];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-16 h-16 text-xl" };
  if (photoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photoUrl} alt={name} className={`${sizes[size]} rounded-2xl object-cover shrink-0 border border-slate-100 shadow-sm`} />
    );
  }
  return (
    <div className={`${sizes[size]} rounded-2xl bg-gradient-to-br ${color} flex items-center justify-center text-white font-bold shrink-0 shadow-sm`}>
      {initials}
    </div>
  );
}

export default function HierarchyReportPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  
  const [manager, setManager] = useState<any>(null);
  const [subordinates, setSubordinates] = useState<EmployeeSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal CV durumları
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(null);
  const [cvEmployee, setCvEmployee] = useState<any>(null);
  const [cvLoading, setCvLoading] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/employees/${id}`);
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.error || "Veri yüklenemedi.");
        }
        const data = await res.json();
        const emp = data.employee;
        setManager(emp);

        // Bağlı çalışanları matris yapısında birleştirelim
        const subsMap = new Map<string, EmployeeSummary>();

        // 1. İlk Yöneticisi olduğu kişiler (subordinates1)
        (emp.subordinates1 || []).forEach((s: any) => {
          subsMap.set(s.id, {
            id: s.id,
            firstName: s.firstName,
            lastName: s.lastName,
            title: s.title,
            department: s.department,
            photoUrl: s.photoUrl,
            isFirstManagerSub: true,
            isReportingManagerSub: false,
            isLeaveApprovalsSub: false,
          });
        });

        // 2. Direkt / Raporlanan Yöneticisi olduğu kişiler (subordinates2)
        (emp.subordinates2 || []).forEach((s: any) => {
          if (subsMap.has(s.id)) {
            const existing = subsMap.get(s.id)!;
            existing.isReportingManagerSub = true;
          } else {
            subsMap.set(s.id, {
              id: s.id,
              firstName: s.firstName,
              lastName: s.lastName,
              title: s.title,
              department: s.department,
              photoUrl: s.photoUrl,
              isFirstManagerSub: false,
              isReportingManagerSub: true,
              isLeaveApprovalsSub: false,
            });
          }
        });

        // 3. İzin Onaycısı 1 olduğu kişiler (leaveApprovals1)
        (emp.leaveApprovals1 || []).forEach((s: any) => {
          if (subsMap.has(s.id)) {
            const existing = subsMap.get(s.id)!;
            existing.isLeaveApprovalsSub = true;
          } else {
            subsMap.set(s.id, {
              id: s.id,
              firstName: s.firstName,
              lastName: s.lastName,
              title: s.title,
              department: s.department,
              photoUrl: s.photoUrl,
              isFirstManagerSub: false,
              isReportingManagerSub: false,
              isLeaveApprovalsSub: true,
            });
          }
        });

        // 4. İzin Onaycısı 2 olduğu kişiler (leaveApprovals2)
        (emp.leaveApprovals2 || []).forEach((s: any) => {
          if (subsMap.has(s.id)) {
            const existing = subsMap.get(s.id)!;
            existing.isLeaveApprovalsSub = true;
          } else {
            subsMap.set(s.id, {
              id: s.id,
              firstName: s.firstName,
              lastName: s.lastName,
              title: s.title,
              department: s.department,
              photoUrl: s.photoUrl,
              isFirstManagerSub: false,
              isReportingManagerSub: false,
              isLeaveApprovalsSub: true,
            });
          }
        });

        setSubordinates(Array.from(subsMap.values()));
      } catch (err: any) {
        setError(err.message || "Bir hata oluştu.");
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      loadData();
    }
  }, [id]);

  // Modal CV detayını çekme
  useEffect(() => {
    async function loadCv() {
      if (!selectedEmpId) return;
      setCvLoading(true);
      setCvEmployee(null);
      try {
        const res = await fetch(`/api/employees/${selectedEmpId}`);
        if (res.ok) {
          const data = await res.json();
          setCvEmployee(data.employee);
        }
      } catch (err) {
        console.error("CV yüklenemedi", err);
      } finally {
        setCvLoading(false);
      }
    }
    loadCv();
  }, [selectedEmpId]);

  const handleNavigateManager = (managerId: string) => {
    // CV modalı kapat
    setSelectedEmpId(null);
    setCvEmployee(null);
    // Hiyerarşi sayfasına yönlendir
    router.push(`/panel/employees/${managerId}/hierarchy-report`);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest italic animate-pulse">Rapor Hazırlanıyor...</p>
      </div>
    );
  }

  if (error || !manager) {
    return (
      <div className="p-8 bg-red-50 text-red-700 rounded-3xl border border-red-100 flex flex-col items-center gap-4">
        <p className="text-sm font-bold">{error || "Yönetici bulunamadı."}</p>
        <Link href="/panel/employees" className="px-6 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-black uppercase italic hover:bg-black transition-all">
          Listeye Geri Dön
        </Link>
      </div>
    );
  }

  const fullName = `${manager.firstName} ${manager.lastName}`;

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 py-2">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/panel/employees/${manager.id}`} className="p-2.5 rounded-2xl border border-slate-200 hover:bg-slate-50 transition-colors text-slate-500 shadow-sm bg-white">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight italic uppercase">Yönetim & Hiyerarşi Raporu</h1>
          <p className="text-slate-400 text-xs font-medium">Yöneticiye bağlı personellerin hiyerarşik matrisi</p>
        </div>
      </div>

      {/* Yönetici Bilgi Kartı */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-[2.5rem] p-8 text-white shadow-xl shadow-indigo-950/20 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute right-0 top-0 p-8 opacity-5">
          <Users className="w-48 h-48" />
        </div>
        <div className="flex items-center gap-5 z-10">
          <Avatar name={fullName} size="lg" photoUrl={manager.photoUrl} />
          <div>
            <h2 className="text-2xl font-black italic uppercase tracking-tight">{fullName}</h2>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {manager.title && (
                <span className="flex items-center gap-1 bg-white/10 px-3 py-1 rounded-xl text-xs font-bold uppercase italic text-indigo-200">
                  <Briefcase className="w-3.5 h-3.5" /> {manager.title}
                </span>
              )}
              {manager.department && (
                <span className="flex items-center gap-1 bg-white/10 px-3 py-1 rounded-xl text-xs font-bold uppercase italic text-blue-200">
                  <Building2 className="w-3.5 h-3.5" /> {manager.department}
                </span>
              )}
              {manager.tenant && (
                <span className="bg-slate-800/60 px-3 py-1 rounded-xl text-xs font-bold uppercase tracking-widest text-slate-400">
                  {manager.tenant.name}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="text-right z-10 shrink-0">
          <p className="text-4xl font-black text-indigo-400">{subordinates.length}</p>
          <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest italic mt-1">Toplam Bağlı Personel</p>
        </div>
      </div>

      {/* Matris Rapor Tablosu */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden p-8">
        <h3 className="text-xs font-black text-indigo-600 uppercase tracking-[0.2em] italic mb-6">HIYERARŞİK BAĞLANTI MATRİSİ</h3>
        
        {subordinates.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 pb-3">
                  <th className="py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">PERSONEL</th>
                  <th className="py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic">İLK YÖNETİCİ</th>
                  <th className="py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic">DİREKT YÖNETİCİ</th>
                  <th className="py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic">İZİN ONAYCI</th>
                  <th className="py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest italic">DETAY</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {subordinates.map((sub) => {
                  const subFullName = `${sub.firstName} ${sub.lastName}`;
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/60 transition-colors group">
                      <td className="py-4 flex items-center gap-3">
                        <Avatar name={subFullName} size="md" photoUrl={sub.photoUrl} />
                        <div>
                          <p className="text-sm font-bold text-slate-900">{subFullName}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase mt-0.5">{sub.title || 'Personel'} • {sub.department || 'Birim Yok'}</p>
                        </div>
                      </td>
                      
                      {/* İlk Yönetici Sütunu */}
                      <td className="py-4 text-center">
                        <div className="flex justify-center">
                          {sub.isFirstManagerSub ? (
                            <span className="flex items-center gap-1 px-3 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-full text-[9px] font-black uppercase italic shadow-sm shadow-indigo-100">
                              <Star className="w-3 h-3 text-indigo-500 fill-indigo-500" /> İlk Yönetici
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300 font-black">—</span>
                          )}
                        </div>
                      </td>

                      {/* Direkt Yönetici Sütunu */}
                      <td className="py-4 text-center">
                        <div className="flex justify-center">
                          {sub.isReportingManagerSub ? (
                            <span className="flex items-center gap-1 px-3 py-1 bg-blue-50 border border-blue-100 text-blue-700 rounded-full text-[9px] font-black uppercase italic shadow-sm shadow-blue-100">
                              <UserCheck className="w-3 h-3 text-blue-500" /> Direkt Yönetici
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300 font-black">—</span>
                          )}
                        </div>
                      </td>

                      {/* İzin Onaycı Sütunu */}
                      <td className="py-4 text-center">
                        <div className="flex justify-center">
                          {sub.isLeaveApprovalsSub ? (
                            <span className="flex items-center gap-1 px-3 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full text-[9px] font-black uppercase italic shadow-sm shadow-emerald-100">
                              <ShieldCheck className="w-3 h-3 text-emerald-500" /> İzin Onaycı
                            </span>
                          ) : (
                            <span className="text-xs text-slate-300 font-black">—</span>
                          )}
                        </div>
                      </td>

                      {/* Göz İkonu Aksiyon */}
                      <td className="py-4 text-right">
                        <button 
                          onClick={() => setSelectedEmpId(sub.id)}
                          className="p-2.5 bg-slate-50 hover:bg-indigo-50 border border-slate-100 hover:border-indigo-100 text-slate-500 hover:text-indigo-600 rounded-2xl transition-all shadow-sm group-hover:scale-105 active:scale-95"
                          title="CV Görüntüle"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-16">
            <Users className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest italic">Bu yöneticiye bağlı hiçbir personel bulunamadı.</p>
          </div>
        )}
      </div>

      {/* CV Preview Modal */}
      {selectedEmpId && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setSelectedEmpId(null)} />
          <div className="relative w-full max-w-5xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[95vh] z-10 animate-in zoom-in-95 duration-200">
            <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between bg-white shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-lg">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-black text-slate-900 tracking-tight italic uppercase">Bağlı Personel CV Detayı</h2>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Hiyerarşi içi hızlı görünüm</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedEmpId(null)} 
                className="p-2 hover:bg-slate-50 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 bg-slate-100/50 custom-scrollbar">
              {cvLoading ? (
                <div className="flex flex-col items-center justify-center min-h-[300px] gap-3">
                  <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest italic animate-pulse">CV Yükleniyor...</p>
                </div>
              ) : cvEmployee ? (
                <EmployeeCV 
                  employee={cvEmployee} 
                  onNavigateManager={handleNavigateManager}
                />
              ) : (
                <div className="text-center py-12 text-slate-400">
                  Detay yüklenemedi.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
