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
  containerClass = "bg-slate-900 dark:bg-black",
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
      "relative rounded-3xl px-6 lg:px-8 text-white shadow-xl border border-slate-800 dark:border-white/10 group mb-4 flex flex-col overflow-visible transition-all duration-500",
      isCompact ? "py-3 min-h-[90px] justify-center" : "py-3.5 lg:py-5 min-h-[128px] justify-center",
      containerClass
    )}>
      {/* Glossy & Pattern Overlays - Wrapped in a clipped container */}
      <div className="absolute inset-0 overflow-hidden rounded-3xl pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-transparent opacity-50" />
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-5" />
      </div>
      
      {/* MAIN CONTENT AREA */}
      <div className="relative z-10 w-full h-full flex flex-col justify-center">
        {/* Header Row: Logo + Title + Optional Elements */}
        <div className="flex w-full items-center justify-between relative">
          {/* Left side: Logo and Title */}
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {icon && (
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/10 shadow-inner shrink-0">
                {icon}
              </div>
            )}
            <div className="flex flex-col items-start min-w-0 pr-4">
              <h1 
                ref={titleRef}
                className={clsx(
                  "font-black tracking-tighter italic leading-none bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70 uppercase",
                  isCompact ? "text-lg md:text-xl" : "text-xl md:text-3xl"
                )}
              >
                {title}
              </h1>
            </div>
          </div>

          {/* Center Area: Specifically for Dashboard Selector */}
          {isDashboard && (
            <div className="absolute top-0 left-1/2 -translate-x-1/2 flex justify-center w-full pointer-events-none">
              <div className="pointer-events-auto">
                {dashboardSelector}
              </div>
            </div>
          )}

          {/* Right side: Stats or RightContent */}
          <div className="flex justify-end items-center shrink-0">
            {isDashboard ? dashboardStats : rightContent}
          </div>
        </div>

        {/* Subtitle Row: Aligned with Logo's left edge */}
        <div className="mt-1.5 w-full max-w-full">
          <p className={clsx(
            "text-indigo-400 font-black italic tracking-tighter opacity-90 text-left break-words",
            isCompact ? "text-[9px] md:text-[11px]" : "text-[11px] md:text-sm"
          )}>
            {subtitle}
          </p>
        </div>
      </div>
      
      {/* BOTTOM ROW: 3 EQUAL HEIGHT BOXES (Only for default variant) */}
      {!isCompact && !isDashboard && (leftBottomContent || onSearch) && (
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 w-full items-stretch mt-6">
          {/* Box 1: Action (Left) */}
          <div className="flex items-center justify-start h-14">
            {leftBottomContent}
          </div>

          {/* Box 2: Search (Center) */}
          <div className="flex items-center justify-center h-14">
            {onSearch && (
              <div className="relative w-full h-full group/search">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within/search:text-indigo-400 transition-colors" />
                <input 
                  type="text" 
                  placeholder={searchPlaceholder}
                  onChange={(e) => onSearch(e.target.value)}
                  className="w-full h-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all font-bold italic"
                />
              </div>
            )}
          </div>

          {/* Box 3: Content (Right) - Removed to avoid duplication as it's now in the header */}
          <div className="flex items-center justify-end h-14">
          </div>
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
