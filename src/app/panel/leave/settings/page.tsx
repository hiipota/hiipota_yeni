"use client";

import { useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { 
  Settings, Loader2, Save, X, Building2, CalendarDays, Shield, 
  Users, Clock, Check, AlertCircle, Eye, AlertTriangle 
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import DynamicTable from "@/components/DynamicTable";

// Temsili tipler
interface LeaveConfigRow {
  id: string; // tenantId
  tenantName: string;
  leaveConfigId: string | null;
  workOnSaturday: boolean;
  maxTeamAbsencePercent: number;
  backupRequired: boolean;
  allowEmployeeBackupSuggest: boolean;
  notifyBackupBeforeApproval: boolean;
  emailApprovalEnabled: boolean;
  approvalExpiryHours: number;
  allowPastLeaveCancellation: boolean;
  pastMonthLock: boolean;
}

export default function LeaveSettingsPage() {
  const { data: session } = useSession();
  const isAdmin = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session?.user?.role ?? "");
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  const [refreshKey, setRefreshKey] = useState(0);
  const [editingRow, setEditingRow] = useState<LeaveConfigRow | null>(null);
  const [saving, setSaving] = useState(false);

  const handleEdit = useCallback((row: LeaveConfigRow) => {
    setEditingRow(row);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRow) return;

    setSaving(true);
    try {
      const res = await fetch("/api/admin/leave-configs", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: editingRow.id,
          workOnSaturday: editingRow.workOnSaturday,
          maxTeamAbsencePercent: editingRow.maxTeamAbsencePercent,
          backupRequired: editingRow.backupRequired,
          allowEmployeeBackupSuggest: editingRow.allowEmployeeBackupSuggest,
          notifyBackupBeforeApproval: editingRow.notifyBackupBeforeApproval,
          emailApprovalEnabled: editingRow.emailApprovalEnabled,
          approvalExpiryHours: editingRow.approvalExpiryHours,
          allowPastLeaveCancellation: editingRow.allowPastLeaveCancellation,
          pastMonthLock: editingRow.pastMonthLock,
        }),
      });

      if (!res.ok) throw new Error("Kaydedilemedi");
      
      toast.success("Ayarlar başarıyla güncellendi!");
      setEditingRow(null);
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      toast.error("Ayarlar kaydedilirken bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const renderBoolean = (val: boolean) => (
    <div className={clsx("inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider", val ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500")}>
      {val ? "AKTİF" : "PASİF"}
    </div>
  );

  const columns = [
    { key: "tenantName", label: "Şirket Adı", width: "180px", visible: isSuperAdmin },
    { key: "workOnSaturday", label: "Cmt. Çalışma", width: "110px", render: renderBoolean },
    { key: "pastMonthLock", label: "Geçmiş Ay Kilidi", width: "130px", render: renderBoolean },
    { key: "backupRequired", label: "Yedek Zorunlu", width: "120px", render: renderBoolean },
    { key: "allowEmployeeBackupSuggest", label: "Yedek Önerme", width: "120px", render: renderBoolean },
    { key: "notifyBackupBeforeApproval", label: "Yedek Bildirimi", width: "130px", render: renderBoolean },
    { key: "emailApprovalEnabled", label: "E-Posta Onayı", width: "120px", render: renderBoolean },
    { key: "allowPastLeaveCancellation", label: "Geçmiş İptal", width: "120px", render: renderBoolean },
    { key: "approvalExpiryHours", label: "Token Süresi", width: "110px", render: (val: number) => <span className="font-mono">{val} Saat</span> },
    { key: "maxTeamAbsencePercent", label: "Max İzinli %", width: "110px", render: (val: number) => <span className="font-mono">%{val}</span> },
  ];

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Shield className="w-16 h-16 text-rose-500/20 mb-4" />
        <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Yetkisiz Erişim</h2>
        <p className="text-slate-500 mt-2">Bu sayfayı görüntüleme yetkiniz bulunmamaktadır.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1600px] mx-auto animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-600/20">
              <Settings className="w-6 h-6 text-white" />
            </div>
            İzin Sistemi Ayarları
          </h1>
          <p className="text-slate-500 mt-1.5 font-medium text-sm">
            Tüm şirketlerin izin politikalarını tek ekrandan yüksek yoğunluklu olarak yönetin. Kolonları sürükleyip genişleterek kendinize göre özelleştirebilirsiniz.
          </p>
        </div>
      </div>

      <div className="bg-amber-50/50 border border-amber-200/50 rounded-2xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-amber-800">Akıllı Görünüm</h4>
          <p className="text-xs text-amber-700/80 mt-1">
            Tablo başlıklarına tıklayarak sıralama yapabilir, sütun aralıklarını genişletip daraltabilirsiniz. Yaptığınız düzenlemeler sistem tarafından otomatik kaydedilir ve sonraki girişlerinizde aynı şekilde görünür.
          </p>
        </div>
      </div>

      {/* Dynamic Grid */}
      <DynamicTable
        apiEndpoint="/api/admin/leave-configs"
        columns={columns}
        tableName="leave_settings_grid"
        onEdit={handleEdit}
        refreshKey={refreshKey}
        isSuperAdmin={isSuperAdmin}
      />

      {/* Edit Modal (Slide-over) */}
      {editingRow && (
        <>
          <div className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-[100]" onClick={() => setEditingRow(null)} />
          <div className="fixed top-0 right-0 h-full w-[440px] max-w-full bg-white shadow-2xl z-[101] flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <h3 className="font-black text-slate-800 text-lg flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-indigo-600" />
                  {editingRow.tenantName}
                </h3>
                <p className="text-xs text-slate-500 font-medium">Şirket izin ayarlarını düzenle</p>
              </div>
              <button onClick={() => setEditingRow(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
              <form id="edit-form" onSubmit={handleSave} className="space-y-6">
                
                {/* Genel Kurallar */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4" /> Çalışma ve Sınırlar
                  </h4>
                  
                  <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <p className="text-sm font-bold text-slate-700">Cumartesi Çalışma</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Cumartesi günü yıllık izin hesabında iş günü sayılır.</p>
                    </div>
                    <button type="button" onClick={() => setEditingRow({ ...editingRow, workOnSaturday: !editingRow.workOnSaturday })} className={clsx("relative w-11 h-6 rounded-full transition-colors shrink-0", editingRow.workOnSaturday ? "bg-indigo-600" : "bg-slate-200")}>
                      <span className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", editingRow.workOnSaturday && "translate-x-5")} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <p className="text-sm font-bold text-slate-700">Geçmiş Ay Kilidi</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">Geçmiş (bordrosu kapanmış) aylara izin girişini engeller.</p>
                    </div>
                    <button type="button" onClick={() => setEditingRow({ ...editingRow, pastMonthLock: !editingRow.pastMonthLock })} className={clsx("relative w-11 h-6 rounded-full transition-colors shrink-0", editingRow.pastMonthLock ? "bg-rose-600" : "bg-slate-200")}>
                      <span className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", editingRow.pastMonthLock && "translate-x-5")} />
                    </button>
                  </div>

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center mb-2">
                      <label className="text-sm font-bold text-slate-700">Maksimum Ekip İzinli %</label>
                      <span className="text-sm font-black text-amber-600">%{editingRow.maxTeamAbsencePercent}</span>
                    </div>
                    <input 
                      type="range" min={0} max={100} step={5} 
                      value={editingRow.maxTeamAbsencePercent} 
                      onChange={(e) => setEditingRow({ ...editingRow, maxTeamAbsencePercent: parseInt(e.target.value) })}
                      className="w-full accent-amber-500" 
                    />
                    <p className="text-[11px] text-slate-500 mt-1.5">Aynı departmanda maksimum aynı anda izinli olabilecek kişi oranı.</p>
                  </div>
                </div>

                <div className="w-full h-px bg-slate-100" />

                {/* Onay ve Yedekleme */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 flex items-center gap-2">
                    <Users className="w-4 h-4" /> Onay ve Yedek Personel
                  </h4>

                  {[
                    { key: "backupRequired", label: "Yedek Zorunlu", desc: "İzin talebi oluştururken yedek kişi seçilmesi zorunlu olsun." },
                    { key: "allowEmployeeBackupSuggest", label: "Çalışan Yedek Önerebilir", desc: "Çalışan izin isterken yerini alacak kişiyi önerebilir." },
                    { key: "notifyBackupBeforeApproval", label: "Onay Öncesi Yedek Bildir", desc: "Onaycıdan önce yedek personele bilgi maili gider." },
                    { key: "emailApprovalEnabled", label: "E-posta Onayı", desc: "Onaycılar sisteme girmeden e-posta üzerinden izin onaylayabilir." },
                    { key: "allowPastLeaveCancellation", label: "Geçmiş İzin İptali", desc: "Çalışanlar, tarihi geçmiş onaylı izinlerini iptal edebilir." },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                      <div>
                        <p className="text-sm font-bold text-slate-700">{item.label}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => setEditingRow({ ...editingRow, [item.key as keyof LeaveConfigRow]: !editingRow[item.key as keyof LeaveConfigRow] })} 
                        className={clsx("relative w-11 h-6 rounded-full transition-colors shrink-0", editingRow[item.key as keyof LeaveConfigRow] ? "bg-indigo-600" : "bg-slate-200")}
                      >
                        <span className={clsx("absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", editingRow[item.key as keyof LeaveConfigRow] && "translate-x-5")} />
                      </button>
                    </div>
                  ))}

                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                    <label className="text-sm font-bold text-slate-700 block mb-2">E-posta Onay Linki Geçerliliği</label>
                    <select 
                      value={editingRow.approvalExpiryHours} 
                      onChange={(e) => setEditingRow({ ...editingRow, approvalExpiryHours: parseInt(e.target.value) })}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm text-slate-700 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                      {[12, 24, 48, 72, 96].map(h => <option key={h} value={h}>{h} Saat</option>)}
                    </select>
                  </div>

                </div>
              </form>
            </div>

            <div className="p-5 border-t border-slate-100 bg-white">
              <button 
                type="submit" 
                form="edit-form"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl font-bold transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                {saving ? "Kaydediliyor..." : "Ayarları Kaydet"}
              </button>
            </div>
          </div>
        </>
      )}

    </div>
  );
}
