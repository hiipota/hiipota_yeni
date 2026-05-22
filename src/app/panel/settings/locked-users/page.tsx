"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { UserX, Unlock, Loader2, Clock, AlertTriangle, Building2, Search } from "lucide-react";

interface LockedUser {
  id: string;
  username: string;
  email?: string;
  role: string;
  lockedUntil: string;
  failedAttempts: number;
  tenantName?: string;
  tenantId?: string;
}

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Süper Admin",
  COMPANY_ADMIN: "Şirket Admin",
  HR_ADMIN: "HR Yetkili",
  EMPLOYEE: "Personel",
};

export default function LockedUsersPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [users, setUsers] = useState<LockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [unlocking, setUnlocking] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const fetchUsers = () => {
    setLoading(true);
    fetch("/api/admin/locked-users")
      .then((r) => r.json())
      .then((d) => { setUsers(d.users ?? []); setLoading(false); });
  };

  useEffect(() => { fetchUsers(); }, []);

  // Otomatik yenile (30 sn)
  useEffect(() => {
    const interval = setInterval(fetchUsers, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleUnlock = async (userId: string) => {
    setUnlocking(userId);
    await fetch("/api/admin/locked-users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    setUnlocking(null);
    fetchUsers();
  };

  const filtered = users.filter((u) =>
    u.username.toLowerCase().includes(search.toLowerCase()) ||
    (u.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
    (u.tenantName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const getRemainingTime = (lockedUntil: string) => {
    const diff = new Date(lockedUntil).getTime() - Date.now();
    if (diff <= 0) return "Süresi doldu";
    const min = Math.floor(diff / 60000);
    const sec = Math.floor((diff % 60000) / 1000);
    return min > 0 ? `${min}m ${sec}s` : `${sec}s`;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <UserX className="w-7 h-7 text-red-600" />
            Kilitli Kullanıcılar
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            {isSuperAdmin ? "Tüm şirketlerdeki kilitli hesaplar" : "Şirketinizdeki kilitli hesaplar"}
            {users.length > 0 && <span className="ml-2 bg-red-100 text-red-700 px-2 py-0.5 rounded-full text-xs font-bold">{users.length}</span>}
          </p>
        </div>
        <button onClick={fetchUsers} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-700 text-sm font-medium transition-colors flex items-center gap-2">
          <Clock className="w-4 h-4" /> Yenile
        </button>
      </div>

      {/* Arama */}
      {users.length > 0 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Kullanıcı adı, e-posta veya şirket ara..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-red-500 animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-green-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <UserX className="w-8 h-8 text-green-500" />
          </div>
          <p className="text-slate-600 font-semibold">Kilitli Kullanıcı Yok</p>
          <p className="text-slate-400 text-sm mt-1">Tüm hesaplar aktif durumda.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((user) => (
            <div key={user.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
              <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-800 text-sm">{user.username}</span>
                  {user.email && <span className="text-slate-500 text-xs">({user.email})</span>}
                  <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full font-medium">
                    {ROLE_LABELS[user.role] ?? user.role}
                  </span>
                </div>
                {isSuperAdmin && user.tenantName && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Building2 className="w-3 h-3 text-slate-400" />
                    <span className="text-xs text-slate-500">{user.tenantName}</span>
                  </div>
                )}
                <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                  <span className="text-xs text-red-600 font-medium flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Kalan: {getRemainingTime(user.lockedUntil)}
                  </span>
                  <span className="text-xs text-slate-400">
                    {user.failedAttempts} hatalı deneme
                  </span>
                  <span className="text-xs text-slate-400">
                    {new Date(user.lockedUntil).toLocaleString("tr-TR")} tarihine kadar
                  </span>
                </div>
              </div>
              <button
                onClick={() => handleUnlock(user.id)}
                disabled={unlocking === user.id}
                className="flex items-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-60 shrink-0"
              >
                {unlocking === user.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Unlock className="w-4 h-4" />}
                Kilidi Aç
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
