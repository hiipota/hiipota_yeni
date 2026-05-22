import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "TeknoPark" } }
  });

  if (!tenant) {
    console.error("TeknoPark tenant not found");
    return;
  }

  const employees = await prisma.employee.findMany({
    where: { tenantId: tenant.id }
  });

  const depts = ["Yazılım", "İK", "Yönetim", "Satış", "Pazarlama"];
  const titles = ["Müdür", "Uzman", "Geliştirici", "Analist", "Koordinatör"];
  const bloods = ["A+", "B+", "0+", "AB+", "A-", "B-"];
  const educations = ["Lisans", "Yüksek Lisans", "Doktora", "Önlisans"];

  let genMgr = await prisma.employee.findFirst({ where: { tenantId: tenant.id, lastName: "Yönetici" } });
  let hrMgr = await prisma.employee.findFirst({ where: { tenantId: tenant.id, lastName: "İK" } });

  for (const emp of employees) {
    const isMale = emp.firstName.endsWith("t") || emp.firstName.endsWith("n") || emp.firstName === "Murat" || emp.firstName === "Ahmet";
    const gender = isMale ? "MALE" : "FEMALE";
    
    await prisma.employee.update({
      where: { id: emp.id },
      data: {
        gender: gender,
        birthDate: new Date("1988-03-22"),
        nationalId: (Math.floor(Math.random() * 90000000000) + 10000000000).toString(),
        phone: `0532 ${Math.floor(Math.random() * 900) + 100} ${Math.floor(Math.random() * 90) + 10} ${Math.floor(Math.random() * 90) + 10}`,
        address: "Teknopark Mah. Teknoloji Sok. No:1, İstanbul",
        bloodType: bloods[Math.floor(Math.random() * bloods.length)],
        emergencyName: "Aile Yakını",
        emergencyPhone: "0544 999 88 77",
        educationLevel: educations[Math.floor(Math.random() * educations.length)],
        hireDate: new Date("2021-05-15"),
        seniorityDate: new Date("2021-05-15"),
        department: emp.department || depts[Math.floor(Math.random() * depts.length)],
        title: emp.title || titles[Math.floor(Math.random() * titles.length)],
        salary: 62500,
        salaryType: "NET",
        iban: "TR123456789012345678901234",
        employmentStatus: "ACTIVE",
        contractType: "Tam Zamanlı",
        firstManagerId: (genMgr && genMgr.id !== emp.id) ? genMgr.id : null,
        reportingManagerId: (genMgr && genMgr.id !== emp.id) ? genMgr.id : null,
        leaveApprover1Id: (hrMgr && hrMgr.id !== emp.id) ? hrMgr.id : null
      }
    });
  }

  console.log("TeknoPark AGGRESSIVE data injection finished.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
