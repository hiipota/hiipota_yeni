const fs = require('fs');

// 1. Remove employee-fields from general settings
const settingsPath = 'src/app/panel/settings/page.tsx';
let settingsContent = fs.readFileSync(settingsPath, 'utf8');
// The array block looks like:
//  {
//    href: "/panel/settings/employee-fields",
//    icon: Users,
//    title: "Personel Alanlarý",
//    desc: "Zorunlu, opsiyonel ve gizli personel bilgilerini yapýlandýrýn",
//    color: "blue",
//    roles: ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"],
//  },
settingsContent = settingsContent.replace(/\{\s*href:\s*"\/panel\/settings\/employee-fields"[\s\S]*?\},/g, '');
fs.writeFileSync(settingsPath, settingsContent);

// 2. Add Settings Button to Employees List Page
const employeesPagePath = 'src/app/panel/employees/page.tsx';
let empContent = fs.readFileSync(employeesPagePath, 'utf8');

// I need to add a Settings2 icon to lucide-react import
if (!empContent.includes('Settings2')) {
  empContent = empContent.replace(/import\s+\{([^}]+)\}\s+from\s+"lucide-react";/, (match, p1) => {
    return `import { ${p1}, Settings2 } from "lucide-react";`;
  });
}

// Find the header buttons section where "Yeni Personel Ekle" is.
// E.g.: <button onClick={() => router.push('/panel/employees/new')} ...>
const newBtnRegex = /(<button[^>]*onClick=\{\(\)\s*=>\s*router\.push\('\/panel\/employees\/new'\)\}[^>]*>[\s\S]*?<\/button>)/;
empContent = empContent.replace(newBtnRegex, (match, newBtn) => {
  const settingsBtn = `{isSuperAdmin && (
    <button onClick={() => router.push('/panel/employees/settings/fields')} className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2.5 rounded-full font-bold text-sm transition-all flex items-center gap-2">
      <Settings2 className="w-4 h-4" /> Modül Ayarlarý
    </button>
  )}`;
  return `${settingsBtn}\n${newBtn}`;
});

fs.writeFileSync(employeesPagePath, empContent);

console.log("Pages updated successfully");
