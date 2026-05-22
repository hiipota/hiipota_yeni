const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Demo123!', 10);
  
  // Update the existing superadmin (which is superadmin@Hiipota.com in seed.ts)
  const existingAdmin = await prisma.user.findFirst({
    where: { 
      email: { contains: 'superadmin' }
    }
  });

  if (existingAdmin) {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: {
        username: 'superadmin@hiipota.com',
        email: 'superadmin@hiipota.com',
        passwordHash,
        role: 'SUPER_ADMIN',
        lockedUntil: null,
        failedLoginAttempts: 0
      }
    });
  } else {
    await prisma.user.create({
      data: {
        username: 'superadmin@hiipota.com',
        email: 'superadmin@hiipota.com',
        passwordHash,
        firstName: 'Süper',
        lastName: 'Admin',
        role: 'SUPER_ADMIN',
      }
    });
  }
  
  let tenant = await prisma.tenant.findUnique({ where: { slug: 'teknopark' } });
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: 'TeknoPark Bilişim',
        slug: 'teknopark',
      }
    });
  }

  // 2. Company Admin
  await prisma.user.upsert({
    where: { email: 'admin@teknopark.com' },
    update: { username: 'admin@teknopark.com', passwordHash, role: 'COMPANY_ADMIN', tenantId: tenant.id, lockedUntil: null, failedLoginAttempts: 0 },
    create: {
      username: 'admin@teknopark.com',
      email: 'admin@teknopark.com',
      passwordHash,
      firstName: 'Şirket',
      lastName: 'Yöneticisi',
      role: 'COMPANY_ADMIN',
      tenantId: tenant.id,
    }
  });

  // 3. Employee (Melis Yılmaz)
  const employee = await prisma.employee.upsert({
    where: { email: 'melis.yilmaz@teknopark.com' },
    update: { tenantId: tenant.id, employmentStatus: 'ACTIVE' },
    create: {
      tenantId: tenant.id,
      firstName: 'Melis',
      lastName: 'Yılmaz',
      email: 'melis.yilmaz@teknopark.com',
      employmentStatus: 'ACTIVE'
    }
  });

  await prisma.user.upsert({
    where: { email: 'melis.yilmaz@teknopark.com' },
    update: { username: 'melis.yilmaz@teknopark.com', passwordHash, role: 'EMPLOYEE', tenantId: tenant.id, lockedUntil: null, failedLoginAttempts: 0 },
    create: {
      username: 'melis.yilmaz@teknopark.com',
      email: 'melis.yilmaz@teknopark.com',
      passwordHash,
      firstName: 'Melis',
      lastName: 'Yılmaz',
      role: 'EMPLOYEE',
      tenantId: tenant.id,
    }
  });

  console.log('Kullanıcılar başarıyla güncellendi.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
