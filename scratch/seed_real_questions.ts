import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const questionBank = [
  {
    kategori: "Kurumsal Kültür ve Değerler",
    main: [
      "Şirketimizin temel değerleri günlük iş yapış şeklimize yansımaktadır.",
      "Şirketimizde açık, şeffaf ve güvene dayalı bir iletişim ortamı vardır.",
      "Şirketimizin etik kuralları ve ilkeleri herkes için eşit olarak uygulanır.",
      "Yenilikçi fikirler sunmak ve farklı yaklaşımlar denemek desteklenmektedir.",
      "Şirket içinde farklı görüşlere ve çeşitliliğe her zaman saygı duyulur.",
      "Hata yapmanın bir öğrenme fırsatı olarak görüldüğü bir kültürümüz var.",
      "Şirketimizin vizyonu ve misyonu bana ilham veriyor.",
      "Çalışanlar arasında adil ve ayrımcılıktan uzak bir yaklaşım sergilenir.",
      "Şirkette alınan önemli kararlar çalışanlara zamanında ve şeffaf iletilir.",
      "Kurum içinde yardımlaşma ve dayanışma kültürü oldukça güçlüdür.",
      "Şirketimiz, çalışanların psikolojik güvenliğini önemser.",
      "İşimi yaparken şirketimizin toplumsal fayda yarattığını hissediyorum."
    ],
    backup: [
      "Şirketin kurum içi etkinlikleri kültürel bağlarımızı güçlendiriyor.",
      "Yöneticiler şirket değerlerini davranışlarıyla örnek olarak gösterir."
    ]
  },
  {
    kategori: "Liderlik ve Yönetim Algısı",
    main: [
      "Bağlı olduğum yönetici, iş hedeflerimi net bir şekilde belirlememi sağlar.",
      "Yöneticim, performansım hakkında bana düzenli ve yapıcı geri bildirim verir.",
      "Yöneticim, profesyonel gelişimimi destekler ve bana mentorluk yapar.",
      "Üst yönetim, çalışanların görüş ve önerilerini dikkate alarak kararlar alır.",
      "Şirketimizin üst yönetimine duyduğum güven yüksektir.",
      "Bağlı olduğum yönetici, ekibine ilham verir ve motivasyonu yüksek tutar.",
      "Yöneticim, inisiyatif almamı ve kendi kararlarımı vermemi destekler.",
      "Üst yönetim, kriz anlarında soğukkanlı ve doğru stratejiler geliştirir.",
      "Yöneticimle yaşadığım sorunları açıkça konuşabileceğim bir ortam vardır.",
      "Yöneticim, ekibindeki bireylerin farklı yetkinliklerini iyi değerlendirir.",
      "Yöneticim, başarıları takdir etme ve kutlama konusunda özenlidir.",
      "Üst yönetim, şirketin gelecek hedefleri konusunda ekibi sürekli bilgilendirir."
    ],
    backup: [
      "Yöneticim iş dağılımını yaparken adil ve şeffaf davranır.",
      "Üst yönetim çalışanlarla ulaşılabilir ve samimi bir iletişim kurar.",
      "Yöneticim ekibin ihtiyaç duyduğu kaynakları sağlamakta proaktiftir."
    ]
  },
  {
    kategori: "İş-Özel Hayat Dengesi ve Çalışma Şartları",
    main: [
      "Mevcut çalışma saatlerim (esneklik/hibrit) iş-özel hayat dengemi kurmamı sağlıyor.",
      "İş yüküm, makul bir sürede tamamlayabileceğim seviyededir.",
      "Mesai saatleri dışında (akşam, hafta sonu vb.) iş için rahatsız edilmiyorum.",
      "İş stresim, kişisel hayatımı ve ruh sağlığımı olumsuz yönde etkilemiyor.",
      "Şirketimizin izin politikaları ihtiyaçlarımı karşılamak için yeterlidir.",
      "Özel durumlarda (hastalık, ailevi sorunlar) yöneticimden gerekli esnekliği görebiliyorum.",
      "Uzaktan/Hibrit çalışma altyapımız verimli bir şekilde işlemektedir.",
      "Çalışma ortamımız (ofis veya ev) fiziksel olarak sağlığımı destekleyecek şekildedir.",
      "Şirketimiz, çalışanların mental ve fiziksel sağlığını korumak için inisiyatifler alır.",
      "Molalarım ve dinlenme sürelerim iş günü içerisinde yeterlidir.",
      "İşimi yaparken kendimi aşırı tükenmiş (burnout) hissetmiyorum.",
      "Fazla mesai yapmam gerektiğinde, bu durum şirket tarafından adil şekilde telafi edilir."
    ],
    backup: [
      "Şirketin sunduğu esnek çalışma modelleri beklentilerime uygundur.",
      "İzin kullanmak istediğimde herhangi bir bürokratik zorlukla karşılaşmıyorum.",
      "Sağlık sorunları yaşadığımda şirket beni destekler."
    ]
  },
  {
    kategori: "Kariyer ve Kişisel Gelişim",
    main: [
      "Şirket içinde kariyer yolum ve ilerleme fırsatlarım benim için nettir.",
      "Şirketimizin sunduğu eğitim olanakları mesleki gelişimim için yeterlidir.",
      "Mevcut pozisyonum, yeteneklerimi ve potansiyelimi tam anlamıyla kullanmamı sağlıyor.",
      "Terfi süreçleri şeffaf, adil ve performansa dayalı olarak ilerlemektedir.",
      "Kendimi geliştirmek için farklı projelere/departmanlara katılma fırsatım var.",
      "Şirket içinde yeni beceriler öğrenmem için gerekli kaynaklar sağlanmaktadır.",
      "Performans değerlendirme sistemi, gelişim hedeflerimle uyumludur.",
      "Kariyer planlamam konusunda yöneticimle düzenli olarak görüşebiliyorum.",
      "Şirket, iç yetenekleri değerlendirmeye ve içeriden terfi ettirmeye öncelik verir.",
      "Son bir yıl içinde işimde yeni şeyler öğrenme ve gelişme fırsatı buldum.",
      "Eğitim taleplerim şirket yönetimi tarafından olumlu ve hızlı karşılanır.",
      "Yaptığım iş, gelecekteki kariyer hedeflerime ulaşmamda bana değer katıyor."
    ],
    backup: [
      "Kişisel gelişimim için şirket tarafından sağlanan dijital platformlar yeterlidir.",
      "Sektörel konferans ve etkinliklere katılımım şirket tarafından desteklenir."
    ]
  },
  {
    kategori: "Takım Çalışması ve İletişim",
    main: [
      "Ekibimdeki çalışma arkadaşlarımla bilgi paylaşımı ve işbirliği güçlüdür.",
      "Farklı departmanlarla olan iletişimimiz ve ortak çalışmalarımız verimlidir.",
      "Ekibimde karşılaşılan sorunlar suçlamak yerine çözüm odaklı ele alınır.",
      "Çalışma arkadaşlarım, yardıma ihtiyacım olduğunda beni her zaman destekler.",
      "Ekip içinde farklı düşüncelere ve bakış açılarına saygı gösterilir.",
      "Şirket içi kullanılan iletişim araçları (Slack, Teams vb.) işimi kolaylaştırıyor.",
      "Toplantılarımız verimli geçer ve belirlenen amaçlara hizmet eder.",
      "Ekip içinde yapıcı geri bildirim kültürü oturmuştur.",
      "Çalışma arkadaşlarımın uzmanlıklarına ve yetkinliklerine güveniyorum.",
      "Şirket içi bilgiye (dokümantasyon, süreçler) ulaşmak kolay ve hızlıdır.",
      "Yeni gelen çalışanların ekibe adaptasyonu için yeterli destek sağlanır.",
      "Ekibimizin iş süreçleri ve görev dağılımı net bir şekilde belirlenmiştir.",
      "Departmanlar arası bilgi siloları (kopuklukları) yaşanmamaktadır."
    ],
    backup: [
      "Ekibimiz, şirket hedeflerine ulaşmak için uyum içinde çalışmaktadır.",
      "Gereksiz e-posta ve toplantı trafiği yaşamıyoruz.",
      "Ekip başarılarımız ortak bir şekilde kutlanmaktadır."
    ]
  },
  {
    kategori: "Ücret, Ödüllendirme ve Yan Haklar",
    main: [
      "Aldığım temel ücret, piyasa koşullarına ve yaptığım işin zorluğuna göre adildir.",
      "Şirketimizin sunduğu yan haklar (sağlık sigortası, yemek, yol vb.) beklentilerimi karşılıyor.",
      "Gösterdiğim yüksek performans, maddi olarak adil bir şekilde ödüllendirilir.",
      "Şirket içi ödüllendirme ve prim sistemi şeffaf ve anlaşılırdır.",
      "Aynı veya benzer işi yapan diğer çalışanlarla ücret adaleti sağlandığını düşünüyorum.",
      "Maaş artış ve terfi dönemlerindeki kriterler objektif bir şekilde değerlendirilir.",
      "Şirketin sunduğu yan haklar (sosyal haklar vb.) yaşam kalitemi artırmaktadır.",
      "Yaptığım ekstra çalışmalar ve mesailer için adil bir karşılık alıyorum.",
      "Maddi olmayan ödüllendirme (teşekkür, plaket, izin vb.) uygulamaları motive edicidir.",
      "Şirketimizin ücret politikası hakkında çalışanlara yeterli şeffaflık sağlanmaktadır.",
      "Kriz dönemlerinde veya ekonomik dalgalanmalarda şirket çalışanını enflasyona karşı korur.",
      "Aldığım ücret, şirket içi sadakatimi ve motivasyonumu doğrudan artırmaktadır."
    ],
    backup: [
      "Yan hak paketleri, çalışanların farklı ihtiyaçlarına göre kişiselleştirilebilmektedir.",
      "Şirketimizin sunduğu ek faydalar (indirimler, spor salonu vb.) tatmin edicidir."
    ]
  },
  {
    kategori: "Şirkete Bağlılık ve İş Tatmini",
    main: [
      "Bu şirkette çalışmaktan genel anlamda çok büyük bir gurur duyuyorum.",
      "Gelecekte (2-3 yıl içinde) kariyerime hala bu şirkette devam etmeyi planlıyorum.",
      "Bu şirketi, çevremdeki yetenekli kişilere çalışmak için kesinlikle tavsiye ederim.",
      "İşim beni her sabah motive olmuş bir şekilde çalışmaya teşvik ediyor.",
      "Yaptığım işin şirketimizin genel hedeflerine nasıl katkı sağladığını net biliyorum.",
      "Şirketimizin pazardaki saygınlığı ve konumu beni motive ediyor.",
      "İşimi yaparken kendimi sadece bir çalışan değil, şirketin bir parçası gibi hissediyorum.",
      "Burada yaptığım iş benim kişisel değerlerimle tamamen örtüşmektedir.",
      "Başka bir şirketten benzer bir teklif alsam dahi burada kalmayı tercih ederim.",
      "Şirketimizin geleceğine ve sürdürülebilir büyümesine inancım tamdır.",
      "Müşterilerimize/kullanıcılarımıza sunduğumuz değer beni tatmin ediyor.",
      "Genel iş tatminim, geçmiş yıllara oranla daha olumlu bir yönde ilerliyor."
    ],
    backup: [
      "Şirketimizin başarı hikayeleri benim için kişisel bir gurur kaynağıdır.",
      "Yöneticiler, bağlılığımı artıracak aksiyonları düzenli olarak alırlar."
    ]
  },
  {
    kategori: "Fiziksel ve Teknolojik Altyapı",
    main: [
      "İşimi verimli yapabilmem için gereken donanım ve bilgisayar ekipmanlarına sahibim.",
      "Şirketimizde kullanılan yazılım ve programlar modern, hızlı ve ihtiyaçlarımı karşılıyor.",
      "Ofis ortamı (aydınlatma, sıcaklık, gürültü seviyesi) verimli çalışmaya uygundur.",
      "Uzaktan çalışırken şirket ağına ve dosyalarına güvenli ve hızlı erişebiliyorum.",
      "BT (IT) destek ekibi, yaşadığım teknik sorunlara hızlı ve etkili çözümler üretir.",
      "Ofisteki dinlenme ve sosyalleşme alanları ihtiyaçlarımı karşılamak için yeterlidir.",
      "Bilgi güvenliği kuralları, işimi yapmamı engellemeden beni ve şirketi korur.",
      "Şirketimiz teknolojik yenilikleri (AI, otomasyon vb.) iş süreçlerine entegre eder.",
      "Kullandığımız iç sistemler ve portallar kullanıcı dostudur.",
      "Ofis ergonomisi (masa, sandalye vb.) fiziksel sağlığımı desteklemektedir.",
      "Ofisteki temizlik ve hijyen standartları her zaman en üst seviyededir.",
      "Toplantı odalarının fiziksel ve teknolojik (sunum, ses, video) donanımları yeterlidir.",
      "İş için gerekli yazılım lisanslarına ve araçlarına bürokrasiye takılmadan ulaşabilirim.",
      "Dijital arşivleme ve belge yönetim sistemimiz beklentilerimi karşılıyor.",
      "Ortak çalışma alanlarının yerleşimi ekipler arası etkileşimi kolaylaştırıyor."
    ],
    backup: [
      "Evden çalışma düzeni için sağlanan teknolojik/finansal destek yeterlidir.",
      "Yeni çıkan araçları ve teknolojileri denememize olanak tanınır.",
      "İş sağlığı ve güvenliği tedbirleri ofis ortamında tam olarak uygulanmaktadır."
    ]
  }
];

