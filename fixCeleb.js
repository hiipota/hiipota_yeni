const fs = require('fs');

const content = `import { prisma } from "@/lib/prisma";
import Image from "next/image";
import { clsx } from "clsx";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function CelebrationList({ tenantId }: { tenantId: string | null | undefined }) {
  const session = await getServerSession(authOptions);
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  if (!tenantId && !isSuperAdmin) return null;

  let hcSettings = { showBirthdays: true, showAnniversaries: true };
  if (tenantId) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { settingsJson: true }
    });
    const settings = JSON.parse(tenant?.settingsJson || "{}");
    hcSettings = settings.happinessCorner || hcSettings;
  }

  if (!hcSettings.showBirthdays && !hcSettings.showAnniversaries) return null;

  const whereClause: any = { employmentStatus: "ACTIVE" };
  if (tenantId) whereClause.tenantId = tenantId;

  const employees = await prisma.employee.findMany({
    where: whereClause,
    select: { firstName: true, lastName: true, birthDate: true, hireDate: true, photoUrl: true, tenant: { select: { name: true } } }
  });

  const now = new Date();
  const currentMonth = now.getMonth();
  const currentDay = now.getDate();

  const celebrations = employees.flatMap((emp: any) => {
    const items = [];
    if (hcSettings.showBirthdays && emp.birthDate && emp.birthDate.getMonth() === currentMonth) {
      items.push({ type: 'BIRTHDAY', name: \`\${emp.firstName || ''} \${emp.lastName || ''}\`.trim(), day: emp.birthDate.getDate(), photo: emp.photoUrl, tenantName: emp.tenant?.name });
    }
    const refDate = emp.hireDate;
    if (hcSettings.showAnniversaries && refDate && refDate.getMonth() === currentMonth) {
      const years = now.getFullYear() - refDate.getFullYear();
      if (years > 0) items.push({ type: 'ANNIVERSARY', name: \`\${emp.firstName || ''} \${emp.lastName || ''}\`.trim(), day: refDate.getDate(), years, photo: emp.photoUrl, tenantName: emp.tenant?.name });
    }
    return items;
  }).sort((a: any, b: any) => a.day - b.day);

  return (
    <div className="bg-white dark:bg-slate-900/50 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 shadow-sm h-full group">
      <h3 className="text-[10px] font-black text-indigo-500 mb-6 uppercase tracking-[0.2em] italic flex items-center gap-2">
        <span className="group-hover:animate-bounce">🎊</span> Mutluluk Köşesi
      </h3>
      {celebrations.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 opacity-40">
           <p className="text-[10px] text-slate-400 font-black uppercase italic tracking-widest text-center">Bu ay kutlama yok</p>
        </div>
      ) : (
        <div className="space-y-3">
          {celebrations.map((c: any, i: number) => (
            <div key={i} className={clsx(
              "flex items-center gap-2.5 p-2 rounded-2xl border transition-all duration-300",
              c.day === currentDay 
                ? "bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 border-transparent scale-[1.02]" 
                : "bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/5 hover:border-indigo-500/30"
            )}>
              {c.photo ? (
                <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-white/20 shadow-md">
                  <img src={c.photo} className="w-full h-full object-cover" alt={c.name} />
                </div>
              ) : (
                <div className={clsx(
                  "w-8 h-8 rounded-lg flex items-center justify-center text-[10px] font-black uppercase shrink-0 border shadow-md",
                  c.day === currentDay ? "bg-white/20 border-white/20 text-white" : "bg-indigo-50 text-indigo-500 border-indigo-100"
                )}>
                  {c.name ? c.name[0] : "?"}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className={clsx("text-[10px] font-black leading-none italic truncate", c.day === currentDay ? "text-white" : "text-slate-900 dark:text-white")}>{c.name}</p>
                  <span className={clsx("text-[8px] font-black uppercase italic whitespace-nowrap ml-2", c.day === currentDay ? "text-white/70" : "text-slate-400")}>
                    {c.day} {new Date(2000, currentMonth, 1).toLocaleDateString('tr-TR', { month: 'short' })}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <p className={clsx("text-[8px] font-black uppercase italic truncate", c.day === currentDay ? "text-indigo-200" : "text-indigo-500")}>
                    {c.type === 'BIRTHDAY' ? '🎂 Doğum Günü' : \`🎖️ \${c.years}. Yıl Dönümü\`}
                  </p>
                  {isSuperAdmin && c.tenantName && (
                    <p className={clsx("text-[7px] font-black uppercase italic truncate max-w-[90px] text-right", c.day === currentDay ? "text-white/80" : "text-slate-400")}>
                      🏢 {c.tenantName}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}`;

fs.writeFileSync('src/app/panel/dashboard/components/CelebrationList.tsx', content, 'utf8');
console.log("CelebrationList güncellendi!");
