"use client";

import { useState, useEffect } from "react";
import { 
  ShieldCheck, 
  AlertTriangle, 
  Activity, 
  Trash2, 
  User as UserIcon, 
  Search,
  CheckCircle2,
  AlertCircle,
  Zap,
  Info
} from "lucide-react";
import { toast } from "react-hot-toast";

interface UserDiagnostic {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantName: string;
  permSize: number;
  managedCount: number;
  totalWeight: number;
  lastSeen: string;
  status: "CRITICAL" | "WARNING" | "HEALTHY";
}

export default function UserDiagnosticsPage() {
  const [data, setData] = useState<UserDiagnostic[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/user-diagnostics");
      const d = await res.json();
      if (d.diagnostics) {
        setData(d.diagnostics);
      }
    } catch (error) {
      toast.error("Veriler alınamadı");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const optimizeUser = async (userId: string) => {
    if (!confirm("Bu kullanıcının yetki yükünü temizlemek istediğinize emin misiniz?")) return;
    
    try {
      const res = await fetch("/api/admin/user-diagnostics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, action: "OPTIMIZE" })
      });
      if (res.ok) {
        toast.success("Kullanıcı oturum yükü optimize edildi");
        fetchData();
      }
    } catch (error) {
      toast.error("İşlem başarısız");
    }
  };

  const filteredData = data.filter(u => 
    u.email.toLowerCase().includes(search.toLowerCase()) || 
    u.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 bg-[#0a0a0c] min-h-screen text-gray-200">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <ShieldCheck className="text-indigo-500" />
            Sistem Sağlık & Kullanıcı Denetimi
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Kullanıcı oturum yüklerini izleyin ve sistem kararlılığını koruyun.
          </p>
        </div>
        <button 
          onClick={fetchData}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition-all"
        >
          <Activity size={18} className={loading ? "animate-spin" : ""} />
          Verileri Yenile
        </button>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#121214] border border-gray-800 p-5 rounded-xl flex items-center gap-4 shadow-lg">
          <div className="p-3 bg-green-500/10 rounded-lg">
            <CheckCircle2 className="text-green-500" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase font-semibold">Sağlıklı Hesaplar</p>
            <p className="text-2xl font-bold text-white">{data.filter(u => u.status === "HEALTHY").length}</p>
          </div>
        </div>
        <div className="bg-[#121214] border border-gray-800 p-5 rounded-xl flex items-center gap-4 shadow-lg">
          <div className="p-3 bg-yellow-500/10 rounded-lg">
            <AlertTriangle className="text-yellow-500" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase font-semibold">Riskli Hesaplar</p>
            <p className="text-2xl font-bold text-white">{data.filter(u => u.status === "WARNING").length}</p>
          </div>
        </div>
        <div className="bg-[#121214] border border-gray-800 p-5 rounded-xl flex items-center gap-4 shadow-lg border-red-500/30">
          <div className="p-3 bg-red-500/10 rounded-lg">
            <AlertCircle className="text-red-500" />
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase font-semibold">Kritik Hesaplar</p>
            <p className="text-2xl font-bold text-white">{data.filter(u => u.status === "CRITICAL").length}</p>
          </div>
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-indigo-500/10 border border-indigo-500/20 p-4 rounded-lg flex gap-3 text-sm text-indigo-300">
        <Info className="flex-shrink-0" />
        <p>
          <strong>Bilgi:</strong> Kullanıcıların oturum büyüklüğü (JWT Weight), atanan yetkiler ve yönetilen modül sayısına göre hesaplanır. 
          1500 puan üzerindeki hesaplar tarayıcı çerez sınırlarını zorlayabilir ve giriş hatalarına yol açabilir.
        </p>
      </div>

      {/* Search & Table */}
      <div className="bg-[#121214] border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 border-b border-gray-800">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
            <input 
              type="text" 
              placeholder="Kullanıcı adı veya e-posta ile ara..."
              className="w-full bg-[#1a1a1c] border border-gray-700 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-gray-400 text-xs uppercase tracking-wider border-b border-gray-800">
                <th className="px-6 py-4">Kullanıcı</th>
                <th className="px-6 py-4">Rol / Şirket</th>
                <th className="px-6 py-4">Oturum Yükü</th>
                <th className="px-6 py-4 text-center">Durum</th>
                <th className="px-6 py-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50">
              {filteredData.map(u => (
                <tr key={u.id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${u.role === 'SUPER_ADMIN' ? 'bg-amber-500/20' : 'bg-gray-700'}`}>
                        <UserIcon size={16} className={u.role === 'SUPER_ADMIN' ? 'text-amber-500' : 'text-gray-400'} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{u.name}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                      u.role === 'SUPER_ADMIN' ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20' : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    }`}>
                      {u.role}
                    </span>
                    <p className="text-[10px] text-gray-500 mt-1 uppercase">{u.tenantName}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden max-w-[100px]">
                        <div 
                          className={`h-full rounded-full ${
                            u.status === 'CRITICAL' ? 'bg-red-500' : u.status === 'WARNING' ? 'bg-yellow-500' : 'bg-green-500'
                          }`} 
                          style={{ width: `${Math.min(100, (u.totalWeight / 2000) * 100)}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono">{u.totalWeight} pts</span>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-1">
                      {u.permSize} yetki + {u.managedCount} modül yönetimi
                    </p>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`text-[10px] font-bold px-2 py-1 rounded tracking-widest ${
                      u.status === 'CRITICAL' ? 'text-red-500' : u.status === 'WARNING' ? 'text-yellow-500' : 'text-green-500'
                    }`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => optimizeUser(u.id)}
                      disabled={u.status === "HEALTHY"}
                      className={`p-2 rounded-lg transition-all ${
                        u.status === "HEALTHY" 
                          ? "text-gray-600 cursor-not-allowed" 
                          : "text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-300"
                      }`}
                      title="Oturumu Optimize Et"
                    >
                      <Zap size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
