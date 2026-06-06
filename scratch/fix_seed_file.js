const fs = require('fs');
const path = require('path');

const seedFilePath = path.join(__dirname, '../prisma/seed.ts');
let content = fs.readFileSync(seedFilePath, 'utf8');

const replacement = `const firstNames = [
  "Ahmet", "Mehmet", "Ayşe", "Fatma", "Can", "Ece", "Burak", "Selin", "Murat", "Zeynep", 
  "Emre", "Derya", "Oğuz", "Aslı", "Deniz", "Gökhan", "Merve", "Tolga", "İrem", "Yusuf",
  "Ali", "Veli", "Hüseyin", "Buse", "Ceren", "Doruk", "Eren", "Fatih", "Gizem", "Hakan",
  "İlkay", "Jale", "Kaan", "Leyla", "Mert", "Nilay", "Onur", "Öykü", "Pelin", "Rıza",
  "Sarp", "Tülay", "Umut", "Ümit", "Volkan", "Yağmur", "Zeki", "Arda", "Bahar", "Cem",
  "Dilek", "Enes", "Filiz", "Gamze", "Hande", "Işık", "Kadir", "Lale", "Metin", "Nalan",
  "Oktay", "Özgür", "Pınar", "Sait", "Şule", "Taner", "Ufuk", "Vildan", "Yaman", "Zehra"
];
const lastNames = [
  "Yılmaz", "Kaya", "Demir", "Çelik", "Şahin", "Öztürk", "Arslan", "Doğan", "Kılıç", "Aslan", 
  "Aydın", "Yıldız", "Özkan", "Polat", "Özdemir", "Çetin", "Köse", "Erdoğan", "Yavuz", "Kurt",
  "Aras", "Bulut", "Can", "Dağ", "Eren", "Fırat", "Güneş", "Hazar", "Işık", "Kaplan",
  "Koç", "Mutlu", "Narin", "Orhan", "Özer", "Peker", "Sancak", "Taş", "Uçar", "Ünal",
  "Vural", "Yalın", "Zengin", "Aksoy", "Bayrak", "Candan", "Duman", "Erdem", "Gürsoy", "İnan"
];
const companiesList = [
  { name: "TeknoPark Bilişim", slug: "teknopark", logoUrl: "/logos/logo1.png" },
  { name: "Global Lojistik A.Ş.", slug: "global-lojistik", logoUrl: "/logos/logo2.png" },
  { name: "Netçözüm Yazılım", slug: "netcozum", logoUrl: "/logos/logo3.png" },
  { name: "Vadi İnşaat Grubu", slug: "vadi-insaat", logoUrl: "/logos/logo1.png" },
  { name: "Mavi Marmara Gıda", slug: "mavi-marmara", logoUrl: "/logos/logo2.png" },
  { name: "Anadolu Enerji", slug: "anadolu-enerji", logoUrl: "/logos/logo3.png" },
  { name: "Zirve Otomotiv", slug: "zirve-oto", logoUrl: "/logos/logo1.png" },
  { name: "Pınar Tekstil", slug: "pinar-tekstil", logoUrl: "/logos/logo2.png" },
  { name: "Ege Turizm", slug: "ege-turizm", logoUrl: "/logos/logo3.png" },
  { name: "Güneş Medya", slug: "gunes-medya", logoUrl: "/logos/logo1.png" },
  { name: "Siber Güvenlik Ltd.", slug: "siber-guv", logoUrl: "/logos/logo2.png" },
  { name: "Hedef İK Danışmanlık", slug: "hedef-ik", logoUrl: "/logos/logo3.png" }
];

const categories = ["Laptop", "Telefon", "Tablet", "Monitör", "Aksesuar"];
const departments = ["Yazılım", "Satış", "Pazarlama", "İK", "Finans", "Operasyon"];
const genders = ["MALE", "FEMALE"];
const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "0+", "0-"];
const educationLevels = ["Ilkogretim", "Lise", "Onlisans", "Lisans", "YuksekLisans", "Doktora"];
const contractTypes = ["TamZamanli", "YariZamanli", "BelirliSureli", "BelirsizSureli", "Stajyer", "Freelance"];
const addresses = ["İstanbul, Beşiktaş", "Ankara, Çankaya", "İzmir, Bornova", "Bursa, Nilüfer", "Antalya, Muratpaşa"];`;

// firstNames ile başlayan ve addresses dizisinin sonuna kadar olan kısmı bulup değiştiriyoruz.
const regex = /const firstNames = \[\s*[\s\S]*?const addresses = \[\s*[\s\S]*?\];/i;

if (regex.test(content)) {
  const updated = content.replace(regex, replacement);
  fs.writeFileSync(seedFilePath, updated, 'utf8');
  console.log('seed.ts başarıyla güncellendi.');
} else {
  console.error('Hata: firstNames ve addresses aralığı bulunamadı.');
}
