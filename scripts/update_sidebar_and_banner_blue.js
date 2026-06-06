const fs = require('fs');
const path = require('path');

// 1. Update Sidebar.tsx
const sidebarPath = path.join(__dirname, '../src/components/Sidebar.tsx');
let sidebarContent = fs.readFileSync(sidebarPath, 'utf8');

// Normalize line endings to LF
sidebarContent = sidebarContent.replace(/\r\n/g, '\n');

// Update Aside background to wavy dark blue
sidebarContent = sidebarContent.replace(
  '      <aside \n        style={!collapsed ? { width: `${sidebarWidth}px` } : undefined}\n        className={clsx(\n          "bg-gradient-to-b from-orange-600 to-orange-700 border-r border-white/10 text-orange-100 flex flex-col h-screen z-50 md:z-30",',
  '      <aside \n        style={!collapsed ? { width: `${sidebarWidth}px` } : undefined}\n        className={clsx(\n          "bg-gradient-to-b from-blue-800 via-blue-950 to-slate-950 border-r border-white/5 text-slate-300 flex flex-col h-screen z-50 md:z-30",'
);

// Update color variables textClass, iconClass, bgHoverClass
sidebarContent = sidebarContent.replace(
  '  const textClass = highContrast \n    ? "text-white font-bold" \n    : "text-orange-100 hover:text-white";\n  const iconClass = highContrast \n    ? "text-white" \n    : "text-orange-200 group-hover:text-white";\n  const bgHoverClass = highContrast \n    ? "hover:bg-white/20" \n    : "hover:bg-white/10";',
  '  const textClass = highContrast \n    ? "text-white font-bold" \n    : "text-slate-300 hover:text-white";\n  const iconClass = highContrast \n    ? "text-white" \n    : "text-slate-400 group-hover:text-white";\n  const bgHoverClass = highContrast \n    ? "hover:bg-white/20" \n    : "hover:bg-white/5";'
);

// Update Search Bar colors to match blue theme
const oldSearch = '        {!collapsed && (\n          <div className="px-1 mb-2 relative">\n            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-orange-200" />\n            <input \n              type="text" \n              placeholder="Menülerde ara..." \n              value={searchQuery}\n              onChange={(e) => setSearchQuery(e.target.value)}\n              className="w-full pl-8 pr-3 py-1.5 bg-white/10 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-white/50 placeholder-orange-200 transition-all"\n            />\n          </div>\n        )}';

const newSearch = '        {!collapsed && (\n          <div className="px-1 mb-2 relative">\n            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />\n            <input \n              type="text" \n              placeholder="Menülerde ara..." \n              value={searchQuery}\n              onChange={(e) => setSearchQuery(e.target.value)}\n              className="w-full pl-8 pr-3 py-1.5 bg-white/5 border border-white/5 rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500/50 placeholder-slate-500 transition-all"\n            />\n          </div>\n        )}';

if (sidebarContent.includes(oldSearch)) {
  sidebarContent = sidebarContent.replace(oldSearch, newSearch);
} else {
  sidebarContent = sidebarContent.replace('text-orange-200', 'text-slate-500');
  sidebarContent = sidebarContent.replace('bg-white/10 border border-white/10', 'bg-white/5 border border-white/5');
  sidebarContent = sidebarContent.replace('focus:ring-white/50 placeholder-orange-200', 'focus:ring-indigo-500/50 placeholder-slate-500');
}

