import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "Teknopark" } }
  });

  if (!tenant) return;

  const config = JSON.parse(tenant.employeeFieldsConfig || "[]");
  const finalConfig = config.map((f: any) => {
    if (f.key === "nationalId") {
      return { ...f, required: "OPTIONAL", label: "TC Kimlik No (Opsiyonel)" };
    }
    if (f.key === "iban") {
      return { ...f, required: "OPTIONAL", label: "IBAN (Opsiyonel)" };
    }
    return f;
  });

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      employeeFieldsConfig: JSON.stringify(finalConfig)
    }
  });

  console.log("Teknopark için TC ve IBAN alanları 'Opsiyonel' olarak ve etiketleri güncellenerek kaydedildi.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
