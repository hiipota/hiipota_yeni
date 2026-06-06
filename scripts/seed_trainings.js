const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const categoriesData = [
  {
    name: "KİŞİSEL GELİŞİM",
    trainings: [
      { name: "Zaman Yönetimi", desc: "Zamanı planlama, önceliklendirme, erteleme alışkanlığı ile baş etme ve kişisel verimlilik.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Etkili İletişim Becerileri", desc: "İş ortamında aktif dinleme, empati, beden dili ve net kendini ifade etme teknikleri.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Beden Dili ve Diksiyon", desc: "Profesyonel duruş, ses tonu yönetimi, telaffuz kuralları ve doğru hitabet esasları.", lvl: "Başlangıç", dur: "1 Gün" },
      { name: "Stres Yönetimi", desc: "Zorlayıcı durumlarda stres kaynaklarını tanıma, nefes teknikleri ve mental dayanıklılık.", lvl: "Orta", dur: "1 Gün" },
      { name: "Özgüven ve Motivasyon", desc: "İçsel motivasyonu tetikleme, hedeflere odaklanma ve öz-değer bilincini güçlendirme.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Problem Çözme Teknikleri", desc: "Analitik yaklaşımlar, kök neden analizi (5 Neden), beyin fırtınası ve çözüm üretme.", lvl: "Orta", dur: "8 Saat" },
      { name: "Karar Verme Becerileri", desc: "Seçenekleri analiz etme, risk/fırsat dengesi kurma ve sorumluluk alma cesareti.", lvl: "İleri", dur: "6 Saat" },
      { name: "Öfke Kontrolü", desc: "İş yerinde kriz anlarında duygusal kontrol, tetikleyicileri fark etme ve yapıcı iletişim.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Eleştirel Düşünme", desc: "Bilgiyi tarafsız süzgeçten geçirme, önyargılardan arınma ve rasyonel argümanlar sunma.", lvl: "İleri", dur: "1 Gün" },
      { name: "Duygusal Zeka", desc: "Duyguları anlama, başkalarının duygularını yönetme ve sosyal becerileri güçlendirme.", lvl: "Orta", dur: "8 Saat" },
      { name: "Yaratıcı Düşünme", desc: "Alışılmışın dışında fikirler üretme, tasarım odaklı düşünme (design thinking) metodolojisi.", lvl: "Orta", dur: "1 Gün" },
      { name: "Hedef Belirleme ve Planlama", desc: "SMART hedef kriterleri, iş planı hazırlama ve aşamalı aksiyon adımları geliştirme.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Topluluk Önünde Konuşma", desc: "Sahne heyecanını yenme, kitleyi etkileme, sunum dinamikleri ve soru-cevap yönetimi.", lvl: "Orta", dur: "1 Gün" },
      { name: "İkna ve Müzakere Teknikleri", desc: "Karşılıklı kazan-kazan ilkesiyle uzlaşma sağlama, ikna psikolojisi ve itiraz yönetimi.", lvl: "İleri", dur: "2 Gün" },
      { name: "Kişisel Marka Yönetimi", desc: "İş dünyasında bireysel konumlandırma, imaj yönetimi ve sosyal mecralarda profesyonel duruş.", lvl: "Orta", dur: "8 Saat" },
      { name: "Öz Disiplin Geliştirme", desc: "İrade gücünü yönetme, alışkanlık zincirleri kurma ve uzun vadeli hedeflere bağlılık.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "İş-Yaşam Dengesi", desc: "Özel hayat ile profesyonel hayatı dengede tutma, sınır koyma becerileri ve tükenmişlik önleme.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Pozitif Psikoloji", desc: "İyimserlik, psikolojik sermayeyi artırma ve iş ortamında pozitif kültürü yaygınlaştırma.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Empati Becerileri", desc: "Karşıdakinin bakış açısını anlama, empatik dinleme teknikleri ve çatışma azaltma.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Hızlı Okuma ve Bilgi İşleme", desc: "Göz kaslarını geliştirme, blok okuma, kavrama oranını artırma ve hızlı bilgi tarama.", lvl: "Orta", dur: "1 Gün" },
      { name: "Alışkanlık Yönetimi", desc: "Kötü alışkanlıkları değiştirme, tetikleyici-rutin-ödül mekanizmasıyla yeni alışkanlık kurma.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Bellek Teknikleri", desc: "Zihin haritaları, hafıza sarayı ve bilgileri uzun süreli bellekte saklama yöntemleri.", lvl: "Orta", dur: "8 Saat" },
      { name: "Dinleme Becerileri", desc: "Aktif dinleme, söz kesmeden anlama, geri bildirim yansıtma ve doğru soru sorma teknikleri.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Esneklik (Adaptasyon) Yeteneği", desc: "Değişen iş koşullarına uyum sağlama, esnek zihniyet yapısı geliştirme ve çeviklik.", lvl: "Orta", dur: "8 Saat" },
      { name: "İmaj ve Protokol Kuralları", desc: "Resmi törenler, iş yemekleri, giyim kodları ve kurumsal nezaket/saygı protokolü.", lvl: "Başlangıç", dur: "1 Gün" },
      { name: "Eleştiriye Açıklık", desc: "Yapıcı eleştirileri gelişim fırsatı olarak görme, savunmaya geçmeme ve geribildirim analizi.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "İnisiyatif Kullanma", desc: "Sorumluluk alma, proaktif davranarak sorunları önceden çözme ve karar mekanizmasını hızlandırma.", lvl: "Orta", dur: "6 Saat" },
      { name: "Sabır ve Hoşgörü", desc: "Krize dayanıklılık, farklı kültür ve karakterlere anlayış gösterme, iş yerinde tolerans.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Mizah ve Ekip Ruhu", desc: "Pozitif mizah kullanımı, iş stresi hafifletme ve takım içinde kaynaşmayı artırma.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Nefes ve Farkındalık Teknikleri", desc: "Doğru nefes alma, mindfulness egzersizleri ve odaklanma kalitesini yükseltme.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Zihinsel Dayanıklılık", desc: "Zorluklar karşısında yılmama, duygusal dayanıklılık (resilience) ve başarı odaklı zihin yapısı.", lvl: "İleri", dur: "8 Saat" },
      { name: "Öz Farkındalık", desc: "Kendi güçlü ve zayıf yönlerini, değerlerini ve tetikleyicilerini nesnel analiz etme.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Profesyonel Nezaket", desc: "İş yerinde selamlaşma, teşekkür etme, e-posta dili nezaketi ve ortak alan kullanım etiği.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "İş Yerinde Psikolojik Dayanıklılık", desc: "Mobbing ile baş etme, sınır çizme, psikolojik sağlığı koruma ve güvenli çalışma alanı.", lvl: "Orta", dur: "8 Saat" },
      { name: "Dijital Dikkat Yönetimi", desc: "Ekran süresi yönetimi, odaklanma dağıtıcıları engelleme ve dijital detoks pratikleri.", lvl: "Başlangıç", dur: "6 Saat" }
    ]
  },
  {
    name: "TEKNİK / MESLEKİ BECERİ",
    trainings: [
      { name: "Excel (İleri Seviye)", desc: "Düşeyara, Pivot Tablolar, makrolar, karmaşık formüller ve veri analizi teknikleri.", lvl: "İleri", dur: "2 Gün" },
      { name: "PowerPoint Etkili Sunum Teknikleri", desc: "Görsel hiyerarşi, slayt tasarımı, animasyon ve etkili mesaj aktarım yöntemleri.", lvl: "Orta", dur: "1 Gün" },
      { name: "Temel Ofis Programları (Word, Outlook)", desc: "Belge formatlama, e-posta kuralları, takvim yönetimi ve Outlook arşivleme.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Veri Analizi ve Raporlama", desc: "Ham verileri anlamlı içgörülere dönüştürme, trend analizi ve grafik okuma.", lvl: "Orta", dur: "2 Gün" },
      { name: "Proje Yönetimi (Temel)", desc: "WBS oluşturma, Gantt şeması, kaynak planlaması ve proje yaşam döngüsü.", lvl: "Başlangıç", dur: "2 Gün" },
      { name: "E-posta Yönetimi ve İş Yazışmaları", desc: "Resmi e-posta formatları, dil bilgisi kuralları ve profesyonel yazışma dili.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Sunum ve Rapor Hazırlama", desc: "Yönetici özeti hazırlama, veri görselleştirme ve rapor şablonları tasarımı.", lvl: "Orta", dur: "8 Saat" },
      { name: "Bulut Bilişim (Google Drive, OneDrive)", desc: "Dosya paylaşımı, ortak çalışma (collaboration), izin yönetimi ve sürüm geçmişi.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Müşteri İlişkileri Yönetimi (CRM)", desc: "Müşteri kartı oluşturma, satış fırsatları yönetimi ve CRM raporlamaları.", lvl: "Orta", dur: "1 Gün" },
      { name: "Dijital Pazarlama Temelleri", desc: "SEO, SEM, sosyal medya reklamcılığı ve dönüşüm oranları analizi.", lvl: "Başlangıç", dur: "2 Gün" },
      { name: "Sosyal Media Yönetimi", desc: "İçerik planlama, etkileşim analizleri ve marka algısını yönetme.", lvl: "Orta", dur: "1 Gün" },
      { name: "Grafik Tasarım Temelleri (Canva)", desc: "Görsel kompozisyon, renk uyumu ve Canva ile kurumsal materyal hazırlama.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Web Tasarımı Temelleri", desc: "Kullanıcı deneyimi (UX), responsive yapı ve temel web arayüz bileşenleri.", lvl: "Başlangıç", dur: "2 Gün" },
      { name: "SQL ve Veritabanı Yönetimi", desc: "SELECT sorguları, JOIN işlemleri, veri gruplama ve temel veritabanı yapısı.", lvl: "Orta", dur: "3 Gün" },
      { name: "Temel Muhasebe ve Fatura Takibi", desc: "Gelir-gider dengesi, fatura kesme, KDV hesaplamaları ve cari hesap takibi.", lvl: "Başlangıç", dur: "2 Gün" },
      { name: "Envanter ve Stok Yönetimi", desc: "Stok kartları, FIFO/LIFO yöntemleri, depo sayımları ve sipariş planlama.", lvl: "Orta", dur: "1 Gün" },
      { name: "İş Sağlığı ve Güvenliği Temel Eğitimi", desc: "Yasal yükümlülükler, risk analizi, iş kazalarını önleme ve ilk yardım bilgisi.", lvl: "Başlangıç", dur: "1 Gün" },
      { name: "Satış ve Pazarlama Teknikleri", desc: "Satış hunisi (funnel), itiraz karşılama, satış kapama ve müşteri segmentasyonu.", lvl: "Orta", dur: "2 Gün" },
      { name: "Müşteri Hizmetleri Süreçleri", desc: "Şikayet yönetimi, SLA süreleri, NPS ölçümü ve zor müşterilerle iletişim.", lvl: "Orta", dur: "1 Gün" },
      { name: "Kalite Yönetim Sistemi (ISO 9001 Temel)", desc: "Süreç analizi, ISO standartları, iç tetkik ve sürekli iyileştirme döngüsü.", lvl: "Orta", dur: "2 Gün" },
      { name: "İş Süreçleri Otomasyonu", desc: "RPA temelleri, Power Automate kullanımı ve manuel işleri otomatikleştirme.", lvl: "İleri", dur: "2 Gün" },
      { name: "Python Temelleri", desc: "Değişkenler, döngüler, fonksiyonlar ve temel script yazma pratikleri.", lvl: "Başlangıç", dur: "3 Gün" },
      { name: "Yapay Zeka Araçları (ChatGPT vb.)", desc: "Prompt engineering, yapay zeka ile içerik üretme ve iş verimliliği artırma.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "E-Ticaret Platformları (Trendyol, Shopify)", desc: "Ürün listeleme, sipariş karşılama, kampanya yönetimi ve kargo entegrasyonu.", lvl: "Orta", dur: "2 Gün" },
      { name: "Lojistik ve Kargo Yönetimi", desc: "Tedarik zinciri adımları, kargo süreç takibi ve dağıtım maliyetleri yönetimi.", lvl: "Orta", dur: "1 Gün" },
      { name: "İnsan Kaynakları Temel Süreçleri", desc: "İşe alım, bordrolama, izin süreçleri ve performans değerlendirme adımları.", lvl: "Başlangıç", dur: "2 Gün" },
      { name: "Faturalandırma ve E-Fatura", desc: "GİB portal entegrasyonu, e-fatura/e-arşiv kesme kuralları ve iptal süreçleri.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Teknik Çizim Okuma", desc: "Akış şemaları, mimari/teknik plan okuma kuralları ve semboller.", lvl: "Orta", dur: "1 Gün" },
      { name: "Makine ve Ekipman Bakımı", desc: "Önleyici bakım planı, arıza bildirme süreçleri ve İSG bakım kuralları.", lvl: "Orta", dur: "2 Gün" },
      { name: "Kodlama Temelleri (HTML/CSS)", desc: "Web sayfası yapısı, etiketler, stil özellikleri ve responsive tasarım mantığı.", lvl: "Başlangıç", dur: "2 Gün" },
      { name: "Power BI", desc: "Veri modelleri kurma, DAX formülleri ve interaktif dashboard tasarımları.", lvl: "İleri", dur: "2 Gün" },
      { name: "Veri Görselleştirme", desc: "Grafik türleri seçimi, renk teorisi ve veriyi hikayeleştirerek sunma.", lvl: "Orta", dur: "8 Saat" },
      { name: "API Kullanımı", desc: "REST API yapısı, Postman kullanımı, JSON formatı ve entegrasyon temelleri.", lvl: "İleri", dur: "1 Gün" },
      { name: "Siber Güvenlik Farkındalığı", desc: "Phishing saldırıları, şifre güvenliği, sosyal mühendislik ve veri sızıntılarını önleme.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "No-Code Araçlar", desc: "Kod yazmadan Webflow, Bubble veya Glide gibi araçlarla hızlı prototip geliştirme.", lvl: "Orta", dur: "2 Gün" }
    ]
  },
  {
    name: "YÖNETİM VE LİDERLİK",
    trainings: [
      { name: "Takım Yönetimi", desc: "Ekip hedefleri koyma, görev dağıtımı, motivasyon ve performans izleme metodolojisi.", lvl: "Orta", dur: "2 Gün" },
      { name: "Etkili Liderlik Becerileri", desc: "Liderlik stilleri, durumsal liderlik, vizyoner duruş ve ekiplere yön verme.", lvl: "İleri", dur: "2 Gün" },
      { name: "Performans Değerlendirme ve Geri Bildirim", desc: "Hedef bazlı değerlendirme, 360 derece geribildirim, yapıcı eleştiri sunma teknikleri.", lvl: "Orta", dur: "1 Gün" },
      { name: "Delegasyon ve Yetki Devri", desc: "Hangi işin kime atanacağı, sorumluluk paylaşımı ve delegasyon kontrol mekanizmaları.", lvl: "Orta", dur: "6 Saat" },
      { name: "Çatışma Yönetimi", desc: "Ekip içi anlaşmazlıkları çözme, arabuluculuk yapma ve çatışmayı avantaja çevirme.", lvl: "Orta", dur: "1 Gün" },
      { name: "Stratejik Planlama", desc: "SWOT analizi, uzun vadeli vizyon belirleme ve stratejik yol haritası çıkarma.", lvl: "İleri", dur: "2 Gün" },
      { name: "Kriz Yönetimi", desc: "Kriz anında karar alma, panik yönetimi, iletişim planı ve acil durum eylemleri.", lvl: "İleri", dur: "1 Gün" },
      { name: "Toplantı Yönetimi", desc: "Verimli toplantı gündemi hazırlama, zaman yönetimi ve aksiyon kararları takibi.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Mentorluk ve Koçluk Becerileri", desc: "GROW modeli, soru sorma sanatı, çalışan gelişimini destekleme ve yol gösterme.", lvl: "İleri", dur: "2 Gün" },
      { name: "Değişim Yönetimi", desc: "Değişime dirençle baş etme, yeni süreçlerin adaptasyonu ve değişim liderliği.", lvl: "İleri", dur: "1 Gün" },
      { name: "Zor İnsanlarla Baş Etme", desc: "Toksik karakterleri yönetme, profesyonel sınır çizme ve sakin iletişim kanalları.", lvl: "Orta", dur: "8 Saat" },
      { name: "Vizyon ve Misyon Belirleme", desc: "Şirket/departman hedeflerine uygun vizyon cümleleri tasarlama ve ekiplere aşılama.", lvl: "İleri", dur: "6 Saat" },
      { name: "İlham Verici Liderlik", desc: "Karizmatik liderlik, çalışanları hedefe bağlama ve yüksek sinerji yaratma pratikleri.", lvl: "İleri", dur: "1 Gün" },
      { name: "Duygusal Liderlik", desc: "Duyguları liderlik süreçlerine entegre etme, şefkatli yönetim ve psikolojik güvenlik.", lvl: "Orta", dur: "8 Saat" },
      { name: "Bütçe Yönetimi", desc: "Departman bütçesi planlama, maliyet kalemleri analizi ve tasarruf tedbirleri.", lvl: "İleri", dur: "1 Gün" },
      { name: "Hedeflerle Yönetim (MBO)", desc: "Şirket hedeflerini departman ve bireysel hedeflere indirgeme ve izleme.", lvl: "Orta", dur: "1 Gün" },
      { name: "Yetkinlik Bazlı Yönetim", desc: "Yetkinlik matrisi oluşturma, eksik yetkinlikleri analiz etme ve gelişim planları.", lvl: "Orta", dur: "1 Gün" },
      { name: "Çalışan Bağlılığını Artırma", desc: "Çalışan memnuniyeti anket sonuçlarını yorumlama, motivasyonel projeler ve takdir kültürü.", lvl: "Orta", dur: "1 Gün" },
      { name: "Uzaktan Ekip Yönetimi", desc: "Hibrit ve uzaktan çalışan takımlarda iletişim, iş takibi ve aidiyet duygusu yaratma.", lvl: "Orta", dur: "8 Saat" },
      { name: "Kariyer Planlama ve Gelişim", desc: "Çalışanların kariyer yollarını tasarlama, yedekleme planları (succession) oluşturma.", lvl: "İleri", dur: "1 Gün" },
      { name: "İşe Alım ve Mülakat Teknikleri", desc: "Yetkinlik bazlı soru sorma, aday değerlendirme formları ve önyargısız mülakat.", lvl: "Orta", dur: "2 Gün" },
      { name: "Oryantasyon Süreçleri Yönetimi", desc: "Yeni başlayan çalışanlar için buddy sistemi, 30-60-90 günlük planlama ve adaptasyon.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Ekip Ruhu Oluşturma", desc: "Takım içi sinerji geliştirme, iş dışı aktiviteler planlama ve güven ortamı tesis etme.", lvl: "Başlangıç", dur: "1 Gün" },
      { name: "Fikir Liderliği", desc: "Sektör trendlerini takip etme, yenilikçi fikirleri şirkete entegre etme ve öncülük etme.", lvl: "İleri", dur: "1 Gün" },
      { name: "Yenilikçi Liderlik", desc: "İnovasyonu teşvik eden yönetim yapısı, başarısızlıktan öğrenme kültürü kurma.", lvl: "İleri", dur: "1 Gün" },
      { name: "Açık Kapı Politikası Yönetimi", desc: "Hiyerarşik engelleri aşma, çalışanların geri bildirimlerini rahatça iletebileceği kanal tasarımları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Dönüşümcü Liderlik", desc: "Kurumsal dönüşüm süreçlerinde liderlik rolü, çalışanları değişime hazırlama.", lvl: "İleri", dur: "1 Gün" },
      { name: "Liderlikte Otantiklik", desc: "Dürüst, şeffaf ve kendi değerleriyle barışık liderlik yaklaşımı sergileme.", lvl: "İleri", dur: "8 Saat" },
      { name: "Toplumsal Duyarlılık Liderliği", desc: "Sosyal sorumluluk projeleri tasarlama, sürdürülebilir toplumsal fayda sağlama.", lvl: "Orta", dur: "6 Saat" },
      { name: "Liderlikte Sürdürülebilirlik", desc: "Çevre ve kaynak tasarrufu bilincini departman hedeflerine entegre etme.", lvl: "Orta", dur: "8 Saat" },
      { name: "Veri Odaklı Yönetim", desc: "Karar alma süreçlerinde sezgiler yerine KPI, OKR ve veri analiz raporlarını kullanma.", lvl: "İleri", dur: "1 Gün" },
      { name: "Hibrit Çalışma Liderliği", desc: "Ofis ve uzaktan çalışmanın dengelendiği çalışma modellerinde yönetim stratejileri.", lvl: "Orta", dur: "8 Saat" },
      { name: "Liderlikte Yapay Zeka Kullanımı", desc: "Yapay zeka araçlarıyla yönetsel iş yükünü azaltma ve karar destek sistemleri.", lvl: "İleri", dur: "1 Gün" },
      { name: "Karar Psikolojisi", desc: "Bilişsel yanılgıları fark etme, grup düşüncesi (groupthink) tuzaklarından kaçınma.", lvl: "İleri", dur: "8 Saat" },
      { name: "Yönetici İçin Finans Okuryazarlığı", desc: "P&L tablosu okuma, amortisman, departman maliyetlerini kontrol altında tutma.", lvl: "İleri", dur: "2 Gün" }
    ]
  },
  {
    name: "UYUM VE ORYANTASYON",
    trainings: [
      { name: "İşe Yeni Başlayanlar Oryantasyonu", desc: "Şirket kültürü, vizyonu, organizasyonel yapısı ve temel iş süreçleri tanıtımı.", lvl: "Başlangıç", dur: "1 Gün" },
      { name: "İş Sağlığı ve Güvenliği Temel Kuralları", desc: "Ofis içi acil durumlar, kazaları önleme ve yasal yükümlülük kuralları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Kişisel Verilerin Korunması (KVKK)", desc: "Veri işleme ilkeleri, veri saklama süreleri, rıza alma ve veri ihlali durumları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "İş Etiği ve Kuralları", desc: "Şirket içi davranış ilkeleri, dürüstlük, çıkar çatışmasını önleme kuralları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Çalışma Mevzuatı (İş Kanunu Temel)", desc: "Mesai saatleri, izin hakları, sözleşme fesihleri ve yasal çalışan hakları.", lvl: "Orta", dur: "8 Saat" },
      { name: "İşyeri Disiplin Kuralları", desc: "Disiplin kurulunun işleyişi, uyarı, ihtar ve savunma alma süreç kuralları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Acil Durum ve Tahliye Planları", desc: "Deprem, yangın gibi acil durumlarda tahliye yolları ve toplanma alanları.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "İlk Yardım Temel Eğitimi", desc: "Solunum durması, yaralanma ve bayılma gibi durumlarda yapılacak ilk müdahaleler.", lvl: "Başlangıç", dur: "2 Gün" },
      { name: "Bilgi Güvenliği ve Şifre Yönetimi", desc: "Güçlü şifre oluşturma, iki aşamalı doğrulama ve temiz masa politikası.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "İntihal ve Etik Davranışlar", desc: "Fikri mülkiyet hakları, başkalarının işlerini izinsiz kullanmama kuralları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Toplantı ve Ziyaretçi Kuralları", desc: "Şirket dışı ziyaretçileri karşılama, NDA imzalatma ve güvenlik kuralları.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "Kılık Kıyafet ve Protokol", desc: "Kurumsal giyim standartları ve iş ortamında protokol nezaket kuralları.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "Yangın Güvenliği Eğitimi", desc: "Yangın söndürme tüpü kullanımı, yangın sınıfları ve erken müdahale teknikleri.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "İş Kazası Raporlama Süreci", desc: "Kaza anında tutulacak tutanaklar, SGK bildirim süreleri ve alınacak önlemler.", lvl: "Orta", dur: "4 Saat" },
      { name: "Cinsel Taciz ve Ayrımcılık Politikaları", desc: "İş yerinde fırsat eşitliği, mobbing ve tacize karşı şirket içi koruma mekanizmaları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Gizlilik Sözleşmeleri ve Sır Saklama", desc: "Ticari sırların korunması, gizlilik sözleşmeleri (NDA) kapsamları ve cezai şartlar.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Şirket İçi Yazılım Kullanım Kuralları", desc: "Lisanssız yazılım kullanmama, kurumsal yazılımlarda güvenlik kuralları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Mesai ve Fazla Mesai Düzenlemeleri", desc: "Fazla mesai onay süreçleri, yıllık limitler ve fazla mesai ücret hesapları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Tatil ve İzin Prosedürleri", desc: "Yıllık izin talebi oluşturma, mazeret izinleri ve izin onay hiyerarşisi.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Rüşvet ve Yolsuzlukla Mücadele", desc: "Rüşvet karşıtı yasalar (FCPA vb.) ve şirket içi denetim prosedürleri.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Hediyeler ve Çıkar Çatışması Politikası", desc: "Müşteri ve tedarikçilerden hediye kabul etme limitleri ve bildirim esasları.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Sosyal Medya Kullanım Kuralları", desc: "Şirket adına konuşma sınırları, sosyal medyada kurumsal itibarın korunması.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Belgelerin Saklanması ve İmha", desc: "Fiziksel ve dijital arşiv kuralları, imha komitesi ve yasal saklama süreleri.", lvl: "Orta", dur: "4 Saat" },
      { name: "Toplantıda Alınması Gereken Önlemler", desc: "Gizli bilgilerin konuşulduğu toplantılarda ses kaydı ve dosya paylaşım sınırları.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "COVID-19 ve Hijyen Kuralları", desc: "Ofis içi dezenfeksiyon pratikleri, salgın hastalıklarda karantina ve önlemler.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "Ofis Kullanım Kuralları", desc: "Toplantı odası rezervasyonları, temiz mutfak ve ortak çalışma alanları etiği.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "Seyahat ve Harcama Politikaları", desc: "İş seyahati harcırahları, otel ve uçak rezervasyon limitleri ve masraf beyanı.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Çevre Politikaları ve Geri Dönüşüm", desc: "Sıfır atık projesi kuralları, kağıt ve enerji tasarrufu uygulamaları.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "Uzaktan Çalışma Rehberi", desc: "Evden çalışırken veri güvenliği, ergonomi ve çalışma saatlerine uyum.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "İhbar Hatları ve Etik Bildirim", desc: "Usulsüzlüklerin etik kurula anonim olarak bildirilmesi yolları ve güvenceler.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Dijital Etik", desc: "Sanal toplantılarda kamera açma kuralları, mesajlaşma kanallarında saygılı dil.", lvl: "Başlangıç", dur: "2 Saat" },
      { name: "Uzaktan Çalışma Güvenliği", desc: "VPN bağlantısı kullanımı, güvensiz Wi-Fi ağlarından korunma yöntemleri.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Şirket Kültürü Adaptasyonu", desc: "Şirket ritüelleri, takım arası iletişim kültürü ve kurumsal aidiyet pratikleri.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Kurumsal İletişim Kuralları", desc: "Logolu şablon kullanımı, sunum formatları ve basın açıklaması süreçleri.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Veri Gizliliği Farkındalığı", desc: "Müşteri ve çalışan verilerinin güvenli saklanması ve şifrelenmesi kuralları.", lvl: "Başlangıç", dur: "4 Saat" }
    ]
  },
  {
    name: "TAKIM VE İŞ BİRLİĞİ",
    trainings: [
      { name: "Etkili Takım Çalışması", desc: "Takım rollerini anlama (Belbin), ortak hedef bilinci ve birlikte başarma.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Departmanlar Arası İletişim", desc: "Silo zihniyetini yıkma, departmanlar arası iş akışlarını kolaylaştırma.", lvl: "Orta", dur: "8 Saat" },
      { name: "İş Birliği ve Koordinasyon", desc: "Grup çalışmalarında görev dağılımı, takip mekanizmaları ve ortak ajanda.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Ortak Hedef Belirleme", desc: "Takım OKR'leri yazma, bireysel katkıyı hedeflere bağlama yöntemleri.", lvl: "Orta", dur: "6 Saat" },
      { name: "Ekip İçi Güven Oluşturma", desc: "Açık iletişim, dürüstlük, hata yapma özgürlüğü ve psikolojik güven ortamı.", lvl: "Başlangıç", dur: "1 Gün" },
      { name: "Geri Bildirim Kültürü", desc: "Anlık ve yapıcı geribildirim verme/alma pratikleri, takdir etme alışkanlığı.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Çatışma Çözme ve Arabuluculuk", desc: "Fikir ayrılıklarında orta yolu bulma, yapıcı tartışma teknikleri.", lvl: "Orta", dur: "8 Saat" },
      { name: "Toplantılarda Katılım ve Dinamikler", desc: "Sessiz üyeleri dahil etme, baskın karakterleri dengeleme, verimli oturum.", lvl: "Orta", dur: "6 Saat" },
      { name: "Ekip Ruhu ve Aidiyet", desc: "Ortak değerler etrafında toplanma, takım olgusunu pekiştiren aktiviteler.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "İş Birliğinde Dijital Araçlar", desc: "Slack, Teams, Trello, Miro gibi araçları takım olarak etkin kullanma.", lvl: "Başlangıç", dur: "8 Saat" },
      { name: "Beyin Fırtınası Teknikleri", desc: "SCAMPER yöntemi, fikir havuzları oluşturma, yaratıcı beyin fırtınaları.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Uzaktan Takım Çalışması", desc: "Uzaktan koordinasyon, asenkron iletişim kuralları ve günlük senkronizasyon.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Paylaşılan Dosya Yönetimi", desc: "Ortak dosya düzeni, klasör isimlendirme standartları ve erişim hiyerarşisi.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Roller ve Sorumlulukların Netleşmesi", desc: "RACI matrisi hazırlama, kimin neyden sorumlu olduğunu netleştirme.", lvl: "Orta", dur: "6 Saat" },
      { name: "Ortak Problem Çözme", desc: "Farklı departmanların katılımıyla ortak kriz masası ve beyin fırtınaları.", lvl: "Orta", dur: "8 Saat" },
      { name: "Birlikte Karar Alma Süreçleri", desc: "Konsensus sağlama yolları, oylama teknikleri ve çoğunluk kararı yönetimi.", lvl: "Orta", dur: "6 Saat" },
      { name: "Takım Halinde Yaratıcılık", desc: "Kolektif zekayı tetikleme, ortak projelerde inovasyon atölyeleri düzenleme.", lvl: "Orta", dur: "8 Saat" },
      { name: "Sessiz Çalışanları Aktif Hale Getirme", desc: "İçedönük çalışanların potansiyelini ortaya çıkarma, söz hakkı yönetimi.", lvl: "Orta", dur: "6 Saat" },
      { name: "Ekip İçi Mentorluk", desc: "Kıdemli çalışanların yeni üyelere bilgi aktarımı (shadowing) modelleri.", lvl: "Orta", dur: "8 Saat" },
      { name: "Başarı Paylaşımı ve Takdir", desc: "Ulaşılan hedefleri kutlama, bireysel ve takım başarılarını ödüllendirme.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Ekip Performansının Ölçülmesi", desc: "Takım KPI'ları, hız (velocity) ölçümleri ve retrospektif toplantıları.", lvl: "İleri", dur: "8 Saat" },
      { name: "Birbirini Tamamlama ve Dayanışma", desc: "İş yükü paylaşımı, eksikleri kapatma ve ekip içi yardımlaşma bilinci.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Ekip Sosyal Etkinlikleri Düzenleme", desc: "İş dışı bağları güçlendiren eğlenceli ve öğretici sosyal organizasyonlar.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Çapraz Fonksiyonel Projeler", desc: "Farklı yetkinliklerden oluşan geçici proje takımlarında çalışma esasları.", lvl: "İleri", dur: "1 Gün" },
      { name: "Ekip Toplantılarında Zaman Yönetimi", desc: "Stand-up toplantı süreleri, konudan sapmayı önleme, timebox teknikleri.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Farklılıklara Saygı (Diversity)", desc: "Kapsayıcı iş ortamı, farklı kültür ve görüşlerin zenginlik olarak görülmesi.", lvl: "Başlangıç", dur: "6 Saat" },
      { name: "Ekip Onayı ile Hata Yönetimi", desc: "Hatalardan ders çıkarma (blameless post-mortem) ve suçlama kültürünü önleme.", lvl: "Orta", dur: "6 Saat" },
      { name: "Ortak Ajanda ve Takvim Kullanımı", desc: "Toplantı çakışmalarını önleme, takvim şeffaflığı ve odaklanma saatleri koyma.", lvl: "Başlangıç", dur: "4 Saat" },
      { name: "Ekip Vizyonu Oluşturma", desc: "Takımın varoluş amacını ve hedeflerini ortak bir vizyonda birleştirme.", lvl: "Orta", dur: "8 Saat" },
      { name: "Rekabet ve İş Birliği Dengesi", desc: "Ekip içi yıkıcı rekabeti önleme, yapıcı iş birliğini ödüllendirme.", lvl: "Orta", dur: "6 Saat" },
      { name: "Çevik Takım Çalışması", desc: "Scrum ve Kanban temelleri, sprint planlama, günlükler ve retro adımları.", lvl: "Orta", dur: "1 Gün" },
      { name: "Hibrit Ekip Dinamikleri", desc: "Ofistekiler ile uzaktakiler arasındaki bağları eşitlikçi yönetme yolları.", lvl: "Orta", dur: "8 Saat" },
      { name: "Sessiz Toplantı Teknikleri", desc: "Konuşmadan önce sessizce fikir yazma (brainwriting) ve verimli oylama.", lvl: "Orta", dur: "6 Saat" },
      { name: "Kolektif Problem Çözme", desc: "Tüm ekibin katılımıyla büyük operasyonel tıkanıklıkları aşma seansları.", lvl: "Orta", dur: "8 Saat" },
      { name: "Takım İçinde Bilgi Paylaşımı", desc: "Kurumsal hafıza oluşturma, Wiki/Confluence kullanımı ve dokümantasyon.", lvl: "Başlangıç", dur: "6 Saat" }
    ]
  }
];

async function main() {
  console.log('Seeding training categories and items...');

  for (const catData of categoriesData) {
    // Önce kategoriyi ekle veya bul (Global olarak tenantId: null)
    let category = await prisma.trainingCategory.findFirst({
      where: { name: catData.name, tenantId: null }
    });

    if (!category) {
      category = await prisma.trainingCategory.create({
        data: {
          name: catData.name,
          tenantId: null
        }
      });
      console.log(`Created Category: ${category.name}`);
    } else {
      console.log(`Category exists: ${category.name}`);
    }

    // Şimdi eğitimleri ekle
    for (const train of catData.trainings) {
      const exists = await prisma.trainingItem.findFirst({
        where: { name: train.name, categoryId: category.id }
      });

      if (!exists) {
        await prisma.trainingItem.create({
          data: {
            categoryId: category.id,
            name: train.name,
            description: train.desc,
            level: train.lvl,
            duration: train.dur
          }
        });
      }
    }
    console.log(`Seeded ${catData.trainings.length} trainings under ${catData.name}`);
  }

  console.log('Training needs seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