// Update Pinned/Favorites header & active states to indigo
const oldFav = '        {/* Pinned / Favorites Section */}\n        {pinnedHrefs.length > 0 && !collapsed && (\n          <div className="space-y-1 mb-3 pb-3 border-b border-white/10">\n            <div className="flex items-center gap-2 pl-1 pr-4 py-1">\n              <Sparkles className="w-3.5 h-3.5 text-white" />\n              <span className="text-[10px] font-black text-orange-200 uppercase tracking-wider">Hızlı Erişim</span>\n            </div>\n            {groups.flatMap(g => g.items).filter((item: any) => pinnedHrefs.includes(item.href)).map((sub: any) => {\n              const isSubActive = currentPath === sub.href;\n              return (\n                <div key={sub.href} className="relative group/fav flex items-center w-full relative group/tooltip">\n                  <Link\n                    href={sub.href}\n                    className={clsx(\n                      "flex-1 flex items-center gap-3 py-1 pl-2 pr-8 transition-all duration-200 font-semibold text-[15px] cursor-pointer",\n                      isSubActive \n                        ? "text-white bg-white/15 font-black shadow-[inset_0_0_12px_rgba(255,255,255,0.15),0_0_12px_rgba(255,255,255,0.1)] border-l-2 border-white rounded-r-lg rounded-l-none" \n                        : "text-orange-100 hover:text-white hover:bg-white/10 border-l-2 border-transparent rounded-lg"\n                    )}\n                  >\n                    <sub.icon className={clsx("w-4 h-4 shrink-0 transition-colors", isSubActive ? "text-white" : "text-orange-200 group-hover/fav:text-white")} />';

const newFav = '        {/* Pinned / Favorites Section */}\n        {pinnedHrefs.length > 0 && !collapsed && (\n          <div className="space-y-1 mb-3 pb-3 border-b border-white/5">\n            <div className="flex items-center gap-2 pl-1 pr-4 py-1">\n              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />\n              <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">Hızlı Erişim</span>\n            </div>\n            {groups.flatMap(g => g.items).filter((item: any) => pinnedHrefs.includes(item.href)).map((sub: any) => {\n              const isSubActive = currentPath === sub.href;\n              return (\n                <div key={sub.href} className="relative group/fav flex items-center w-full relative group/tooltip">\n                  <Link\n                    href={sub.href}\n                    className={clsx(\n                      "flex-1 flex items-center gap-3 py-1 pl-2 pr-8 transition-all duration-200 font-semibold text-[15px] cursor-pointer",\n                      isSubActive \n                        ? "text-indigo-400 bg-indigo-500/10 font-black shadow-[inset_0_0_12px_rgba(99,102,241,0.15),0_0_12px_rgba(99,102,241,0.1)] border-l-2 border-indigo-400 rounded-r-lg rounded-l-none" \n                        : `${textClass} ${bgHoverClass} border-l-2 border-transparent rounded-lg`\n                    )}\n                  >\n                    <sub.icon className={clsx("w-4 h-4 shrink-0 transition-colors", isSubActive ? "text-indigo-400" : iconClass)} />';

if (sidebarContent.includes(oldFav)) {
  sidebarContent = sidebarContent.replace(oldFav, newFav);
} else {
  console.log("Warning: Favorites target not matched exactly!");
}

// Update Favorite Close button hover color and sparkles
sidebarContent = sidebarContent.replace(
  'p-1 text-orange-200 hover:text-white',
  'p-1 text-slate-500 hover:text-rose-400'
);

// Update Dashboard Link Active/Inactive styles
sidebarContent = sidebarContent.replace(
  '            currentPath === "/panel" \n              ? "bg-white/25 text-white shadow-lg sidebar-item-active" \n              : "text-orange-100 hover:text-white hover:bg-white/10"\n          )}\n        >\n          <LayoutDashboard className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath === "/panel" ? "text-white" : "text-orange-200 group-hover:text-white")} />',
  '            currentPath === "/panel" \n              ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active luminous-border-container" \n              : `${textClass} ${bgHoverClass}`\n          )}\n        >\n          <LayoutDashboard className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath === "/panel" ? "text-white" : "text-indigo-400/80 group-hover:text-indigo-400")} />'
);

// Update Onay Bekleyenler Link Active/Inactive styles
sidebarContent = sidebarContent.replace(
  '              currentPath.startsWith("/panel/approvals") \n                ? "bg-white/25 text-white shadow-lg sidebar-item-active" \n                : "text-orange-100 hover:text-white hover:bg-white/10"\n            )}\n          >\n            <Clock className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath.startsWith("/panel/approvals") ? "text-white" : "text-orange-200 group-hover:text-white")} />',
  '              currentPath.startsWith("/panel/approvals") \n                ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active" \n                : `${textClass} ${bgHoverClass}`\n            )}\n          >\n            <Clock className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath.startsWith("/panel/approvals") ? "text-white" : "text-rose-400/80 group-hover:text-rose-400")} />'
);

