import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('--- Personel Verileri Tamamlanıyor ---')

  const tenants = await prisma.tenant.findMany()
  const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"]
  const educationLevels = ["Lisans", "Yüksek Lisans", "Doktora", "Önlisans"]
  const contractTypes = ["Belirsiz Süreli", "Belirli Süreli"]
  const departments = ["Yazılım", "İK", "Finans", "Pazarlama", "Satış", "Operasyon"]
  const titles = ["Kıdemli Uzman", "Yönetici", "Direktör", "Analist", "Geliştirici"]

  for (const tenant of tenants) {
    const employees = await prisma.employee.findMany({
      where: { tenantId: tenant.id }
    })

    console.log(`${tenant.name}: ${employees.length} personel güncelleniyor...`)

    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i]
      
      // Yaklaşık %20'sini PASİF yap (Eğer zaten pasif değilse)
      const shouldBePassive = i % 5 === 0
      const status = shouldBePassive ? "PASSIVE" : "ACTIVE"

      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          employmentStatus: status,
          phone: emp.phone || `+90 5${Math.floor(Math.random() * 1000000000).toString().padStart(9, '0')}`,
          nationalId: emp.nationalId || Math.floor(Math.random() * 100000000000).toString().padStart(11, '0'),
          department: emp.department || departments[Math.floor(Math.random() * departments.length)],
          title: emp.title || titles[Math.floor(Math.random() * titles.length)],
          photoUrl: emp.photoUrl || `https://i.pravatar.cc/150?u=${emp.email}`,
          gender: emp.gender || (i % 2 === 0 ? "MALE" : "FEMALE"),
          bloodType: emp.bloodType || bloodTypes[Math.floor(Math.random() * bloodTypes.length)],
          educationLevel: emp.educationLevel || educationLevels[Math.floor(Math.random() * educationLevels.length)],
          contractType: emp.contractType || contractTypes[Math.floor(Math.random() * contractTypes.length)],
          address: emp.address || "İstanbul, Türkiye",
          emergencyName: emp.emergencyName || "Yakını",
          emergencyPhone: emp.emergencyPhone || "+90 555 000 00 00",
          iban: emp.iban || "TR" + Math.random().toString().slice(2, 26),
          salary: emp.salary || (35000 + Math.floor(Math.random() * 50000)),
          birthDate: emp.birthDate || new Date(1980 + Math.floor(Math.random() * 25), 1, 1),
          hireDate: emp.hireDate || new Date(2020 + Math.floor(Math.random() * 4), 1, 1),
          terminationDate: status === "PASSIVE" ? (emp.terminationDate || new Date()) : null
        }
      })
    }
  }

  console.log('--- İşlem Tamamlandı ---')
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect())
