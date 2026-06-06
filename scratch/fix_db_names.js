const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const nameMap = {
  // First names
  "Gkhan": "Gökhan",
  "Bra": "Büşra",
  // Last names
  "Ylmaz": "Yılmaz",
  "ahin": "Şahin",
  "elik": "Çelik",
  "Yldz": "Yıldız",
  "ztrk": "Öztürk",
  "Ko": "Koç",
  "Aydn": "Aydın"
};

function fixText(text) {
  if (!text) return text;
  let fixed = text;
  for (const [bad, good] of Object.entries(nameMap)) {
    fixed = fixed.replace(new RegExp(bad, 'g'), good);
  }
  return fixed;
}

async function main() {
  console.log("Düzeltme işlemi başlıyor...");

  // 1. Employees düzeltme
  const employees = await prisma.employee.findMany();
  let empFixedCount = 0;
  for (const emp of employees) {
    const fixedFirst = fixText(emp.firstName);
    const fixedLast = fixText(emp.lastName);
    
    if (fixedFirst !== emp.firstName || fixedLast !== emp.lastName) {
      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          firstName: fixedFirst,
          lastName: fixedLast
        }
      });
      empFixedCount++;
    }
  }
  console.log(`${empFixedCount} personel kaydı düzeltildi.`);

  // 2. Users düzeltme
  const users = await prisma.user.findMany();
  let userFixedCount = 0;
  for (const usr of users) {
    const fixedFirst = fixText(usr.firstName);
    const fixedLast = fixText(usr.lastName);
    
    if (fixedFirst !== usr.firstName || fixedLast !== usr.lastName) {
      await prisma.user.update({
        where: { id: usr.id },
        data: {
          firstName: fixedFirst,
          lastName: fixedLast
        }
      });
      userFixedCount++;
    }
  }
  console.log(`${userFixedCount} kullanıcı kaydı düzeltildi.`);

  // 3. SUPER_ADMIN için Employee kaydı oluşturma
  const superAdmins = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN" }
  });

  for (const sa of superAdmins) {
    const existingEmp = await prisma.employee.findFirst({
      where: { userId: sa.id }
    });

    if (!existingEmp) {
      console.log(`Süper Admin (${sa.email}) için Employee kaydı oluşturuluyor...`);
      
      const tenantId = sa.tenantId || (await prisma.tenant.findFirst())?.id;
      if (!tenantId) {
        console.error("Hata: Tenant bulunamadı.");
        continue;
      }

      const maxEmp = await prisma.employee.findFirst({
        orderBy: { systemCode: 'desc' }
      });
      const nextCode = (maxEmp?.systemCode || 1000) + 1;

      await prisma.employee.create({
        data: {
          systemCode: nextCode,
          tenantId: tenantId,
          firstName: sa.firstName || "Root",
          lastName: sa.lastName || "User",
          email: sa.email || "root@hiipota.com",
          userId: sa.id,
          employmentStatus: "ACTIVE",
          photoUrl: sa.photoUrl || "https://i.pravatar.cc/150?img=16",
          title: "Süper Admin",
          department: "Yönetim"
        }
      });

      await prisma.user.update({
        where: { id: sa.id },
        data: { isAlsoEmployee: true }
      });

      console.log(`Süper Admin (${sa.email}) için Employee kaydı başarıyla oluşturuldu. SystemCode: ${nextCode}`);
    }
  }

  console.log("İşlem tamamlandı.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