// Update Groups border/shadow in active state and title text color
sidebarContent = sidebarContent.replace(
  '                isExpanded && !collapsed\n                  ? "bg-white/5 border-white/10 shadow-inner" \n                  : "border-transparent"',
  '                isExpanded && !collapsed\n                  ? "bg-white/[0.01] border-white/5 shadow-inner" \n                  : "border-transparent"'
);
sidebarContent = sidebarContent.replace(
  '                    ? "text-white bg-white/10 shadow-inner" \n                    : "text-orange-100 hover:text-white hover:bg-white/10"',
  '                    ? "text-white bg-white/5 shadow-inner" \n                    : `${textClass} ${bgHoverClass}`'
);

// Update Sub-items Active/Inactive states & onboarding badge & active dot & sparkles
const oldSub = '              {isExpanded && !collapsed && (\n                <div className="mt-1 space-y-0.5 animate-in slide-in-from-top-2 fade-in duration-300">\n                  {group.items.map((sub: any, subIdx: number) => {\n                    const isSubActive = currentPath === sub.href;\n                    const isPinned = pinnedHrefs.includes(sub.href);\n                    return (\n                      <div key={sub.href} className="relative group/item flex items-center w-full">\n                        <Link\n                          href={isSubActive ? "/panel" : sub.href}\n                          style={{ animationDelay: `${subIdx * 50}ms` }}\n                          className={clsx(\n                            "flex-1 flex items-center gap-3 py-1 pl-2 pr-8 transition-all duration-200 font-semibold text-[15px] cursor-pointer animate-stagger-item",\n                            isSubActive \n                              ? "text-white bg-white/15 font-black shadow-[inset_0_0_12px_rgba(255,255,255,0.15),0_0_12px_rgba(255,255,255,0.1)] border-l-2 border-white rounded-r-lg rounded-l-none" \n                              : "text-orange-100 hover:text-white hover:bg-white/10 border-l-2 border-transparent rounded-lg"\n                          )}\n                        >\n                          <sub.icon className={clsx("w-4 h-4 shrink-0 transition-colors", isSubActive ? "text-white" : "text-orange-200 group-hover/item:text-white")} />';

const newSub = '              {isExpanded && !collapsed && (\n                <div className="mt-1 space-y-0.5 animate-in slide-in-from-top-2 fade-in duration-300">\n                  {group.items.map((sub: any, subIdx: number) => {\n                    const isSubActive = currentPath === sub.href;\n                    const isPinned = pinnedHrefs.includes(sub.href);\n                    return (\n                      <div key={sub.href} className="relative group/item flex items-center w-full">\n                        <Link\n                          href={isSubActive ? "/panel" : sub.href}\n                          style={{ animationDelay: `${subIdx * 50}ms` }}\n                          className={clsx(\n                            "flex-1 flex items-center gap-3 py-1 pl-2 pr-8 transition-all duration-200 font-semibold text-[15px] cursor-pointer animate-stagger-item",\n                            isSubActive \n                              ? "text-indigo-400 bg-indigo-500/10 font-black shadow-[inset_0_0_12px_rgba(99,102,241,0.15),0_0_12px_rgba(99,102,241,0.1)] border-l-2 border-indigo-400 rounded-r-lg rounded-l-none" \n                              : `${textClass} ${bgHoverClass} border-l-2 border-transparent rounded-lg`\n                          )}\n                        >\n                          <sub.icon className={clsx("w-4 h-4 shrink-0 transition-colors", isSubActive ? "text-indigo-400" : iconClass)} />';

if (sidebarContent.includes(oldSub)) {
  sidebarContent = sidebarContent.replace(oldSub, newSub);
} else {
  console.log("Warning: Sub-items target not matched exactly!");
}

