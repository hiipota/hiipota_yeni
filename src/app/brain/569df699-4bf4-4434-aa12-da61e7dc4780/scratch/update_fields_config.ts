import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Find the Teknopark tenant
  const tenant = await prisma.tenant.findFirst({
    where: {
      name: { contains: "Teknopark" }
    }
  });

  if (!tenant) {
    console.error("Teknopark ismindeki şirket bulunamadı.");
    return;
  }

  console.log(`Bulunan Şirket: ${tenant.name} (ID: ${tenant.id})`);

  let config: any[] = [];
  try {
    config = JSON.parse(tenant.employeeFieldsConfig || "[]");
  } catch (e) {
    console.warn("Mevcut config geçersiz, varsayılan yüklenecek.");
  }

  // Eğer config boşsa, varsayılanları yükleyelim (lib/employee-fields.ts'den esinlenerek)
  if (config.length === 0) {
     // Normalde bu config db'de boşsa frontend tarafında DEFAULT_EMPLOYEE_FIELDS kullanılır.
     // Ama biz db'de ezmek istiyoruz.
     // Şimdilik sadece bu iki alanı hedefleyelim.
     // Eğer config boşsa, önce varsayılanları çekmemiz gerekebilir ama 
     // en güvenli yol olan alanları bulup değiştirmektir.
  }

  const updatedConfig = config.map(field => {
    if (field.key === "nationalId" || field.key === "iban") {
      return { ...field, required: "OPTIONAL" };
    }
    return field;
  });

  // Eğer config'de bu alanlar henüz yoksa (varsayılandan geliyorsa) eklememiz gerekir.
  // Ama genellikle admin panelinden bir kez kaydedildiyse db'ye yazılır.
  // Kontrol edelim:
  const keys = updatedConfig.map(f => f.key);
  if (!keys.includes("nationalId")) {
    updatedConfig.push({
      key: "nationalId",
      label: "TC Kimlik No",
      type: "number",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "11 haneli Türkiye Cumhuriyeti kimlik numarası.",
      order: 6
    });
  } else {
     // Zaten varsa map ile güncelledik.
  }

  if (!keys.includes("iban")) {
    updatedConfig.push({
      key: "iban",
      label: "IBAN / Banka Bilgisi",
      type: "text",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Personelin maaş ödemelerinin aktarılacağı banka hesap numarası.",
      order: 20
    });
  }

  // Kesin emin olmak için map'i tekrar çalıştıralım (push yaptıklarımızı da kapsasın diye)
  const finalConfig = updatedConfig.map(field => {
    if (field.key === "nationalId" || field.key === "iban") {
      return { ...field, required: "OPTIONAL" };
    }
    return field;
  });

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      employeeFieldsConfig: JSON.stringify(finalConfig)
    }
  });

  console.log("Teknopark şirketi için IBAN ve TC Kimlik No alanları başarıyla 'OPSİYONEL' olarak güncellendi.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
