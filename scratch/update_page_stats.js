const fs = require('fs');
const path = require('path');

const pagePath = path.join(__dirname, '../src/app/panel/page.tsx');
let pageContent = fs.readFileSync(pagePath, 'utf8');

// normalizing newlines
pageContent = pageContent.replace(/\r\n/g, '\n');

const statsPattern = /stats=\{\[\s*isEmployee[\s\S]*?\n\s*\]\}/g;

const newStats = `stats={[
          isEmployee ? { id: 'onboarding', title: "Eksik Evraklarım", value: missingDocsCount, subtitle: missingDocsCount > 0 ? "Tamamlanmalı" : "Hepsi Tamam", icon: <FileWarning className="w-6 h-6" />, colorClass: "bg-rose-500", detailType: 'table', detailPageUrl: "/panel/onboarding/tracking" } 
          : { id: 'employees', title: "Personel", value: empCount, subtitle: \`\${activeCount} Aktif, \${passiveCount} Pasif\`, icon: <Users className="w-6 h-6" />, colorClass: "bg-indigo-600", detailType: 'table', apiEndpoint: "/api/employees", detailPageUrl: isSuperAdmin ? "/panel/employees?all=true&status=ALL" : "/panel/employees" },
          { id: "assets", title: "Zimmet Yönetimi", value: assetCount, subtitle: "TOPLAM VARLIK", icon: <Package className="w-6 h-6" />, colorClass: "bg-purple-600", detailType: 'table', apiEndpoint: "/api/assets", detailPageUrl: "/panel/assets" },
          (isSuperAdmin || isAdmin) ? { id: 'activeUsers', title: "Sistemdekiler", value: activeUsersCount, subtitle: isSuperAdmin ? "Anlık Aktif Kullanıcı" : "Şirketinizdeki Aktifler", icon: <Users className="w-6 h-6" />, colorClass: "bg-emerald-500", detailType: 'custom', detailPageUrl: "/panel/admin/active-sessions" } 
          : { id: 'performance', title: "Performans", value: \`%\${perf}\`, subtitle: "Genel Başarı", icon: <Activity className="w-6 h-6" />, colorClass: "bg-emerald-500", detailType: 'performance', perfValue: perf, detailPageUrl: "/panel/performance" },
          { id: 'announcements', title: "Duyurular", value: unreadAnns, subtitle: "Okunmamış Mesaj", icon: <Megaphone className="w-6 h-6" />, colorClass: "bg-amber-500", detailType: 'table', apiEndpoint: "/api/announcements?unread=true", detailPageUrl: "/panel/announcements" }
        ]}`;

if (statsPattern.test(pageContent)) {
  pageContent = pageContent.replace(statsPattern, newStats);
  console.log('page.tsx stats bloğu başarıyla güncellendi.');
} else {
  console.error('Hata: page.tsx içinde stats bloğu bulunamadı.');
}

fs.writeFileSync(pagePath, pageContent, 'utf8');
