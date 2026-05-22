import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const tenantId = 'cmoj1b8nu0001raypcz9ziggx'; // TeknoPark Bilişim
  
  console.log('--- Seeding 120 Professional CMA Questions ---');

  // 1. Define Topics
  const topics = [
    { id: 1, adi: 'Liderlik ve Yönetim Stratejisi', sira: 1 },
    { id: 2, adi: 'Kurumsal Kültür ve Aidiyet', sira: 2 },
    { id: 3, adi: 'Çalışma Ortamı ve Donanım', sira: 3 },
    { id: 4, adi: 'Kariyer Gelişimi ve Geri Bildirim', sira: 4 },
    { id: 5, adi: 'İç İletişim ve Şeffaflık', sira: 5 },
    { id: 6, adi: 'İş-Özel Yaşam Dengesi ve Refah', sira: 6 },
    { id: 7, adi: 'Operasyonel Süreçler ve Verimlilik', sira: 7 },
    { id: 8, adi: 'Ücretlendirme ve Yan Haklar', sira: 8 }
  ];

  // Insert Topics
  for (const topic of topics) {
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_konu (id, anket_id, sira, konu_adi, sistem_konu)
      VALUES (${topic.id}, 1, ${topic.sira}, '${topic.adi}', 1)
      ON CONFLICT(id) DO UPDATE SET konu_adi = '${topic.adi}';
    `);
  }

  interface RawSoru {
    topic: number;
    text: string;
    isCheck?: number;
    isBackup?: number;
    isFree?: number;
  }

  const questions: RawSoru[] = [
    // TOPIC 1: LIDERLIK (15 + 1 Cross Check)
    { topic: 1, text: "Yöneticilerim şirketin vizyonunu net bir şekilde paylaşıyor.", isCheck: 0 },
    { topic: 1, text: "Yöneticime ihtiyaç duyduğumda kolayca ulaşabiliyorum.", isCheck: 0 },
    { topic: 1, text: "Yöneticilerim başarılarımı takdir ediyor.", isCheck: 0 },
    { topic: 1, text: "Yönetim kadrosuna güveniyorum.", isCheck: 0 },
    { topic: 1, text: "Yöneticim kararlarında adildir.", isCheck: 0 },
    { topic: 1, text: "Yöneticim gelişimim için beni destekliyor.", isCheck: 0 },
    { topic: 1, text: "Şirket içi hiyerarşi işleri kolaylaştırıyor.", isCheck: 0 },
    { topic: 1, text: "Yöneticim eleştirilere açıktır.", isCheck: 0 },
    { topic: 1, text: "Yöneticilerim etik değerlere uygun davranır.", isCheck: 0 },
    { topic: 1, text: "Yöneticilerim stresli durumlarda soğukkanlıdır.", isCheck: 0 },
    { topic: 1, text: "Yöneticilerim personeller arasında ayrımcılık yapmaz.", isCheck: 0 },
    { topic: 1, text: "Şirket hedefleri gerçekçidir.", isCheck: 0 },
    { topic: 1, text: "Yönetim, çalışan önerilerini ciddiye alır.", isCheck: 0 },
    { topic: 1, text: "Yöneticilerim bana sorumluluk vermekten çekinmez.", isCheck: 0 },
    { topic: 1, text: "Yönetim, kriz anlarında güven veriyor.", isCheck: 0 },
    { topic: 1, text: "Yöneticilerim kararlarında tutarlıdır.", isCheck: 1 }, // CROSS CHECK 1

    // TOPIC 2: KULTUR (13 + 1 Cross Check + 1 Backup)
    { topic: 2, text: "Bu şirketin bir parçası olmaktan gurur duyuyorum.", isCheck: 0 },
    { topic: 2, text: "Şirket kültürümüz yenilikçiliği destekliyor.", isCheck: 0 },
    { topic: 2, text: "İş arkadaşlarım arasında yardımlaşma yüksektir.", isCheck: 0 },
    { topic: 2, text: "Şirketim çalışan çeşitliliğine değer verir.", isCheck: 0 },
    { topic: 2, text: "Burada kendimi değerli bir birey olarak hissediyorum.", isCheck: 0 },
    { topic: 2, text: "Şirketin sosyal sorumluluk projelerini beğeniyorum.", isCheck: 0 },
    { topic: 2, text: "Çalışma arkadaşlarım dürüst ve saygılıdır.", isCheck: 0 },
    { topic: 2, text: "Şirketim çevreye duyarlıdır.", isCheck: 0 },
    { topic: 2, text: "Mobbing konusunda şirketim tavizsizdir.", isCheck: 0 },
    { topic: 2, text: "Ekipler arası rekabet sağlıklıdır.", isCheck: 0 },
    { topic: 2, text: "Dedikodu kültürü şirketimizde hakim değildir.", isCheck: 0 },
    { topic: 2, text: "Şirket içi etkinlikler bağlarımızı güçlendiriyor.", isCheck: 0 },
    { topic: 2, text: "Şirketim yetenekli kişileri elinde tutar.", isCheck: 0 },
    { topic: 2, text: "Kendimi bu şirketin geleceğinde görüyorum.", isCheck: 1 }, // CROSS CHECK 2
    { topic: 2, text: "Şirketin marka değeri her geçen gün artıyor.", isBackup: 1 }, // BACKUP 1

    // TOPIC 3: ORTAM (13 + 1 Cross Check + 1 Backup)
    { topic: 3, text: "Ofis sıcaklığı ve havalandırma yeterlidir.", isCheck: 0 },
    { topic: 3, text: "Kullandığım bilgisayar ve donanım işim için yeterli.", isCheck: 0 },
    { topic: 3, text: "Masa ve sandalyem ergonomiktir.", isCheck: 0 },
    { topic: 3, text: "Ofis temizliğinden memnunum.", isCheck: 0 },
    { topic: 3, text: "Yemek ve mola alanları yeterli düzeyde.", isCheck: 0 },
    { topic: 3, text: "Ofis içi aydınlatma gözlerimi yormuyor.", isCheck: 0 },
    { topic: 3, text: "İş güvenliği önlemleri eksiksiz alınıyor.", isCheck: 0 },
    { topic: 3, text: "İnternet hızı ve bağlantı kalitesi yeterli.", isCheck: 0 },
    { topic: 3, text: "Gürültü seviyesi çalışmamı engellemiyor.", isCheck: 0 },
    { topic: 3, text: "Ofis lokasyonu ulaşım açısından uygundur.", isCheck: 0 },
    { topic: 3, text: "Mutfak ve içecek imkanlarından memnunum.", isCheck: 0 },
    { topic: 3, text: "Ofis tasarımı motivasyonumu artırıyor.", isCheck: 0 },
    { topic: 3, text: "Şirket araçları/servisleri bakımlıdır.", isCheck: 0 },
    { topic: 3, text: "Fiziksel koşullar verimli çalışmamı sağlıyor.", isCheck: 1 }, // CROSS CHECK 3
    { topic: 3, text: "Ofis araç gereçlerine erişimim kolaydır.", isBackup: 1 }, // BACKUP 2

    // TOPIC 4: KARIYER (13 + 1 Cross Check + 1 Backup)
    { topic: 4, text: "Terfi süreçleri şeffaf ve adildir.", isCheck: 0 },
    { topic: 4, text: "Aldığım eğitimler mesleki gelişimime katkı sağlıyor.", isCheck: 0 },
    { topic: 4, text: "Bana verilen geri bildirimler geliştiricidir.", isCheck: 0 },
    { topic: 4, text: "Performansım nesnel kriterlerle ölçülüyor.", isCheck: 0 },
    { topic: 4, text: "Öğrenme için bana yeterli zaman tanınıyor.", isCheck: 0 },
    { topic: 4, text: "Yeni sorumluluklar almak için fırsatım var.", isCheck: 0 },
    { topic: 4, text: "Kariyer hedeflerimi yöneticimle paylaşabiliyorum.", isCheck: 0 },
    { topic: 4, text: "Şirket içi yatay geçiş fırsatları mevcuttur.", isCheck: 0 },
    { topic: 4, text: "Başarılı çalışanlar şirket içinde ödüllendirilir.", isCheck: 0 },
    { topic: 4, text: "Eğitim bütçesi verimli kullanılıyor.", isCheck: 0 },
    { topic: 4, text: "Zayıf yönlerimi geliştirmek için destek alıyorum.", isCheck: 0 },
    { topic: 4, text: "Potansiyelim yöneticilerim tarafından fark ediliyor.", isCheck: 0 },
    { topic: 4, text: "Sektörel etkinliklere katılımım destekleniyor.", isCheck: 0 },
    { topic: 4, text: "Şirketim benim gelişimime yatırım yapıyor.", isCheck: 1 }, // CROSS CHECK 4
    { topic: 4, text: "İşimde uzmanlaşmak için gerekli imkanlar var.", isBackup: 1 }, // BACKUP 3

    // TOPIC 5: ILETISIM (13 + 1 Cross Check + 1 Backup)
    { topic: 5, text: "Şirket içi duyurular zamanında yapılıyor.", isCheck: 0 },
    { topic: 5, text: "Departmanlar arası iletişim akıcıdır.", isCheck: 0 },
    { topic: 5, text: "Toplantılar verimli ve sonuç odaklıdır.", isCheck: 0 },
    { topic: 5, text: "Yöneticilerimle açıkça konuşabiliyorum.", isCheck: 0 },
    { topic: 5, text: "Hatalarımı paylaşırken kendimi güvende hissediyorum.", isCheck: 0 },
    { topic: 5, text: "Şirket hedefleri bana net anlatıldı.", isCheck: 0 },
    { topic: 5, text: "İşimi yapmak için gerekli bilgiye kolay ulaşıyorum.", isCheck: 0 },
    { topic: 5, text: "Fikirlerimin dinlendiğini biliyorum.", isCheck: 0 },
    { topic: 5, text: "Şirket içi yazışma dilleri profesyoneldir.", isCheck: 0 },
    { topic: 5, text: "Üst yönetimle tanışma/konuşma şansım var.", isCheck: 0 },
    { topic: 5, text: "Karşılaştığım sorunları bildirecek bir kanal var.", isCheck: 0 },
    { topic: 5, text: "Şirketimizdeki bilgi kirliliği düşüktür.", isCheck: 0 },
    { topic: 5, text: "Resmi kanallardan gelen bilgiler tatmin edicidir.", isCheck: 0 },
    { topic: 5, text: "İletişim kanallarımız (Slack/Mail/İntranet) etkindir.", isCheck: 1 }, // CROSS CHECK 5
    { topic: 5, text: "Kritik bilgiler çalışanlardan saklanmıyor.", isBackup: 1 }, // BACKUP 4

    // TOPIC 6: DENGE (13 + 1 Cross Check + 1 Backup)
    { topic: 6, text: "İş dışındaki zamanıma saygı duyuluyor.", isCheck: 0 },
    { topic: 6, text: "Fazla mesai saatleri makul düzeydedir.", isCheck: 0 },
    { topic: 6, text: "Stres seviyem yönetilebilir düzeyde.", isCheck: 0 },
    { topic: 6, text: "İzin kullanma süreçlerim sorunsuzdur.", isCheck: 0 },
    { topic: 6, text: "Mesai bitiminde işten kopabiliyorum.", isCheck: 0 },
    { topic: 6, text: "Uzaktan/Hibrit çalışma imkanları adildir.", isCheck: 0 },
    { topic: 6, text: "İş yoğunluğu nedeniyle sağlığım bozulmuyor.", isCheck: 0 },
    { topic: 6, text: "Ailevi sorumluluklarımda şirketim anlayışlıdır.", isCheck: 0 },
    { topic: 6, text: "Yıllık iznimi istediğim zaman planlayabiliyorum.", isCheck: 0 },
    { topic: 6, text: "Şirketim mental sağlığıma değer verir.", isCheck: 0 },
    { topic: 6, text: "İş yüküm mesai saatlerine dengeli dağıtılmış.", isCheck: 0 },
    { topic: 6, text: "Acil durumlar dışında hafta sonu aranmıyorum.", isCheck: 0 },
    { topic: 6, text: "İş yerinde tükenmişlik hissetmiyorum.", isCheck: 0 },
    { topic: 6, text: "İş ve özel hayatımı dengede tutabiliyorum.", isCheck: 1 }, // CROSS CHECK 6
    { topic: 6, text: "Dinamik tempoda dinlenme şansı bulabiliyorum.", isBackup: 1 }, // BACKUP 5

    // TOPIC 7: VERIMLILIK (13 + 1 Cross Check + 1 Backup)
    { topic: 7, text: "İş süreçleri net tanımlanmıştır.", isCheck: 0 },
    { topic: 7, text: "Gereksiz bürokrasi işimi yavaşlatmıyor.", isCheck: 0 },
    { topic: 7, text: "Karar alma süreçleri hızlıdır.", isCheck: 0 },
    { topic: 7, text: "Görev ve sorumluluklarım belirgindir.", isCheck: 0 },
    { topic: 7, text: "Ekip içindeki iş bölümü adildir.", isCheck: 0 },
    { topic: 7, text: "Otomasyon araçları işimi kolaylaştırıyor.", isCheck: 0 },
    { topic: 7, text: "Hatalardan ders çıkarma kültürü vardır.", isCheck: 0 },
    { topic: 7, text: "Zaman yönetimi konusunda özgürüm.", isCheck: 0 },
    { topic: 7, text: "Bekleme süreleri operasyonu aksatmıyor.", isCheck: 0 },
    { topic: 7, text: "Raporlama süreçleri işe değer katıyor.", isCheck: 0 },
    { topic: 7, text: "İşimi engelleyen teknik sorunlar hızla çözülüyor.", isCheck: 0 },
    { topic: 7, text: "Dış kaynaklar/tedarikçiler verimli yönetiliyor.", isCheck: 0 },
    { topic: 7, text: "Şirket içindeki toplantı sıklığı idealdir.", isCheck: 0 },
    { topic: 7, text: "Kaynaklarımız verimli bir şekilde kullanılıyor.", isCheck: 1 }, // CROSS CHECK 7
    { topic: 7, text: "Hedeflere ulaşmak için gerekli yetkiye sahibim.", isBackup: 1 }, // BACKUP 6

    // TOPIC 8: UCRET (13 + 1 Cross Check + 1 Backup)
    { topic: 8, text: "Maaşım piyasa şartlarına göre rekabetçidir.", isCheck: 0 },
    { topic: 8, text: "Maaş ödemeleri zamanında yapılıyor.", isCheck: 0 },
    { topic: 8, text: "Yan haklar (özel sağlık vb.) tatmin edicidir.", isCheck: 0 },
    { topic: 8, text: "Performans primleri motivasyonumu artırıyor.", isCheck: 0 },
    { topic: 8, text: "Ulaşım/Yemek yardımları yeterlidir.", isCheck: 0 },
    { topic: 8, text: "Şirketim sadakate değer veriyor.", isCheck: 0 },
    { topic: 8, text: "Borç/Avans süreçleri çalışanı destekliyor.", isCheck: 0 },
    { topic: 8, text: "Ücret artış dönemi beklentilerimi karşılıyor.", isCheck: 0 },
    { topic: 8, text: "Özel günler için verilen hediyeler mutluluk verici.", isCheck: 0 },
    { topic: 8, text: "Emeklilik ve gelecek planlarımda güven hissediyorum.", isCheck: 0 },
    { topic: 8, text: "Maaş bordrom şeffaf ve anlaşılırdır.", isCheck: 0 },
    { topic: 8, text: "Yıllık ikramiye sistemi net tanımlanmıştır.", isCheck: 0 },
    { topic: 8, text: "Şirketim ek mesaileri adil öder.", isCheck: 0 },
    { topic: 8, text: "Hizmetlerimin karşılığını maddi olarak alıyorum.", isCheck: 1 }, // CROSS CHECK 8
    { topic: 8, text: "Şirket dışı teklifleri maaşım yüzünden reddediyorum.", isBackup: 1 }, // BACKUP 7

    // TOPIC 9: GENEL (3 Free Text)
    { topic: 9, text: "Şirketimizde en iyi işleyen 3 süreç/konu nedir? (Açık Uçlu)", isFree: 1 } as RawSoru,
    { topic: 9, text: "Şirketimizde acilen iyileştirilmesi gerektiğini düşündüğünüz konular nelerdir? (Açık Uçlu)", isFree: 1 } as RawSoru,
    { topic: 9, text: "Yönetime iletmek istediğiniz diğer tüm öneri ve görüşleriniz.", isFree: 1 } as RawSoru
  ];

  // Insert Topics (including new Topic 9)
  const allTopics = [...topics, { id: 9, adi: 'Genel Görüş ve Öneriler', sira: 9 }];
  for (const topic of allTopics) {
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_konu (id, anket_id, sira, konu_adi, sistem_konu)
      VALUES (${topic.id}, 1, ${topic.sira}, '${topic.adi}', 1)
      ON CONFLICT(id) DO UPDATE SET konu_adi = '${topic.adi}';
    `);
  }

  // 2. Clear existing questions for topic 1-9
  await prisma.$executeRawUnsafe(`DELETE FROM cma_soru WHERE konu_id IN (1,2,3,4,5,6,7,8,9)`);

  // 3. Insert Questions
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i] as any;
    const isLikert = q.isFree ? 0 : 1;
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_soru (id, konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif)
      VALUES (${i + 10}, ${q.topic}, '${q.text}', ${isLikert}, ${q.isCheck || 1}, ${q.isCheck || 0}, ${q.isBackup || 0}, 1)
      ON CONFLICT(id) DO NOTHING;
    `);
  }

  console.log('--- 120 Questions Seeded Successfully ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