async function main() {
  console.log('--- Generating Real 120 Questions (100 Main, 20 Backup) ---');
  const anketId = 1;

  // 1. Delete existing data for Anket 1
  await prisma.$executeRawUnsafe(`DELETE FROM cma_cevap WHERE anket_id = ?`, anketId);
  await prisma.$executeRawUnsafe(`DELETE FROM cma_yanit_durum WHERE anket_id = ?`, anketId);
  await prisma.$executeRawUnsafe(`DELETE FROM cma_soru WHERE konu_id IN (SELECT id FROM cma_konu WHERE anket_id = ?)`, anketId);
  await prisma.$executeRawUnsafe(`DELETE FROM cma_konu WHERE anket_id = ?`, anketId);

  // 2. Insert Topics and Questions
  let sira = 1;
  let totalMain = 0;
  let totalBackup = 0;

  for (const konu of questionBank) {
    // Insert Konu
    await prisma.$executeRawUnsafe(`
      INSERT INTO cma_konu (anket_id, sira, konu_adi, sistem_konu)
      VALUES (?, ?, ?, ?)
    `, anketId, sira, konu.kategori, 0);

    const newKonu = await prisma.$queryRawUnsafe<any[]>(`SELECT id FROM cma_konu WHERE anket_id = ? AND konu_adi = ? ORDER BY id DESC LIMIT 1`, anketId, konu.kategori);
    const konuId = newKonu[0].id;

    // Insert Main Questions (aktif = 1, yedek_soru_mu = 0)
    for (const soruMetni of konu.main) {
      await prisma.$executeRawUnsafe(`
        INSERT INTO cma_soru (konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, konuId, soruMetni, 1, 1, 0, 0, 1);
      totalMain++;
    }

    // Insert Backup Questions (aktif = 1, yedek_soru_mu = 1)
    for (const soruMetni of konu.backup) {
      await prisma.$executeRawUnsafe(`
        INSERT INTO cma_soru (konu_id, soru_metni, likert_skala, zorunlu, check_soru_mu, yedek_soru_mu, aktif)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, konuId, soruMetni, 1, 1, 0, 1, 1);
      totalBackup++;
    }
    
    console.log(`Added topic: "${konu.kategori}" | Main: ${konu.main.length}, Backup: ${konu.backup.length}`);
    sira++;
  }

  console.log(`--- Finished. Inserted ${totalMain} Main Questions and ${totalBackup} Backup Questions. ---`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
