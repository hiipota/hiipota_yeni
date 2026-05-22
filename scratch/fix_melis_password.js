
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const prisma = new PrismaClient();

async function fixMelis() {
  const email = "melis.yilmaz@teknopark.com";
  const password = "Demo123!";
  const passwordHash = await bcrypt.hash(password, 10);
  
  console.log(`--- Fixing User: ${email} ---`);
  
  // 1. Get Tenant (tekno-park)
  let tenant = await prisma.tenant.findUnique({
    where: { slug: "tekno-park" }
  });
  
  if (!tenant) {
    console.log("Tenant 'tekno-park' not found. Creating it...");
    tenant = await prisma.tenant.create({
      data: {
        name: "Tekno Park",
        slug: "tekno-park",
        activeModules: JSON.stringify(["performance", "assets", "announcements"])
      }
    });
  }

  // 2. Check User
  let user = await prisma.user.findUnique({
    where: { email }
  });

  if (!user) {
    console.log("User not found. Creating Melis...");
    user = await prisma.user.create({
      data: {
        email,
        username: email,
        passwordHash,
        firstName: "Melis",
        lastName: "Yılmaz",
        role: "EMPLOYEE",
        tenantId: tenant.id
      }
    });
  } else {
    console.log("User found. Updating password...");
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash }
    });
  }

  // 3. Ensure Employee record exists
  let employee = await prisma.employee.findUnique({
    where: { email }
  });

  if (!employee) {
    console.log("Employee record not found. Creating...");
    await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        email,
        firstName: "Melis",
        lastName: "Yılmaz",
        title: "Senior Software Engineer",
        department: "Yazılım",
        employmentStatus: "ACTIVE"
      }
    });
  } else if (!employee.userId) {
    console.log("Linking employee to user...");
    await prisma.employee.update({
      where: { id: employee.id },
      data: { userId: user.id }
    });
  }

  console.log(`DONE! Melis Yılmaz can now login with:`);
  console.log(`Email: ${email}`);
  console.log(`Password: ${password}`);
}

fixMelis()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
