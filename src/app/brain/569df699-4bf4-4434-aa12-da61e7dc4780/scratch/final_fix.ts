import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "Teknopark" } }
  });

  if (!tenant) return;

  // 1. Update Teknopark config: nationalId and iban are OPTIONAL
  // We'll load the default fields and modify them to be sure
  const DEFAULT_FIELDS = [
    { key: "photo", required: "REQUIRED" },
    { key: "firstName", required: "REQUIRED" },
    { key: "lastName", required: "REQUIRED" },
    { key: "gender", required: "OPTIONAL" },
    { key: "birthDate", required: "REQUIRED" },
    { key: "nationalId", required: "OPTIONAL" }, // Changed to OPTIONAL
    { key: "phone", required: "OPTIONAL" },
    { key: "address", required: "OPTIONAL" },
    { key: "bloodType", required: "OPTIONAL" },
    { key: "emergencyName", required: "OPTIONAL" },
    { key: "emergencyPhone", required: "OPTIONAL" },
    { key: "educationLevel", required: "OPTIONAL" },
    { key: "hireDate", required: "REQUIRED" },
    { key: "seniorityDate", required: "REQUIRED" },
    { key: "contractType", required: "REQUIRED" },
    { key: "department", required: "REQUIRED" },
    { key: "title", required: "REQUIRED" },
    { key: "salary", required: "OPTIONAL" },
    { key: "iban", required: "OPTIONAL" }, // Already OPTIONAL, but kept here
    { key: "firstManagerId", required: "OPTIONAL" },
    { key: "reportingManagerId", required: "OPTIONAL" },
    { key: "leaveApprover1Id", required: "OPTIONAL" },
    { key: "leaveApprover2Id", required: "OPTIONAL" }
  ];

  // In a real app, we'd merge with labels and types from lib/employee-fields.ts
  // but here we can just update the ones in the db if they exist or overwrite with a full set.
  // Let's just update the required status in the existing config if possible.
  let config: any[] = JSON.parse(tenant.employeeFieldsConfig || "[]");
  if (config.length === 0) {
      // If empty, let's just write the specific ones we want to change
      // The frontend will merge with defaults.
      config = [
          { key: "nationalId", required: "OPTIONAL" },
          { key: "iban", required: "OPTIONAL" }
      ];
  } else {
      config = config.map(f => {
          if (f.key === "nationalId" || f.key === "iban") {
              return { ...f, required: "OPTIONAL" };
          }
          return f;
      });
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: { employeeFieldsConfig: JSON.stringify(config) }
  });

  // 2. Ensure Melis Yılmaz has FULL information (including nationalId and iban)
  const melisEmail = "melis.yilmaz@teknopark.com";
  await prisma.employee.update({
    where: { email: melisEmail },
    data: {
      phone: "+90 532 123 45 67",
      nationalId: "12345678901",
      gender: "FEMALE",
      birthDate: new Date("1992-05-15"),
      address: "Teknopark İstanbul, No:1, Pendik/İstanbul",
      bloodType: "A+",
      emergencyName: "Ahmet Yılmaz",
      emergencyPhone: "+90 533 987 65 43",
      educationLevel: "Lisans",
      hireDate: new Date("2024-01-01"),
      seniorityDate: new Date("2024-01-01"),
      contractType: "Tam Zamanlı",
      department: "Yazılım",
      title: "Teknoloji Sorumlusu",
      salary: 75000,
      salaryType: "NET",
      iban: "TR123456789012345678901234"
    }
  });

  console.log("Teknopark ayarları güncellendi (TC/IBAN opsiyonel) ve Melis Yılmaz'ın verileri tam olarak dolduruldu.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
