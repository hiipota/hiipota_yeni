"use client";

import { useState } from "react";
import { 
  Receipt, Clock, CheckCircle2, XCircle, FileText, 
  Map as MapIcon, ChevronRight, Loader2, CheckSquare, Square,
  Briefcase, Wallet, CreditCard, Car, AlertTriangle
} from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { clsx } from "clsx";

interface ExpensesListViewProps {
  expenses: any[];
  isLoading: boolean;
  isAdmin: boolean;
  isResponsible: boolean;
  actingExpenseId: string | null;
  setActingExpenseId: (id: string | null) => void;
  rejectionReason: string;
  setRejectionReason: (reason: string) => void;
  handleAction: (id: string, status: string) => Promise<void>;
  isProcessing: boolean;
  getApproverNames: () => string;
  onToggleMap: (id: string) => void;
}

export default function ExpensesListView({
  expenses,
  isLoading,
  isAdmin,
  isResponsible,
  actingExpenseId,
  setActingExpenseId,
  rejectionReason,
  setRejectionReason,
  handleAction,
  isProcessing,
  getApproverNames,
  onToggleMap
}: ExpensesListViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  const getStatusConfig = (status: string) => {
    switch(status) {
      case 'PENDING': return { label: "Onay Bekliyor", color: "text-amber-600 bg-amber-50 border-amber-100", icon: Clock };
      case 'APPROVED': return { label: "Onaylandı", color: "text-emerald-600 bg-emerald-50 border-emerald-100", icon: CheckCircle2 };
      case 'REJECTED': return { label: "Reddedildi", color: "text-red-600 bg-red-50 border-red-100", icon: XCircle };
      default: return { label: status, color: "text-slate-600 bg-slate-50 border-slate-100", icon: FileText };
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === expenses.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(expenses.map(e => e.id));
    }
  };

  const handleBulkApprove = async () => {
    if (!confirm(`${selectedIds.length} masrafı toplu onaylamak istediğinize emin misiniz?`)) return;
    for (const id of selectedIds) {
      await handleAction(id, "APPROVED");
    }
    setSelectedIds([]);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
        <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">Veriler Hazırlanıyor</p>
      </div>
    );
  }

  if (expenses.length === 0) {
    return (
      <div className="text-center py-32 bg-white rounded-[4rem] border-4 border-slate-50 border-dashed">
        <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <Receipt className="w-10 h-10 text-slate-200" />
        </div>
        <h3 className="text-2xl font-black text-slate-400">Sonuç Bulunamadı</h3>
        <p className="text-slate-400 font-medium mt-2">Aradığınız kriterlere uygun masraf kaydı bulunmuyor.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Bulk Actions Bar */}
      {(isAdmin || isResponsible) && selectedIds.length > 0 && (
        <div className="flex items-center justify-between px-8 py-4 bg-emerald-600 text-white rounded-3xl shadow-xl shadow-emerald-100 animate-in slide-in-from-top-4">
          <div className="flex items-center gap-4">
            <CheckSquare className="w-6 h-6" />
            <span className="text-sm font-black uppercase tracking-widest">{selectedIds.length} MASRAF SEÇİLDİ</span>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setSelectedIds([])}
              className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all"
            >
              İPTAL
            </button>
            <button 
              onClick={handleBulkApprove}
              className="px-8 py-3 bg-white text-emerald-600 hover:bg-slate-900 hover:text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg"
            >
              TOPLU ONAYLA
            </button>
          </div>
        </div>
      )}

      {/* Table Header */}
      <div className="hidden lg:grid grid-cols-12 gap-4 px-8 py-4 bg-slate-50 rounded-2xl text-[10px] font-black text-slate-400 uppercase tracking-widest italic items-center">
        <div className="col-span-1 flex items-center gap-4">
          <button onClick={toggleSelectAll} className="text-slate-300 hover:text-emerald-500 transition-colors">
            {selectedIds.length === expenses.length && expenses.length > 0 ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
          </button>
          <span>DURUM</span>
        </div>
        <div className="col-span-3">HARCAMA DETAYI</div>
        <div className="col-span-2">PERSONEL & PROJE</div>
        <div className="col-span-2 text-right">TUTAR</div>
        <div className="col-span-1 text-center">ÖDEME</div>
        <div className="col-span-3 text-right">AKSİYONLAR</div>
      </div>

      <div className="grid gap-2">
        {expenses.map((expense) => {
          const config = getStatusConfig(expense.status);
          const StatusIcon = config.icon;
          const isSelected = selectedIds.includes(expense.id);

          return (
            <div key={expense.id} className={clsx(
              "bg-white px-6 py-4 lg:px-8 lg:py-3 rounded-[1.5rem] border transition-all group overflow-hidden relative shadow-sm hover:shadow-md",
              isSelected ? "border-emerald-500 bg-emerald-50/10 shadow-emerald-50" : "border-slate-100 hover:border-emerald-100"
            )}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                {/* Status & Checkbox */}
                <div className="col-span-1 flex flex-col items-start gap-1">
                  <div className="flex items-center gap-3">
                    {(isAdmin || isResponsible) && (
                      <button 
                        onClick={() => toggleSelect(expense.id)}
                        className={clsx("transition-all", isSelected ? "text-emerald-600" : "text-slate-200 hover:text-slate-400")}
                      >
                        {isSelected ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                      </button>
                    )}
                    <div className={clsx("w-8 h-8 rounded-xl flex items-center justify-center", config.color)}>
                      <StatusIcon className="w-4 h-4" />
                    </div>
                  </div>
                  {expense.status === 'PENDING' && (
                    <span className="text-[8px] font-bold text-slate-400 truncate w-full text-center">
                      {getApproverNames()}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="col-span-3 flex flex-col justify-center">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-[9px] font-black text-emerald-600 uppercase tracking-tight bg-emerald-50 px-2 py-0.5 rounded-md">{expense.category}</span>
                    <span className="text-[9px] font-bold text-slate-400">
                      {format(new Date(expense.expenseDate || expense.createdAt), 'dd.MM.yyyy', { locale: tr })}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 truncate max-w-[250px]">
                    {expense.title}
                  </h3>
                </div>

                {/* Employee & Project */}
                <div className="col-span-2 space-y-1">
                  {isAdmin && expense.employee && (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center text-[8px] font-black shrink-0">
                        {expense.employee.firstName[0]}{expense.employee.lastName[0]}
                      </div>
                      <span className="text-[11px] font-bold text-slate-600 truncate">{expense.employee.firstName} {expense.employee.lastName}</span>
                    </div>
                  )}
                  {expense.projectId && (
                    <div className="flex items-center gap-2 text-slate-400">
                      <Briefcase className="w-3 h-3 shrink-0" />
                      <span className="text-[9px] font-black uppercase tracking-tighter truncate">{expense.projectId}</span>
                    </div>
                  )}
                </div>

                {/* Amount */}
                <div className="col-span-2 text-right">
                  <div className="flex flex-col items-end">
                    <p className="text-[13px] font-black text-slate-900 tracking-tight">
                      {(expense.amount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                      <span className="text-[10px] ml-1 text-slate-400">{expense.currency}</span>
                    </p>
                    {expense.budgetCode && (
                       <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{expense.budgetCode}</p>
                    )}
                  </div>
                </div>

                {/* Payment Status */}
                <div className="col-span-1 flex flex-col items-center gap-1">
                   {expense.paymentStatus === 'PAID' ? (
                     <div className="flex flex-col items-center">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-[8px] font-black text-emerald-600 uppercase tracking-tighter">ÖDENDİ</span>
                     </div>
                   ) : (
                     <div className="flex flex-col items-center opacity-30 group-hover:opacity-100 transition-opacity">
                        <CreditCard className="w-4 h-4 text-slate-300" />
                        <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">BEKLEMEDE</span>
                     </div>
                   )}
                </div>

                {/* Actions */}
                <div className="col-span-3 flex justify-end items-center gap-2">
                  {expense.receiptUrl && (
                    <a 
                      href={expense.receiptUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      title="Belgeyi Gör"
                      className="p-2 bg-slate-50 text-slate-400 hover:bg-slate-900 hover:text-white rounded-xl transition-all"
                    >
                      <FileText className="w-4 h-4" />
                    </a>
                  )}

                  {expense.latitude && expense.longitude && (
                    <button 
                      onClick={() => onToggleMap(expense.id)}
                      title="Haritada Gör"
                      className={clsx(
                        "p-2 rounded-xl transition-all",
                        expense.showMap ? "bg-emerald-600 text-white" : "bg-blue-50 text-blue-500 hover:bg-blue-600 hover:text-white"
                      )}
                    >
                      <MapIcon className="w-4 h-4" />
                    </button>
                  )}

                  {(isAdmin || isResponsible) && expense.status === 'PENDING' && (
                    <div className="flex gap-1">
                      {actingExpenseId === expense.id ? (
                        <div className="flex items-center gap-1 animate-in slide-in-from-right-2">
                          <input 
                            type="text" 
                            value={rejectionReason}
                            onChange={e => setRejectionReason(e.target.value)}
                            placeholder="Neden..."
                            className="w-24 px-2 py-1.5 rounded-lg border-2 border-slate-100 bg-white focus:border-red-500 outline-none transition-all font-bold text-[10px]"
                          />
                          <button 
                            onClick={() => handleAction(expense.id, 'APPROVED')}
                            disabled={isProcessing}
                            className="p-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleAction(expense.id, 'REJECTED')}
                            disabled={!rejectionReason || isProcessing}
                            className="p-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => setActingExpenseId(null)} className="p-2 text-slate-400">
                            <ChevronRight className="w-4 h-4 rotate-90" />
                          </button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setActingExpenseId(expense.id)}
                          className="px-4 py-2 bg-slate-900 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-sm shadow-slate-900/10 active:scale-95"
                        >
                          İŞLEM YAP
                        </button>
                      )}
                    </div>
                  )}

                  <button 
                    onClick={() => alert("Masraf Formu PDF olarak oluşturuluyor...")}
                    title="PDF Formu Oluştur"
                    className="p-2 bg-slate-50 text-slate-400 hover:bg-red-600 hover:text-white rounded-xl transition-all"
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Strategic Info Badges */}
              {(expense.kmValue || expense.isPolicyViolation || expense.ccLastFour) && (
                <div className="mt-3 flex flex-wrap gap-2 animate-in fade-in duration-500">
                   {expense.kmValue && (
                     <div className="flex items-center gap-2 px-2.5 py-0.5 bg-blue-50 text-blue-600 rounded-md border border-blue-100">
                        <Car className="w-3 h-3" />
                        <span className="text-[9px] font-black uppercase">{expense.kmValue} KM {expense.vehiclePlate ? `(${expense.vehiclePlate})` : ''}</span>
                     </div>
                   )}
                   {expense.ccLastFour && (
                     <div className="flex items-center gap-2 px-2.5 py-0.5 bg-slate-50 text-slate-600 rounded-md border border-slate-100">
                        <CreditCard className="w-3 h-3" />
                        <span className="text-[9px] font-black uppercase">Kart Sonu: ****{expense.ccLastFour}</span>
                     </div>
                   )}
                   {expense.isPolicyViolation && (
                     <div className="flex items-center gap-2 px-2.5 py-0.5 bg-red-50 text-red-600 rounded-md border border-red-100 animate-pulse">
                        <AlertTriangle className="w-3 h-3" />
                        <span className="text-[9px] font-black uppercase">POLİTİKA İHLALİ: {expense.violationNote}</span>
                     </div>
                   )}
                </div>
              )}

              {expense.showMap && expense.latitude && (
                <div className="mt-4 bg-white rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-500">
                  <div className="rounded-[1.5rem] overflow-hidden border-2 border-slate-50 h-[250px]">
                    <iframe
                      width="100%"
                      height="100%"
                      frameBorder="0"
                      style={{ border: 0 }}
                      src={`https://maps.google.com/maps?q=${expense.latitude},${expense.longitude}&t=k&z=15&ie=UTF8&iwloc=&output=embed`}
                      allowFullScreen
                      title={`Harcama Konumu: ${expense.title}`}
                      ></iframe>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
