import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: "Tekno Park" }
  });

  if (!tenant) {
    console.log("Tekno Park tenant not found");
    return;
  }

  console.log(`Found tenant: ${tenant.name} (${tenant.id})`);

  const departments = ["Yazılım", "Tasarım", "Pazarlama", "İK", "Satış", "Finans"];
  const titles = ["Kıdemli Yazılım Geliştirici", "Yazılım Geliştirici", "UI/UX Tasarımcı", "Ürün Yöneticisi", "İK Uzmanı", "Satış Temsilcisi"];
  const bloodGroups = ["A+", "B+", "0+", "AB+", "A-", "B-", "0-", "AB-"];
  
  const names = [
    "Ahmet", "Mehmet", "Ayşe", "Fatma", "Can", "Ece", "Burak", "Deniz", "Selin", "Murat",
    "Gökhan", "Zeynep", "Emre", "Buse", "Hakan", "Gizem", "Oğuz", "Aslı", "Kaan", "Derya",
    "Mert", "Pelin", "Tolga", "Sibel", "Onur"
  ];
  
  const surnames = [
    "Yılmaz", "Kaya", "Demir", "Çelik", "Yıldız", "Öztürk", "Aydın", "Özkan", "Şahin", "Arslan",
    "Bulut", "Kılıç", "Koç", "Doğan", "Güneş", "Kurt", "Özdemir", "Çetin", "Aksoy", "Yavuz",
    "Erdem", "Güler", "Keskin", "Toprak", "Kara"
  ];

  const passwordHash = await hash("password123", 12);

  for (let i = 0; i < 25; i++) {
    const firstName = names[i];
    const lastName = surnames[i];
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}@teknopark.com`;
    const username = `${firstName.toLowerCase()}${i + 1}`;
    
    // Check if user exists
    const existingUser = await prisma.user.findUnique({ where: { username } });
    if (existingUser) continue;

    const user = await prisma.user.create({
      data: {
        username,
        email,
        passwordHash,
        firstName,
        lastName,
        role: "EMPLOYEE",
        tenantId: tenant.id,
        isAlsoEmployee: true,
      }
    });

    await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        firstName,
        lastName,
        email,
        phone: `+90 53${Math.floor(Math.random() * 10000000).toString().padStart(8, '0')}`,
        department: departments[Math.floor(Math.random() * departments.length)],
        title: titles[Math.floor(Math.random() * titles.length)],
        employmentStatus: "ACTIVE",
        bloodType: bloodGroups[Math.floor(Math.random() * bloodGroups.length)],
        hireDate: new Date(2020 + Math.floor(Math.random() * 5), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        birthDate: new Date(1980 + Math.floor(Math.random() * 20), Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1),
        photoUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      }
    });
  }

  console.log("Successfully seeded 25 employees for Tekno Park");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
