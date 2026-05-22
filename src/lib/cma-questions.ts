export const CMA_TOPICS = [
  "İş Memnuniyeti ve İşin Doğası",
  "Yönetim ve Liderlik",
  "Çalışma Ortamı ve Kurum Kültürü",
  "Ücret ve Yan Haklar",
  "Kariyer Gelişimi ve Eğitim",
  "İletişim ve İşbirliği",
  "İş-Özel Yaşam Dengesi",
  "Şirket Aidiyeti ve Gelecek Vizyonu"
];

export const MANDATORY_END_QUESTIONS = [
  { text: "Şirketin geliştirilmesi gereken konu veya konular nedir?", type: "TEXT", isRequired: true },
  { text: "Şirketin sevdiğiniz, korunması gereken konu veya konular nedir?", type: "TEXT", isRequired: true },
  { text: "Önerileriniz nelerdir?", type: "TEXT", isRequired: true },
  { text: "Şirket patronu siz olsaydınız neyi farklı yapardınız?", type: "TEXT", isRequired: true }
];

export const DEFAULT_QUESTION_SET = [
  // 1. Yönetim ve Liderlik (15 Sorular)
  { topic: "Yönetim ve Liderlik", text: "Yöneticim bana karşı her zaman dürüst ve şeffaftır.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Yöneticim elde ettiğim başarıları düzenli olarak takdir eder.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Yöneticim mesleki gelişimim için bana fırsat yaratır.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Şirket hedefleri ve vizyonu bana net bir şekilde iletilmiştir.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Yöneticim karar alma süreçlerinde fikirlerimi ciddiye alır.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Şirket üst yönetiminin kararlarına ve vizyonuna güveniyorum.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "İşle ilgili bir sorunum olduğunda yöneticime çekinmeden gidebilirim.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Yöneticim iş yerindeki etik kurallara tam uyum gösterir.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Takım liderim/yöneticim ekibi motive etme konusunda yetkindir.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Şirket içinde yöneticiler çalışanlar arasında adil davranır.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Yöneticim teknik bilgisiyle bana gerektiğinde rehberlik eder.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Yöneticimin iletişim becerileri oldukça güçlüdür.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Şirket stratejileri operasyonel seviyede iyi uygulanıyor.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Üst yönetim çalışanların refahını önemsediğini hissettiriyor.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Yöneticim benden beklediklerini net bir şekilde ifade eder.", type: "RATING" },

  // 2. İş Memnuniyeti (15 Sorular)
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Yaptığım işin şirket başarısına doğrudan katkısını görebiliyorum.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Her sabah işe gelirken kendimi istekli hissediyorum.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Sahip olduğum yetenekleri işimde tam kapasite kullanabiliyorum.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İş yüküm, mesai saatleri içinde tamamlayabileceğim düzeydedir.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İşimde kendi kararlarımı alabilmek için yeterli özgürlüğe sahibim.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İşimi yapmak için gerekli teknik araç ve donanıma sahibim.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Gereksiz bürokratik işlemler işlerimi yavaşlatmıyor.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Görev ve sorumluluklarım tam olarak tanımlanmıştır.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İşimde yaratıcı çözümler üretmem için teşvik ediliyorum.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Şirketim hata yapmayı bir öğrenme süreci olarak değerlendirir.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Yaptığım işin topluma veya sektöre faydalı olduğunu düşünüyorum.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İşimin monoton olmadığını ve beni zihinsel olarak beslediğini düşünüyorum.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Proje süreçleri iyi planlanmış ve organize edilmiştir.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İşimde yeni şeyler öğrenme imkanım çok fazla.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Verilen sorumlulukların zorluk seviyesi gelişimime uygun.", type: "RATING" },

  // 3. Çalışma Ortamı ve Kurum Kültürü (15 Sorular)
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Ofisin fiziksel koşulları (ısı, ışık, ergonomi) konforludur.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Çalışma arkadaşlarımla yardımlaşma ve dayanışma içindeyiz.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Şirket içinde dedikodudan uzak, huzurlu bir ortam var.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Farklılıklara saygı gösterilen, kapsayıcı bir kurum kültürümüz var.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Şirket içi etkinlikler çalışanlar arasındaki bağı güçlendiriyor.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Ofis temizliği ve genel düzen standartlara uygundur.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "İş yerinde kendimi güvende hissediyorum.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Dinlenme alanları ve mutfak imkanları yeterlidir.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Şirketin etik değerleri benim kişisel değerlerimle örtüşüyor.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Uzaktan çalışma veya hibrit model uygulamaları başarılıdır.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Şirket içinde fikir ayrılıkları yapıcı bir şekilde çözülür.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Üst yönetim ile çalışanlar arasında duvarlar yoktur.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Kurum içi disiplin kuralları herkes için eşit uygulanır.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Şirketin marka imajı çalışanı olarak beni gururlandırıyor.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Çalışanların özel günleri (doğum günü vb.) önemsenir.", type: "RATING" },

  // 4. Ücret ve Yan Haklar (15 Sorular)
  { topic: "Ücret ve Yan Haklar", text: "Aldığım baz ücret piyasa koşullarına göre adildir.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Yan haklar (yemek, yol, özel sağlık vb.) beklentilerimi karşılıyor.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Prim ve bonus sistemi performansı gerçekten ödüllendiriyor.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Maaş artış dönemleri ve kriterleri net bir şekilde belirlenmiştir.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Fazla mesai yapıldığında karşılığı adil şekilde verilir.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Şirketin sunduğu sosyal yardımları yeterli buluyorum.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Eğitim ve kişisel gelişim bütçesi sunuluyor.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Performans değerlendirme sonuçları ücrete adil yansıyor.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Maaşım her ay zamanında ve eksiksiz yatırılır.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Şirket içi kıdem ödülleri motive edicidir.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Spor veya hobi kulübü gibi destekler mevcuttur.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Özel günlerde (bayram, yılbaşı vb.) verilen destekler yeterlidir.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Şirketin sağladığı teknolojik cihazlar güncel ve yeterlidir.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "İzin haklarımı dilediğim zaman kullanabiliyorum.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Yan haklarımı esnek bir şekilde seçebilme imkanım var.", type: "RATING" },

  // 5. Kariyer Gelişimi (10 Sorular)
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Şirket içindeki yükselme yolları net bir şekilde tanımlanmıştır.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Yeterli mesleki eğitim alma imkanına sahibim.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Şirketim kariyer hedeflerime ulaşmamda bana yardımcı oluyor.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Performans geri bildirimleri gelişimime katkı sağlıyor.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Şirket içi terfilerde liyakat (yetenek) esas alınır.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Yeni pozisyonlar açıldığında önce iç çalışanlara duyurulur.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Yöneticimle kariyer planım hakkında düzenli konuşuruz.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Kendi alanım dışındaki projelerde de görev alabiliyorum.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Mentorluk veya koçluk desteği alabiliyorum.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Şirketim yurt dışı veya farklı lokasyon fırsatları sunuyor.", type: "RATING" },

  // 6. İletişim ve İşbirliği (10 Sorular)
  { topic: "İletişim ve İşbirliği", text: "Departmanlar arasındaki bilgi akışı hızlı ve hatasızdır.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Şirket içi kararlar zamanında tüm çalışanlara duyurulur.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Farklı ekiplerle ortak projelerde uyum içinde çalışıyoruz.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Fikirlerimi üst yönetime ulaştırabileceğim kanallar açıktır.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Şirket içinde toplantı trafiği yönetilebilir düzeydedir.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Kullanılan iç iletişim araçları (Slack, Teams vb.) verimlidir.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Herkes birbirinin uzmanlık alanına saygı gösterir.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Şirket içinde şeffaf bir 'açık kapı' politikası izleniyor.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "İşimi yapmak için ihtiyaç duyduğum bilgiye kolayca erişirim.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Ekipler arası rekabet yıkıcı değil, yapıcı düzeydedir.", type: "RATING" },

  // 7. İş-Yaşam Dengesi (10 Sorular)
  { topic: "İş-Özel Yaşam Dengesi", text: "İşim, aile ve özel hayatıma ayırdığım süreyi engellemiyor.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Mesai saatleri dışında işle ilgili aranma baskısı hissetmiyorum.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Acil durumlarda izin almakta herhangi bir zorluk yaşamıyorum.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Şirketim çalışanların ruh sağlığını ve esenliğini önemsiyor.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "İş yükü planlaması makul ve sürdürülebilir düzeydedir.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Hafta sonları dinlenmeme saygı duyuluyor.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Uzun süreli projelerde aşırı yorulmuyorum (burnout riski düşük).", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Şirketim ebeveynlik gibi özel durumlara esneklik sağlıyor.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Tatile çıktığımda işlerden tamamen kopabiliyorum.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Çalışma saatleri kişisel verimliliğime uygun düzenleniyor.", type: "RATING" },

  // 8. Aidiyet ve Gelecek (10 Sorular)
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Bir arkadaşıma bu şirkette çalışmasını kesinlikle öneririm.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Şirketin geleceğinin çok parlak ve başarılı olacağına inanıyorum.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Burada çalışmaktan dolayı kendimi ayrıcalıklı hissediyorum.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Şirketin bir parçası olmaktan gurur duyuyorum.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Başka bir şirketten benzer bir teklif alsam burada kalmayı seçerim.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Şirketim sosyal sorumluluk projeleriyle topluma değer katıyor.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Şirketimin başarılarını kendi başarım gibi hissediyorum.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Önümüzdeki 2 yıl içinde bu şirkette çalışmaya devam etmek istiyorum.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Şirket içindeki gelişim imkanları beni heyecanlandırıyor.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Şirketin misyon ve vizyonuna yürekten inanıyorum.", type: "RATING" }
];

// BACKUP QUESTIONS (20 Sorular - Çeşitli konular)
export const BACKUP_QUESTION_SET = [
  { topic: "Yönetim ve Liderlik", text: "Yöneticim değişim yönetimi konusunda başarılıdır.", type: "RATING" },
  { topic: "Yönetim ve Liderlik", text: "Şirket içi liyakat sistemi herkes tarafından bilinir.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "Yaptığım işin zorluk derecesi beni geliştiriyor.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İş süreçleri teknolojik gelişmelere uygun güncelleniyor.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Ofis içi gürültü seviyesi çalışmaya uygundur.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Şirket içi ortak alanlar verimli kullanılıyor.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Kıdem artışları piyasa standartlarını yakalıyor.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "Sağlık sigortası kapsamı yeterli düzeydedir.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Eğitimler iş pratiğime doğrudan katkı sağlıyor.", type: "RATING" },
  { topic: "Kariyer Gelişimi ve Eğitim", text: "Şirket içi rotasyon imkanları mevcuttur.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Toplantı tutanakları şeffaf bir şekilde paylaşılır.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Kurum içi hiyerarşi işleri kolaylaştıran yapıdadır.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Şirketim hobilerime vakit ayırmamı teşvik eder.", type: "RATING" },
  { topic: "İş-Özel Yaşam Dengesi", text: "Esnek çalışma saatleri verimliliğimi artırıyor.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Şirketin pazar payının artacağına inanıyorum.", type: "RATING" },
  { topic: "Şirket Aidiyeti ve Gelecek Vizyonu", text: "Burada kazandığım deneyim CV'm için çok değerlidir.", type: "RATING" },
  { topic: "Çalışma Ortamı ve Kurum Kültürü", text: "Şirket içi öneri sistemimiz aktif çalışıyor.", type: "RATING" },
  { topic: "İş Memnuniyeti ve İşin Doğası", text: "İş sonuçlarımı yöneticimle rahatça tartışabiliyorum.", type: "RATING" },
  { topic: "Ücret ve Yan Haklar", text: "İnternet ve mobil paket destekleri yeterlidir.", type: "RATING" },
  { topic: "İletişim ve İşbirliği", text: "Çapraz fonksiyonel ekiplerle çalışmak kolaydır.", type: "RATING" }
];
