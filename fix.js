const fs = require('fs');

// 1. MascotGaze.tsx Düzeltmesi
let mascotContent = fs.readFileSync('src/components/animations/MascotGaze.tsx', 'utf8');

// Once we reverted MascotGaze it looks like the original.
if (!mascotContent.includes('const dummyCompanies')) {
    // Add super admin rule and dummy companies state
    mascotContent = mascotContent.replace(
        'const displayName = userName || (session?.user as any)?.name || "Kullanıcı";',
        'if (session?.user?.role !== "SUPER_ADMIN") return null;\n  const displayName = userName || (session?.user as any)?.name || "Kullanıcı";'
    );
    
    // Provide dummy state
    mascotContent = mascotContent.replace(
        'const initials = displayName',
        const dummyCompanies = ['Yılmaztekin Holding', 'Kuzey Yıldızı Lojistik', 'Bosphorus Yazılım', 'Anadolu Üretim Sanayi', 'Güneş Enerji Sistemleri', 'Zirve Finans', 'Marmara Perakende', 'Ege Tarım A.Ş.', 'Kaya İnşaat A.Ş.', 'Gelecek Teknoloji Grubu'];
  const [tenantName, setTenantName] = useState('Hiipota Yönetim');
  useEffect(() => {
    if (session?.user?.id) {
      const hash = session.user.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
      setTenantName(dummyCompanies[hash % dummyCompanies.length]);
    }
  }, [session]);
  
  const initials = displayName
    );

    // Replace <p> tag with tenantName
    mascotContent = mascotContent.replace(
        '<p className="text-[9px] text-slate-400 font-bold uppercase italic tracking-wider">Hiipota Asistan</p>',
        '<p className="text-[9px] text-slate-400 font-bold uppercase italic tracking-wider">{tenantName}</p>'
    );

    fs.writeFileSync('src/components/animations/MascotGaze.tsx', mascotContent, 'utf8');
    console.log("MascotGaze.tsx güncellendi.");
}

// 2. DashboardStats.tsx Düzeltmesi
let dashContent = fs.readFileSync('src/components/DashboardStats.tsx', 'utf8');
if (dashContent.includes('key: "name"')) {
    dashContent = dashContent.replace(/key: "name"/g, 'key: "firstName"');
    dashContent = dashContent.replace(/key: "dept"/g, 'key: "department"');
    fs.writeFileSync('src/components/DashboardStats.tsx', dashContent, 'utf8');
    console.log("DashboardStats.tsx güncellendi.");
}
