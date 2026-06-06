const fs = require('fs');
const path = require('path');

// 1. DashboardStats.tsx güncellemesi
const statsPath = path.join(__dirname, '../src/components/DashboardStats.tsx');
let statsContent = fs.readFileSync(statsPath, 'utf8');

// Normalizing all line endings to \n to avoid issues
statsContent = statsContent.replace(/\r\n/g, '\n');

const targetTable = '<DynamicTable \n' +
'                    apiEndpoint={expandedStat.apiEndpoint || ""}\n' + 
'                    columns={expandedStat.columns || getTableColumns(expandedStat.id)}\n' +
'                    initialData={expandedStat.data}\n' +
'                    tableName={`dash_inline_${expandedStat.id}`}\n' +
'                    isSuperAdmin={isSuperAdmin}\n' +
'                  />';

const replacementTable = '<DynamicTable \n' +
'                    key={expandedStat.id}\n' +
'                    apiEndpoint={expandedStat.apiEndpoint || ""}\n' + 
'                    columns={expandedStat.columns || getTableColumns(expandedStat.id)}\n' +
'                    initialData={expandedStat.data}\n' +
'                    tableName={`dash_inline_${expandedStat.id}`}\n' +
'                    isSuperAdmin={isSuperAdmin}\n' +
'                  />';

if (statsContent.includes(targetTable)) {
  statsContent = statsContent.replace(targetTable, replacementTable);
  console.log('DashboardStats.tsx tablosuna key propu eklendi.');
} else {
  // Let us try a more general replacement
  const searchPattern = 'initialData={expandedStat.data}';
  const replacePattern = 'key={expandedStat.id}\n                    initialData={expandedStat.data}';
  
  // check if key already exists to prevent duplicate
  if (statsContent.includes(searchPattern) && !statsContent.includes('key={expandedStat.id}')) {
    statsContent = statsContent.replace(searchPattern, replacePattern);
    console.log('DashboardStats.tsx tablosuna key propu eklendi (fallback).');
  } else {
    console.log('DashboardStats.tsx zaten güncel veya hedef desen bulunamadı.');
  }
}
fs.writeFileSync(statsPath, statsContent, 'utf8');

// 2. src/app/panel/page.tsx güncellemesi
const pagePath = path.join(__dirname, '../src/app/panel/page.tsx');
let pageContent = fs.readFileSync(pagePath, 'utf8');

pageContent = pageContent.replace(/\r\n/g, '\n');

// replace employees card
pageContent = pageContent.replace(
  /: \{ id: 'employees', title: "Personel", value: empCount, subtitle: `\${activeCount} Aktif, \${passiveCount} Pasif`, icon: <Users className="w-6 h-6" \/>, colorClass: "bg-indigo-600", detailType: 'table', apiEndpoint: "\/api\/employees", detailPageUrl: isSuperAdmin \? "\/panel\/employees\?all=true&status=ALL" : "\/panel\/employees", data: latestEmployees\.map\([\s\S]*?\}\) \}/g,
  ': { id: \'employees\', title: "Personel", value: empCount, subtitle: `\${activeCount} Aktif, \${passiveCount} Pasif`, icon: <Users className="w-6 h-6" />, colorClass: "bg-indigo-600", detailType: \'table\', apiEndpoint: "/api/employees", detailPageUrl: isSuperAdmin ? "/panel/employees?all=true&status=ALL" : "/panel/employees" }'
);

// replace assets card
pageContent = pageContent.replace(
  /\{ id: "assets", title: "Zimmet Ynetimi", value: assetCount, subtitle: "TOPLAM VARLIK", icon: <Package className="w-6 h-6" \/>, colorClass: "bg-purple-600", detailType: 'table', apiEndpoint: "\/api\/assets", detailPageUrl: "\/panel\/assets", data: latestAssets\.map\([\s\S]*?\}\) \}/g,
  '{ id: "assets", title: "Zimmet Yönetimi", value: assetCount, subtitle: "TOPLAM VARLIK", icon: <Package className="w-6 h-6" />, colorClass: "bg-purple-600", detailType: \'table\', apiEndpoint: "/api/assets", detailPageUrl: "/panel/assets" }'
);

// activeUsers ve performance kartı bozuk karakterleri
pageContent = pageContent.replace(/Anlk Aktif Kullanc/g, "Anlık Aktif Kullanıcı");
pageContent = pageContent.replace(/irketinizdeki Aktifler/g, "Şirketinizdeki Aktifler");
pageContent = pageContent.replace(/Genel Baar/g, "Genel Başarı");
pageContent = pageContent.replace(/Eksik Evraklarm/g, "Eksik Evraklarım");
pageContent = pageContent.replace(/Eksik Evraklar\?m/g, "Eksik Evraklarım");
pageContent = pageContent.replace(/Tamamlanmalı/g, "Tamamlanmalı");
pageContent = pageContent.replace(/Tamamlanmal\?/g, "Tamamlanmalı");
pageContent = pageContent.replace(/Bota/g, "Boşta");
pageContent = pageContent.replace(/Zimmet Ynetimi/g, "Zimmet Yönetimi");

// announcements kartı
pageContent = pageContent.replace(
  /\{ id: 'announcements', title: "Duyurular", value: unreadAnns, subtitle: "Okunmam Mesaj", icon: <Megaphone className="w-6 h-6" \/>, colorClass: "bg-amber-500", detailType: 'table', apiEndpoint: "\/api\/announcements", detailPageUrl: "\/panel\/announcements", data: latestAnnouncements\.map\([\s\S]*?\}\) \}/g,
  '{ id: \'announcements\', title: "Duyurular", value: unreadAnns, subtitle: "Okunmamış Mesaj", icon: <Megaphone className="w-6 h-6" />, colorClass: "bg-amber-500", detailType: \'table\', apiEndpoint: "/api/announcements?unread=true", detailPageUrl: "/panel/announcements" }'
);

fs.writeFileSync(pagePath, pageContent, 'utf8');
console.log('page.tsx başarıyla güncellendi.');
