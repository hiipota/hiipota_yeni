const fs = require('fs');
let content = fs.readFileSync('src/app/panel/admin/tenants/page.tsx', 'utf8');

// 1. Fix the syntax error in backups
content = content.replace('<ShieldX, CreditCard className="w-3.5 h-3.5" />', '<ShieldX className="w-3.5 h-3.5" />');

// 2. Add handleOpenBilling function inside the component
const funcStr = `
  const handleOpenBilling = async (tenantId: string, currentSettingsJson: string | null) => {
    try {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      
      let settings = {};
      if (currentSettingsJson) {
        try { settings = JSON.parse(currentSettingsJson); } catch(e) {}
      }
      settings.billingVisibleUntil = d.toISOString();
      
      const res = await fetch(\`/api/admin/tenants?id=\${tenantId}\`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_settings",
          payload: { settingsJson: JSON.stringify(settings) }
        })
      });
      
      if (res.ok) {
        alert("Abonelik ekranı bu şirket için 7 günlüğüne açıldı!");
        fetchTenants(); // Yenile
      } else {
        alert("Hata oluştu.");
      }
    } catch(err) {
      console.error(err);
    }
  };
`;

if (!content.includes('handleOpenBilling')) {
  // find a good place to insert, e.g. after handleDelete
  const delIdx = content.indexOf('const handleDelete = async');
  if (delIdx !== -1) {
    content = content.substring(0, delIdx) + funcStr + '\n  ' + content.substring(delIdx);
  }
}

// 3. Inject the CreditCard button into the rows (grid and table)
// Grid View Action Buttons
const gridActionRegex = /<button\s+onClick=\{\(\) => setDeleteConfirm\(tenant\.id\)\}\s+className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"\s+title="Sil"\s*>\s*<Trash2 className="w-4 h-4" \/>\s*<\/button>/g;

content = content.replace(gridActionRegex, (match) => {
  return `<button onClick={() => handleOpenBilling(tenant.id, tenant.settingsJson)} className="p-2 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors" title="Abonelik Yetkisi Ver (7 Gün)"> <CreditCard className="w-4 h-4" /> </button>\n` + match;
});

// Table View Action Buttons
const tableActionRegex = /<button\s+onClick=\{\(\) => setDeleteConfirm\(tenant\.id\)\}\s+className="p-1\.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"\s+title="Sil"\s*>\s*<Trash2 className="w-4 h-4" \/>\s*<\/button>/g;

content = content.replace(tableActionRegex, (match) => {
  return `<button onClick={() => handleOpenBilling(tenant.id, tenant.settingsJson)} className="p-1.5 text-slate-400 hover:text-indigo-500 hover:bg-indigo-50 rounded-lg transition-colors" title="Abonelik Yetkisi Ver (7 Gün)"> <CreditCard className="w-4 h-4" /> </button>\n` + match;
});

fs.writeFileSync('src/app/panel/admin/tenants/page.tsx', content, 'utf8');
console.log('Tenants page successfully updated with billing button!');
