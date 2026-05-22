import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "Teknopark" } }
  });

  if (!tenant) return;

  const config = JSON.parse(tenant.employeeFieldsConfig || "[]");
  const nationalId = config.find((f: any) => f.key === "nationalId");
  const iban = config.find((f: any) => f.key === "iban");

  console.log("NationalId Config:", nationalId);
  console.log("IBAN Config:", iban);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
