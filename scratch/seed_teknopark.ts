
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const tenantId = 'cmome3lpy0000mww1hv24hi5u'; // Tekno Park

async function main() {
  console.log('Cleaning up Tekno Park employees...');
  
  // Find Melis first to keep her
  const melis = await prisma.employee.findFirst({
    where: { 
      tenantId,
      firstName: { contains: 'Melis' }
    }
  });

  if (!melis) {
    console.error('Melis not found! Please ensure Melis exists before running this script.');
    return;
  }

  // Disable foreign keys for cleanup
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = OFF;');

  // Delete all other employees for this tenant
  await prisma.employee.deleteMany({
    where: {
      tenantId,
      id: { not: melis.id }
    }
  });

  // Re-enable foreign keys
  await prisma.$executeRawUnsafe('PRAGMA foreign_keys = ON;');

  // Delete associated users for deleted employees (except Melis's user)
  // Actually, deleteMany doesn't support relation filtering easily in this way without a subquery or listing IDs.
  const employeesToDelete = await prisma.employee.findMany({
    where: { tenantId, id: { not: melis.id } },
    select: { userId: true }
  });
  const userIdsToDelete = employeesToDelete.map(e => e.userId).filter(Boolean) as string[];
  
  if (userIdsToDelete.length > 0) {
    await prisma.user.deleteMany({
      where: { id: { in: userIdsToDelete } }
    });
  }

  console.log('Generating 25 dummy employees...');

  const dummyData = [
    { firstName: "Can", lastName: "Yılmaz", email: "can.yilmaz@teknopark.com", title: "Senior Developer", department: "Yazılım", gender: "MALE", bloodType: "A+", phone: "5551112233", birthDate: "1990-05-15", hireDate: "2020-01-10" },
    { firstName: "Ayşe", lastName: "Demir", email: "ayse.demir@teknopark.com", title: "Product Manager", department: "Ürün", gender: "FEMALE", bloodType: "B+", phone: "5552223344", birthDate: "1992-08-22", hireDate: "2021-03-15" },
    { firstName: "Burak", lastName: "Kaya", email: "burak.kaya@teknopark.com", title: "QA Engineer", department: "Yazılım", gender: "MALE", bloodType: "0+", phone: "5553334455", birthDate: "1994-11-05", hireDate: "2022-06-01" },
    { firstName: "Zeynep", lastName: "Şahin", email: "zeynep.sahin@teknopark.com", title: "UI/UX Designer", department: "Tasarım", gender: "FEMALE", bloodType: "AB+", phone: "5554445566", birthDate: "1995-02-28", hireDate: "2023-01-20" },
    { firstName: "Emre", lastName: "Çelik", email: "emre.celik@teknopark.com", title: "Frontend Developer", department: "Yazılım", gender: "MALE", bloodType: "A-", phone: "5555556677", birthDate: "1993-07-12", hireDate: "2021-09-01" },
    { firstName: "Elif", lastName: "Yıldız", email: "elif.yildiz@teknopark.com", title: "Backend Developer", department: "Yazılım", gender: "FEMALE", bloodType: "0-", phone: "5556667788", birthDate: "1991-12-30", hireDate: "2020-05-15" },
    { firstName: "Mert", lastName: "Öztürk", email: "mert.ozturk@teknopark.com", title: "DevOps Engineer", department: "Altyapı", gender: "MALE", bloodType: "B-", phone: "5557778899", birthDate: "1988-03-18", hireDate: "2019-11-20" },
    { firstName: "Selin", lastName: "Aydın", email: "selin.aydin@teknopark.com", title: "HR Specialist", department: "İK", gender: "FEMALE", bloodType: "AB-", phone: "5558889900", birthDate: "1996-06-25", hireDate: "2023-05-10" },
    { firstName: "Deniz", lastName: "Bulut", email: "deniz.bulut@teknopark.com", title: "Mobile Developer", department: "Yazılım", gender: "MALE", bloodType: "A+", phone: "5559990011", birthDate: "1994-09-14", hireDate: "2022-02-28" },
    { firstName: "Gizem", lastName: "Aras", email: "gizem.aras@teknopark.com", title: "Data Scientist", department: "Ar-Ge", gender: "FEMALE", bloodType: "0+", phone: "5550001122", birthDate: "1992-01-05", hireDate: "2021-11-15" },
    { firstName: "Okan", lastName: "Kurt", email: "okan.kurt@teknopark.com", title: "Fullstack Developer", department: "Yazılım", gender: "MALE", bloodType: "B+", phone: "5551234567", birthDate: "1993-04-20", hireDate: "2022-08-01" },
    { firstName: "Buse", lastName: "Güler", email: "buse.guler@teknopark.com", title: "Marketing Lead", department: "Pazarlama", gender: "FEMALE", bloodType: "A+", phone: "5552345678", birthDate: "1990-10-10", hireDate: "2020-02-10" },
    { firstName: "Kaan", lastName: "Aslan", email: "kaan.aslan@teknopark.com", title: "Sales Executive", department: "Satış", gender: "MALE", bloodType: "0-", phone: "5553456789", birthDate: "1989-12-15", hireDate: "2018-09-20" },
    { firstName: "İrem", lastName: "Koç", email: "irem.koc@teknopark.com", title: "Customer Success", department: "Satış", gender: "FEMALE", bloodType: "B-", phone: "5554567890", birthDate: "1995-05-05", hireDate: "2023-03-01" },
    { firstName: "Tufan", lastName: "Gök", email: "tufan.gok@teknopark.com", title: "Security Analyst", department: "Altyapı", gender: "MALE", bloodType: "AB+", phone: "5555678901", birthDate: "1991-08-18", hireDate: "2021-07-15" },
    { firstName: "Ceren", lastName: "Sönmez", email: "ceren.sonmez@teknopark.com", title: "Content Strategist", department: "Pazarlama", gender: "FEMALE", bloodType: "A-", phone: "5556789012", birthDate: "1994-02-12", hireDate: "2022-10-05" },
    { firstName: "Alper", lastName: "Yavuz", email: "alper.yavuz@teknopark.com", title: "Project Coordinator", department: "Ürün", gender: "MALE", bloodType: "B+", phone: "5557890123", birthDate: "1992-11-28", hireDate: "2021-12-10" },
    { firstName: "Pınar", lastName: "Aksoy", email: "pinar.aksoy@teknopark.com", title: "Office Manager", department: "İdari İşler", gender: "FEMALE", bloodType: "0+", phone: "5558901234", birthDate: "1987-04-14", hireDate: "2017-05-20" },
    { firstName: "Tolga", lastName: "Eren", email: "tolga.eren@teknopark.com", title: "Legal Counsel", department: "Hukuk", gender: "MALE", bloodType: "A+", phone: "5559012345", birthDate: "1985-09-02", hireDate: "2016-11-01" },
    { firstName: "Simge", lastName: "Özer", email: "simge.ozer@teknopark.com", title: "Accountant", department: "Finans", gender: "FEMALE", bloodType: "AB-", phone: "5550123456", birthDate: "1993-01-30", hireDate: "2020-08-15" },
    { firstName: "Ege", lastName: "Turan", email: "ege.turan@teknopark.com", title: "AI Engineer", department: "Ar-Ge", gender: "MALE", bloodType: "B+", phone: "5551122334", birthDate: "1996-12-12", hireDate: "2023-09-01" },
    { firstName: "Merve", lastName: "Kılıç", email: "merve.kilic@teknopark.com", title: "Business Analyst", department: "Ürün", gender: "FEMALE", bloodType: "A-", phone: "5552233445", birthDate: "1994-06-06", hireDate: "2022-04-15" },
    { firstName: "Umut", lastName: "Aksu", email: "umut.aksu@teknopark.com", title: "System Administrator", department: "Altyapı", gender: "MALE", bloodType: "0-", phone: "5553344556", birthDate: "1989-03-25", hireDate: "2019-02-10" },
    { firstName: "Seda", lastName: "Uçar", email: "seda.ucar@teknopark.com", title: "Technical Writer", department: "Yazılım", gender: "FEMALE", bloodType: "B-", phone: "5554455667", birthDate: "1995-10-20", hireDate: "2023-07-01" },
    { firstName: "Koray", lastName: "Taş", email: "koray.tas@teknopark.com", title: "Cloud Architect", department: "Altyapı", gender: "MALE", bloodType: "AB+", phone: "5555566778", birthDate: "1990-07-07", hireDate: "2020-12-15" }
  ];

  const passwordHash = await bcrypt.hash("123456", 10);

  for (const item of dummyData) {
    const user = await prisma.user.create({
      data: {
        tenantId,
        username: item.email.split("@")[0] + "_" + Math.floor(Math.random() * 1000),
        email: item.email,
        firstName: item.firstName,
        lastName: item.lastName,
        passwordHash,
        role: "EMPLOYEE",
        isAlsoEmployee: true,
        photoUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.firstName}${item.lastName}&gender=${item.gender === 'FEMALE' ? 'female' : 'male'}`
      }
    });

    await prisma.employee.create({
      data: {
        tenantId,
        userId: user.id,
        firstName: item.firstName,
        lastName: item.lastName,
        email: item.email,
        title: item.title,
        department: item.department,
        gender: item.gender,
        bloodType: item.bloodType,
        phone: item.phone,
        birthDate: new Date(item.birthDate),
        hireDate: new Date(item.hireDate),
        employmentStatus: "ACTIVE",
        photoUrl: user.photoUrl
      }
    });
  }

  console.log('Successfully created 25 employees for Tekno Park.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
