import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  const employees = await prisma.employee.findMany({
    take: 26,
    select: { id: true, tenantId: true }
  });

  if (employees.length === 0) {
    console.log("No employees found. Seed employees first.");
    return;
  }

  const categories = [
    { name: "Laptop", names: ["MacBook Pro 16\"", "MacBook Air M2", "Dell XPS 15", "Lenovo ThinkPad X1", "HP Spectre x360"], icon: "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&q=80" },
    { name: "Telefon", names: ["iPhone 15 Pro", "Samsung Galaxy S24 Ultra", "Google Pixel 8", "iPhone 14", "Xiaomi 13 Pro"], icon: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80" },
    { name: "Tablet", names: ["iPad Pro 12.9\"", "Samsung Galaxy Tab S9", "Microsoft Surface Pro 9", "iPad Mini"], icon: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&q=80" },
    { name: "Monitör", names: ["Dell UltraSharp 27\"", "LG UltraFine 5K", "Samsung Odyssey G7", "ASUS ProArt 32\""], icon: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=400&q=80" },
    { name: "Araç", names: ["Tesla Model 3", "BMW i4", "Volkswagen ID.4", "Audi Q4 e-tron"], icon: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=400&q=80" },
    { name: "Masaüstü PC", names: ["iMac 24\"", "Mac Studio", "HP Z2 Mini G9", "Custom Workstation i9"], icon: "https://images.unsplash.com/photo-1547082299-de196ea013d6?w=400&q=80" },
    { name: "Kulaklık", names: ["AirPods Max", "Sony WH-1000XM5", "Bose QC45", "Sennheiser Momentum 4"], icon: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80" },
    { name: "Yazıcı", names: ["HP LaserJet Enterprise", "Canon imageCLASS", "Epson EcoTank"], icon: "https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=400&q=80" }
  ];

  const statuses = ["AVAILABLE", "ASSIGNED", "UNDER_REPAIR", "PERT"];
  const conditions = ["Yeni", "İyi", "Kullanılmış", "Eski"];

  console.log("Cleaning up old assets...");
  await prisma.asset.deleteMany({});

  console.log("Seeding 100 assets...");
  for (let i = 0; i < 100; i++) {
    const cat = categories[Math.floor(Math.random() * categories.length)];
    const name = cat.names[Math.floor(Math.random() * cat.names.length)];
    const status = i < 70 ? "ASSIGNED" : statuses[Math.floor(Math.random() * statuses.length)];
    
    let emp = null;
    if (status === "ASSIGNED") {
      emp = employees[Math.floor(Math.random() * employees.length)];
    }

    const tenantId = emp?.tenantId || employees[0].tenantId;

    await prisma.asset.create({
      data: {
        tenantId,
        employeeId: emp?.id || null,
        name,
        category: cat.name,
        serialNumber: `SN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        status,
        condition: conditions[Math.floor(Math.random() * conditions.length)],
        images: JSON.stringify([cat.icon]),
        purchasePrice: Math.floor(Math.random() * 50000) + 1000,
        assignedAt: status === "ASSIGNED" ? new Date() : null,
        pertReason: status === "PERT" ? "Ekran kırık, anakart arızalı" : null
      }
    });
  }

  console.log("Seeding completed!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
