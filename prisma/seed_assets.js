const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: "teknopark" }
  }) || await prisma.tenant.findFirst();

  if (!tenant) {
    console.log("No tenant found");
    return;
  }

  const tenantId = tenant.id;

  // 1. Create Default Asset Mail Templates (Global)
  const globalTemplates = [
    {
      type: "ASSIGNMENT",
      subject: "Zimmet Ataması: {{assetName}}",
      body: "Sayın {{employeeName}},\n\n{{assetName}} (Seri No: {{serialNumber}}) adlı cihaz üzerinize zimmetlenmiştir. Lütfen dijital zimmet formunu kontrol ediniz.\n\nİyi çalışmalar."
    },
    {
      type: "RETURN",
      subject: "Zimmet İadesi: {{assetName}}",
      body: "Sayın {{employeeName}},\n\n{{assetName}} (Seri No: {{serialNumber}}) adlı cihaz başarıyla iade alınmıştır.\n\nTeşekkürler."
    },
    {
      type: "MAINTENANCE_REMINDER",
      subject: "Bakım Hatırlatması: {{assetName}}",
      body: "Sayın {{employeeName}},\n\nZimmetinizde bulunan {{assetName}} cihazının periyodik bakım tarihi yaklaşmaktadır. Lütfen IT departmanı ile iletişime geçiniz."
    }
  ];

  for (const t of globalTemplates) {
    const existing = await prisma.assetMailTemplate.findFirst({
      where: { tenantId: null, type: t.type }
    });

    if (existing) {
      await prisma.assetMailTemplate.update({
        where: { id: existing.id },
        data: t
      });
    } else {
      await prisma.assetMailTemplate.create({
        data: { ...t, tenantId: null }
      });
    }
  }

  // 2. Create Company Specific Templates (Optional Override Example)
  await prisma.assetMailTemplate.upsert({
    where: { tenantId_type: { tenantId: tenantId, type: "ASSIGNMENT" } },
    update: {
      subject: "Yeni Ekipmanınız Hazır! - {{assetName}}",
      body: "Merhaba {{employeeName}},\n\n{{brand}} {{model}} cihazınız hazırlandı ve kullanımınıza sunuldu. Keyifle kullanmanızı dileriz.\n\nSaygılarımızla,\nTeknopark IT Ekibi"
    },
    create: {
      tenantId: tenantId,
      type: "ASSIGNMENT",
      subject: "Yeni Ekipmanınız Hazır! - {{assetName}}",
      body: "Merhaba {{employeeName}},\n\n{{brand}} {{model}} cihazınız hazırlandı ve kullanımınıza sunuldu. Keyifle kullanmanızı dileriz.\n\nSaygılarımızla,\nTeknopark IT Ekibi"
    }
  });

  // 3. Find Melis and other employees
  const melis = await prisma.employee.findUnique({ where: { email: "melis.yilmaz@teknopark.com" } });
  const can = await prisma.employee.findUnique({ where: { email: "can.ozturk@teknopark.com" } });

  if (!melis) {
    console.log("Melis Yılmaz not found, skipping asset assignment");
    return;
  }

  // 4. Create Realistic Assets
  const assetsData = [
    {
      name: "MacBook Pro 16\"",
      brand: "Apple",
      model: "M3 Max 64GB",
      category: "Laptop",
      serialNumber: "APL-MBP-2024-X1",
      status: "ASSIGNED",
      condition: "Sıfır Ayarında",
      specifications: JSON.stringify({ cpu: "M3 Max", ram: "64GB", storage: "2TB SSD" }),
      employeeId: melis.id,
      assignedAt: new Date("2024-01-15"),
      warrantyExpiry: new Date("2026-01-15"),
      nextMaintenance: new Date("2024-12-15"),
      costCenter: "Ar-Ge / Yazılım",
      purchasePrice: 145000
    },
    {
      name: "Dell UltraSharp 27\"",
      brand: "Dell",
      model: "U2723QE",
      category: "Monitor",
      serialNumber: "DELL-MON-9922",
      status: "ASSIGNED",
      condition: "İyi",
      specifications: JSON.stringify({ resolution: "4K", panel: "IPS Black" }),
      employeeId: melis.id,
      assignedAt: new Date("2024-01-15"),
      warrantyExpiry: new Date("2027-01-15"),
      costCenter: "Ar-Ge / Yazılım",
      purchasePrice: 22000
    },
    {
      name: "iPhone 15 Pro",
      brand: "Apple",
      model: "15 Pro 256GB",
      category: "Mobile",
      serialNumber: "APL-IPH-8877",
      status: "ASSIGNED",
      condition: "Çiziksiz",
      employeeId: can.id,
      assignedAt: new Date("2024-03-10"),
      warrantyExpiry: new Date("2026-03-10"),
      costCenter: "Saha Ekibi",
      purchasePrice: 75000
    },
    {
      name: "Logitech MX Master 3S",
      brand: "Logitech",
      model: "MX Master 3S",
      category: "Aksesuar",
      serialNumber: "LOG-MSE-5544",
      status: "AVAILABLE",
      condition: "Sıfır",
      costCenter: "Genel Stok",
      purchasePrice: 4500
    },
    {
      name: "Lenovo ThinkPad X1",
      brand: "Lenovo",
      model: "Carbon Gen 11",
      category: "Laptop",
      serialNumber: "LEN-X1-3322",
      status: "PERT",
      condition: "Ekran Kırık - Anakart Arızalı",
      pertReason: "Sıvı teması sonrası geri dönülemez hasar.",
      costCenter: "Hurda",
      purchasePrice: 65000
    }
  ];

  for (const asset of assetsData) {
    await prisma.asset.create({
      data: { ...asset, tenantId }
    });
  }

  // 5. Create some Service Logs
  const firstAsset = await prisma.asset.findFirst({ where: { serialNumber: "APL-MBP-2024-X1" } });
  if (firstAsset) {
    await prisma.assetServiceLog.create({
      data: {
        assetId: firstAsset.id,
        type: "MAINTENANCE",
        description: "Yıllık periyodik bakım ve iç temizlik yapıldı.",
        cost: 1200,
        serviceDate: new Date("2024-06-01"),
        status: "COMPLETED"
      }
    });
  }

  console.log("Asset seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
