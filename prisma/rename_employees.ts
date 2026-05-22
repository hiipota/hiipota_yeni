
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const firstNames = ['Ahmet', 'Mehmet', 'Ayşe', 'Fatma', 'Can', 'Ece', 'Burak', 'Derya', 'Emre', 'Gamze', 'Hakan', 'İrem', 'Kerem', 'Lale', 'Murat', 'Nil', 'Okan', 'Pelin', 'Serkan', 'Tuğba'];
const lastNames = ['Yılmaz', 'Kaya', 'Demir', 'Çelik', 'Şahin', 'Yıldız', 'Öztürk', 'Aydın', 'Özkan', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özdemir', 'Acar', 'Yaman'];

async function main() {
  console.log('🚀 Personel İsimlerini ve Maillerini Profesyonelleştirme Başladı...');

  const tenants = await prisma.tenant.findMany({
    include: { employees: { include: { user: true } } }
  });

  for (const tenant of tenants) {
    console.log(`🏢 ${tenant.name} çalışanları güncelleniyor...`);
    
    const employees = tenant.employees;
    
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      // Skip if it's already a specific person like Melis Yılmaz
      if (emp.email.includes('melis.yilmaz')) continue;

      const fName = firstNames[i % firstNames.length];
      const lName = lastNames[i % lastNames.length];
      const emailPrefix = `${fName.toLowerCase()}.${lName.toLowerCase()}${i}`;
      const newEmail = `${emailPrefix}@${tenant.slug}.com`.replace('ı','i').replace('ö','o').replace('ü','u').replace('ş','s').replace('ç','c').replace('ğ','g');

      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          firstName: fName,
          lastName: lName,
          email: newEmail
        }
      });

      if (emp.user) {
        await prisma.user.update({
          where: { id: emp.user.id },
          data: {
            email: newEmail,
            username: newEmail // Username should be unique, using email is safe
          }
        });
      }
    }
  }

  console.log('✅ Personel isim ve mail bilgileri güncellendi!');
}

main().catch(e => { console.error(e); process.exit(1); });
