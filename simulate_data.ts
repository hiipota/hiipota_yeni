import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const firstNames = ['Ali', 'Ayþe', 'Mehmet', 'Fatma', 'Mustafa', 'Zeynep', 'Ahmet', 'Elif', 'Emre', 'Merve', 'Hasan', 'Esra', 'Ýbrahim', 'Pýnar', 'Hüseyin', 'Büþra', 'Can', 'Ceren', 'Burak', 'Gizem'];
const lastNames = ['Yýlmaz', 'Kaya', 'Demir', 'Çelik', 'Þahin', 'Yýldýz', 'Öztürk', 'Aydýn', 'Özdemir', 'Arslan', 'Doðan', 'Kýlýç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Þimþek', 'Polat'];
const departments = ['IT', 'Ýnsan Kaynaklarý', 'Pazarlama', 'Satýþ', 'Finans', 'Operasyon', 'Ar-Ge', 'Lojistik'];
const titles = ['Uzman', 'Müdür', 'Direktör', 'Asistan', 'Mühendis', 'Analist', 'Danýþman', 'Koordinatör'];

function randomItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

async function simulate() {
  console.log('Personel verileri güncelleniyor...');
  
  const employees = await prisma.employee.findMany();
  const tenants = [...new Set(employees.map(e => e.tenantId))];

  for (const tenantId of tenants) {
    const tenantEmps = employees.filter(e => e.tenantId === tenantId);
    
    // Rastgele 1-3 müdür belirle
    const managers = [];
    for (const emp of tenantEmps) {
      const isManager = Math.random() < 0.15 || managers.length === 0;
      
      let fName = emp.firstName;
      let lName = emp.lastName;
      
      if (!fName || fName === '-' || fName.trim() === '') fName = randomItem(firstNames);
      if (!lName || lName === '-' || lName.trim() === '') lName = randomItem(lastNames);
      
      const dept = emp.department && emp.department !== '-' ? emp.department : randomItem(departments);
      const title = emp.title && emp.title !== '-' ? emp.title : (isManager ? 'Müdür' : randomItem(titles.filter(t => t !== 'Müdür' && t !== 'Direktör')));

      if (isManager) managers.push(emp.id);

      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          firstName: fName,
          lastName: lName,
          department: dept,
          title: title,
        }
      });
      
      if (emp.userId) {
         await prisma.user.update({
           where: { id: emp.userId },
           data: { firstName: fName, lastName: lName }
         }).catch(() => {});
      }
    }
    
    if (managers.length > 0) {
      const updatedEmps = await prisma.employee.findMany({ where: { tenantId } });
      for (const emp of updatedEmps) {
        if (!managers.includes(emp.id)) {
          const mgrId = randomItem(managers);
          await prisma.employee.update({
            where: { id: emp.id },
            data: {
              firstManagerId: mgrId,
              reportingManagerId: mgrId,
              leaveApprover1Id: mgrId,
            }
          });
        }
      }
    }
  }

  console.log('Simülasyon tamamlandý.');
}

simulate()
  .catch(console.error)
  .finally(() => prisma.());
