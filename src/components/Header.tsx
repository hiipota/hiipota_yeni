"use client";

import { useState, useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import { 
  LogOut, User as UserIcon, Search, Lock, ChevronDown, 
  Menu, PieChart, ClipboardList, ShieldCheck, 
  Activity, Settings, Users, Building2, Shield, Bug, MoreHorizontal
} from "lucide-react";
import Link from "next/link";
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
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileFetched = useRef(false);
  const [localUser, setLocalUser] = useState<any>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const reportsMenuRef = useRef<HTMLDivElement>(null);
  const settingsMenuRef = useRef<HTMLDivElement>(null);
  const mobileNavRef = useRef<HTMLDivElement>(null);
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
    const handleClickOutside = (e: MouseEvent) => {
      if (mobileNavRef.current && !mobileNavRef.current.contains(e.target as Node)) {
        setIsMobileNavOpen(false);
      }
    };
    if (isMobileNavOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobileNavOpen]);

  useEffect(() => {
    return () => {
      if (reportsTimeoutRef.current) clearTimeout(reportsTimeoutRef.current);
      if (settingsTimeoutRef.current) clearTimeout(settingsTimeoutRef.current);
    };
  }, []);

  // Ctrl+K Shortcut for Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchRef.current?.querySelector('input')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!session?.user) return;

    const savedOverride = typeof window !== 'undefined' ? localStorage.getItem("user-profile-override") : null;
    if (savedOverride) {
      const overrideData = JSON.parse(savedOverride);
      setLocalUser({
        ...session.user,
        photoUrl: overrideData.photoUrl,
        name: overrideData.name
      });
    } else {
      setLocalUser({ ...session.user });
    }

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
  }, [session?.user?.id]);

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

    const timer = setTimeout(() => {
      const searchUrl = `/api/search?q=${encodeURIComponent(query)}`;
      fetch(searchUrl)
        .then((res) => res.json())
        .then((data) => {
          setResults(data.results || []);
          setShowDropdown(true);
        })
        .catch((err) => console.error("Search error:", err));
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const isCompanyAdmin = (session?.user as any)?.role === "COMPANY_ADMIN";
  const isHRAdmin = (session?.user as any)?.role === "HR_ADMIN";

  const userPermissions = (session?.user as any)?.permissions ? JSON.parse((session?.user as any).permissions) : [];
  const authorizedModules = Array.isArray((session?.user as any)?.authorizedModules)
    ? (session?.user as any).authorizedModules
    : [];
  const hasPermission = (p: string, moduleId?: string) => 
    isSuperAdmin || 
    isCompanyAdmin || 
    isHRAdmin ||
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
    ...(isSuperAdmin ? [{ name: "Şirket Yönetimi", href: "/panel/settings/tenants", icon: Building2 }] : []),
    ...(isSuperAdmin ? [{ name: "Hata Ayıklama", href: "/panel/debug", icon: Bug }] : []),
  ];

  const toggleMobileSidebar = () => {
    window.dispatchEvent(new CustomEvent("toggle-mobile-sidebar"));
  };

  return (
    <header className="sticky top-0 sm:top-2 z-40 w-full pl-0 pr-2 lg:pl-0 lg:pr-6 mb-2 sm:mb-4 transition-all duration-300">
      <div className="w-full h-12 sm:h-14 bg-white/70 dark:bg-slate-900/70 backdrop-blur-2xl shadow-[0_4px_20px_rgb(0,0,0,0.03)] dark:shadow-[0_4px_20px_rgb(0,0,0,0.2)] rounded-2xl flex items-center justify-between pl-0 pr-2 sm:pl-0 sm:pr-3 rounded-l-none border border-slate-200/50 dark:border-white/10">
        
        {/* LEFT SECTION */}
        <div className="flex items-center h-full gap-0">
          <button onClick={toggleMobileSidebar} className="h-8 w-8 sm:h-10 sm:w-10 flex items-center justify-center rounded-lg sm:rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 md:hidden transition-colors shrink-0">
            <Menu className="w-5 h-5" />
          </button>

          {(reportsItems.length > 0 || settingsItems.length > 0) && (
            <div className="relative md:hidden shrink-0" ref={mobileNavRef}>
              <button
                type="button"
                onClick={() => setIsMobileNavOpen((prev) => !prev)}
                className="h-8 w-8 sm:h-10 sm:w-10 flex items-center justify-center rounded-lg sm:rounded-xl hover:bg-slate-100/80 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-colors"
                aria-label="Raporlar ve ayarlar"
              >
                <MoreHorizontal className="w-5 h-5" />
              </button>
              {isMobileNavOpen && (
                <div className="absolute top-[calc(100%+0.35rem)] left-0 w-60 max-h-[70vh] overflow-y-auto bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-xl rounded-2xl py-2 z-50">
                  {reportsItems.length > 0 && (
                    <>
                      <p className="px-4 py-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-wider">Raporlar</p>
                      {reportsItems.map((item, idx) => (
                        <Link
                          key={`report-${idx}`}
                          href={item.href}
                          onClick={() => setIsMobileNavOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-indigo-600 transition-colors"
                        >
                          <item.icon className="w-4 h-4 shrink-0 opacity-60" />
                          <span>{item.name}</span>
                        </Link>
                      ))}
                    </>
                  )}
                  {settingsItems.length > 0 && (
                    <>
                      <p className="px-4 py-1.5 mt-1 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-t border-slate-100 dark:border-white/5">Ayarlar</p>
                      {settingsItems.map((item, idx) => (
                        <Link
                          key={`settings-${idx}`}
                          href={item.href}
                          onClick={() => setIsMobileNavOpen(false)}
                          className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-indigo-600 transition-colors"
                        >
                          <item.icon className="w-4 h-4 shrink-0 opacity-60" />
                          <span>{item.name}</span>
                        </Link>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center scale-90 sm:scale-100 origin-left">
            <IdleTimer />
          </div>

          <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          {reportsItems.length > 0 && (
            <>
              <div className="h-full py-2 relative hidden md:block" ref={reportsMenuRef} onMouseEnter={handleReportsMouseEnter} onMouseLeave={handleReportsMouseLeave}>
                <button onClick={() => setIsReportsOpen(!isReportsOpen)} className="h-10 px-3 rounded-xl flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out border border-slate-200 dark:border-white/10 transition-colors group text-slate-700 dark:text-slate-300 bg-transparent shrink-0">
                  <PieChart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 opacity-80" />
                  <span className="text-[10px] sm:text-xs font-semibold whitespace-nowrap">Raporlar</span>
                  <ChevronDown className={clsx("w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-400 group-hover:text-indigo-500 transition-transform duration-300 shrink-0", isReportsOpen && "rotate-180")} />
                </button>
                {isReportsOpen && (
                  <div className="absolute top-[calc(100%+0.25rem)] left-0 w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-xl rounded-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <ul className="flex flex-col">
                      {reportsItems.map((item, idx) => (
                        <li key={idx}><Link href={item.href} onClick={() => { if (reportsTimeoutRef.current) clearTimeout(reportsTimeoutRef.current); setIsReportsOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-indigo-600 transition-colors mx-2 rounded-xl"><item.icon className="w-4 h-4 shrink-0 opacity-60" /><span>{item.name}</span></Link></li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
            </>
          )}

          {settingsItems.length > 0 && (
            <>
              <div className="h-full py-2 relative hidden md:block" ref={settingsMenuRef} onMouseEnter={handleSettingsMouseEnter} onMouseLeave={handleSettingsMouseLeave}>
                <button onClick={() => setIsSettingsOpen(!isSettingsOpen)} className="h-10 px-3 rounded-xl flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out border border-slate-200 dark:border-white/10 transition-colors group text-slate-700 dark:text-slate-300 bg-transparent shrink-0">
                  <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 opacity-80" />
                  <span className="text-[10px] sm:text-xs font-semibold whitespace-nowrap">Ayarlar</span>
                  <ChevronDown className={clsx("w-2.5 h-2.5 sm:w-3 sm:h-3 text-slate-400 group-hover:text-indigo-500 transition-transform duration-300 shrink-0", isSettingsOpen && "rotate-180")} />
                </button>
                {isSettingsOpen && (
                  <div className="absolute top-[calc(100%+0.25rem)] left-0 w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-xl rounded-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <ul className="flex flex-col">
                      {settingsItems.map((item, idx) => (
                        <li key={idx}><Link href={item.href} onClick={() => { if (settingsTimeoutRef.current) clearTimeout(settingsTimeoutRef.current); setIsSettingsOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-indigo-600 transition-colors mx-2 rounded-xl"><item.icon className="w-4 h-4 shrink-0 opacity-60" /><span>{item.name}</span></Link></li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

                {/* MIDDLE SECTION */}
        <div className="flex-1 flex items-center px-1 w-full min-w-[50px] transition-all duration-300">
          <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
          <div className="relative flex-1 flex items-center h-8 sm:h-10 group" ref={searchRef}>
            <div className="absolute left-2.5 sm:left-3 z-10 flex items-center justify-center pointer-events-none">
              <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" />
            </div>
            <input type="text" placeholder="Ara (Ctrl+K)..." value={query} onChange={(e) => setQuery(e.target.value)} onFocus={() => { if (results.length > 0) setShowDropdown(true); }} className="w-full h-8 sm:h-10 pl-8 sm:pl-9 pr-2 sm:pr-3 text-[10px] sm:text-xs font-medium bg-transparent hover:bg-slate-50 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl focus:bg-white dark:focus:bg-slate-900 hover:scale-[1.01] hover:-translate-y-0.5 hover:shadow-sm active:scale-100 transition-all duration-300 outline-none text-slate-700 dark:text-slate-300 placeholder:text-slate-400 cursor-pointer focus:cursor-text" />
            
            {showDropdown && query.length >= 2 && (
              <div className="absolute top-[calc(100%+0.5rem)] left-0 w-full min-w-[280px] max-w-[600px] bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-2xl rounded-2xl overflow-hidden z-50 max-h-[28rem] flex flex-col animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-2.5 bg-slate-50/50 dark:bg-white/5 border-b border-slate-200 dark:border-white/5 flex items-center justify-between shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Arama Sonuçları</span>
                  <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 dark:bg-indigo-500/10 px-2 py-0.5 rounded-full">{results.length} Sonuç</span>
                </div>
                <div className="overflow-y-auto p-2">
                  {results.length > 0 ? (
                    <ul className="flex flex-col gap-1">
                      {results.map((r, i) => (
                        <li key={i}><Link href={r.link} onClick={() => setShowDropdown(false)} className="flex items-center gap-3 px-3 py-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl group/result transition-colors"><div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 font-bold text-xs shrink-0 transition-transform">{r.type.charAt(0)}</div><div className="flex flex-col flex-1 overflow-hidden"><span className="text-[9px] font-bold text-indigo-500/80 uppercase tracking-widest leading-none mb-1">{r.type}</span><span className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate leading-none">{r.title}</span></div></Link></li>
                      ))}
                    </ul>
                  ) : (
                    <div className="p-8 text-center flex flex-col items-center gap-2"><div className="w-10 h-10 rounded-full bg-slate-50 dark:bg-white/5 flex items-center justify-center"><Search className="w-4 h-4 text-slate-300" /></div><p className="text-xs font-medium text-slate-400">Sonuç bulunamadı.</p></div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
        </div>

        {/* RIGHT SECTION */}
        <div className="flex items-center h-full gap-0 shrink-0 py-2">
          
          <div className="hidden lg:flex items-center h-full">
            <HeaderWidgetSummary />
          </div>

          <div className="hidden lg:block w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          <div className="flex md:hidden items-center h-full gap-0">
            <LanguageToggle />
            <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
            <ThemeToggle />
          </div>

          <div className="hidden md:flex items-center h-full gap-0">
            <LanguageToggle />
            <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />
            <ThemeToggle />
          </div>

          <div className="md:hidden w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          <div className="hidden md:block w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          <div className="flex items-center h-full">
            <NotificationBell />
          </div>

          <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          {/* Profile Container */}
          <div className="h-full relative flex items-center" ref={profileRef}>
            <div onClick={(e) => { e.stopPropagation(); setIsProfileOpen(!isProfileOpen); }} className="h-8 sm:h-10 px-2 sm:px-3 rounded-lg sm:rounded-xl border border-slate-200 dark:border-white/10 flex items-center gap-2 sm:gap-2.5 cursor-pointer group/profile bg-transparent shrink-0 hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out">
              <div className="hidden md:flex flex-col justify-center text-right">
                <span className="text-[10px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 leading-none truncate max-w-[120px]">{localUser?.name || localUser?.email}</span>
                <span className="text-[8px] sm:text-[9px] font-medium text-slate-500 dark:text-slate-400 mt-1">{localUser?.role === "SUPER_ADMIN" ? "SÜPER ADMİN" : localUser?.role === "COMPANY_ADMIN" ? "ADMİN" : localUser?.title || "Personel"}</span>
              </div>
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-500 shadow-sm overflow-hidden group-hover/profile:opacity-90 transition-opacity">
                {localUser?.photoUrl ? <img src={localUser.photoUrl} alt="Profil" className="w-full h-full object-cover" /> : <UserIcon className="w-4 h-4" />}
              </div>
            </div>
            {isProfileOpen && (
              <div className="absolute top-[calc(100%+0.5rem)] right-0 w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-white/10 shadow-xl rounded-2xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="px-4 py-3 border-b border-slate-100 dark:border-white/5 mb-2 flex flex-col"><span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Hesap Bilgisi</span><span className="text-[10px] sm:text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{session?.user?.email}</span></div>
                <div className="flex flex-col px-2 gap-0">
                  <Link href="/panel/profile/change-password" onClick={(e) => { e.stopPropagation(); setIsProfileOpen(false); }} className="flex items-center gap-3 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl transition-colors"><Lock className="w-4 h-4 opacity-60" />Şifre Değiştir</Link>
                  <button onClick={async () => { try { await fetch("/api/user/logout-log", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason: "MANUAL" }), }); } catch (e) { } localStorage.removeItem("user-profile-override"); signOut({ callbackUrl: "/" }); }} className="w-full flex items-center gap-3 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-colors"><LogOut className="w-4 h-4 opacity-60" />Çıkış Yap</button>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </header>
  );
}





