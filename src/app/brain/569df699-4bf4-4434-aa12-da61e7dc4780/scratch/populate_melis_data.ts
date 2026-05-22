import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const email = "melis.yilmaz@teknopark.com";
  
  const updates = {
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
    salary: 75000,
    salaryType: "NET",
    iban: "TR123456789012345678901234",
    photoUrl: null, // User will upload this themselves
  };

  const employee = await prisma.employee.update({
    where: { email },
    data: updates
  });

  // Also sync name (just in case) and photoUrl to User table
  if (employee.userId) {
    await prisma.user.update({
      where: { id: employee.userId },
      data: {
        firstName: employee.firstName,
        lastName: employee.lastName,
        photoUrl: null
      }
    });
  }

  console.log("Melis Yılmaz'ın tüm personel bilgileri başarıyla dolduruldu.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
