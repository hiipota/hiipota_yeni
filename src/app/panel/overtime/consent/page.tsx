"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  FileText, ShieldCheck, AlertCircle, Plus, 
  Search, Filter, CheckCircle2, XCircle, Clock,
  Upload, FileDown, MoreVertical, Loader2
} from "lucide-react";
import { clsx } from "clsx";

export default function OvertimeConsentPage() {
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [consents, setConsents] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ employeeId: "", year: new Date().getFullYear() });

  const fetchConsents = async () => {
    setLoading(true);
    try {
      // Mock fetch for now, since API is not fully ready
      const res = await fetch("/api/overtime/consent");
      const data = await res.json();
      if (data.consents) setConsents(data.consents);
    } catch (e) {}
    setLoading(false);
  };

  useEffect(() => {
    fetchConsents();
    fetch("/api/employees").then(r => r.json()).then(data => {
      if (data.employees) setEmployees(data.employees);
    });
  }, []);

  const handleSave = async () => {
    const res = await fetch("/api/overtime/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData)
    });
    if (res.ok) {
      setShowModal(false);
      fetchConsents();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-7 h-7 text-blue-600" />
            Yasal Muvafakatnameler
          </h1>
          <p className="text-slate-500 text-sm">İş Kanunu m. 41 gereği yıllık fazla mesai onaylarını takip edin.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
        >
          <Plus className="w-4 h-4" />
          Muvafakatname Ekle
        </button>
      </div>

      {/* İstatistik Özet */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Toplam Onay</p>
          <p className="text-2xl font-black text-slate-900">{consents.length}</p>
        </div>
        <div className="bg-emerald-50 p-5 rounded-2xl border border-emerald-100 shadow-sm">
          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Aktif Belgeler</p>
          <p className="text-2xl font-black text-emerald-700">{consents.filter((c: any) => c.status === "ACTIVE").length}</p>
        </div>
        <div className="bg-rose-50 p-5 rounded-2xl border border-rose-100 shadow-sm">
          <p className="text-[10px] font-black text-rose-600 uppercase tracking-widest mb-1">Eksik/Süresi Dolan</p>
          <p className="text-2xl font-black text-rose-700">{employees.length - consents.length}</p>
        </div>
        <div className="bg-amber-50 p-5 rounded-2xl border border-amber-100 shadow-sm">
          <p className="text-[10px] font-black text-amber-600 uppercase tracking-widest mb-1">Güncel Yıl ({new Date().getFullYear()})</p>
          <p className="text-2xl font-black text-amber-700">{consents.filter((c: any) => c.year === new Date().getFullYear()).length}</p>
        </div>
      </div>

      {/* Liste */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Personel veya belge ara..." 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-100 transition-all">
              <Filter className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Personel</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Yıl</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Durum</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Veriliş Tarihi</th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Geçerlilik</th>
                <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {consents.map((c: any) => (
                <tr key={c.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 text-[10px] font-black">
                        {c.employee.firstName[0]}{c.employee.lastName[0]}
                      </div>
                      <div>
                        <p className="text-sm font-black text-slate-800">{c.employee.firstName} {c.employee.lastName}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">{c.employee.department}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-black text-slate-600">{c.year}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={clsx(
                      "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tight",
                      c.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    )}>
                      {c.status === "ACTIVE" ? "Aktif" : "Süresi Doldu"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500 font-medium">
                    {new Date(c.givenDate).toLocaleDateString('tr-TR')}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500 font-medium">
                    {new Date(c.validUntil).toLocaleDateString('tr-TR')}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 hover:bg-white border border-transparent hover:border-slate-100 rounded-lg text-slate-400 hover:text-slate-600 transition-all">
                      <FileDown className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {consents.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <AlertCircle className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                    <p className="text-sm text-slate-400 font-medium">Henüz kayıtlı bir muvafakatname bulunmuyor.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal - Basit Ekleme */}
      {showModal && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-[32px] p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <h2 className="text-xl font-black text-slate-900 mb-6">Muvafakatname Girişi</h2>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Personel Seçin</label>
                <select 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  value={formData.employeeId}
                  onChange={e => setFormData({ ...formData, employeeId: e.target.value })}
                >
                  <option value="">Seçiniz...</option>
                  {employees.map((e: any) => (
                    <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Yıl</label>
                <input 
                  type="number" 
                  value={formData.year}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none"
                  readOnly
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl font-black text-sm hover:bg-slate-200 transition-all"
                >
                  İptal
                </button>
                <button 
                  onClick={handleSave}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all"
                >
                  Belgeyi Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