// Update Onboarding tracking badge
sidebarContent = sidebarContent.replace(
  '                          {sub.href === "/panel/onboarding/tracking" && onboardingStatus?.progress > 0 && onboardingStatus.progress < 100 && (\n                            <span className="ml-2 bg-white text-orange-700 text-[9px] px-1.5 py-0.5 rounded-full font-black">\n                              %${onboardingStatus.progress}\n                            </span>\n                          )}\n                          {isSubActive && (\n                            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white shadow-lg shadow-white/50" />\n                          )}',
  '                          {sub.href === "/panel/onboarding/tracking" && onboardingStatus?.progress > 0 && onboardingStatus.progress < 100 && (\n                            <span className="ml-2 bg-indigo-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">\n                              %${onboardingStatus.progress}\n                            </span>\n                          )}\n                          {isSubActive && (\n                            <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-lg shadow-indigo-400/50" />\n                          )}'
);

// Update Pinned icon color in groups list
sidebarContent = sidebarContent.replace(
  'text-orange-200 hover:text-white',
  'text-slate-500 hover:text-indigo-400'
);
sidebarContent = sidebarContent.replace(
  'text-white fill-white',
  'text-indigo-400 fill-indigo-400'
);

// Update Billing Active/Inactive styles
sidebarContent = sidebarContent.replace(
  '        <div className="space-y-1.5 pt-4 border-t border-white/10">\n           {(isSuperAdmin || isCompanyAdmin) && (\n              <Link \n                href={currentPath.startsWith("/panel/billing") ? "/panel" : "/panel/billing"}\n                className={clsx(\n                  "flex items-center gap-3 py-2.5 pl-1 pr-4 rounded-xl transition-all duration-300 group font-bold text-sm cursor-pointer overflow-hidden relative group/tooltip", \n                  currentPath.startsWith("/panel/billing") \n                    ? "bg-white/25 text-white shadow-lg sidebar-item-active" \n                    : `${textClass} ${bgHoverClass}`\n                )}\n              >\n                <CreditCard className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath.startsWith("/panel/billing") ? "text-white" : iconClass)} />',
  '        <div className="space-y-1.5 pt-4 border-t border-white/5">\n           {(isSuperAdmin || isCompanyAdmin) && (\n              <Link \n                href={currentPath.startsWith("/panel/billing") ? "/panel" : "/panel/billing"}\n                className={clsx(\n                  "flex items-center gap-3 py-2.5 pl-1 pr-4 rounded-xl transition-all duration-300 group font-bold text-sm cursor-pointer overflow-hidden relative group/tooltip", \n                  currentPath.startsWith("/panel/billing") \n                    ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 sidebar-item-active" \n                    : `${textClass} ${bgHoverClass}`\n                )}\n              >\n                <CreditCard className={clsx("w-5 h-5 shrink-0 transition-colors", currentPath.startsWith("/panel/billing") ? "text-white" : iconClass)} />'
);

// Update Footer Collapse and Contrast Toggle colors
sidebarContent = sidebarContent.replace(
  '            "w-full h-10 rounded-2xl bg-white/10 flex items-center justify-center text-orange-100 hover:text-white hover:bg-white/15 transition-all border border-white/10 shadow-md group/contrast",',
  '            "w-full h-10 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all border border-white/5 shadow-md group/contrast",'
);
sidebarContent = sidebarContent.replace(
  '            <Zap className="w-4 h-4 shrink-0 text-orange-200 group-hover/contrast:text-white" />',
  '            <Zap className="w-4 h-4 shrink-0 text-slate-500 group-hover/contrast:text-slate-300" />'
);
sidebarContent = sidebarContent.replace(
  '          className="w-full h-12 rounded-2xl bg-white/10 flex items-center justify-center text-orange-100 hover:text-white hover:bg-white/15 transition-all border border-white/10 shadow-xl group/collapse"',
  '          className="w-full h-12 rounded-2xl bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all border border-white/5 shadow-xl group/collapse"'
);
sidebarContent = sidebarContent.replace(
  '      <div className="p-6 border-t border-white/10 flex flex-col gap-4 relative">',
  '      <div className="p-6 border-t border-white/5 flex flex-col gap-4 relative">'
);

fs.writeFileSync(sidebarPath, sidebarContent, 'utf8');
console.log('Sidebar.tsx successfully updated to blue!');


