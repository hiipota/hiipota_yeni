const crypto = require('crypto');

const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-") + "-" + Math.random().toString(36).substring(2, 7);
}

async function main() {
  console.log("Seeding procedures...");

  // Define Tenants with their configurations
  const seedData = [
    {
      tenantId: "cmome3lpy0000mww1hv24hi5u",
      name: "Teknopark A.Ş.",
      authorId: "cmofk7llw00009p25x43lw2zk", // sibel.dogan@teknopark.com
      categories: [
        { name: "Bilgi Güvenliği", slug: "bilgi-gvenlii" },
        { name: "Finans & Satın Alma", slug: "finans--satn-alma" },
        { name: "Genel Operasyon", slug: "genel-operasyon" },
        { name: "İnsan Kaynakları", slug: "insan-kaynaklar" },
        { name: "Yazılım Ar-Ge", slug: "yazlm-ar-ge" },
        { name: "KVKK", slug: "kvkk" }
      ],
      procedures: [
        {
          title: "Temiz Masa ve Temiz Ekran Politikası",
          categorySlug: "bilgi-gvenlii",
          content: "Bilgi güvenliğini korumak amacıyla çalışma masaları ve ekranlar kilitli tutulmalıdır. Çalışma alanı terk edilirken bilgisayar ekranı kilitlenmeli, masada şifre veya gizli bilgi içeren belgeler bırakılmamalıdır.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Uzaktan Çalışma ve VPN Kullanım Talimatı",
          categorySlug: "bilgi-gvenlii",
          content: "Uzaktan çalışırken şirket ağlarına erişim yalnızca resmi VPN kanalı üzerinden yapılmalıdır. Güvenli olmayan halka açık Wi-Fi ağlarından doğrudan şirket kaynaklarına bağlanmak yasaktır.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "DEPARTMENT", targetId: "Bilgi Teknolojileri" }
        },
        {
          title: "Yazılım Kod Gözden Geçirme (Code Review) Standardı",
          categorySlug: "yazlm-ar-ge",
          content: "Geliştirilen tüm yazılım kodları, ana dallara (main/master) birleştirilmeden önce en az bir akran geliştirici tarafından incelenmeli ve onaylanmalıdır. Kalite güvencesi için bu adım zorunludur.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Yazılım Geliştirici" }
        },
        {
          title: "Yeni Girişimci Mentorluk Süreci ve Rol Dağılımı",
          categorySlug: "genel-operasyon",
          content: "Teknopark bünyesindeki kuluçka firmalarına verilecek mentorluk desteği kapsamında uzmanlarımızın uyması gereken kurallar ve haftalık raporlama şablonları bu belgede detaylandırılmıştır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Yıllık İzin Talep ve Onay Akışı",
          categorySlug: "insan-kaynaklar",
          content: "Yıllık izin talepleri en az 5 iş günü öncesinden portal üzerinden iletilmelidir. Birim yöneticisinin onayının ardından İK departmanı izin sürecini kesinleştirir.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Seyahat ve Harcırah Yönetmeliği",
          categorySlug: "finans--satn-alma",
          content: "Şirket dışı iş seyahatlerinde konaklama, ulaşım ve yemek harcamalarının hangi limitler dahilinde faturalandırılacağı ve geri ödeme talep formunun nasıl doldurulacağı açıklanmıştır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Bölge Satış Müdürü" }
        },
        {
          title: "Ar-Ge Teşvikleri ve Zaman Çizelgesi (Time-Sheet) Bildirimi",
          categorySlug: "yazlm-ar-ge",
          content: "5746 sayılı kanun kapsamındaki Ar-Ge personeli teşviklerinden yararlanmak için her ayın son iş gününe kadar time-sheet girişlerinin eksiksiz yapılması ve onaylanması gerekmektedir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Ofis İçi Atık Ayrıştırma ve Geri Dönüşüm Rehberi",
          categorySlug: "genel-operasyon",
          content: "Sürdürülebilirlik hedeflerimiz doğrultusunda ofisteki kağıt, plastik, cam ve elektronik atıkların doğru kutulara atılması ve çevre bilincinin yaygınlaştırılması esastır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Ziyaretçi Kabul ve Kartlı Geçiş Sistemi Kuralları",
          categorySlug: "genel-operasyon",
          content: "Ofise gelen tüm ziyaretçiler resepsiyonda kayıt altına alınmalı ve kendilerine refakatçi kartı verilmelidir. Güvenli alanlara refakatsiz giriş yasaktır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Kişisel Verilerin Korunması (KVKK) Veri Saklama Politikası",
          categorySlug: "kvkk",
          content: "Kullanıcı verilerinin güvenliği, imha periyotları ve departman bazlı veri saklama limitleri bu prosedürde belirlenmiştir. Gizlilik derecesi yüksektir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "USER", targetId: "cmp2prmp90006czmq2o96nunb" } // Target: Melis Yılmaz (User ID)
        }
      ]
    },
    {
      tenantId: "cmp5fs5n9006f24tah4carq61",
      name: "Global Lojistik Ltd.",
      authorId: "cmofk7llw00009p25x43lw2zk", // ceyda.aslan@global-lojistik.com
      categories: [
        { name: "Operasyon & Lojistik", slug: "operasyon-lojistik" },
        { name: "İSG & Çevre", slug: "isg-cevre" },
        { name: "İK & İdari İşler", slug: "ik-idari-isler" },
        { name: "Müşteri İlişkileri", slug: "musteri-iliskileri" }
      ],
      procedures: [
        {
          title: "Güvenli Sürüş ve Hız Sınırları Yönetmeliği",
          categorySlug: "operasyon-lojistik",
          content: "Şirket araçlarını kullanan tüm sürücüler otoyol limitlerine uymakla yükümlüdür. Ağır vasıtalar için maksimum hız 80 km/s olarak sınırlandırılmıştır. İhlaller yaptırıma tabidir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Forklift ve Ağır Ekipman Kullanım Talimatı",
          categorySlug: "isg-cevre",
          content: "Depo alanında forklift ve benzeri ağır iş makineleri yalnızca sertifikalı operatörler tarafından kullanılabilir. Kullanım öncesi günlük checklist doldurulmalıdır.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "ROLE", targetId: "Operasyon Uzmanı" }
        },
        {
          title: "Depo Yangın Güvenliği ve Tahliye Planı",
          categorySlug: "isg-cevre",
          content: "Herhangi bir yangın veya acil durumda depoların nasıl tahliye edileceği, acil toplanma noktaları ve yangın tüplerinin konumları bu planda açıklanmıştır.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Uluslararası Taşımacılıkta Gümrük Beyan Süreçleri",
          categorySlug: "operasyon-lojistik",
          content: "Sınır kapılarından geçişlerde eksik evrak kalmaması adına çeki listesi, fatura ve gümrük beyannamesinin karşılıklı kontrol akışı prosedürü belirlenmiştir.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "Operasyon & Lojistik" }
        },
        {
          title: "Lojistik Sevk ve Rota Optimizasyon Kılavuzu",
          categorySlug: "operasyon-lojistik",
          content: "Yakıt tasarrufu ve teslimat sürelerinin kısaltılması amacıyla planlama yazılımının nasıl kullanılacağı ve alternatif rotaların belirlenme kriterleri anlatılmıştır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Müşteri Şikayetleri Değerlendirme ve Geri Dönüş Süresi",
          categorySlug: "musteri-iliskileri",
          content: "Müşterilerden gelen gecikme veya hasar bildirimlerine en geç 4 saat içinde yanıt verilmeli ve aksiyon planı müşteriye sunulmalıdır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Hasarlı Ürün ve Fire Raporlama Prosedürü",
          categorySlug: "operasyon-lojistik",
          content: "Taşıma veya depolama sırasında zarar gören ürünlerin fotoğraflanarak sisteme girilmesi ve sigorta sürecinin başlatılması için izlenmesi gereken adımlardır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Operasyon Uzmanı" }
        },
        {
          title: "Yeni Sürücü İşe Uyum (Onboarding) Prosedürü",
          categorySlug: "ik-idari-isler",
          content: "İşe yeni başlayan lojistik personelinin alacağı temel eğitimler, araç teslim alma kuralları ve ilk hafta oryantasyon programının detayları.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "USER", targetId: "cmp5fs5pw006z24tao1fdhwei" } // Zeynep Kara (User ID)
        },
        {
          title: "Depo Düzeni ve 5S Metodolojisi Uygulama Rehberi",
          categorySlug: "isg-cevre",
          content: "Ayıkla, Düzenle, Temizle, Standartlaştır, Sürdür prensiplerine göre depo düzeninin korunması, kaza risklerini azaltmak için zorunludur.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Sevkiyat Evraklarının Arşivlenmesi ve KVKK Politikası",
          categorySlug: "ik-idari-isler",
          content: "Müşteri adresi ve iletişim bilgileri içeren teslimat makbuzlarının fiziksel ve dijital arşivlerde ne kadar süreyle saklanacağı kuralları.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "DEPARTMENT", targetId: "İnsan Kaynakları" }
        }
      ]
    },
    {
      tenantId: "cmp5fs6kk00cu24ta5uslcny6",
      name: "Ar-Ge Mühendislik Çözümleri",
      authorId: "cmofk7llw00009p25x43lw2zk", // osman.kaya@arge-muh.com
      categories: [
        { name: "Mühendislik & Tasarım", slug: "muhendislik-tasarim" },
        { name: "Fikri Mülkiyet & Patent", slug: "fikri-mulkiyet-patent" },
        { name: "Finans & Satın Alma", slug: "finans-satin-alma" },
        { name: "Genel Yönetim", slug: "genel-yonetim" }
      ],
      procedures: [
        {
          title: "3D CAD Modelleme ve Tasarım Standartları",
          categorySlug: "muhendislik-tasarim",
          content: "Tasarım dosyalarının isimlendirilmesi, katman (layer) hiyerarşisi ve montaj (assembly) ilişkilerinde uyulması gereken standart metotlar bu rehberde yer alır.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Prototip Test Alanı Güvenlik ve Giriş Kuralları",
          categorySlug: "muhendislik-tasarim",
          content: "Üretilen prototiplerin mukavemet ve ısıl testlerinin yapıldığı test alanına koruyucu gözlük ve çelik burunlu ayakkabı olmadan girmek kesinlikle yasaktır.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Fikri ve Sınai Mülkiyet (Patent) Başvuru Süreci",
          categorySlug: "fikri-mulkiyet-patent",
          content: "Yeni geliştirilen özgün mekanizmaların ve yazılımların patent/faydalı model başvuru süreci, buluş bildirim formunun doldurulması ve ödüllendirme kuralları.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "İnsan Kaynakları" }
        },
        {
          title: "Malzeme Testleri Laboratuvar Kullanım Talimatı",
          categorySlug: "muhendislik-tasarim",
          content: "Çekme ve darbe testi cihazlarının kalibrasyon süreçleri, test öncesi hazırlıklar ve sonuç raporlarının ortak sunucuda arşivlenmesi yöntemi.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Mühendislik Değişiklik Bildirimi (ECN) Akış Şeması",
          categorySlug: "muhendislik-tasarim",
          content: "Tasarımı onaylanmış bir parçada yapılacak revizyonların üretime bildirilmesi, eski stokların eritilmesi ve yeni tasarıma geçiş onay mekanizması.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Ar-Ge Projeleri Harcama Yetki Limitleri",
          categorySlug: "finans-satin-alma",
          content: "Proje bütçesinden yapılacak malzeme ve hizmet alımlarında tasarım mühendisi, başmühendis ve Ar-Ge direktörünün onay yetkisi limit tablosu.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Muhasebe Sorumlusu" }
        },
        {
          title: "Tedarikçi Değerlendirme ve Kalite Denetim Standardı",
          categorySlug: "finans-satin-alma",
          content: "Dışarıdan tedarik edilen döküm, talaşlı imalat ve elektronik parçaların giriş kalite kontrol standartları ve tedarikçi karne değerlendirme puanlaması.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Gizlilik Sözleşmeleri (NDA) ve Bilgi Paylaşım Esasları",
          categorySlug: "fikri-mulkiyet-patent",
          content: "Dış ortaklar ve müşterilerle teknik veri paylaşımı yapılmadan önce imzalanması gereken NDA süreçleri ve imza yetkililerinin listesi.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "USER", targetId: "cmp5fs6o700de24tatorkhplq" } // Kübra Bayrak (User ID)
        },
        {
          title: "Proje Dokümantasyonu ve Sürüm Kontrolü Prosedürü",
          categorySlug: "muhendislik-tasarim",
          content: "Teknik resimlerin, ürün ağaçlarının (BOM) ve analiz raporlarının PLM sistemi üzerinde nasıl sürümlendirileceği ve onaylanacağı.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Ar-Ge Laboratuvarı Kimyasal Madde Depolama Kuralları",
          categorySlug: "muhendislik-tasarim",
          content: "Testlerde kullanılan yapıştırıcı, solvent ve diğer kimyasalların malzeme güvenlik bilgi formlarına (MSDS) göre depolanması kuralları.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "DEPARTMENT", targetId: "Operasyon & Lojistik" }
        }
      ]
    },
    {
      tenantId: "cmp5fs87g00j924tav8nyskfe",
      name: "Akdeniz Enerji Sistemleri",
      authorId: "cmofk7llw00009p25x43lw2zk", // onur.aktas@akdeniz-enerji.com
      categories: [
        { name: "Saha Operasyonları", slug: "saha-operasyonlari" },
        { name: "İSG & Çevre", slug: "isg-cevre" },
        { name: "BT & Altyapı", slug: "bt-altyapi" },
        { name: "Kurumsal İletişim", slug: "kurumsal-iletisim" }
      ],
      procedures: [
        {
          title: "Yüksek Gerilim Altında Güvenli Çalışma Talimatı",
          categorySlug: "isg-cevre",
          content: "Trafolarda ve yüksek gerilim hatlarında yapılacak çalışmalarda hattın enerjisinin kesilmesi, topraklama yapılması ve kilitme-etiketleme (LOTO) prosedürü.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Rüzgar Türbinleri Bakım ve Kontrol Prosedürü",
          categorySlug: "saha-operasyonlari",
          content: "Türbin kanatlarının, jeneratör ve dişli kutularının periyodik yağ değişimi, mekanik tork kontrolleri ve aşınma tespit yöntemleri.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "SCADA Sistemi Erişim Güvenliği ve Şifre Politikası",
          categorySlug: "bt-altyapi",
          content: "Elektrik dağıtım şebekesini izleyen SCADA bilgisayarlarına dışarıdan erişim kuralları, iki faktörlü kimlik doğrulama ve şifre değiştirme periyotları.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "ROLE", targetId: "DevOps Mühendisi" }
        },
        {
          title: "Saha Çalışmalarında Kişisel Koruyucu Donanım (KKD) Kullanımı",
          categorySlug: "isg-cevre",
          content: "Yalıtkan eldiven, baret, yalıtkan ayakkabı ve ark korumalı tulumların saha operasyonlarında kullanılması can güvenliği açısından mecburidir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Güneş Enerjisi Santralleri Panel Temizlik Talimatı",
          categorySlug: "saha-operasyonlari",
          content: "Panellerin tozlanma kaynaklı verim kaybını önlemek amacıyla saf su ve robotik temizleyiciler kullanılarak yapılacak temizlik sıklığı ve yönergeleri.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Sosyal Medya Paylaşımları ve Kurumsal İletişim İlkeleri",
          categorySlug: "kurumsal-iletisim",
          content: "Çalışanlarımızın şirket projeleri ve tesisleri hakkında sosyal medyada paylaşım yaparken uyması gereken gizlilik ve marka imajı kuralları.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "Pazarlama & PR" }
        },
        {
          title: "Enerji Şebekesi Acil Durum Müdahale Planı",
          categorySlug: "saha-operasyonlari",
          content: "Fırtına, deprem gibi afetlerde veya ani şebeke çökmelerinde jeneratörlerin devreye alınması ve kritik abonelere enerji sağlama öncelik sıralaması.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "BT Sunucu Odası Sıcaklık ve Nem Takip Prosedürü",
          categorySlug: "bt-altyapi",
          content: "Sunucu odasındaki klimaların arıza durumlarında sistem odasının aşırı ısınmasını önlemek için alarm sistemlerinin kurulumu ve nöbetçi personele bildirim akışı.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "USER", targetId: "cmp5fs8cd00jt24tasgmub63v" } // Merve Çetin (User ID)
        },
        {
          title: "Atık Yağ ve Çevresel Kirlilik Kontrol Politikası",
          categorySlug: "isg-cevre",
          content: "Trafolardan sızabilecek yağların toprağa karışmasını önlemek için kurulacak toplama havuzları ve atık yağların geri dönüşüm tesislerine gönderim akışı.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Saha Araçları Zimmet ve Kullanım Yönetmeliği",
          categorySlug: "saha-operasyonlari",
          content: "Saha teknisyenlerine tahsis edilen 4x4 araçların taşıt tanıma sistemleri, yakıt tasarrufu rehberi ve periyodik bakım takip sorumlulukları.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        }
      ]
    },
    {
      tenantId: "cmp5fsa7c00po24taj5tatisa",
      name: "Şehir Hastanesi Yönetim",
      authorId: "cmofk7llw00009p25x43lw2zk", // Zeynep Yıldız (User ID)
      categories: [
        { name: "Hasta Hizmetleri", slug: "hasta-hizmetleri" },
        { name: "Tıbbi Süreçler & İSG", slug: "tibbi-surecler-isg" },
        { name: "Finans & Satın Alma", slug: "finans-satin-alma" },
        { name: "Bilgi Sistemleri", slug: "bilgi-sistemleri" }
      ],
      procedures: [
        {
          title: "Hasta Hakları ve Mahremiyeti (KVKK) Politikası",
          categorySlug: "hasta-hizmetleri",
          content: "Hastaların tedavi, tanı ve kişisel sağlık verilerinin gizliliği esastır. Hasta yakınlarına bilgi verilmesi süreçleri ve hekim-hasta gizliliği sınırları.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Tıbbi Atıkların Güvenli İmhası ve Ayrıştırılması",
          categorySlug: "tibbi-surecler-isg",
          content: "Enjektör, bistüri gibi kesici-delici aletlerin kırmızı atık kutularına, evsel atıkların ise siyah poşetlere atılması enfeksiyon riskini önlemek için hayati önem taşır.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Sterilizasyon ve Dezenfeksiyon Cihazları Kullanım Talimatı",
          categorySlug: "tibbi-surecler-isg",
          content: "Ameliyathane aletlerinin otoklav cihazlarında steril edilmesi süreçleri, indikatör testleri ve sterilizasyon geçerlilik sürelerinin takibi.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Hastane Bilgi Yönetim Sistemi (HBYS) Güvenliği",
          categorySlug: "bilgi-sistemleri",
          content: "HBYS terminallerinin açık bırakılmaması, her personelin kendi şifresiyle işlem yapması ve yetkisiz reçete girişi yapılmasının engellenmesi kuralları.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "ROLE", targetId: "BT Destek Uzmanı" }
        },
        {
          title: "Tıbbi Cihaz ve Sarf Malzeme Satın Alma Süreci",
          categorySlug: "finans-satin-alma",
          content: "Hastanenin acil sarf malzeme ihtiyaçlarının ihale ve doğrudan temin yöntemleriyle alımı, teknik şartname hazırlama komisyonu çalışma ilkeleri.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "Finans & Muhasebe" }
        },
        {
          title: "Acil Durum ve Kırmızı Kod (Yangın) Müdahale Planı",
          categorySlug: "tibbi-surecler-isg",
          content: "Yangın durumunda kırmızı kod verildiğinde hastaların tahliye öncelikleri, acil çıkış kapılarının yönlendirilmesi ve yangın söndürme ekiplerinin görevleri.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Soğuk Zincir İlaç Muhafaza ve Takip Talimatı",
          categorySlug: "tibbi-surecler-isg",
          content: "Aşılar, insülinler ve bazı serumların 2-8 derece arasındaki dolaplarda saklanması, dolap sıcaklık kartlarının günde iki kez kontrol edilip imzalanması.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Tedarik Zinciri ve Stok Seviyesi Raporlama Prosedürü",
          categorySlug: "finans-satin-alma",
          content: "Kritik ilaç ve sarf malzeme stoklarının minimum seviyeye inmeden önce tedarik birimine bildirilmesi ve sipariş aşamalarının izlenmesi yöntemi.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "USER", targetId: "cmp5fsadf00q824tackpl0mqj" } // Nil Çakır (User ID)
        },
        {
          title: "Yoğun Bakım Ünitesi Ziyaretçi Kabul Kuralları",
          categorySlug: "hasta-hizmetleri",
          content: "Yoğun bakım hastalarının enfeksiyon kapmasını önlemek için ziyaret saatleri, koruyucu önlük/galoş giyilmesi mecburiyeti ve ziyaretçi sınırları.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Hastane Personeli Nöbet Değişim ve Devir Prosedürü",
          categorySlug: "hasta-hizmetleri",
          content: "Nöbetçi hemşire ve hekimlerin hasta dosyalarını, yatan hasta durumlarını ve kritik olayları nöbeti devralan ekibe yazılı ve sözlü devretme esasları.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        }
      ]
    }
  ];

  for (const data of seedData) {
    console.log(`\nProcessing Tenant: ${data.name} (${data.tenantId})`);

    // 1. Create categories if they do not exist
    const categoryIdMap = {};
    for (const cat of data.categories) {
      let existingCat = await prisma.procedureCategory.findUnique({
        where: {
          tenantId_slug: {
            tenantId: data.tenantId,
            slug: cat.slug
          }
        }
      });

      if (!existingCat) {
        existingCat = await prisma.procedureCategory.create({
          data: { id: crypto.randomUUID(),
            tenantId: data.tenantId,
            name: cat.name,
            slug: cat.slug
          }
        });
        console.log(`- Created Category: ${cat.name}`);
      } else {
        console.log(`- Category Already Exists: ${cat.name}`);
      }
      categoryIdMap[cat.slug] = existingCat.id;
    }

    // 2. Clear previous seeded procedures for this tenant to avoid bloating, but keep other data safe
    const seedSlugs = data.procedures.map(p => {
      // Find standard slug
      return p.title
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^\w\-]+/g, "")
        .replace(/\-\-+/g, "-");
    });

    // Delete existing procedures matching these slugs for safety and idempotency
    const existingSeedProcs = await prisma.procedure.findMany({
      where: {
        tenantId: data.tenantId,
        slug: { in: seedSlugs }
      }
    });

    if (existingSeedProcs.length > 0) {
      console.log(`- Found ${existingSeedProcs.length} matching seeded procedures. Cleaning them up...`);
      const procIds = existingSeedProcs.map(p => p.id);

      // Cascade delete permissions, reads, relations, versions, logs
      await prisma.procedurePermission.deleteMany({ where: { procedureId: { in: procIds } } });
      await prisma.procedureRead.deleteMany({ where: { procedureId: { in: procIds } } });
      await prisma.procedureRelation.deleteMany({
        where: {
          OR: [
            { fromProcedureId: { in: procIds } },
            { toProcedureId: { in: procIds } }
          ]
        }
      });
      await prisma.procedureVersion.deleteMany({ where: { procedureId: { in: procIds } } });
      await prisma.procedureLog.deleteMany({ where: { procedureId: { in: procIds } } });
      await prisma.procedure.deleteMany({ where: { id: { in: procIds } } });
    }

    // 3. Create Procedures
    for (const proc of data.procedures) {
      const categoryId = categoryIdMap[proc.categorySlug];
      const baseSlug = proc.title
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^\w\-]+/g, "")
        .replace(/\-\-+/g, "-");

      const procedure = await prisma.procedure.create({
        data: { id: crypto.randomUUID(),
          tenantId: data.tenantId,
          categoryId,
          authorId: data.authorId,
          title: proc.title,
          slug: baseSlug,
          content: proc.content,
          status: proc.status,
          isMandatory: proc.isMandatory,
          readTimeEstimate: Math.ceil(proc.content.length / 150) // Estimate based on content length
        }
      });

      console.log(`- Seeded Procedure: "${proc.title}"`);

      // Add permission if specified
      if (proc.permission) {
        await prisma.procedurePermission.create({
          data: { id: crypto.randomUUID(),
            procedureId: procedure.id,
            type: proc.permission.type,
            targetId: proc.permission.targetId
          }
        });
        console.log(`  L With Permission: ${proc.permission.type} -> ${proc.permission.targetId}`);
      }

      // Create an audit log
      await prisma.procedureLog.create({
        data: { id: crypto.randomUUID(),
          tenantId: data.tenantId,
          procedureId: procedure.id,
          userId: data.authorId,
          action: "CREATE",
          details: JSON.stringify({
            title: proc.title,
            status: proc.status,
            isMandatory: proc.isMandatory,
            permission: proc.permission
          })
        }
      });
    }
  }

  console.log("\nSeeding completed successfully!");
}

main()
  .catch((err) => {
    console.error("Error during seeding:", err);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


