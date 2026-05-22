"use client";

import { useState, useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { 
  LogOut, User as UserIcon, Search, Lock, ChevronDown, 
  Menu, Sliders, PieChart, ClipboardList, ShieldCheck, 
  Activity, Settings, Users, Building2, Shield, Bug 
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { clsx } from "clsx";
import IdleTimer from "./IdleTimer";
import { HeaderWidgetSummary } from "./DashboardWidgets";
import ThemeToggle from "./ThemeToggle";
import NotificationBell from "./NotificationBell";
import LanguageToggle from "./LanguageToggle";

export default function Header() {
  const { data: session } = useSession();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false); // Yeni state
  const profileFetched = useRef(false);
  const [localUser, setLocalUser] = useState<any>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null); // Yeni ref

  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const reportsMenuRef = useRef<HTMLDivElement>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);
  const reportsTimeoutRef = useRef<any>(null);
  const settingsTimeoutRef = useRef<any>(null);

  const handleReportsMouseEnter = () => {
    if (window.innerWidth >= 768) {
      if (reportsTimeoutRef.current) clearTimeout(reportsTimeoutRef.current);
      setIsReportsOpen(true);
    }
  };

  const handleReportsMouseLeave = () => {
    if (window.innerWidth >= 768) {
      reportsTimeoutRef.current = setTimeout(() => {
        setIsReportsOpen(false);
      }, 150);
    }
  };

  const handleSettingsMouseEnter = () => {
    if (window.innerWidth >= 768) {
      if (settingsTimeoutRef.current) clearTimeout(settingsTimeoutRef.current);
      setIsSettingsOpen(true);
    }
  };

  const handleSettingsMouseLeave = () => {
    if (window.innerWidth >= 768) {
      settingsTimeoutRef.current = setTimeout(() => {
        setIsSettingsOpen(false);
      }, 150);
    }
  };

  useEffect(() => {
    return () => {
      if (reportsTimeoutRef.current) clearTimeout(reportsTimeoutRef.current);
      if (settingsTimeoutRef.current) clearTimeout(settingsTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!session?.user) return;

    // First, try to get from localStorage (fastest)
    const savedOverride = typeof window !== 'undefined' ? localStorage.getItem("user-profile-override") : null;
    if (savedOverride) {
      const overrideData = JSON.parse(savedOverride);
      setLocalUser({
        ...session.user,
        photoUrl: overrideData.photoUrl,
        name: overrideData.name
      });
    } else {
      // Fallback to session data (if any)
      setLocalUser({ ...session.user });
    }

    // Then, fetch fresh data from API (if Super Admin and not fetched yet)
    if (session.user.role === "SUPER_ADMIN" && !profileFetched.current) {
      profileFetched.current = true;
      fetch("/api/admin/profile")
        .then(res => res.json())
        .then(data => {
          if (data.user) {
            const freshData = {
              ...session.user,
              photoUrl: data.user.photoUrl,
              name: `${data.user.firstName} ${data.user.lastName}`
            };
            setLocalUser(freshData);
            // Update localStorage with fresh data too
            localStorage.setItem("user-profile-override", JSON.stringify({
              photoUrl: data.user.photoUrl,
              name: freshData.name
            }));
          }
        })
        .catch(() => {
          profileFetched.current = false;
        });
    }
  }, [session?.user?.id]); // Only re-run if the user ID changes

  useEffect(() => {
    const handleUpdate = (event: any) => {
      setLocalUser((prev: any) => ({
        ...prev,
        ...event.detail
      }));
    };
    window.addEventListener("profile-updated", handleUpdate);
    return () => window.removeEventListener("profile-updated", handleUpdate);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
      if (reportsMenuRef.current && !reportsMenuRef.current.contains(event.target as Node)) {
        setIsReportsOpen(false);
      }
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results || []);
          setShowDropdown(true);
        }
      } catch (e) {}
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isCompanyAdmin = session?.user?.role === "COMPANY_ADMIN";
  const isHRAdmin = session?.user?.role === "HR_ADMIN";

  const userPermissions = (session?.user as any)?.permissions ? JSON.parse((session?.user as any).permissions) : [];
  const authorizedModules = (session?.user as any)?.authorizedModules || [];
  const hasPermission = (p: string, moduleId?: string) => 
    isSuperAdmin || 
    isCompanyAdmin || 
    userPermissions.includes(p) || 
    (moduleId && authorizedModules.includes(moduleId));

  const reportsItems = [
    ...(isSuperAdmin || isCompanyAdmin ? [{ name: "Genel Raporlar", href: "/panel/reports", icon: PieChart }] : []),
    ...(isSuperAdmin || isCompanyAdmin || hasPermission("system.logs") ? [{ name: "Şirket Logları", href: "/panel/logs", icon: ClipboardList }] : []),
    ...(isSuperAdmin ? [{ name: "Denetim Kayıtları", href: "/panel/logs/audit", icon: ShieldCheck }] : []),
    ...(isSuperAdmin ? [{ name: "Sistem Sağlığı", href: "/panel/admin/user-diagnostics", icon: Activity }] : []),
  ];

  const settingsItems = [
    ...(isSuperAdmin || isCompanyAdmin || isHRAdmin ? [{ name: "Genel Ayarlar", href: "/panel/settings", icon: Settings }] : []),
    ...(isSuperAdmin || isCompanyAdmin || isHRAdmin ? [{ name: "Personel Alanları", href: "/panel/settings/employee-fields", icon: Users }] : []),
    ...(isSuperAdmin ? [{ name: "Süper Admin Bilgileri", href: "/panel/admin/profile", icon: ShieldCheck }] : []),
    ...(isSuperAdmin || isCompanyAdmin ? [{ name: "Şirket Ayarları", href: "/panel/settings/company", icon: Building2 }] : []),
    ...(isSuperAdmin ? [{ name: "Yetki & İzin", href: "/panel/admin/permissions", icon: Shield }] : []),
    ...(isSuperAdmin ? [{ name: "Şirket Yönetimi", href: "/panel/admin/tenants", icon: Building2 }] : []),
    ...(isSuperAdmin ? [{ name: "Hata Ayıklama", href: "/panel/debug", icon: Bug }] : []),
  ];

  const toggleMobileSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggle-mobile-sidebar"));
  };

  return (
    <header className="h-20 bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-gray-100 dark:border-white/10 px-4 md:px-8 flex items-center justify-between sticky top-0 z-40 transition-all">
      <div className="flex items-center gap-3 md:gap-6 flex-1">
        {/* Hamburger Menu (Mobile Only) */}
        <button 
          onClick={toggleMobileSidebar}
          className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 md:hidden transition-colors"
          aria-label="Menüyü Aç"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Reports Dropdown */}
        {reportsItems.length > 0 && (
          <div 
            className="relative" 
            ref={reportsMenuRef}
            onMouseEnter={handleReportsMouseEnter}
            onMouseLeave={handleReportsMouseLeave}
          >
            <button 
              onClick={() => setIsReportsOpen(!isReportsOpen)}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-[1.25rem] bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-100 dark:border-white/5 hover:border-indigo-500/30 dark:hover:border-indigo-500/40 hover:shadow-[0_0_20px_rgba(99,102,241,0.15)] dark:hover:shadow-[0_0_20px_rgba(99,102,241,0.1)] text-slate-700 dark:text-slate-200 transition-all font-black text-xs md:text-sm select-none"
            >
              <PieChart className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="hidden sm:inline">Raporlar</span>
              <ChevronDown className={clsx("w-3.5 h-3.5 opacity-60 transition-transform duration-300 shrink-0", isReportsOpen && "rotate-180")} />
            </button>
            
            {isReportsOpen && (
              <div 
                className="absolute top-12 left-0 w-56 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border border-slate-100 dark:border-white/10 border-t-2 border-t-indigo-500 shadow-2xl rounded-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-300 before:absolute before:-top-3 before:inset-x-0 before:h-3 before:content-['']"
              >
                <ul>
                  {reportsItems.map((item, idx) => (
                    <li key={idx}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          if (reportsTimeoutRef.current) clearTimeout(reportsTimeoutRef.current);
                          setIsReportsOpen(false);
                        }}
                        className="flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-white/5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all hover:scale-[1.01] hover:translate-x-1 duration-200"
                      >
                        <item.icon className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{item.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Settings Dropdown */}
        {settingsItems.length > 0 && (
          <div 
            className="relative" 
            ref={settingsMenuRef}
            onMouseEnter={handleSettingsMouseEnter}
            onMouseLeave={handleSettingsMouseLeave}
          >
            <button 
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-[1.25rem] bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-100 dark:border-white/5 hover:border-indigo-500/30 dark:hover:border-indigo-500/40 hover:shadow-[0_0_20px_rgba(99,102,241,0.15)] dark:hover:shadow-[0_0_20px_rgba(99,102,241,0.1)] text-slate-700 dark:text-slate-200 transition-all font-black text-xs md:text-sm select-none"
            >
              <Settings className="w-4 h-4 text-indigo-500 shrink-0" />
              <span className="hidden sm:inline">Ayarlar</span>
              <ChevronDown className={clsx("w-3.5 h-3.5 opacity-60 transition-transform duration-300 shrink-0", isSettingsOpen && "rotate-180")} />
            </button>
            
            {isSettingsOpen && (
              <div 
                className="absolute top-12 left-0 w-60 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border border-slate-100 dark:border-white/10 border-t-2 border-t-indigo-500 shadow-2xl rounded-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-300 before:absolute before:-top-3 before:inset-x-0 before:h-3 before:content-['']"
              >
                <ul>
                  {settingsItems.map((item, idx) => (
                    <li key={idx}>
                      <Link
                        href={item.href}
                        onClick={() => {
                          if (settingsTimeoutRef.current) clearTimeout(settingsTimeoutRef.current);
                          setIsSettingsOpen(false);
                        }}
                        className="flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-white/5 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all hover:scale-[1.01] hover:translate-x-1 duration-200"
                      >
                        <item.icon className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{item.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Global Search */}
        <div className="relative flex-1 max-w-xl group" ref={searchRef}>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            <input 
              type="text" 
              placeholder="Personel, duyuru veya zimmet ara..." 
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => { if (results.length > 0) setShowDropdown(true); }}
              className="w-full bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 text-sm rounded-[1.25rem] pl-12 pr-4 py-3 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 focus:outline-none dark:text-white transition-all shadow-sm group-hover:shadow-md"
            />
          </div>
          
          {showDropdown && query.length >= 2 && (
            <div className="absolute top-14 left-0 w-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/10 shadow-2xl rounded-2xl overflow-hidden z-50 max-h-[32rem] overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="px-4 py-3 bg-slate-50 dark:bg-white/5 border-b border-slate-100 dark:border-white/5 flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Arama Sonuçları</span>
                <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-full">{results.length} Sonuç</span>
              </div>
              {results.length > 0 ? (
                <ul className="py-2">
                  {results.map((r, i) => (
                    <li key={i}>
                      <Link href={r.link} onClick={() => setShowDropdown(false)} className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-white/5 group/result transition-all">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-xs shrink-0 group-hover/result:scale-110 transition-transform">
                          {r.type.charAt(0)}
                        </div>
                        <div className="flex flex-col flex-1 overflow-hidden">
                          <span className="text-[10px] font-black text-indigo-500/80 uppercase tracking-widest mb-0.5">{r.type}</span>
                          <span className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate group-hover/result:text-indigo-600 dark:group-hover/result:text-indigo-400 transition-colors">{r.title}</span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="p-12 text-center flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center">
                    <Search className="w-6 h-6 text-slate-300" />
                  </div>
                  <p className="text-sm font-bold text-slate-400">Sonuç bulunamadı.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-8">
        <div className="hidden lg:flex items-center">
          <HeaderWidgetSummary />
        </div>
        
        <div className="h-8 w-px bg-slate-100 dark:bg-white/10 mx-2" />

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-white/5 p-1 rounded-2xl border border-slate-100 dark:border-white/5">
            <LanguageToggle />
            <ThemeToggle />
          </div>
          
          <div className="relative">
            <NotificationBell />
          </div>
          
          <IdleTimer />
        </div>

        <div className="flex items-center gap-4 pl-6 border-l border-slate-100 dark:border-white/10 relative" ref={profileRef}>
          <div 
            className="flex items-center gap-4 cursor-pointer group/profile relative"
            onClick={(e) => {
              e.stopPropagation();
              setIsProfileOpen(!isProfileOpen);
            }}
          >
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 font-black border-2 border-white dark:border-slate-800 shadow-xl overflow-hidden group-hover/profile:border-indigo-500 group-hover/profile:animate-blob-morph transition-all duration-300">
                {localUser?.photoUrl ? (
                  <img 
                    src={localUser.photoUrl} 
                    alt="Profil" 
                    className="w-full h-full object-cover group-hover/profile:scale-110 transition-transform duration-500"
                  />
                ) : (
                  <UserIcon className="w-6 h-6" />
                )}
              </div>
              
              {/* Authorized Personnel Indicator (Red Dot) */}
              {localUser?.authorizedModules?.length > 0 && (
                <div className="absolute -top-1.5 -right-1.5 z-10">
                  <div className="w-4 h-4 bg-rose-500 rounded-full border-2 border-white dark:border-slate-800 shadow-lg animate-pulse" />
                </div>
              )}
            </div>

            <div className="hidden md:flex flex-col text-right">
              <p className="text-sm font-black text-slate-800 dark:text-white leading-tight">
                {localUser?.name || localUser?.email}
              </p>
              <div className="flex items-center justify-end gap-2 mt-1">
                {localUser?.role === "SUPER_ADMIN" ? (
                  <span className="px-1.5 py-0.5 bg-indigo-500 text-white rounded-md text-[8px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20">
                    ADMİN
                  </span>
                ) : localUser?.role === "COMPANY_ADMIN" ? (
                  <span className="px-1.5 py-0.5 bg-emerald-500 text-white rounded-md text-[8px] font-black uppercase tracking-widest shadow-lg shadow-emerald-500/20">
                    ADMİN
                  </span>
                ) : (
                   <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tighter">
                    {localUser?.title || "Personel"}
                  </span>
                )}
              </div>
            </div>
            
            <ChevronDown className={clsx("w-4 h-4 text-slate-400 transition-transform duration-300", isProfileOpen && "rotate-180")} />
          </div>

          {/* Profile Dropdown */}
          {isProfileOpen && (
            <div className="absolute top-16 right-0 w-64 bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/10 shadow-2xl rounded-3xl py-3 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="px-6 py-4 border-b border-slate-50 dark:border-white/5 mb-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Hesap</p>
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 truncate">{session?.user?.email}</p>
              </div>
              
              <div className="px-2 space-y-1">
                <Link 
                  href="/panel/profile/change-password" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsProfileOpen(false);
                  }}
                  className="flex items-center gap-3 px-4 py-3 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-white/5 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-2xl transition-all"
                >
                  <div className="w-8 h-8 rounded-xl bg-slate-50 dark:bg-white/5 flex items-center justify-center">
                    <Lock className="w-4 h-4" />
                  </div>
                  Şifre Değiştir
                </Link>
                
                <button
                  onClick={async () => {
                    try {
                      await fetch("/api/user/logout-log", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ reason: "MANUAL" }),
                      });
                    } catch (e) {
                      console.error("Logout log failed", e);
                    }
                    localStorage.removeItem("user-profile-override");
                    signOut({ callbackUrl: "/" });
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-2xl transition-all"
                >
                  <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-500/5 flex items-center justify-center">
                    <LogOut className="w-4 h-4" />
                  </div>
                  Çıkış Yap
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>

  );
}