// 2. Update ModuleBanner.tsx
const bannerPath = path.join(__dirname, '../src/components/ModuleBanner.tsx');
let bannerContent = fs.readFileSync(bannerPath, 'utf8');

// Normalize line endings to LF
bannerContent = bannerContent.replace(/\r\n/g, '\n');

// Update default container class to wavy dark blue
bannerContent = bannerContent.replace(
  '  containerClass = "bg-slate-900 dark:bg-black",',
  '  containerClass = "bg-gradient-to-r from-blue-800 via-blue-950 to-slate-950 border border-white/5 shadow-2xl",'
);

// Implement collapsible behavior (Recommendation 1)
// Add collapsible state and hooks at the start of ModuleBanner
const componentDecl = 'export default function ModuleBanner({\n  title,\n  subtitle,\n  icon,\n  rightContent,\n  leftBottomContent,\n  containerClass = "bg-gradient-to-r from-blue-800 via-blue-950 to-slate-950 border border-white/5 shadow-2xl",\n  showScrollHint = false,\n  scrollTargetId = "module-content",\n  onSearch,\n  searchPlaceholder = "Ara...",\n  variant = \'default\',\n  dashboardSelector,\n  dashboardStats\n}: ModuleBannerProps) {\n  const isCompact = variant === \'compact\';\n  const isDashboard = variant === \'dashboard\';\n\n  const titleRef = useRef<HTMLHeadingElement>(null);';

const componentDeclNew = 'export default function ModuleBanner({\n  title,\n  subtitle,\n  icon,\n  rightContent,\n  leftBottomContent,\n  containerClass = "bg-gradient-to-r from-blue-800 via-blue-950 to-slate-950 border border-white/5 shadow-2xl",\n  showScrollHint = false,\n  scrollTargetId = "module-content",\n  onSearch,\n  searchPlaceholder = "Ara...",\n  variant = \'default\',\n  dashboardSelector,\n  dashboardStats\n}: ModuleBannerProps) {\n  const isCompact = variant === \'compact\';\n  const isDashboard = variant === \'dashboard\';\n\n  const titleRef = useRef<HTMLHeadingElement>(null);\n\n  // Collapsible Banner Hook (Öneri 1)\n  const [isBannerCollapsed, setIsBannerCollapsed] = useState(false);\n  useEffect(() => {\n    const saved = localStorage.getItem(`banner_collapsed_${title}`);\n    if (saved === "true") {\n      setIsBannerCollapsed(true);\n    }\n  }, [title]);\n\n  const toggleBannerCollapse = () => {\n    const nextState = !isBannerCollapsed;\n    setIsBannerCollapsed(nextState);\n    localStorage.setItem(`banner_collapsed_${title}`, nextState.toString());\n  };';

if (bannerContent.includes(componentDecl)) {
  bannerContent = bannerContent.replace(componentDecl, componentDeclNew);
} else {
  console.log("Warning: ModuleBanner component declaration not matched exactly!");
}

// Adjust banner wrapper height and add transition class
const bannerWrapper = '  return (\n    <div className={clsx(\n      "relative rounded-3xl px-6 lg:px-8 text-white shadow-xl border border-slate-800 dark:border-white/10 group mb-4 flex flex-col overflow-visible transition-all duration-500",\n      isCompact ? "py-3 min-h-[90px] justify-center" : "py-3.5 lg:py-5 min-h-[128px] justify-center",\n      containerClass\n    )}>';

const bannerWrapperNew = '  return (\n    <div className={clsx(\n      "relative rounded-3xl px-6 lg:px-8 text-white shadow-xl border border-white/5 group mb-4 flex flex-col overflow-hidden transition-all duration-300",\n      isBannerCollapsed ? "py-2.5 min-h-[68px] justify-center" : (isCompact ? "py-3 min-h-[90px] justify-center" : "py-3.5 lg:py-5 min-h-[128px] justify-center"),\n      containerClass\n    )}>';

