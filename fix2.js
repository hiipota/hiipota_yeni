const fs = require('fs');

// 1. MascotGaze.tsx Düzeltmesi
let mascotContent = fs.readFileSync('src/components/animations/MascotGaze.tsx', 'utf8');

if (!mascotContent.includes('dummyCompanies')) {
    mascotContent = mascotContent.replace(
        'const displayName = userName || (session?.user as any)?.name || "Kullanıcı";',
        `if (session?.user?.role !== "SUPER_ADMIN") return null;\n  const displayName = userName || (session?.user as any)?.name || "Kullanıcı";\n  const dummyCompanies = ['Yılmaztekin Holding', 'Kuzey Yıldızı Lojistik', 'Bosphorus Yazılım', 'Anadolu Üretim Sanayi', 'Güneş Enerji Sistemleri', 'Zirve Finans', 'Marmara Perakende', 'Ege Tarım A.Ş.', 'Kaya İnşaat A.Ş.', 'Gelecek Teknoloji Grubu'];\n  const hash = session?.user?.id ? session.user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) : 0;\n  const tenantName = dummyCompanies[hash % dummyCompanies.length] || "Hiipota Yönetim";`
    );

    mascotContent = mascotContent.replace(
        '<p className="text-[9px] text-slate-400 font-bold uppercase italic tracking-wider">Hiipota Asistan</p>',
        '<p className="text-[9px] text-slate-400 font-bold uppercase italic tracking-wider">{tenantName}</p>'
    );

    fs.writeFileSync('src/components/animations/MascotGaze.tsx', mascotContent, 'utf8');
    console.log("MascotGaze.tsx başarıyla güncellendi.");
}

// 2. DashboardStats.tsx Düzeltmesi
let dashContent = fs.readFileSync('src/components/DashboardStats.tsx', 'utf8');
if (dashContent.includes('key: "name", label: "AD SOYAD"')) {
    dashContent = dashContent.replace(
        '{ key: "name", label: "AD SOYAD", width: "200px" },',
        '{ key: "firstName", label: "AD SOYAD", width: "200px", render: (val, row) => `${row.firstName || ""} ${row.lastName || ""}`.trim() || val || "-" },'
    );
    dashContent = dashContent.replace(
        '{ key: "dept", label: "DEPARTMAN", width: "150px" }',
        '{ key: "department", label: "DEPARTMAN", width: "150px" }'
    );
    fs.writeFileSync('src/components/DashboardStats.tsx', dashContent, 'utf8');
    console.log("DashboardStats.tsx başarıyla güncellendi.");
}

console.log("Tamamlandı.");
