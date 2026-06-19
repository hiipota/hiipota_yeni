"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <div className="w-10 h-10" />;

  const isDark = resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <button
      onClick={toggleTheme}
      className="w-10 h-10 flex items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 hover:scale-[1.03] hover:-translate-y-0.5 hover:shadow-sm active:scale-95 transition-all duration-300 ease-out text-slate-600 dark:text-slate-300 bg-transparent shrink-0"
      aria-label="Tema Değiştir"
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-amber-500" />
      ) : (
        <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-slate-500" />
      )}
    </button>
  );
}
