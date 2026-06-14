const fs = require('fs');
const path = require('path');
const p = path.join(process.cwd(), 'src/components/Sidebar.tsx');
let content = fs.readFileSync(p, 'utf8');

const oldHeader = `<div className={clsx("h-20 flex items-center shrink-0 relative", collapsed ? "justify-center" : "pl-5 pr-8")}>
        <div className="flex items-center gap-4 overflow-hidden">
          {tenantData && !isSuperAdmin ? (
            <div className="flex items-center gap-4">
              {tenantData.logoUrl ? (
                <div className="w-11 h-11 rounded-2xl overflow-hidden bg-white shrink-0 border-2 border-white/10 shadow-2xl">
                  <Image src={tenantData.logoUrl} alt="" width={44} height={44} className="w-full h-full object-contain p-1" />
                </div>
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-foreground shadow-xl shadow-indigo-500/20 font-black uppercase italic text-lg">
                  {tenantData.name?.charAt(0) || "H"}
                </div>
              )}
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="text-sm font-black text-foreground tracking-tight truncate max-w-[160px] uppercase italic leading-tight">
                    {tenantData.name}
                  </span>
                  {isSuperAdmin && (
                    <span className="text-[9px] font-black text-primary uppercase tracking-[0.2em] mt-1 opacity-80">Süper Admin</span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-foreground shadow-2xl shadow-indigo-600/40 font-black italic text-xl transform hover:rotate-3 transition-transform cursor-pointer">H</div>
              {!collapsed && (
                <span className="text-2xl font-black text-foreground tracking-tighter italic bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
                  Hiipota
                </span>
              )}
            </div>
          )}
        </div>
      </div>`;

const newHeader = `<Link 
        href="/panel"
        onClick={() => {
          if (currentPath === "/panel") {
            window.dispatchEvent(new CustomEvent('resetDashboard'));
          }
        }}
        className={clsx("h-20 flex items-center shrink-0 relative cursor-pointer hover:opacity-80 transition-opacity", collapsed ? "justify-center" : "pl-5 pr-8")}
      >
        <div className="flex items-center gap-4 overflow-hidden">
          {tenantData && !isSuperAdmin ? (
            <div className="flex items-center gap-4">
              {tenantData.logoUrl ? (
                <div className="w-11 h-11 rounded-2xl overflow-hidden bg-white shrink-0 border border-slate-200 dark:border-white/10 shadow-sm flex items-center justify-center">
                  <Image src={tenantData.logoUrl} alt="" width={44} height={44} className="w-full h-full object-contain p-1" />
                </div>
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-xl shadow-indigo-500/20 font-black uppercase italic text-lg">
                  {tenantData.name?.charAt(0) || "H"}
                </div>
              )}
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="text-sm font-black text-slate-800 dark:text-white tracking-tight truncate max-w-[160px] uppercase italic leading-tight">
                    {tenantData.name}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-xl shadow-indigo-600/40 font-black italic text-xl transform hover:rotate-3 transition-transform cursor-pointer">H</div>
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="text-2xl font-black tracking-tighter italic bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-violet-500 dark:from-white dark:to-white/60">
                    Hiipota
                  </span>
                  {isSuperAdmin && (
                    <span className="text-[9px] font-black text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.2em] mt-0.5 opacity-90">Süper Admin</span>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </Link>`;

content = content.replace(oldHeader, newHeader);

// In case line endings differ
const oldHeaderCRLF = oldHeader.replace(/\n/g, '\r\n');
if(content.indexOf(newHeader) === -1) {
  content = content.replace(oldHeaderCRLF, newHeader);
}

fs.writeFileSync(p, content, 'utf8');
console.log("Sidebar patched!");
