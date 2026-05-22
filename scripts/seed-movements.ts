import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DATA = [
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Aday Referans Kontrolü", desc: "İşe alım öncesi referansların aranıp teyit edilmesi.", approver: "İK Müdürü", executor: "İşe Alım Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "İşe Alım Teklif Mektubu", desc: "Adaya sunulacak maaş ve unvanın resmi teklifi.", approver: "Genel Müdür", executor: "İşe Alım Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Özlük Dosyası Evrakları", desc: "Kimlik, diploma, sabıka kaydı vb. evrakların toplanması.", approver: "İK Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "SGK İşe Giriş Bildirgesi", desc: "İş başından önce SGK girişinin resmi olarak yapılması.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "İş Sözleşmesi İmzası", desc: "Çalışma şartlarını belirleyen sözleşmenin ıslak imzası.", approver: "Genel Müdür", executor: "İK Operasyon Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Gizlilik ve Rekabet (NDA)", desc: "Veri koruma ve rekabet kısıtlaması için yasal imza.", approver: "Hukuk Müşaviri", executor: "İK Operasyon Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "KVKK Açık Rıza Metni", desc: "Çalışan verilerinin işlenmesi için yasal iznin alınması.", approver: "Hukuk Müşaviri", executor: "İK Operasyon Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Etik Kurallar Taahhüdü", desc: "Şirketin çalışma prensiplerinin çalışana tebliği.", approver: "Uyum Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Banka Maaş Hesabı", desc: "Anlaşmalı bankadan maaş hesabı açılış talimatı.", approver: "Finans Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Banka IBAN Kaydı", desc: "Açılan hesabın bordro sistemine tanımlanması.", approver: "Finans Müdürü", executor: "Bordro Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "AGİ/Vergi İndirimi", desc: "Engellilik vb. yasal vergi indirim belgelerinin kaydı.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "BES (Emeklilik) Kaydı", desc: "Zorunlu Otomatik Katılım BES sistemine kayıt.", approver: "Finans Müdürü", executor: "Bordro Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Özel Sağlık Sigortası", desc: "Yan hak kapsamındaki ÖSS poliçesinin başlatılması.", approver: "İK Müdürü", executor: "Yan Haklar Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Hoşgeldin Duyurusu", desc: "Yeni personelin tüm şirkete e-posta ile tanıtılması.", approver: "İK Müdürü", executor: "Kurumsal İletişim Uzmanı" },
  { process: "ONBOARDING", category: "İnsan Kaynakları", task: "Sendika Kayıt Bildirimi", desc: "Sendikalı işçiler için üyelik ve aidat sürecinin tesisi.", approver: "Endüstriyel İlişkiler Md.", executor: "Bordro Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Active Directory Hesabı", desc: "Tüm ağlara giriş için ana kullanıcı profilinin açılışı.", approver: "IT Altyapı Müdürü", executor: "Sistem Yöneticisi" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Kurumsal E-Posta", desc: "isim.soyisim@sirket formatında mail açılışı.", approver: "IT Altyapı Müdürü", executor: "Sistem Yöneticisi" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Donanım Belirleme", desc: "Pozisyona uygun bilgisayar segmentinin seçimi.", approver: "Departman Yöneticisi", executor: "IT Satın Alma Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Bilgisayar Kurulumu", desc: "İşletim sistemi ve temel programların cihaza kurulması.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Laptop Çantası Teslimi", desc: "Kurumsal logolu taşıma çantasının zimmetlenmesi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Mouse ve Klavye", desc: "Klavye ve mouse setinin tutanakla teslimi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "İkinci Monitör Teslimi", desc: "Çift ekran gerektiren pozisyonlar için monitör tahsisi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Cep Telefonu Cihazı", desc: "Saha veya yönetim ekibi için akıllı telefon tahsisi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Kurumsal Hat (SIM)", desc: "Görüşme ve internet paketli şirket hattı tahsisi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Masaüstü IP Telefon", desc: "Çalışan için dahili numara ve IP telefon kurulumu.", approver: "IT Altyapı Müdürü", executor: "Ağ Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "VPN Uzaktan Erişim", desc: "Ofis dışından şirket sunucularına güvenli bağlantı izni.", approver: "Bilgi Güvenliği Müdürü", executor: "Ağ Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "ERP / SAP Kullanıcısı", desc: "Muhasebe, üretim yazılımında yetki tanımlaması.", approver: "Süreç Yöneticisi", executor: "ERP Sistem Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "CRM Sistem Yetkisi", desc: "Müşteri veritabanına giriş yetkisinin verilmesi.", approver: "Satış Müdürü", executor: "CRM Yöneticisi" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Dosya Sunucu İzni", desc: "Departmana ait ortak klasörlerde okuma/yazma yetkisi.", approver: "Departman Yöneticisi", executor: "Sistem Yöneticisi" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Slack / Teams Lisansı", desc: "İç haberleşme yazılımları için hesap oluşturulması.", approver: "IT Altyapı Müdürü", executor: "Sistem Yöneticisi" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Özel Yazılım Lisansı", desc: "Adobe, AutoCAD gibi pozisyona özel lisans alımı.", approver: "Departman Yöneticisi", executor: "IT Satın Alma Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Yazıcı (Printer) Kodu", desc: "Ortak yazıcılardan çıktı için kotalı PIN verilmesi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Firewall (İnternet) Ayarı", desc: "İnternet filtrelemelerinin pozisyona göre ayarlanması.", approver: "Bilgi Güvenliği Müdürü", executor: "Ağ Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Wi-Fi Sertifika Kaydı", desc: "Cihazlar için kurumsal Wi-Fi ağına güvenli giriş.", approver: "IT Altyapı Müdürü", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "E-Posta İmza Şablonu", desc: "Şirket standardı e-posta alt imzasının eklenmesi.", approver: "Kurumsal İletişim Md.", executor: "IT Destek Uzmanı" },
  { process: "ONBOARDING", category: "Bilgi İşlem (IT)", task: "Antivirüs / DLP", desc: "Veri sızıntısını önleyici ajanların cihaza yüklenmesi.", approver: "Bilgi Güvenliği Müdürü", executor: "Sistem Yöneticisi" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Çalışma Masası Tahsisi", desc: "Fiziksel çalışma alanının ve masanın ayarlanması.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Çalışma Sandalyesi", desc: "Ergonomik ofis sandalyesinin ayarlanması.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Keson/Çekmece Anahtarı", desc: "Kişisel eşyalar için kilitlenebilir dolap tahsisi.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Bina Giriş Kartı", desc: "Binaya ve yetkili katlara geçiş için manyetik kart.", approver: "Güvenlik Müdürü", executor: "Güvenlik Operatörü" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Yemek Kartı / Multinet", desc: "Yemek kartı siparişi veya yemekhane kaydı.", approver: "Finans Müdürü", executor: "İdari İşler Uzmanı" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Personel Servis Kaydı", desc: "Uygun servis güzergahına çalışanın eklenmesi.", approver: "İdari İşler Müdürü", executor: "Ulaştırma Sorumlusu" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Otopark Plaka Tanımı", desc: "Araçlı personel için plakanın bariyer sistemine kaydı.", approver: "İdari İşler Müdürü", executor: "Güvenlik Operatörü" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Hoşgeldin Kiti (Kupa vb.)", desc: "Şirket logolu defter, kupa gibi karşılama seti teslimi.", approver: "Kurumsal İletişim Md.", executor: "İdari İşler Uzmanı" },
  { process: "ONBOARDING", category: "İdari İşler", task: "İş Kıyafeti / Üniforma", desc: "Beden ölçüsüne göre üniforma veya iş kıyafeti teslimi.", approver: "Departman Yöneticisi", executor: "Depo Sorumlusu" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Kartvizit Siparişi", desc: "Unvan ve iletişim bilgilerini içeren fiziksel kartvizit.", approver: "Pazarlama Müdürü", executor: "İdari İşler Uzmanı" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Şirket Aracı Tedariği", desc: "Araç hakkı varsa kiralama şirketinden yeni araç talebi.", approver: "Genel Müdür", executor: "Filo Yöneticisi" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Araç Teslim Tutanağı", desc: "Aracın hasar ekspertiziyle personele zimmetlenmesi.", approver: "İdari İşler Müdürü", executor: "Filo Yöneticisi" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Yakıt Kartı Açılışı", desc: "Araç için akaryakıt otomatik alım limitinin açılışı.", approver: "Finans Müdürü", executor: "İdari İşler Uzmanı" },
  { process: "ONBOARDING", category: "İdari İşler", task: "HGS/OGS Cihazı", desc: "Otoyol geçişleri için cihazın araca tanımlanması.", approver: "Finans Müdürü", executor: "Filo Yöneticisi" },
  { process: "ONBOARDING", category: "İdari İşler", task: "Santral Rehber Kaydı", desc: "Şirket dahili telefon listesinin güncellenmesi.", approver: "İdari İşler Müdürü", executor: "Santral Görevlisi" },
  { process: "ONBOARDING", category: "Finans / Muhasebe", task: "Masraf Merkezi (Cost)", desc: "Giderlerin doğru departman bütçesine bağlanması.", approver: "Mali İşler Müdürü", executor: "Bütçe Uzmanı" },
  { process: "ONBOARDING", category: "Finans / Muhasebe", task: "Avans Cari Hesabı", desc: "İş avansları için muhasebede cari kod açılışı.", approver: "Muhasebe Müdürü", executor: "Muhasebe Uzmanı" },
  { process: "ONBOARDING", category: "Finans / Muhasebe", task: "Şirket Kredi Kartı", desc: "Belli pozisyonlar için bankadan şirket kartı talebi.", approver: "Mali İşler Müdürü", executor: "Finans Uzmanı" },
  { process: "ONBOARDING", category: "Finans / Muhasebe", task: "Masraf (Expense) Sistemi", desc: "Fiş/fatura girebilmesi için masraf uygulamasına kayıt.", approver: "Muhasebe Müdürü", executor: "Muhasebe Uzmanı" },
  { process: "ONBOARDING", category: "Finans / Muhasebe", task: "E-Fatura Portal Yetkisi", desc: "Finans ekibi için e-fatura sistemlerine giriş izni.", approver: "Mali İşler Müdürü", executor: "Muhasebe Yöneticisi" },
  { process: "ONBOARDING", category: "İSG / Kalite", task: "Temel İSG Eğitimi", desc: "Yasal zorunlu İş Sağlığı ve Güvenliği eğitiminin verilmesi.", approver: "İş Güvenliği Uzmanı", executor: "İSG Eğitmeni" },
  { process: "ONBOARDING", category: "İSG / Kalite", task: "Baret ve Çelik Ayakkabı", desc: "Gerekiyorsa koruyucu kişisel donanımların zimmeti.", approver: "İş Güvenliği Uzmanı", executor: "Depo Sorumlusu" },
  { process: "ONBOARDING", category: "İSG / Kalite", task: "İşe Giriş Sağlık Raporu", desc: "İşyeri hekiminden \"çalışabilir\" onayının alınması.", approver: "İşyeri Hekimi", executor: "İşyeri Hemşiresi" },
  { process: "ONBOARDING", category: "İSG / Kalite", task: "Acil Durum İletişim", desc: "Kaza anında ulaşılacak yakınların iletişim bilgisi alımı.", approver: "İK Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "ONBOARDING", category: "İSG / Kalite", task: "Ergonomi Rehberi", desc: "Ofis çalışanlarına masa başı ergonomi kılavuzu iletimi.", approver: "İş Güvenliği Uzmanı", executor: "İşyeri Hemşiresi" },
  { process: "ONBOARDING", category: "Eğitim", task: "Şirket Oryantasyonu", desc: "Şirket kültürünün aktarıldığı sınıf içi eğitim.", approver: "Eğitim Müdürü", executor: "Eğitim Uzmanı" },
  { process: "ONBOARDING", category: "Eğitim", task: "Bilgi Güvenliği Eğitimi", desc: "Phishing ve şifre güvenliği e-eğitim ataması.", approver: "Bilgi Güvenliği Müdürü", executor: "IT Uyum Uzmanı" },
  { process: "ONBOARDING", category: "Eğitim", task: "Mesleki Yeterlilik (MYK)", desc: "Teknik personel için belge eksiklerinin takibi.", approver: "Eğitim Müdürü", executor: "Eğitim Uzmanı" },
  { process: "ONBOARDING", category: "Eğitim", task: "İlkyardım Eğitimi Takibi", desc: "Zorunlu ilkyardımcı kotası için eğitim planlaması.", approver: "İş Güvenliği Uzmanı", executor: "Eğitim Uzmanı" },
  { process: "ONBOARDING", category: "Departman", task: "Ekip Tanışma Toplantısı", desc: "Bölüm yöneticisinin yeni kişiyi ekibe tanıtması.", approver: "Departman Yöneticisi", executor: "Departman Asistanı" },
  { process: "ONBOARDING", category: "Departman", task: "Buddy (Rehber) Ataması", desc: "İlk 1 ay alışmasını sağlayacak mesai arkadaşı tayini.", approver: "Departman Yöneticisi", executor: "İK Eğitim Uzmanı" },
  { process: "ONBOARDING", category: "Departman", task: "Toplantı Davetleri", desc: "Haftalık statü takvim davetlerine kişinin eklenmesi.", approver: "Departman Yöneticisi", executor: "Departman Asistanı" },
  { process: "ONBOARDING", category: "Departman", task: "İlk 90 Gün Hedefleri", desc: "Deneme süresinde beklenen somut çıktıların sisteme girişi.", approver: "Departman Yöneticisi", executor: "Departman Yöneticisi" },
  { process: "ONBOARDING", category: "Departman", task: "Müşteri Tanıştırması", desc: "Dış paydaşlarla iletişime geçecek personelin takdimi.", approver: "Departman Yöneticisi", executor: "Ekip Lideri" },
  
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "İstifa/Fesih Dilekçesi", desc: "Ayrılma kararının ıslak imzalı bir belgeyle tescili.", approver: "İK Müdürü", executor: "İK İş Ortağı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "İhbar Süresi Kararı", desc: "İhbar süresinin çalışılarak mı ücretle mi geçeceği kararı.", approver: "Departman Yöneticisi", executor: "İK Operasyon Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Çıkış Mülakatı (Exit)", desc: "Şirketten ayrılma nedenlerini analiz için görüşme.", approver: "İK Müdürü", executor: "İşe Alım Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "İbraname (Aklama) Formu", desc: "İşçi/işveren arası alacak kalmadığına dair yasal onay.", approver: "Hukuk Müşaviri", executor: "İK Operasyon Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Çalışma/Hizmet Belgesi", desc: "Kanunen zorunlu hizmet ve tecrübe belgesinin teslimi.", approver: "İK Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "SGK Çıkış Bildirgesi", desc: "Kanuni süresi içinde sigorta çıkış kodunun girişi.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "İŞKUR Çıkış Bildirimi", desc: "İşsizlik maaşı hakedişi için devlet portalına bildirim.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Özel Sağlık Sigorta İptali", desc: "Çalışanın özel poliçesinin iptali veya bireysele devri.", approver: "İK Müdürü", executor: "Yan Haklar Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "BES / Hayat Sigortası İptali", desc: "Otomatik BES ve hayat sigortası kesintilerinin iptali.", approver: "Finans Müdürü", executor: "Bordro Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Zimmet Kapatma Formu", desc: "Departmanlardan \"ilişiği kesilmiş, borcu yoktur\" imzası.", approver: "İK Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Özlük Arşivleme", desc: "Kişinin sicil dosyasının 10 yıl saklanmak üzere arşivi.", approver: "İK Müdürü", executor: "Arşiv Sorumlusu" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Rekabet Yasağı Takibi", desc: "Rakip firmaya geçişin hukuken denetlenmesi süreci.", approver: "Hukuk Müşaviri", executor: "Hukuk Avukatı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Dava / İcra Bildirimi", desc: "İcralık personelin durumunun İcra Dairesine bildirimi.", approver: "Hukuk Müşaviri", executor: "Bordro Uzmanı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Disiplin Dosyası Kapanışı", desc: "Devam eden disiplin sürecinin nihayete erdirilmesi.", approver: "Hukuk Müşaviri", executor: "İK İş Ortağı" },
  { process: "OFFBOARDING", category: "İnsan Kaynakları", task: "Sendika Çıkış Bildirimi", desc: "Sendikalı işçi çıkışında sendikaya resmi bildirim.", approver: "Endüstriyel İlişkiler Md.", executor: "Bordro Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Active Directory Bloke", desc: "Windows açılış ve iç ağlara giriş şifresinin dondurulması.", approver: "Bilgi Güvenliği Müdürü", executor: "Sistem Yöneticisi" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "E-Posta Yönlendirme", desc: "Gelen maillerin kaybolmaması için yöneticiye yönlendirme.", approver: "IT Altyapı Müdürü", executor: "Sistem Yöneticisi" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Laptop / Masaüstü İadesi", desc: "Cihazın hasar kontrolü yapılarak fiziki teslim alınması.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Monitör İadesi", desc: "Tahsis edilen harici ekranların sağlam teslim alınması.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Çevre Birimi İadeleri", desc: "Klavye, mouse, dönüştürücü vb. ekipmanın iadesi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Çanta İadesi", desc: "Verilen orjinal laptop çantasının temiz iade alınması.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Cep Telefonu Sıfırlama", desc: "Telefonun içindeki verilerin silinip depoya alınması.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "VPN İptali", desc: "Dışarıdan sunuculara girilmesini sağlayan VPN kapatılışı.", approver: "Bilgi Güvenliği Müdürü", executor: "Ağ Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "ERP / SAP İptali", desc: "Mali sistemlerde sahte işlem riskine karşı yetki iptali.", approver: "Süreç Yöneticisi", executor: "ERP Sistem Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "CRM Müşteri Devri", desc: "Satışçının hesabındaki müşterilerin başka hesaba aktarımı.", approver: "Satış Müdürü", executor: "CRM Yöneticisi" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "AWS / Azure Kapanışı", desc: "Yazılımcı üretim ortamı şifrelerinin acilen sıfırlanması.", approver: "DevOps Müdürü", executor: "DevOps Mühendisi" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Slack / Teams İptali", desc: "Mesajlaşma geçmişine erişimin ve hesabın kesilmesi.", approver: "IT Altyapı Müdürü", executor: "Sistem Yöneticisi" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Yazılım Lisans İadeleri", desc: "Adobe, Office 365 gibi lisansların boşa çıkarılması.", approver: "IT Destek Müdürü", executor: "IT Satın Alma Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Sosyal Medya Şifreleri", desc: "Ayrılan pazarlamacının bildiği Instagram/Twitter şifre değişimi.", approver: "Pazarlama Müdürü", executor: "Dijital Pazarlama Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "DLP Veri Kontrolü", desc: "Dışarıya anormal veri (USB/Mail) çıkışı raporlaması.", approver: "Bilgi Güvenliği Müdürü", executor: "Güvenlik Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Drive Dosya Devri", desc: "Bulutta oluşturduğu kurumsal dosyaların sahiplik devri.", approver: "Departman Yöneticisi", executor: "Sistem Yöneticisi" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Mac/IP Adres Silimi", desc: "Ağda cihaza özel tanımlı sabit IP'lerin boşa alınması.", approver: "IT Altyapı Müdürü", executor: "Ağ Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Yazıcı (Printer) İptali", desc: "Ortak yazıcıdan çıktı alma PIN kodunun silinmesi.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "Wi-Fi Profil Silinmesi", desc: "Kişisel cihazlardan kurumsal ağ sertifikasının kaldırılması.", approver: "IT Altyapı Müdürü", executor: "Ağ Uzmanı" },
  { process: "OFFBOARDING", category: "Bilgi İşlem (IT)", task: "E-İmza (KEP) İptali", desc: "Resmi yazışma E-imza/KEP yetkisinin iptal edilmesi.", approver: "Hukuk Müşaviri", executor: "IT Sistem Uzmanı" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Bina Giriş Kart İptali", desc: "Güvenlik turnike ID'sinin silinip kartın imha edilmesi.", approver: "Güvenlik Müdürü", executor: "Güvenlik Operatörü" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Dolap Anahtarı Teslimi", desc: "Kişisel çekmece boşaltılıp anahtarlarının teslimi.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Yemek Kartı İptali", desc: "Yemek kartı bakiyesi kontrol edilip kartın iadesi/iptali.", approver: "Finans Müdürü", executor: "İdari İşler Uzmanı" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Servis Güzergah İptali", desc: "Servis firması aranarak günlük yolcu listesinden çıkarımı.", approver: "İdari İşler Müdürü", executor: "Ulaştırma Sorumlusu" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Otopark Plaka Silinmesi", desc: "Bariyer sisteminden aracının silinerek girişin engeli.", approver: "İdari İşler Müdürü", executor: "Güvenlik Operatörü" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Araç İade Ekspertizi", desc: "Aracın lastik/kaporta kontrolü yapılıp tutanakla teslimi.", approver: "İdari İşler Müdürü", executor: "Filo Yöneticisi" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Yakıt Kartı İptali", desc: "Akaryakıt firması aranarak limitin kapatılması.", approver: "Finans Müdürü", executor: "Filo Yöneticisi" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "HGS ve Ceza Kontrolü", desc: "Araç iadesinde e-devlet geçiş/ceza borcu kontrolü.", approver: "Finans Müdürü", executor: "Filo Yöneticisi" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "İş Kıyafeti / KKD İadesi", desc: "Maliyetli iş ekipmanlarının sayılarak depoya iadesi.", approver: "İş Güvenliği Uzmanı", executor: "Depo Sorumlusu" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Posta Yönlendirme", desc: "Kişi adına gelen kargoların yeni muhataba iletilmesi.", approver: "İdari İşler Müdürü", executor: "Resepsiyon Görevlisi" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Dolap Kontrolü", desc: "Kullanılan fiziki kilitli dolabın temizlenip boşaltılması.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Kütüphane Kitap İadesi", desc: "Şirket kütüphanesinden aldığı kitapların iade kontrolü.", approver: "Eğitim Müdürü", executor: "Eğitim Uzmanı" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Kartvizit İmhası", desc: "Çalışanda kalan eski fiziksel kartvizitlerin imhası.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Açık Misafir İptali", desc: "İleri tarihli beklediği misafirlerin güvenlikten iptali.", approver: "Güvenlik Müdürü", executor: "Güvenlik Operatörü" },
  { process: "OFFBOARDING", category: "İdari İşler", task: "Kargo Hesabı İptali", desc: "Şirket anlaşmalı kargo gönderim kodunun kapatılması.", approver: "İdari İşler Müdürü", executor: "İdari İşler Uzmanı" },
  { process: "OFFBOARDING", category: "Finans / Muhasebe", task: "Tazminat Hesaplaması", desc: "Kıdem ve ihbar tazminatlarının bordro hesaplaması.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "OFFBOARDING", category: "Finans / Muhasebe", task: "Kullanılmayan İzin Ücreti", desc: "Bakiye yıllık izin günlerinin nakde çevrilip ödenmesi.", approver: "İK Müdürü", executor: "Muhasebe Uzmanı" },
  { process: "OFFBOARDING", category: "Finans / Muhasebe", task: "Avans Mahsuplaşması", desc: "Şirketten aldığı avansların sunduğu faturalarla kapanışı.", approver: "Muhasebe Müdürü", executor: "Muhasebe Uzmanı" },
  { process: "OFFBOARDING", category: "Finans / Muhasebe", task: "Şirket Borçları Kesintisi", desc: "Hasarlı laptop vb. bedelinin son maaştan kesilmesi.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "OFFBOARDING", category: "Finans / Muhasebe", task: "Şirket Kredi Kartı İptali", desc: "Bankaya yazı yazılarak kart limitlerinin kapatılması.", approver: "Finans Müdürü", executor: "Finans Uzmanı" },
  { process: "OFFBOARDING", category: "Departman", task: "İş Devir Teslimi", desc: "Aktif projelerin yerine geçecek kişiye tam aktarımı.", approver: "Departman Yöneticisi", executor: "Ayrılan Çalışan" },
  { process: "OFFBOARDING", category: "Departman", task: "Müşteri Bilgilendirmesi", desc: "Tedarikçilere veda ve \"yeni kontak\" maillerinin atımı.", approver: "Satış Müdürü", executor: "Ayrılan Çalışan" },
  { process: "OFFBOARDING", category: "Departman", task: "Açık Görevlerin Devri", desc: "Asana/Trello üzerindeki tamamlanmamış taskların devri.", approver: "Departman Yöneticisi", executor: "Ayrılan Çalışan" },
  { process: "OFFBOARDING", category: "Departman", task: "Toplantı İptalleri", desc: "Sahibi olduğu ileri tarihli Outlook toplantılarının iptali.", approver: "Departman Yöneticisi", executor: "Ayrılan Çalışan" },
  { process: "OFFBOARDING", category: "Departman", task: "Ortak Dosya Şifreleri", desc: "Ekipçe kullanılan 3. parti site/şifrelerin değiştirilmesi.", approver: "Departman Yöneticisi", executor: "Ekip Lideri" },
  { process: "OFFBOARDING", category: "Yönetim", task: "Veda E-Postası", desc: "Katkı veren çalışanın ayrılışının şirkete duyurulması.", approver: "Genel Müdür", executor: "Kurumsal İletişim Md." },
  { process: "OFFBOARDING", category: "Yönetim", task: "Referans Mektubu", desc: "İyi niyetle ayrılana iş araması için referans yazısı.", approver: "Departman Yöneticisi", executor: "Departman Yöneticisi" },
  { process: "OFFBOARDING", category: "Yönetim", task: "Ticaret Sicil İptali", desc: "YK veya imza yetkilisi ise Noter/Sicil Gazetesi iptali.", approver: "Genel Müdür", executor: "Hukuk Müşaviri" },
  { process: "OFFBOARDING", category: "Yönetim", task: "Vekaletname İptali", desc: "Noterden verilmiş özel vekaletlerin azilname ile iptali.", approver: "Genel Müdür", executor: "Hukuk Müşaviri" },
  { process: "OFFBOARDING", category: "Finans / Muhasebe", task: "Masraf (Expense) Kapanışı", desc: "Onay bekleyen son seyahat/yemek fişlerinin onayı.", approver: "Departman Yöneticisi", executor: "Muhasebe Uzmanı" },
  
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Transfer / Terfi Onayı", desc: "Departman veya unvan değişikliğinin resmi komite onayı.", approver: "Genel Müdür", executor: "İK İş Ortağı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Ek Protokol (Zeyilname)", desc: "Maaş ve unvan artışının iş sözleşmesine eklenerek imzası.", approver: "İK Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "SGK Meslek Kodu", desc: "Unvan değiştiğinde SGK sisteminde meslek kodu düzeltimi.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Yeni Görev Tanımı", desc: "Yeni pozisyonda beklenen sorumlulukların yazılı tebliği.", approver: "Yeni Departman Yön.", executor: "İK Operasyon Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Yan Haklar Güncellemesi", desc: "Terfiyle artan sağlık sigortası limiti veya yan hak takibi.", approver: "İK Müdürü", executor: "Yan Haklar Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Org Şeması Güncellemesi", desc: "Şirket hiyerarşi grafiğinin ve rehberin güncellenmesi.", approver: "İK Müdürü", executor: "İK Raporlama Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Terfi/Atama Duyurusu", desc: "Yeni liderlik atamalarının başarı hikayesiyle duyurusu.", approver: "Genel Müdür", executor: "Kurumsal İletişim Md." },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Adaptasyon Süresi", desc: "İç transferlerde yeni bölüme uyumun 2 ay izlenmesi.", approver: "Yeni Departman Yön.", executor: "İK İş Ortağı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Relokasyon Paketi", desc: "Şehir değiştiren personele kira/nakliye desteği tesisi.", approver: "Genel Müdür", executor: "Bordro Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "İzin Takvimi Revizyonu", desc: "Eski izin planının iptal edilip yeni iş yüküne göre onayı.", approver: "Yeni Departman Yön.", executor: "İK Operasyon Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Ücret Artışı Sisteme Girişi", desc: "Yeni maaşın bordro programına onaylı şekilde girilmesi.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Prim Çarpanı Revizyonu", desc: "Terfi eden personelin prim katsayısının artırılması.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Deneme Süresi İşlemi", desc: "İç transfer kaynaklı 2 aylık resmi deneme süresi takibi.", approver: "İK Müdürü", executor: "İK İş Ortağı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Statü Değişikliği", desc: "Mavi yakadan beyaz yakaya geçiş statü düzenlemeleri.", approver: "Endüstriyel İlişkiler Md.", executor: "Bordro Uzmanı" },
  { process: "INTERNAL", category: "İnsan Kaynakları", task: "Sözleşme Yenileme", desc: "Belirli süreliden belirsiz süreliye geçişte yeni imza.", approver: "İK Müdürü", executor: "İK Operasyon Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "İmza Şablonu Güncelleme", desc: "Maillerin altındaki unvan/departman metni güncellenmesi.", approver: "Kurumsal İletişim Md.", executor: "IT Destek Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Eski Dosya İzin İptali", desc: "Bilgi güvenliği gereği eski ortak klasör erişimi kesintisi.", approver: "Eski Departman Yön.", executor: "Sistem Yöneticisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Yeni Dosya İzin Tesisi", desc: "Yeni görevini yapabilmesi için yeni disklere okuma izni.", approver: "Yeni Departman Yön.", executor: "Sistem Yöneticisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Mail Grubu Değişikliği", desc: "Eski dağıtım gruplarından çıkarılıp yeni gruba eklenme.", approver: "Yeni Departman Yön.", executor: "Sistem Yöneticisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "ERP Modül Değişimi", desc: "ERP programında eski modüllerin kapatılıp yeninin açılışı.", approver: "Süreç Yöneticisi", executor: "ERP Sistem Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "CRM Bölge Ataması", desc: "Bölge değiştiren satışçının müşteri portföyünün değişimi.", approver: "Satış Müdürü", executor: "CRM Yöneticisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Donanım Yükseltmesi", desc: "Terfi eden çalışana üst segment bilgisayar tahsisi.", approver: "IT Altyapı Müdürü", executor: "IT Satın Alma Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Lisans Transferi", desc: "Kullandığı özel lisansın iptal edilip, yeni bölüm lisansı alımı.", approver: "IT Altyapı Müdürü", executor: "IT Satın Alma Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Kota Artırımı (Mail)", desc: "Yönetici pozisyonuna geçişte mail kutusu sınırının artışı.", approver: "IT Altyapı Müdürü", executor: "Sistem Yöneticisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "GitHub Repo Yetkileri", desc: "Farklı projeye geçen yazılımcının kod deposu devri.", approver: "DevOps Müdürü", executor: "DevOps Mühendisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "MAC Sabitleme", desc: "Yeni departmanda spesifik sunucu için cihaz sabit IP ataması.", approver: "IT Altyapı Müdürü", executor: "Ağ Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Firewall Güncellemesi", desc: "Yeni pozisyon gereği internet erişim kısıtlarının açılması.", approver: "Bilgi Güvenliği Müdürü", executor: "Ağ Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Yeni VPN Yetkisi", desc: "Yeni sistemlere uzaktan bağlanabilmek için ilave VPN tüneli.", approver: "Bilgi Güvenliği Müdürü", executor: "Ağ Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Yazıcı Grubu Değişimi", desc: "Yeni kat/departmanındaki yerel yazıcıya PIN tanımlaması.", approver: "IT Destek Müdürü", executor: "IT Destek Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Test Ortamı Yetkisi", desc: "Yazılımcı terfisinde test (UAT) ortamı yetkilendirmesi.", approver: "DevOps Müdürü", executor: "DevOps Mühendisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Prod Ortam İzni", desc: "Kıdemli pozisyona geçişte canlı ortama müdahale izni.", approver: "DevOps Müdürü", executor: "DevOps Mühendisi" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Veritabanı Okuma", desc: "Raporlama ekibine geçen çalışana SQL okuma yetkisi.", approver: "IT Altyapı Müdürü", executor: "Veritabanı Uzmanı" },
  { process: "INTERNAL", category: "Bilgi İşlem (IT)", task: "Raporlama (BI) Aracı", desc: "PowerBI/Tableau gibi sistemlerde yetki güncellemeleri.", approver: "IT Altyapı Müdürü", executor: "Sistem Yöneticisi" },
  { process: "INTERNAL", category: "İdari İşler", task: "Masa / Kat Taşınması", desc: "Eşyalarının yeni departmanın katına/odasına nakliyesi.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "INTERNAL", category: "İdari İşler", task: "Dahili Telefon (IP) Taşıma", desc: "Kişinin mevcut dahili numarasının yeni masada açılması.", approver: "IT Altyapı Müdürü", executor: "Ağ Uzmanı" },
  { process: "INTERNAL", category: "İdari İşler", task: "Yeni Kartvizit Basımı", desc: "Unvanı değişen kişinin güncel kartvizit siparişi.", approver: "Pazarlama Müdürü", executor: "İdari İşler Uzmanı" },
  { process: "INTERNAL", category: "İdari İşler", task: "Turnike Alan Güncelleme", desc: "Yeni katta Ar-Ge / Yönetim katlarına fiziki giriş izni.", approver: "Güvenlik Müdürü", executor: "Güvenlik Operatörü" },
  { process: "INTERNAL", category: "İdari İşler", task: "Araç Değişimi", desc: "Müdür terfisinde binek aracın iadesi ve SUV araç tahsisi.", approver: "Genel Müdür", executor: "Filo Yöneticisi" },
  { process: "INTERNAL", category: "İdari İşler", task: "Otopark Tahsis Değişimi", desc: "Yöneticiye isme ayrılmış \"Kapalı Otopark\" tanımlaması.", approver: "İdari İşler Müdürü", executor: "Güvenlik Operatörü" },
  { process: "INTERNAL", category: "İdari İşler", task: "Servis Güzergah Değişimi", desc: "Lokasyon değişimi varsa kullanacağı servisin güncellenmesi.", approver: "İdari İşler Müdürü", executor: "Ulaştırma Sorumlusu" },
  { process: "INTERNAL", category: "İdari İşler", task: "Geçici Otel Ayarlanması", desc: "Şehir değiştiren personelin ev bulana kadar otel rezervasyonu.", approver: "İdari İşler Müdürü", executor: "Seyahat Uzmanı" },
  { process: "INTERNAL", category: "İdari İşler", task: "Keson ve Dolap Taşıma", desc: "Kilitli eşyalarının eski dolaptan yeni alana aktarımı.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "INTERNAL", category: "İdari İşler", task: "Özel Oda Tahsisi", desc: "Direktör terfisinde açık ofisten özel odaya geçiş.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "INTERNAL", category: "İdari İşler", task: "Kapı İsimliği Yazımı", desc: "Özel odaya geçen kişinin kapı tabela isimliğinin siparişi.", approver: "İdari İşler Müdürü", executor: "Ofis Asistanı" },
  { process: "INTERNAL", category: "İdari İşler", task: "Şube Değişimi Lojistik", desc: "Personelin mağaza/şubeler arası fiziki nakliyesi.", approver: "Operasyon Müdürü", executor: "İdari İşler Uzmanı" },
  { process: "INTERNAL", category: "Finans / Muhasebe", task: "Cost Center Aktarımı", desc: "Personel maliyetinin yeni departman bütçesine geçirilmesi.", approver: "Mali İşler Müdürü", executor: "Bütçe Uzmanı" },
  { process: "INTERNAL", category: "Finans / Muhasebe", task: "Fatura Onay Yetkisi", desc: "Müdür olan kişinin satın almada faturayı onaylama limiti.", approver: "Genel Müdür", executor: "Finans Uzmanı" },
  { process: "INTERNAL", category: "Finans / Muhasebe", task: "Kredi Kartı Limit Artışı", desc: "Temsil masrafı artan yöneticinin şirket kartı limit artışı.", approver: "Finans Müdürü", executor: "Finans Uzmanı" },
  { process: "INTERNAL", category: "Finans / Muhasebe", task: "Prim Formülü Değişimi", desc: "Satış priminden şirket karlılığı (Bonus) modeline geçiş.", approver: "Mali İşler Müdürü", executor: "Bordro Uzmanı" },
  { process: "INTERNAL", category: "Finans / Muhasebe", task: "Bütçe Görme Yetkisi", desc: "Yeni müdüre kendi departmanının yıllık bütçe izleme izni.", approver: "Mali İşler Müdürü", executor: "Bütçe Uzmanı" },
  { process: "INTERNAL", category: "Eğitim", task: "Yeni Rol Teknik Eğitimi", desc: "Yeni işindeki eksik teknik beceriler için (SQL vb.) eğitim.", approver: "Eğitim Müdürü", executor: "Eğitim Uzmanı" },
  { process: "INTERNAL", category: "Eğitim", task: "Liderlik Eğitimi", desc: "İlk kez yönetici olan personelin yönetim/iletişim eğitimi.", approver: "Eğitim Müdürü", executor: "Eğitim Uzmanı" },
  { process: "INTERNAL", category: "Eğitim", task: "Yabancı Dil Desteği", desc: "Yurtdışı operasyonuna geçen personele dil kursu ataması.", approver: "Eğitim Müdürü", executor: "Eğitim Uzmanı" },
  { process: "INTERNAL", category: "Eğitim", task: "Buddy Ataması", desc: "Farklı fonksiyona geçişte işi öğretecek yeni buddy tahsisi.", approver: "Yeni Departman Yön.", executor: "İK Eğitim Uzmanı" },
  { process: "INTERNAL", category: "Eğitim", task: "Buddy Rolü İptali", desc: "Eski bölümündeki mentörlük görevinin üzerinden alınması.", approver: "Eski Departman Yön.", executor: "İK Eğitim Uzmanı" },
  { process: "INTERNAL", category: "Hukuk / Yönetim", task: "İmza Sirküleri Düzenleme", desc: "Şirket adına resmi evrak imzalama yetkisi için Noter vekaleti.", approver: "Genel Müdür", executor: "Hukuk Müşaviri" },
  { process: "INTERNAL", category: "Hukuk / Yönetim", task: "Banka Talimat Yetkisi", desc: "Banka çıkışları için A veya B sınıfı EFT onay token yetkisi.", approver: "Mali İşler Müdürü", executor: "Finans Müdürü" },
  { process: "INTERNAL", category: "Hukuk / Yönetim", task: "Şube Temsil Vekaleti", desc: "Şube müdürü olan kişinin mağaza resmi işlemleri için yetkisi.", approver: "Genel Müdür", executor: "Hukuk Müşaviri" },
  { process: "INTERNAL", category: "Departman", task: "Eski İşlerin Devri", desc: "Eski görevlerini tam dokümante ederek yeni kişiye devri.", approver: "Eski Departman Yön.", executor: "Transfer Olan Çalışan" },
  { process: "INTERNAL", category: "Departman", task: "Yeni İşbaşı Oryantasyonu", desc: "Yeni ekip arkadaşlarının ve departman rutinlerinin aktarımı.", approver: "Yeni Departman Yön.", executor: "Yeni Ekip Lideri" },
  { process: "INTERNAL", category: "Departman", task: "Dış Paydaş Tanışma", desc: "Yeni işte muhatap olacağı tedarikçi ve müşterilerle tanışma.", approver: "Yeni Departman Yön.", executor: "Yeni Departman Yön." },
  { process: "INTERNAL", category: "Departman", task: "Yeni KPI / Hedefler", desc: "Yeni unvanından beklenen dönem sonu hedeflerinin girişi.", approver: "Yeni Departman Yön.", executor: "Yeni Departman Yön." },
  { process: "INTERNAL", category: "Pazarlama / PR", task: "LinkedIn Güncellemesi", desc: "Şirketin \"Yönetim\" sayfasında yeni unvanıyla yayımlanması.", approver: "Kurumsal İletişim Md.", executor: "Web Yöneticisi" }
];

async function seed() {
  const typeMap: Record<string, string> = {
    "ONBOARDING": "İşe Giriş Protokolü",
    "OFFBOARDING": "İşten Çıkış Protokolü",
    "INTERNAL": "Şirket İçi Hareket Protokolü"
  };

  for (const type of ["ONBOARDING", "OFFBOARDING", "INTERNAL"]) {
    let globalTemplate = await prisma.workflowTemplate.findFirst({
      where: { tenantId: null, type }
    });

    if (!globalTemplate) {
      globalTemplate = await prisma.workflowTemplate.create({
        data: {
          name: typeMap[type],
          type,
          isActive: true
        }
      });
      console.log(`Created Global Template: ${type}`);
    }

    const tasksForType = DATA.filter(d => d.process === type);
    
    // Clear old steps and recreate
    await prisma.workflowStepTemplate.deleteMany({
      where: { workflowTemplateId: globalTemplate.id }
    });

    let order = 1;
    for (const item of tasksForType) {
      await prisma.workflowStepTemplate.create({
        data: {
          workflowTemplateId: globalTemplate.id,
          questionText: item.task,
          description: `Kategori: ${item.category} - ${item.desc}`,
          approverDescription: `Onaylayacak: ${item.approver}`,
          executorDescription: `Uygulayacak: ${item.executor}`,
          department: item.category,
          order: order++,
        }
      });
    }
    console.log(`Seeded steps for ${type}`);
  }
}

seed().then(() => {
  console.log("Seed completed");
  process.exit(0);
}).catch(e => {
  console.error(e);
  process.exit(1);
});
