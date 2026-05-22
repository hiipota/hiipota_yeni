
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const realisticData = [
  { dept: 'Yazılım Geliştirme', titles: ['Yazılım Mimarı', 'Kıdemli Full Stack Geliştirici', 'Arka Yüz Geliştirici', 'Ön Yüz Geliştirici', 'Kalite Güvence ve Otomasyon Mühendisi'] },
  { dept: 'İnsan Kaynakları', titles: ['İK Müdürü', 'İşe Alım Uzmanı', 'Eğitim ve Gelişim Uzmanı', 'Bordro ve Özlük İşleri Sorumlusu'] },
  { dept: 'Pazarlama ve Satış', titles: ['Pazarlama Direktörü', 'Dijital Pazarlama Uzmanı', 'Bölge Satış Sorumlusu', 'İş Geliştirme Müdürü'] },
  { dept: 'Finans ve Muhasebe', titles: ['Mali İşler Direktörü (CFO)', 'Muhasebe Uzmanı', 'Finansal Analist', 'Bütçe Planlama Sorumlusu'] },
  { dept: 'Operasyon ve Lojistik', titles: ['Operasyon Müdürü', 'Lojistik Planlama Uzmanı', 'Depo Sorumlusu', 'Tedarik Zinciri Analisti'] },
  { dept: 'Ar-Ge ve İnovasyon', titles: ['Ar-Ge Merkezi Yöneticisi', 'Sistem Tasarım Mühendisi', 'Gömülü Sistemler Uzmanı', 'Teknik Ressam'] },
  { dept: 'Müşteri İlişkileri', titles: ['Müşteri Deneyimi Müdürü', 'Müşteri İlişkileri Yöneticisi', 'Müşteri Destek Uzmanı', 'Çağrı Merkezi Takım Lideri'] },
];

async function main() {
  console.log('🚀 Personel Bilgilerini Profesyonelleştirme Başladı...');

  const tenants = await prisma.tenant.findMany({
    include: { employees: true }
  });

  for (const tenant of tenants) {
    console.log(`🏢 ${tenant.name} çalışanları güncelleniyor...`);
    
    const employees = tenant.employees;
    
    for (let i = 0; i < employees.length; i++) {
      const emp = employees[i];
      const dataIndex = i % realisticData.length;
      const deptData = realisticData[dataIndex];
      const title = deptData.titles[i % deptData.titles.length];

      await prisma.employee.update({
        where: { id: emp.id },
        data: {
          department: deptData.dept,
          title: title
        }
      });
    }
  }

  console.log('✅ Personel departman ve unvan bilgileri profesyonel örneklerle güncellendi!');
}

main().catch(e => { console.error(e); process.exit(1); });
