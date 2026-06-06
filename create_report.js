const fs = require('fs');

const content = `
import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Building2, Tags, Users } from "lucide-react";

export default async function CompanyDepartmentsReport() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    redirect("/panel");
  }

  const tenants = await prisma.tenant.findMany({
    include: {
      departments: true,
      positions: true,
      _count: {
        select: { employees: true }
      }
    },
    orderBy: { name: "asc" }
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-slate-800">Þirket Departman ve Unvan Raporu</h1>
        <p className="text-sm text-slate-500 mt-1">Sistemdeki tüm firmalarýn kullandýklarý özel departman ve unvan yapýlarý.</p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500 font-bold border-b">
            <tr>
              <th className="p-4">Þirket Adý</th>
              <th className="p-4">Çalýþan</th>
              <th className="p-4">Özel Departmanlar</th>
              <th className="p-4">Özel Unvanlar</th>
              <th className="p-4">Durum</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tenants.map(tenant => {
              const hasCustomDepts = tenant.departments.length > 0;
              const hasCustomPos = tenant.positions.length > 0;
              return (
                <tr key={tenant.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-bold text-slate-800 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center"><Building2 className="w-4 h-4"/></div>
                    {tenant.name}
                  </td>
                  <td className="p-4"><div className="flex items-center gap-2"><Users className="w-4 h-4 text-slate-400"/> {tenant._count.employees}</div></td>
                  <td className="p-4">
                    {hasCustomDepts ? (
                      <div className="flex flex-wrap gap-1">
                        {tenant.departments.map(d => <span key={d.id} className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-medium">{d.name}</span>)}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">Süper Admin Varsayýlaný</span>
                    )}
                  </td>
                  <td className="p-4">
                    {hasCustomPos ? (
                      <div className="flex flex-wrap gap-1">
                        {tenant.positions.map(p => <span key={p.id} className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded-md text-xs font-medium">{p.name}</span>)}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">Süper Admin Varsayýlaný</span>
                    )}
                  </td>
                  <td className="p-4">
                    {hasCustomDepts || hasCustomPos ? <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold">Özelleþtirilmiþ</span> : <span className="px-2 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-bold">Standart</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
`;

fs.mkdirSync('src/app/panel/reports/company-departments', { recursive: true });
fs.writeFileSync('src/app/panel/reports/company-departments/page.tsx', content);
console.log('Report page created successfully.');
