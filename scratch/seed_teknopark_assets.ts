
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Teknopark assets...");

  // 1. Find or Create Teknopark Tenant
  let tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "Tekno" } }
  });

  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Tekno Park A.Ş.",
        domain: "teknopark.com",
        plan: "ENTERPRISE",
        status: "ACTIVE"
      }
    });
  }

  const tenantId = tenant.id;

  // Cleanup existing assets for this tenant to ensure exact 120
  await prisma.asset.deleteMany({ where: { tenantId } });

  // 2. Ensure we have 26 employees
  let employees = await prisma.employee.findMany({
    where: { tenantId }
  });

  if (employees.length < 26) {
    const needed = 26 - employees.length;
    const firstNames = ["Ahmet", "Mehmet", "Ayşe", "Fatma", "Can", "Ece", "Murat", "Selin", "Burak", "Deniz", "Emre", "Gizem", "Hakan", "İrem", "Kaan", "Lale", "Mert", "Nil", "Onur", "Pelin", "Rıza", "Seda", "Tolga", "Umut", "Volkan", "Zeynep"];
    const lastNames = ["Yılmaz", "Kaya", "Demir", "Çelik", "Yıldız", "Aydın", "Öztürk", "Arslan", "Doğan", "Kılıç", "Çetin", "Aksoy", "Özdemir", "Koç", "Kurt", "Özcan", "Şahin", "Güneş", "Gül", "Avcı", "Polat", "Özkan", "Taş", "Can", "Yavuz", "Uzun"];

    for (let i = 0; i < needed; i++) {
      const emp = await prisma.employee.create({
        data: {
          tenantId,
          firstName: firstNames[i % 26],
          lastName: lastNames[i % 26],
          email: `emp${i}_${tenantId}@teknopark.com`,
          department: "IT",
          title: "Yazılım Geliştirici",
          employmentStatus: "ACTIVE"
        }
      });
      employees.push(emp);
    }
  }

  // 3. Create 120 Assets
  const assetTypes = [
    { name: "MacBook Pro 14\" M3", category: "Laptop", price: 75000, img: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800" },
    { name: "MacBook Air 13\" M2", category: "Laptop", price: 45000, img: "https://images.unsplash.com/photo-1611186871348-b1ec696e5237?w=800" },
    { name: "Dell XPS 15", category: "Laptop", price: 65000, img: "https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800" },
    { name: "Lenovo ThinkPad X1 Carbon", category: "Laptop", price: 58000, img: "https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=800" },
    { name: "iPhone 15 Pro", category: "Telefon", price: 62000, img: "https://images.unsplash.com/photo-1695048133142-1a20484d256e?w=800" },
    { name: "iPhone 14", category: "Telefon", price: 38000, img: "https://images.unsplash.com/photo-1663499482523-1c0c1bae4ce1?w=800" },
    { name: "Samsung Galaxy S24 Ultra", category: "Telefon", price: 68000, img: "https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=800" },
    { name: "iPad Pro 11\"", category: "Tablet", price: 32000, img: "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800" },
    { name: "Dell 27\" 4K Monitör", category: "Monitör", price: 12000, img: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800" },
    { name: "Logitech MX Master 3S", category: "Aksesuar", price: 3500, img: "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=800" },
    { name: "Apple Magic Keyboard", category: "Aksesuar", price: 4200, img: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800" },
    { name: "Herman Miller Sayl Koltuk", category: "Mobilya", price: 28000, img: "https://images.unsplash.com/photo-1505797149-43b007664a3d?w=800" },
  ];

  console.log(`Generating 120 assets for ${employees.length} employees...`);

  for (let i = 0; i < 120; i++) {
    const type = assetTypes[i % assetTypes.length];
    const employee = i < 26 ? employees[i] : null; 
    
    await prisma.asset.create({
      data: {
        tenantId,
        name: type.name,
        category: type.category,
        serialNumber: `SN-${Math.random().toString(36).substring(2, 10).toUpperCase()}`,
        condition: i % 5 === 0 ? "Yeni" : "İyi",
        purchasePrice: type.price,
        status: employee ? "ASSIGNED" : "AVAILABLE",
        employeeId: employee ? employee.id : null,
        assignedAt: employee ? new Date() : null,
        images: JSON.stringify([type.img])
      }
    });
  }

  console.log("Seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
