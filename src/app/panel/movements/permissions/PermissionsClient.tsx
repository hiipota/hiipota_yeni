"use client";

import { useState } from "react";
import { Shield, UserPlus, Users, ArrowLeft, Loader2, Search, Check } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function PermissionsClient({ initialUsers, currentUserRole }: { initialUsers: any[], currentUserRole: string }) {
  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredUsers = users.filter(u => 
    u.username?.toLowerCase().includes(search.toLowerCase()) || 
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  const handleRoleChange = async (userId: string, newRole: string) => {
    setUpdatingId(userId);
    try {
      const res = await fetch("/api/movements/permissions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: newRole })
      });
      const data = await res.json();
      
      if (data.success) {
        toast.success("Kullanıcı yetkisi güncellendi");
        setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
      } else {
        toast.error(data.error || "İşlem başarısız");
      }
    } catch (e) {
      toast.error("Bağlantı hatası");
    }
    setUpdatingId(null);
  };

  return (
    <div className="space-y-8 relative">
      <div className="-mt-6 lg:-mt-10">
        <div className="bg-slate-900 w-full rounded-b-[2.5rem] relative overflow-hidden h-[180px]">
          <div className="absolute inset-0 bg-gradient-to-r from-amber-500/30 to-orange-600/30" />
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-10 mix-blend-overlay" />
          
          <div className="relative z-10 p-8 h-full flex flex-col justify-end">
            <div className="flex items-end justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Link href="/panel/movements" className="text-slate-400 hover:text-white transition-colors bg-white/10 p-1.5 rounded-lg">
                    <ArrowLeft className="w-4 h-4" />
                  </Link>
                  <span className="px-3 py-1 bg-amber-500/20 text-amber-200 text-xs font-bold uppercase tracking-widest rounded-full border border-amber-500/30">
                    SİSTEM YÖNETİMİ
                  </span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-black text-white tracking-tight flex items-center gap-3">
                  <Shield className="w-8 h-8 text-amber-400" />
                  Personel Sorumlusu Atama
                </h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-500" />
            Kullanıcı Listesi
          </h2>
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="İsim veya e-posta ara..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-100">
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Kullanıcı</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Mevcut Rol</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest">Şirket</th>
                <th className="py-4 px-4 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Aksiyon (Rol Değiştir)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 text-sm">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 px-4">
                    <p className="font-bold text-slate-900">{user.username}</p>
                    <p className="text-[10px] text-slate-500 font-medium">{user.email}</p>
                  </td>
                  <td className="py-4 px-4">
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                      user.role === 'SUPER_ADMIN' ? 'bg-purple-100 text-purple-700' :
                      user.role === 'COMPANY_ADMIN' ? 'bg-blue-100 text-blue-700' :
                      user.role === 'HR_ADMIN' ? 'bg-emerald-100 text-emerald-700' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="py-4 px-4">
                    <span className="text-slate-600 font-medium">{user.tenant?.name || "Global / Sistem"}</span>
                  </td>
                  <td className="py-4 px-4 text-right">
                    {user.role === "SUPER_ADMIN" ? (
                      <span className="text-xs text-slate-400 italic font-medium">Değiştirilemez</span>
                    ) : (
                      <div className="flex items-center justify-end gap-2">
                        <select 
                          disabled={updatingId === user.id || (currentUserRole === "COMPANY_ADMIN" && user.role === "SUPER_ADMIN")}
                          value={user.role}
                          onChange={(e) => handleRoleChange(user.id, e.target.value)}
                          className="bg-white border border-slate-200 text-slate-700 rounded-lg px-3 py-1.5 text-sm font-bold shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer disabled:opacity-50"
                        >
                          <option value="USER">Standart Kullanıcı</option>
                          <option value="HR_ADMIN">Personel Hareketleri Sorumlusu (HR)</option>
                          {currentUserRole === "SUPER_ADMIN" && (
                            <option value="COMPANY_ADMIN">Şirket Admini</option>
                          )}
                        </select>
                        {updatingId === user.id && <Loader2 className="w-4 h-4 text-indigo-500 animate-spin" />}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-500 italic">Kullanıcı bulunamadı.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
