"use client";

import { useState, useEffect } from "react";
import { validateIBAN } from "@/lib/validations";
import { X, Save, Loader2, Landmark, User, CreditCard, Calendar, ShieldCheck, Building2 } from "lucide-react";

interface Employee { id: string; firstName: string; lastName: string; }
interface Tenant { id: string; name: string; }

// --- BANK ACCOUNT MODAL ---
export function AddAccountModal({ onClose, onSuccess, isSuperAdmin }: { onClose: () => void, onSuccess: () => void, isSuperAdmin: boolean }) {
  const [form, setForm] = useState({ employeeId: "", bankName: "", iban: "", accountName: "", tenantId: "" });
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants").then(r => r.json()).then(d => setTenants(d.tenants ?? []));
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    const tid = isSuperAdmin ? form.tenantId : "me";
    if (!tid || (isSuperAdmin && !form.tenantId)) return;
    fetch(`/api/employees?limit=100${isSuperAdmin ? `&tenantId=${form.tenantId}` : ""}`).then(r => r.json()).then(d => setEmployees(d.employees ?? []));
  }, [form.tenantId, isSuperAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateIBAN(form.iban)) {
      setError('Geçersiz IBAN');
      return;
    }
    setLoading(true);
    const res = await fetch('/api/bank/accounts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    const d = await res.json();
    setLoading(false);
    if (d.success) onSuccess(); else setError(d.error);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-blue-600 p-6 text-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Landmark className="w-5 h-5" />
            <h2 className="font-black">Yeni Hesap Tanımla</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          {error && <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl font-bold">{error}</div>}
          
          {isSuperAdmin && (
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Şirket</label>
              <select required value={form.tenantId} onChange={e => setForm({...form, tenantId: e.target.value})}
                className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm focus:border-blue-500 outline-none transition-all">
                <option value="">Şirket seçin...</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Personel</label>
            <select required value={form.employeeId} onChange={e => setForm({...form, employeeId: e.target.value})}
              className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm focus:border-blue-500 outline-none transition-all">
              <option value="">Personel seçin...</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName}</option>)}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Banka Adı</label>
            <input required type="text" placeholder="Örn: Garanti BBVA" value={form.bankName} onChange={e => setForm({...form, bankName: e.target.value})}
              className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm focus:border-blue-500 outline-none transition-all" />
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">IBAN</label>
            <input required type="text" placeholder="TR00 0000..." value={form.iban} onChange={e => setForm({...form, iban: e.target.value.toUpperCase().replace(/\s/g, "")})}
              className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm font-mono focus:border-blue-500 outline-none transition-all" />
          </div>

          <button type="submit" disabled={loading} className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-200 mt-4 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Kaydet
          </button>
        </form>
      </div>
    </div>
  );
}

// --- CORPORATE CARD MODAL ---
export function AddCardModal({ onClose, onSuccess, isSuperAdmin }: { onClose: () => void, onSuccess: () => void, isSuperAdmin: boolean }) {
  const [form, setForm] = useState({ cardHolderName: "", cardNumberLast4: "", cardProvider: "VISA", expiryDate: "", cardType: "CREDIT", tenantId: "" });
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants").then(r => r.json()).then(d => setTenants(d.tenants ?? []));
    }
  }, [isSuperAdmin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/bank/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const d = await res.json();
    setLoading(false);
    if (d.success) onSuccess(); else setError(d.error);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-slate-900 p-6 text-white flex justify-between items-center">
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-blue-400" />
            <h2 className="font-black">Yeni Kart Tanımla</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-white/20 rounded-lg transition-colors"><X className="w-5 h-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          {error && <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-xl font-bold">{error}</div>}
          
          {isSuperAdmin && (
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Şirket</label>
              <select required value={form.tenantId} onChange={e => setForm({...form, tenantId: e.target.value})}
                className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm focus:border-slate-900 outline-none transition-all">
                <option value="">Şirket seçin...</option>
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Kart Üzerindeki İsim</label>
            <input required type="text" placeholder="AD SOYAD" value={form.cardHolderName} onChange={e => setForm({...form, cardHolderName: e.target.value.toUpperCase()})}
              className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-slate-900 outline-none transition-all" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Kart Tipi</label>
              <select value={form.cardProvider} onChange={e => setForm({...form, cardProvider: e.target.value})}
                className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm focus:border-slate-900 outline-none transition-all font-bold">
                <option value="VISA">VISA</option>
                <option value="MASTERCARD">MASTERCARD</option>
                <option value="AMEX">AMEX</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">Son 4 Hane</label>
              <input required type="text" maxLength={4} placeholder="1234" value={form.cardNumberLast4} onChange={e => setForm({...form, cardNumberLast4: e.target.value.replace(/\D/g, "")})}
                className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm font-mono focus:border-slate-900 outline-none transition-all" />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1.5 block">S.T.T (AA/YY)</label>
            <input required type="text" placeholder="05/28" value={form.expiryDate} onChange={e => setForm({...form, expiryDate: e.target.value})}
              className="w-full border-2 border-gray-100 rounded-2xl px-4 py-3 text-sm focus:border-slate-900 outline-none transition-all font-bold" />
          </div>

          <button type="submit" disabled={loading} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-sm hover:bg-slate-800 transition-all shadow-xl mt-4 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Kartı Tanımla
          </button>
        </form>
      </div>
    </div>
  );
}
