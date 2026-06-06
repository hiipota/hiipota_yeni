"use client";

import { LucideIcon, ChevronDown, Search } from "lucide-react";
import { clsx } from "clsx";
import { useEffect, useRef, useState } from "react";

interface ModuleBannerProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  rightContent?: React.ReactNode;
  leftBottomContent?: React.ReactNode;
  containerClass?: string;
  showScrollHint?: boolean;
  scrollTargetId?: string;
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
  variant?: 'default' | 'compact' | 'dashboard';
  dashboardSelector?: React.ReactNode;
  dashboardStats?: React.ReactNode;
}

export default function ModuleBanner({
  title,
  subtitle,
  icon,
  rightContent,
  leftBottomContent,
  containerClass = "bg-gradient-to-r from-indigo-900 via-indigo-950 to-indigo-900 border border-white/5 shadow-2xl",
  showScrollHint = false,
  scrollTargetId = "module-content",
  onSearch,
  searchPlaceholder = "Ara...",
  variant = 'default',
  dashboardSelector,
  dashboardStats
}: ModuleBannerProps) {
  const isCompact = variant === 'compact';
  const isDashboard = variant === 'dashboard';

  const titleRef = useRef<HTMLHeadingElement>(null);

  // Collapsible Banner Hook
  const [isBannerCollapsed, setIsBannerCollapsed] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem(`banner_collapsed_${title}`);
    if (saved === "true") {
      setIsBannerCollapsed(true);
    }
  }, [title]);

  const toggleBannerCollapse = () => {
    const nextState = !isBannerCollapsed;
    setIsBannerCollapsed(nextState);
    localStorage.setItem(`banner_collapsed_${title}`, nextState.toString());
  };

  useEffect(() => {
    if (titleRef.current) {
      const el = titleRef.current;
      const adjustFontSize = () => {
        el.style.fontSize = ""; // Reset
        const style = window.getComputedStyle(el);
        const lineHeight = parseFloat(style.lineHeight);
        
        let currentFontSize = parseFloat(style.fontSize);
        while (el.scrollHeight > lineHeight * 2.1 && currentFontSize > 12) {
          currentFontSize -= 1;
          el.style.fontSize = `${currentFontSize}px`;
        }
      };

      adjustFontSize();
      const resizeObserver = new ResizeObserver(() => adjustFontSize());
      resizeObserver.observe(el.parentElement || el);
      return () => resizeObserver.disconnect();
    }
  }, [title]);

  return (
    <div className={clsx(
      "relative rounded-3xl px-6 lg:px-8 text-white shadow-xl border border-white/5 group mb-4 flex flex-col overflow-hidden transition-all duration-300",
      isBannerCollapsed ? "py-2.5 min-h-[68px] justify-center" : (isCompact ? "py-3 min-h-[80px] justify-center" : "py-4 lg:py-5 min-h-[90px] justify-center"),
      containerClass
    )}>
      {/* Glossy & Pattern Overlays - Wrapped in a clipped container */}
      <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent opacity-50" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5" />
      </div>
      
      {/* MAIN CONTENT AREA */}
      <div className="relative z-10 w-full h-full flex flex-col justify-center gap-1.5 lg:gap-2">
        {/* ROW 1: Logo + Title + Search + Buttons */}
        <div className="flex flex-wrap xl:flex-nowrap w-full items-center justify-between gap-4 relative">
          
          {/* Left side: Logo, Title */}
          <div className="flex items-center gap-4 shrink-0 min-w-0">
            {icon && (
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 shadow-inner shrink-0">
                {icon}
              </div>
            )}
            <div className="flex items-center min-w-0 pr-2">
              <h1 
                ref={titleRef}
                className={clsx(
                  "font-black tracking-tighter italic leading-none bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70 uppercase truncate w-full",
                  isBannerCollapsed ? "text-sm md:text-lg" : (isCompact ? "text-lg md:text-xl" : "text-xl md:text-2xl lg:text-3xl")
                )}
              >
                {title}
              </h1>
            </div>
          </div>

          {/* Center Area: Specifically for Dashboard Selector */}
          {isDashboard && dashboardSelector && (
            <div className="flex justify-center w-full xl:w-auto xl:absolute xl:top-0 xl:left-1/2 xl:-translate-x-1/2 z-10 order-3 xl:order-none mt-2 xl:mt-0">
              {dashboardSelector}
            </div>
          )}

          {/* Center Area: Search Bar */}
          {onSearch && !isDashboard && (
            <div className="flex-1 w-full xl:w-auto min-w-[250px] max-w-full xl:max-w-2xl relative group/search order-3 xl:order-none mt-2 xl:mt-0 xl:mx-8">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50 group-focus-within/search:text-white transition-colors" />
              <input 
                type="text" 
                placeholder={searchPlaceholder}
                onChange={(e) => onSearch(e.target.value)}
                className="w-full h-11 bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 text-xs lg:text-sm text-white placeholder:text-white/40 focus:outline-none focus:ring-2 focus:ring-white/20 focus:bg-white/10 transition-all font-bold italic shadow-inner"
              />
            </div>
          )}

          {/* Right side: Stats or RightContent */}
          <div className="flex justify-end items-center shrink-0 gap-3 order-2 xl:order-none ml-auto pr-1">
            {isDashboard ? dashboardStats : rightContent}
            
            {/* Collapse Toggle Button */}
            {!isDashboard && (
              <button 
                onClick={toggleBannerCollapse}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors shrink-0 ml-2"
                title={isBannerCollapsed ? "Banner'ı Genişlet" : "Banner'ı Daralt"}
              >
                <ChevronDown className={clsx("w-4 h-4 transition-transform duration-300", !isBannerCollapsed && "rotate-180")} />
              </button>
            )}
          </div>
        </div>

        {/* ROW 2: Subtitle (Aligned with Title) */}
        {!isBannerCollapsed && (
          <div className={clsx("w-full max-w-full", icon ? "pl-14" : "pl-0")}>
            <p className={clsx(
              "text-indigo-400 font-black italic tracking-tighter opacity-90 text-left truncate w-full",
              isCompact ? "text-[9px] md:text-[10px]" : "text-[10px] md:text-sm"
            )}>
              {subtitle}
            </p>
          </div>
        )}
      </div>
      
      {/* BOTTOM ROW: Only leftBottomContent if available */}
      {!isBannerCollapsed && !isCompact && !isDashboard && leftBottomContent && (
        <div className="relative z-10 flex items-center justify-start mt-4 pt-4 border-t border-white/5">
          {leftBottomContent}
        </div>
      )}

      {showScrollHint && !isCompact && !isDashboard && (
        <a 
          href={`#${scrollTargetId}`}
          className="absolute bottom-1 left-1/2 -translate-x-1/2 text-white/20 hover:text-indigo-400 transition-colors animate-bounce cursor-pointer no-underline"
        >
          <div className="flex flex-col items-center">
            <span className="text-[6px] font-black uppercase tracking-widest mb-0.5 opacity-50">Daha Fazla</span>
            <ChevronDown className="w-2.5 h-2.5" />
          </div>
        </a>
      )}
    </div>
  );
}
