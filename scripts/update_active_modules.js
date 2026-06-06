import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  console.log("Migration basladi: Tum sirketlerin aktif modullerine meetings, training_needs ve procedures modulleri ekleniyor...");
  const tenants = await prisma.tenant.findMany();
  
  for (const tenant of tenants) {
    let activeModules = [];
    try {
      activeModules = JSON.parse(tenant.activeModules || "[]");
    } catch (e) {
      activeModules = [];
    }
    
    let updated = false;
    const requiredModules = ["meetings", "training_needs", "procedures"];
    
    for (const mod of requiredModules) {
      if (!activeModules.includes(mod)) {
        activeModules.push(mod);
        updated = true;
      }
    }
    
    if (updated) {
      await prisma.tenant.update({
        where: { id: tenant.id },
        data: {
          activeModules: JSON.stringify(activeModules)
        }
      });
      console.log(`Guncellendi: ${tenant.name} -> ${JSON.stringify(activeModules)}`);
    } else {
      console.log(`Zaten guncel: ${tenant.name}`);
    }
  }
  
  console.log("Migration basariyla tamamlandi.");
}

main()
  .catch((err) => {
    console.error("Hata:", err);
  })
  .finally(() => prisma.$disconnect());