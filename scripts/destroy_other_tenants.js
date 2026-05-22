import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const SLUGS_TO_KEEP = ["aras-tek", "yildiz-loj", "kuzey-ins", "doga-enerji", "birlik-gida", "tekno-park"];

async function main() {
  console.log("🔥 Gereksiz şirketleri ve verilerini silme işlemi başlıyor...");

  const allTenants = await prisma.tenant.findMany();
  const tenantsToDelete = allTenants.filter(t => !SLUGS_TO_KEEP.includes(t.slug));
  const tenantIds = tenantsToDelete.map(t => t.id);

  if (tenantIds.length === 0) {
    console.log("✅ Silinecek şirket bulunamadı.");
    return;
  }

  console.log(`🗑️ Silinecek şirketler: ${tenantsToDelete.map(t => t.slug).join(", ")}`);

  const allModels = Object.keys(prisma).filter(k => !k.startsWith("_") && !k.startsWith("$"));
  const excludeModels = ["tenant", "user", "consentDocument"];

  // 1. Delete from most models using tenantId
  for (const model of allModels) {
    if (excludeModels.includes(model)) continue;
    try {
      const result = await prisma[model].deleteMany({
        where: { tenantId: { in: tenantIds } }
      });
      if (result.count > 0) console.log(`- ${model} silindi: ${result.count} kayıt`);
    } catch (e) {
      // If it fails, maybe it uses sirket_id or doesn't have tenantId
    }
  }

  // 2. Handle models with sirket_id
  const sirketIdModels = ["proje", "gorevDurumu", "cmaSirketAyar", "cmaAnket"];
  for (const model of sirketIdModels) {
    try {
      const result = await prisma[model].deleteMany({
        where: { sirket_id: { in: tenantIds } }
      });
      if (result.count > 0) console.log(`- ${model} (sirket_id) silindi: ${result.count} kayıt`);
    } catch (e) {}
  }

  // 3. Delete Users (But keep SUPER_ADMIN)
  const usersDeleted = await prisma.user.deleteMany({
    where: {
      tenantId: { in: tenantIds },
      role: { not: "SUPER_ADMIN" }
    }
  });
  console.log(`- Kullanıcılar silindi: ${usersDeleted.count}`);

  // 4. Finally delete the Tenants
  const tenantsDeleted = await prisma.tenant.deleteMany({
    where: { id: { in: tenantIds } }
  });
  console.log(`✅ Şirketler silindi: ${tenantsDeleted.count}`);

  console.log("\n🚀 Temizlik tamamlandı. Sadece seçilen 6 şirket kaldı.");
}

main().catch(e => console.error(e)).finally(() => prisma.$disconnect());
