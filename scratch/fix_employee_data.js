const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const firstNames = [
  "Ahmet", "Mehmet", "Ayşe", "Fatma", "Can", "Ece", "Burak", "Selin", "Murat", "Zeynep", 
  "Emre", "Derya", "Oğuz", "Aslı", "Deniz", "Gökhan", "Merve", "Tolga", "İrem", "Yusuf",
  "Ali", "Veli", "Hüseyin", "Buse", "Ceren", "Doruk", "Eren", "Fatih", "Gizem", "Hakan",
  "İlkay", "Jale", "Kaan", "Leyla", "Mert", "Nilay", "Onur", "Öykü", "Pelin", "Rıza",
  "Sarp", "Tülay", "Umut", "Ümit", "Volkan", "Yağmur", "Zeki", "Arda", "Bahar", "Cem",
  "Ceyda", "Çınar", "Defne", "Doğa", "Eda", "Efe", "Ege", "Elif", "Engin", "Enes",
  "Esra", "Ezgi", "Funda", "Gaye", "Gül", "Halil", "Hande", "Hasan", "Ilgaz", "Işık",
  "İbrahim", "İnci", "Kadir", "Kemal", "Kerem", "Koray", "Lale", "Levent", "Melis", "Mine",
  "Naz", "Nehir", "Oktay", "Orhan", "Ozan", "Özge", "Özgür", "Özlem", "Polat", "Pınar",
  "Seda", "Sedat", "Selim", "Sema", "Serkan", "Sevgi", "Sibel", "Sinan", "Su", "Şahin",
  "Şebnem", "Şevval", "Tamer", "Taner", "Tarık", "Tuğba", "Tuğçe", "Uğur", "Ufuk", "Umur",
  "Utku", "Vedat", "Yasemin", "Yavuz", "Yeliz", "Yeşim", "Yiğit", "Yunus", "Zafer", "Zehra"
];

const lastNames = [
  "Yılmaz", "Kaya", "Demir", "Çelik", "Şahin", "Yıldız", "Yıldırım", "Öztürk", "Aydın", "Özdemir",
  "Arslan", "Doğan", "Kılıç", "Aslan", "Çetin", "Kara", "Koç", "Kurt", "Özkan", "Şimşek",
  "Polat", "Öz", "Erdoğan", "Yavuz", "Can", "Turan", "Aktaş", "Güler", "Gül", "Karaca",
  "Çoban", "Bulut", "Avcı", "Güneş", "Bozkurt", "Avcı", "Uysal", "Acar", "Işık", "Keskin",
  "Tekin", "Taş", "Köse", "Mutlu", "Aksoy", "Yüksel", "Çakar", "Çevik", "Duman", "Gündüz",
  "Gürbüz", "Kaplan", "Karabulut", "Karakaya", "Karakuş", "Karasu", "Kargı", "Kavak", "Kaya", "Kılıç"
];

const departments = [
  "Yazılım", "İnsan Kaynakları", "Pazarlama", "Satış", "Finans", 
  "Muhasebe", "Operasyon", "Müşteri Hizmetleri", "Ar-Ge", "Tasarım", 
  "Kalite Güvence", "Üretim", "Lojistik", "Satın Alma", "Bilgi İşlem"
];

const titles = {
  "Yazılım": ["Software Developer", "Frontend Developer", "Backend Developer", "Yazılım Müdürü", "DevOps Engineer"],
  "İnsan Kaynakları": ["İK Uzmanı", "İşe Alım Uzmanı", "İK Yöneticisi", "Eğitim ve Gelişim Uzmanı"],
  "Pazarlama": ["Marketing Specialist", "Digital Marketing Specialist", "SEO Uzmanı", "Pazarlama Yöneticisi"],
  "Satış": ["Satış Temsilcisi", "Satış Yöneticisi", "Müşteri İlişkileri Yöneticisi", "Bölge Satış Müdürü"],
  "Finans": ["Financial Analyst", "Finans Yöneticisi", "Finans Uzmanı"],
  "Muhasebe": ["Muhasebe Sorumlusu", "Muhasebe Uzmanı", "Mali İşler Yöneticisi"],
  "Operasyon": ["Operasyon Uzmanı", "Operasyon Yöneticisi", "Süreç Geliştirme Uzmanı"],
  "Müşteri Hizmetleri": ["Müşteri Temsilcisi", "Destek Uzmanı", "Çağrı Merkezi Yöneticisi"],
  "Ar-Ge": ["Araştırma Görevlisi", "Ar-Ge Mühendisi", "Proje Yöneticisi"],
  "Tasarım": ["UI/UX Designer", "Grafik Tasarımcı", "Art Director", "Kıdemli Tasarımcı"],
  "Kalite Güvence": ["QA Engineer", "Test Uzmanı", "Kalite Kontrol Yöneticisi"],
  "Üretim": ["Üretim Mühendisi", "Üretim Planlama Uzmanı", "Vardiya Amiri"],
  "Lojistik": ["Lojistik Uzmanı", "Depo Sorumlusu", "Sevkiyat Sorumlusu"],
  "Satın Alma": ["Satın Alma Uzmanı", "Tedarik Zinciri Yöneticisi", "Satın Alma Sorumlusu"],
  "Bilgi İşlem": ["IT Support Specialist", "Sistem Yöneticisi", "Network Uzmanı", "Bilgi Güvenliği Analisti"]
};

function getRandomDate(startYear, endYear) {
  const start = new Date(startYear, 0, 1);
  const end = new Date(endYear, 11, 31);
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

async function main() {
  console.log('Starting data fix for employees...');
  const employees = await prisma.employee.findMany();
  
  let updatedCount = 0;

  for (const emp of employees) {
    const fName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const dept = departments[Math.floor(Math.random() * departments.length)];
    const deptTitles = titles[dept];
    const title = deptTitles[Math.floor(Math.random() * deptTitles.length)];

    const birthDate = getRandomDate(1975, 2000);
    const hireDate = getRandomDate(2018, 2024);
    
    let terminationDate = null;
    if (emp.employmentStatus === 'PASSIVE') {
      // termination date must be after hire date, but before today
      const today = new Date();
      const diff = today.getTime() - hireDate.getTime();
      if (diff > 0) {
        terminationDate = new Date(hireDate.getTime() + Math.random() * diff);
      } else {
        terminationDate = new Date();
      }
    }

    await prisma.employee.update({
      where: { id: emp.id },
      data: {
        firstName: fName,
        lastName: lName,
        department: dept,
        title: title,
        birthDate: birthDate,
        hireDate: hireDate,
        terminationDate: terminationDate
      }
    });
    
    updatedCount++;
    if (updatedCount % 50 === 0) {
      console.log(`Updated ${updatedCount} employees...`);
    }
  }

  console.log(`Successfully fixed ${updatedCount} employees.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