if (bannerContent.includes(bannerWrapper)) {
  bannerContent = bannerContent.replace(bannerWrapper, bannerWrapperNew);
} else {
  // If it already had the orange border, match that
  const bannerWrapperAlt = '  return (\n    <div className={clsx(\n      "relative rounded-3xl px-6 lg:px-8 text-white shadow-xl border border-white/5 group mb-4 flex flex-col overflow-hidden transition-all duration-300",\n      isCompact ? "py-3 min-h-[90px] justify-center" : "py-3.5 lg:py-5 min-h-[128px] justify-center",\n      containerClass\n    )}>';
  if (bannerContent.includes(bannerWrapperAlt)) {
    bannerContent = bannerContent.replace(bannerWrapperAlt, bannerWrapperNew);
  } else {
    console.log("Warning: ModuleBanner wrapper not matched exactly!");
  }
}

// Update title h1 size to be smaller/compact when collapsed
bannerContent = bannerContent.replace(
  '                  isCompact ? "text-lg md:text-xl" : "text-xl md:text-3xl"',
  '                  isBannerCollapsed ? "text-sm md:text-lg" : (isCompact ? "text-lg md:text-xl" : "text-xl md:text-3xl")'
);

// Add Collapse button next to the rightContent (or inside header row)
const headerRowRight = '          {/* Right side: Stats or RightContent */}\n          <div className="flex justify-end items-center shrink-0">\n            {isDashboard ? dashboardStats : rightContent}\n          </div>';

const headerRowRightNew = '          {/* Right side: Stats or RightContent */}\n          <div className="flex justify-end items-center shrink-0">\n            {isDashboard ? dashboardStats : rightContent}\n            \n            {/* Collapse Toggle Button (Öneri 1) */}\n            {!isDashboard && (\n              <button \n                onClick={toggleBannerCollapse}\n                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors shrink-0 ml-2"\n                title={isBannerCollapsed ? "Banner\'ı Genişlet" : "Banner\'ı Daralt"}\n              >\n                <ChevronDown className={clsx("w-4 h-4 transition-transform duration-300", !isBannerCollapsed && "rotate-180")} />\n              </button>\n            )}\n          </div>';

if (bannerContent.includes(headerRowRight)) {
  bannerContent = bannerContent.replace(headerRowRight, headerRowRightNew);
} else {
  console.log("Warning: ModuleBanner right content not matched exactly!");
}

// Hide Subtitle row when collapsed
const subtitleRow = '        {/* Subtitle Row: Aligned with Logo\'s left edge */}\n        <div className="mt-1.5 w-full max-w-full">\n          <p className={clsx(\n            "text-indigo-400 font-black italic tracking-tighter opacity-90 text-left break-words",\n            isCompact ? "text-[9px] md:text-[11px]" : "text-[11px] md:text-sm"\n          )}>\n            {subtitle}\n          </p>\n        </div>';

const subtitleRowNew = '        {/* Subtitle Row: Aligned with Logo\'s left edge */}\n        {!isBannerCollapsed && (\n          <div className="mt-1.5 w-full max-w-full">\n            <p className={clsx(\n              "text-indigo-400 font-black italic tracking-tighter opacity-90 text-left break-words",\n              isCompact ? "text-[9px] md:text-[11px]" : "text-[11px] md:text-sm"\n            )}>\n              {subtitle}\n            </p>\n          </div>\n        )}';

if (bannerContent.includes(subtitleRow)) {
  bannerContent = bannerContent.replace(subtitleRow, subtitleRowNew);
} else {
  console.log("Warning: ModuleBanner subtitle row not matched exactly!");
}

// Hide bottom search/action row when collapsed
const bottomRow = '      {!isCompact && !isDashboard && (leftBottomContent || onSearch) && (\n        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 w-full items-stretch mt-6">';

const bottomRowNew = '      {!isBannerCollapsed && !isCompact && !isDashboard && (leftBottomContent || onSearch) && (\n        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-6 w-full items-stretch mt-6">';

if (bannerContent.includes(bottomRow)) {
  bannerContent = bannerContent.replace(bottomRow, bottomRowNew);
} else {
  console.log("Warning: ModuleBanner bottom row not matched exactly!");
}

fs.writeFileSync(bannerPath, bannerContent, 'utf8');
console.log('ModuleBanner.tsx successfully updated!');
