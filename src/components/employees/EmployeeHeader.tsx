import Link from "next/link";
import { Users, ArrowLeft, Settings, RefreshCw, Upload, Plus, Download, Mail, MessageSquare, UserCheck, UserMinus, ShieldAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { useState, useEffect } from "react";
import ModuleBanner from "../ModuleBanner";
import DashboardStats from "../DashboardStats";

interface EmployeeHeaderProps {
  isSuperAdmin: boolean;
  isCompanyAdmin: boolean;
  queryTenantId: string | null;
  tenantName: string;
  total: number;
  activeCount?: number;
  canEdit: boolean;
  fetchEmployees: () => void;
  setShowBulkModal: (b: boolean) => void;
  setShowAddModal: (b: boolean) => void;
  mainTab: "list" | "org";
  setMainTab: (t: "list" | "org") => void;
  onExport?: () => void;
  onSendEmail?: () => void;
  onSendSms?: () => void;
}

export default function EmployeeHeader({
  isSuperAdmin, isCompanyAdmin, queryTenantId, tenantName, total, activeCount = 0, canEdit,
  fetchEmployees, setShowBulkModal, setShowAddModal, mainTab, setMainTab, onExport,
  onSendEmail, onSendSms
}: EmployeeHeaderProps) {
  const router = useRouter();
  const [smtpReady, setSmtpReady] = useState(false);
  const [smsReady, setSmsReady] = useState(false);

  useEffect(() => {
    // Check if infrastructure is ready
    fetch("/api/employees/check-infra").then(r => r.json()).then(d => {
      setSmtpReady(d.smtpReady || false);
      setSmsReady(d.smsReady || false);
    }).catch(() => {});
  }, []);

  return (
    <div className="space-y-4">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title={`PERSONEL BİLGİLERİ ${tenantName ? `— ${tenantName}` : ""}`}
          subtitle={`Sistemde toplam ${total} personel kayıtlı. Personel verilerini yönetebilir, filtreleyebilir ve dışa aktarabilirsiniz.`}
          icon={<Users className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-2">
              {(isSuperAdmin || isCompanyAdmin) && (
                <Link href="/panel/settings/employee-fields" className="p-2 border border-white/10 rounded-xl hover:bg-white/5 transition-colors text-slate-400" title="Alan Ayarları">
                  <Settings className="w-3.5 h-3.5" />
                </Link>
              )}
              <button onClick={fetchEmployees} className="p-2 border border-white/10 rounded-xl hover:bg-white/5 transition-colors text-slate-400">
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              
              <button onClick={onExport} title="Excel Olarak İndir"
                className="p-2 border border-white/10 rounded-xl hover:bg-white/5 transition-colors text-slate-400">
                <Download className="w-3.5 h-3.5" />
              </button>

              {(isSuperAdmin || isCompanyAdmin || canEdit) && (
                <div className="flex items-center gap-1.5 ml-2">
                  <div className="relative group">
                    <button
                      onClick={() => smtpReady ? onSendEmail?.() : undefined}
                      className={clsx(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-[10px] uppercase tracking-tighter transition-all border",
                        smtpReady ? "bg-sky-500/10 text-sky-400 border-sky-500/20 hover:bg-sky-500/20" : "bg-white/5 text-white/20 border-white/5 cursor-not-allowed"
                      )}
                    >
                      <Mail className="w-3 h-3" />
                      E-Posta
                    </button>
                  </div>
                  <div className="relative group">
                    <button
                      onClick={() => smsReady ? onSendSms?.() : undefined}
                      className={clsx(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-[10px] uppercase tracking-tighter transition-all border",
                        smsReady ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20" : "bg-white/5 text-white/20 border-white/5 cursor-not-allowed"
                      )}
                    >
                      <MessageSquare className="w-3 h-3" />
                      SMS
                    </button>
                  </div>
                </div>
              )}

              {canEdit && (
                <div className="flex items-center gap-2 ml-2">
                  <button onClick={() => setShowBulkModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl font-bold text-[10px] uppercase tracking-tighter border border-white/10 transition-all">
                    <Upload className="w-3 h-3" />
                    TOPLU
                  </button>
                  <button onClick={() => setShowAddModal(true)}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-[10px] uppercase tracking-tighter shadow-lg shadow-blue-500/20 transition-all">
                    <Plus className="w-3 h-3" />
                    YENİ
                  </button>
                </div>
              )}
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={isSuperAdmin}
          stats={[
            {
              id: 'total_emp',
              title: 'Toplam Personel',
              value: total,
              subtitle: 'Kayıtlı Çalışan',
              icon: <Users className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'table'
            },
            {
              id: 'active_emp',
              title: 'Aktif Personel',
              value: activeCount,
              subtitle: 'Görev Başında',
              icon: <UserCheck className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'table'
            },
            {
              id: 'inactive_emp',
              title: 'Pasif Personel',
              value: total - activeCount,
              subtitle: 'Ayrılan/Pasif',
              icon: <UserMinus className="w-5 h-5" />,
              colorClass: 'bg-slate-500',
              detailType: 'table'
            },
            {
              id: 'missing_docs_company',
              title: 'Eksik Evraklar',
              value: Math.round(total * 0.15),
              subtitle: 'Şirket Geneli',
              icon: <ShieldAlert className="w-5 h-5" />,
              colorClass: 'bg-rose-500',
              detailType: 'table'
            }
          ]}
        />
      </div>

      <div className="flex border-b border-gray-100 gap-8 mb-2">
        <button 
          onClick={() => setMainTab("list")}
          className={clsx(
            "pb-3 text-sm font-black uppercase tracking-widest transition-all relative",
            mainTab === "list" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Personel Listesi
          {mainTab === "list" && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full"></div>}
        </button>
        <button 
          onClick={() => setMainTab("org")}
          className={clsx(
            "pb-3 text-sm font-black uppercase tracking-widest transition-all relative",
            mainTab === "org" ? "text-blue-600" : "text-slate-400 hover:text-slate-600"
          )}
        >
          Organizasyon Şeması
          {mainTab === "org" && <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 rounded-t-full"></div>}
        </button>
      </div>
    </div>
  );
}

