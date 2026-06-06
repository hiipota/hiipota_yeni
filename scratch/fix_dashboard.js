const fs = require('fs');

function fixPage() {
  let page = fs.readFileSync('src/app/panel/page.tsx', 'latin1');
  
  const replacements = [
    [/S.STEM .ZET./g, 'SÝSTEM ÖZETÝ'],
    [/irket genelinde/g, 'þirket genelinde'],
    [/personel y.netiliyor/g, 'personel yönetiliyor'],
    [/Bug.n her .ey kontrol alt.nda/g, 'Bugün her þey kontrol altýnda'],
    [/.letmenizin nabz.n. buradan/g, 'Ýþletmenizin nabzýný buradan'],
    [/Eksik Evraklar.m/g, 'Eksik Evraklarým'],
    [/Tamamlanmal.\?/g, 'Tamamlanmalý'],
    [/Zimmet Y.netimi/g, 'Zimmet Yönetimi'],
    [/Bo.ta/g, 'Boþta'],
    [/Anl.k Aktif Kullan.c./g, 'Anlýk Aktif Kullanýcý'],
    [/.irketinizdeki Aktifler/g, 'Þirketinizdeki Aktifler'],
    [/Genel Ba.ar./g, 'Genel Baþarý'],
    [/Okunmam. Mesaj/g, 'Okunmamýþ Mesaj'],
    [/Veritaban. Boyutu/g, 'Veritabaný Boyutu']
  ];
  
  for(const [regex, replacement] of replacements) {
    page = page.replace(regex, replacement);
  }
  
  page = page.replace(/data: latestEmployees\.map\([\s\S]*?\)\s*\}/g, 'extraParams: selectedTenantId ? { tenantId: selectedTenantId } : {} }');
  page = page.replace(/data: latestAssets\.map\([\s\S]*?\)\s*\}/g, 'extraParams: selectedTenantId ? { tenantId: selectedTenantId } : {} }');
  page = page.replace(/data: latestAnnouncements\.map\([\s\S]*?\)\s*\}/g, 'extraParams: selectedTenantId ? { tenantId: selectedTenantId } : {} }');

  fs.writeFileSync('src/app/panel/page.tsx', page, 'utf8');
}

function fixStats() {
  let stats = fs.readFileSync('src/components/DashboardStats.tsx', 'latin1');
  
  const replacements = [
    [/\.RKET .SM./g, 'ÞÝRKET ÝSMÝ'],
    [/T.R/g, 'TÜR'],
    [/Z.MMETL. PERSONEL/g, 'ZÝMMETLÝ PERSONEL'],
    [/D.NEM/g, 'DÖNEM'],
    [/BA.LIK/g, 'BAÞLIK'],
    [/\.NCEL.K/g, 'ÖNCELÝK'],
    [/D..K/g, 'DÜÞÜK'],
    [/Onayland./g, 'Onaylandý'],
    [/.ncelemede/g, 'Ýncelemede'],
    [/Veri G.venli.i Aktif/g, 'Veri Güvenliði Aktif'],
    [/TAM SAYFAYA G.T/g, 'TAM SAYFAYA GÝT'],
    [/STRATEJ.K ANAL.Z RAPORU/g, 'STRATEJÝK ANALÝZ RAPORU']
  ];
  
  for(const [regex, replacement] of replacements) {
    stats = stats.replace(regex, replacement);
  }
  
  stats = stats.replace(/if \(\!isAssets && \!isReport\)/g, 'if (!isReport)');
  
  fs.writeFileSync('src/components/DashboardStats.tsx', stats, 'utf8');
}

fixPage();
fixStats();
console.log('Fixes applied successfully');
