"use client";

import { useState, useEffect } from "react";

export default function VersionDisplay() {
  const [version, setVersion] = useState("v2.4.0-Premium");

  useEffect(() => {
    // Initial fetch
    fetch("/api/admin/system-settings")
      .then(res => res.json())
      .then(data => {
        if (data.appVersion) {
          setVersion(data.appVersion);
          localStorage.setItem("app-version", data.appVersion);
        }
      })
      .catch(() => {
        // Fallback to localStorage if offline or error
        const saved = localStorage.getItem("app-version");
        if (saved) setVersion(saved);
      });

    // Listen for real-time updates from Super Admin
    const handleUpdate = (e: any) => {
      if (e.detail?.version) setVersion(e.detail.version);
    };
    window.addEventListener("version-updated", handleUpdate);
    return () => window.removeEventListener("version-updated", handleUpdate);
  }, []);

  return (
    <div className="flex flex-col text-right">
      <span className="text-[8px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] leading-none">Sürüm</span>
      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 leading-tight transition-all duration-500">
        {version}
      </span>
    </div>
  );
}
