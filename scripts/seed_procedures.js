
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
      tenantId: "cmp2prmkk0000czmqnb8rjosq",
      name: "Teknopark A.Þ.",
      authorId: "cmp2pv1wo0001fz7eqb4h04ut", // sibel.dogan@teknopark.com
      categories: [
        { name: "Bilgi Güvenliði", slug: "bilgi-gvenlii" },
        { name: "Finans & Satýn Alma", slug: "finans--satn-alma" },
        { name: "Genel Operasyon", slug: "genel-operasyon" },
        { name: "Ýnsan Kaynaklarý", slug: "insan-kaynaklar" },
        { name: "Yazýlým Ar-Ge", slug: "yazlm-ar-ge" },
        { name: "KVKK", slug: "kvkk" }
      ],
      procedures: [
        {
          title: "Temiz Masa ve Temiz Ekran Politikasý",
          categorySlug: "bilgi-gvenlii",
          content: "Bilgi güvenliðini korumak amacýyla çalýþma masalarý ve ekranlar kilitli tutulmalýdýr. Çalýþma alaný terk edilirken bilgisayar ekraný kilitlenmeli, masada þifre veya gizli bilgi içeren belgeler býrakýlmamalýdýr.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Uzaktan Çalýþma ve VPN Kullaným Talimatý",
          categorySlug: "bilgi-gvenlii",
          content: "Uzaktan çalýþýrken þirket aðlarýna eriþim yalnýzca resmi VPN kanalý üzerinden yapýlmalýdýr. Güvenli olmayan halka açýk Wi-Fi aðlarýndan doðrudan þirket kaynaklarýna baðlanmak yasaktýr.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "DEPARTMENT", targetId: "Bilgi Teknolojileri" }
        },
        {
          title: "Yazýlým Kod Gözden Geçirme (Code Review) Standardý",
          categorySlug: "yazlm-ar-ge",
          content: "Geliþtirilen tüm yazýlým kodlarý, ana dallara (main/master) birleþtirilmeden önce en az bir akran geliþtirici tarafýndan incelenmeli ve onaylanmalýdýr. Kalite güvencesi için bu adým zorunludur.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Yazýlým Geliþtirici" }
        },
        {
          title: "Yeni Giriþimci Mentorluk Süreci ve Rol Daðýlýmý",
          categorySlug: "genel-operasyon",
          content: "Teknopark bünyesindeki kuluçka firmalarýna verilecek mentorluk desteði kapsamýnda uzmanlarýmýzýn uymasý gereken kurallar ve haftalýk raporlama þablonlarý bu belgede detaylandýrýlmýþtýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Yýllýk Ýzin Talep ve Onay Akýþý",
          categorySlug: "insan-kaynaklar",
          content: "Yýllýk izin talepleri en az 5 iþ günü öncesinden portal üzerinden iletilmelidir. Birim yöneticisinin onayýnýn ardýndan ÝK departmaný izin sürecini kesinleþtirir.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Seyahat ve Harcýrah Yönetmeliði",
          categorySlug: "finans--satn-alma",
          content: "Þirket dýþý iþ seyahatlerinde konaklama, ulaþým ve yemek harcamalarýnýn hangi limitler dahilinde faturalandýrýlacaðý ve geri ödeme talep formunun nasýl doldurulacaðý açýklanmýþtýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Bölge Satýþ Müdürü" }
        },
        {
          title: "Ar-Ge Teþvikleri ve Zaman Çizelgesi (Time-Sheet) Bildirimi",
          categorySlug: "yazlm-ar-ge",
          content: "5746 sayýlý kanun kapsamýndaki Ar-Ge personeli teþviklerinden yararlanmak için her ayýn son iþ gününe kadar time-sheet giriþlerinin eksiksiz yapýlmasý ve onaylanmasý gerekmektedir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Ofis Ýçi Atýk Ayrýþtýrma ve Geri Dönüþüm Rehberi",
          categorySlug: "genel-operasyon",
          content: "Sürdürülebilirlik hedeflerimiz doðrultusunda ofisteki kaðýt, plastik, cam ve elektronik atýklarýn doðru kutulara atýlmasý ve çevre bilincinin yaygýnlaþtýrýlmasý esastýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Ziyaretçi Kabul ve Kartlý Geçiþ Sistemi Kurallarý",
          categorySlug: "genel-operasyon",
          content: "Ofise gelen tüm ziyaretçiler resepsiyonda kayýt altýna alýnmalý ve kendilerine refakatçi kartý verilmelidir. Güvenli alanlara refakatsiz giriþ yasaktýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Kiþisel Verilerin Korunmasý (KVKK) Veri Saklama Politikasý",
          categorySlug: "kvkk",
          content: "Kullanýcý verilerinin güvenliði, imha periyotlarý ve departman bazlý veri saklama limitleri bu prosedürde belirlenmiþtir. Gizlilik derecesi yüksektir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "USER", targetId: "cmp2prmp90006czmq2o96nunb" } // Target: Melis Yýlmaz (User ID)
        }
      ]
    },
    {
      tenantId: "cmp5fs5n9006f24tah4carq61",
      name: "Global Lojistik Ltd.",
      authorId: "cmp5fs5p3006t24ta9v6dts0d", // ceyda.aslan@global-lojistik.com
      categories: [
        { name: "Operasyon & Lojistik", slug: "operasyon-lojistik" },
        { name: "ÝSG & Çevre", slug: "isg-cevre" },
        { name: "ÝK & Ýdari Ýþler", slug: "ik-idari-isler" },
        { name: "Müþteri Ýliþkileri", slug: "musteri-iliskileri" }
      ],
      procedures: [
        {
          title: "Güvenli Sürüþ ve Hýz Sýnýrlarý Yönetmeliði",
          categorySlug: "operasyon-lojistik",
          content: "Þirket araçlarýný kullanan tüm sürücüler otoyol limitlerine uymakla yükümlüdür. Aðýr vasýtalar için maksimum hýz 80 km/s olarak sýnýrlandýrýlmýþtýr. Ýhlaller yaptýrýma tabidir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Forklift ve Aðýr Ekipman Kullaným Talimatý",
          categorySlug: "isg-cevre",
          content: "Depo alanýnda forklift ve benzeri aðýr iþ makineleri yalnýzca sertifikalý operatörler tarafýndan kullanýlabilir. Kullaným öncesi günlük checklist doldurulmalýdýr.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "ROLE", targetId: "Operasyon Uzmaný" }
        },
        {
          title: "Depo Yangýn Güvenliði ve Tahliye Planý",
          categorySlug: "isg-cevre",
          content: "Herhangi bir yangýn veya acil durumda depolarýn nasýl tahliye edileceði, acil toplanma noktalarý ve yangýn tüplerinin konumlarý bu planda açýklanmýþtýr.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Uluslararasý Taþýmacýlýkta Gümrük Beyan Süreçleri",
          categorySlug: "operasyon-lojistik",
          content: "Sýnýr kapýlarýndan geçiþlerde eksik evrak kalmamasý adýna çeki listesi, fatura ve gümrük beyannamesinin karþýlýklý kontrol akýþý prosedürü belirlenmiþtir.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "Operasyon & Lojistik" }
        },
        {
          title: "Lojistik Sevk ve Rota Optimizasyon Kýlavuzu",
          categorySlug: "operasyon-lojistik",
          content: "Yakýt tasarrufu ve teslimat sürelerinin kýsaltýlmasý amacýyla planlama yazýlýmýnýn nasýl kullanýlacaðý ve alternatif rotalarýn belirlenme kriterleri anlatýlmýþtýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Müþteri Þikayetleri Deðerlendirme ve Geri Dönüþ Süresi",
          categorySlug: "musteri-iliskileri",
          content: "Müþterilerden gelen gecikme veya hasar bildirimlerine en geç 4 saat içinde yanýt verilmeli ve aksiyon planý müþteriye sunulmalýdýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Hasarlý Ürün ve Fire Raporlama Prosedürü",
          categorySlug: "operasyon-lojistik",
          content: "Taþýma veya depolama sýrasýnda zarar gören ürünlerin fotoðraflanarak sisteme girilmesi ve sigorta sürecinin baþlatýlmasý için izlenmesi gereken adýmlardýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Operasyon Uzmaný" }
        },
        {
          title: "Yeni Sürücü Ýþe Uyum (Onboarding) Prosedürü",
          categorySlug: "ik-idari-isler",
          content: "Ýþe yeni baþlayan lojistik personelinin alacaðý temel eðitimler, araç teslim alma kurallarý ve ilk hafta oryantasyon programýnýn detaylarý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "USER", targetId: "cmp5fs5pw006z24tao1fdhwei" } // Zeynep Kara (User ID)
        },
        {
          title: "Depo Düzeni ve 5S Metodolojisi Uygulama Rehberi",
          categorySlug: "isg-cevre",
          content: "Ayýkla, Düzenle, Temizle, Standartlaþtýr, Sürdür prensiplerine göre depo düzeninin korunmasý, kaza risklerini azaltmak için zorunludur.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Sevkiyat Evraklarýnýn Arþivlenmesi ve KVKK Politikasý",
          categorySlug: "ik-idari-isler",
          content: "Müþteri adresi ve iletiþim bilgileri içeren teslimat makbuzlarýnýn fiziksel ve dijital arþivlerde ne kadar süreyle saklanacaðý kurallarý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "DEPARTMENT", targetId: "Ýnsan Kaynaklarý" }
        }
      ]
    },
    {
      tenantId: "cmp5fs6kk00cu24ta5uslcny6",
      name: "Ar-Ge Mühendislik Çözümleri",
      authorId: "cmp5fs6n000d824taaqrfcr4n", // osman.kaya@arge-muh.com
      categories: [
        { name: "Mühendislik & Tasarým", slug: "muhendislik-tasarim" },
        { name: "Fikri Mülkiyet & Patent", slug: "fikri-mulkiyet-patent" },
        { name: "Finans & Satýn Alma", slug: "finans-satin-alma" },
        { name: "Genel Yönetim", slug: "genel-yonetim" }
      ],
      procedures: [
        {
          title: "3D CAD Modelleme ve Tasarým Standartlarý",
          categorySlug: "muhendislik-tasarim",
          content: "Tasarým dosyalarýnýn isimlendirilmesi, katman (layer) hiyerarþisi ve montaj (assembly) iliþkilerinde uyulmasý gereken standart metotlar bu rehberde yer alýr.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Prototip Test Alaný Güvenlik ve Giriþ Kurallarý",
          categorySlug: "muhendislik-tasarim",
          content: "Üretilen prototiplerin mukavemet ve ýsýl testlerinin yapýldýðý test alanýna koruyucu gözlük ve çelik burunlu ayakkabý olmadan girmek kesinlikle yasaktýr.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Fikri ve Sýnai Mülkiyet (Patent) Baþvuru Süreci",
          categorySlug: "fikri-mulkiyet-patent",
          content: "Yeni geliþtirilen özgün mekanizmalarýn ve yazýlýmlarýn patent/faydalý model baþvuru süreci, buluþ bildirim formunun doldurulmasý ve ödüllendirme kurallarý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "Ýnsan Kaynaklarý" }
        },
        {
          title: "Malzeme Testleri Laboratuvar Kullaným Talimatý",
          categorySlug: "muhendislik-tasarim",
          content: "Çekme ve darbe testi cihazlarýnýn kalibrasyon süreçleri, test öncesi hazýrlýklar ve sonuç raporlarýnýn ortak sunucuda arþivlenmesi yöntemi.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Mühendislik Deðiþiklik Bildirimi (ECN) Akýþ Þemasý",
          categorySlug: "muhendislik-tasarim",
          content: "Tasarýmý onaylanmýþ bir parçada yapýlacak revizyonlarýn üretime bildirilmesi, eski stoklarýn eritilmesi ve yeni tasarýma geçiþ onay mekanizmasý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Ar-Ge Projeleri Harcama Yetki Limitleri",
          categorySlug: "finans-satin-alma",
          content: "Proje bütçesinden yapýlacak malzeme ve hizmet alýmlarýnda tasarým mühendisi, baþmühendis ve Ar-Ge direktörünün onay yetkisi limit tablosu.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "ROLE", targetId: "Muhasebe Sorumlusu" }
        },
        {
          title: "Tedarikçi Deðerlendirme ve Kalite Denetim Standardý",
          categorySlug: "finans-satin-alma",
          content: "Dýþarýdan tedarik edilen döküm, talaþlý imalat ve elektronik parçalarýn giriþ kalite kontrol standartlarý ve tedarikçi karne deðerlendirme puanlamasý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Gizlilik Sözleþmeleri (NDA) ve Bilgi Paylaþým Esaslarý",
          categorySlug: "fikri-mulkiyet-patent",
          content: "Dýþ ortaklar ve müþterilerle teknik veri paylaþýmý yapýlmadan önce imzalanmasý gereken NDA süreçleri ve imza yetkililerinin listesi.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "USER", targetId: "cmp5fs6o700de24tatorkhplq" } // Kübra Bayrak (User ID)
        },
        {
          title: "Proje Dokümantasyonu ve Sürüm Kontrolü Prosedürü",
          categorySlug: "muhendislik-tasarim",
          content: "Teknik resimlerin, ürün aðaçlarýnýn (BOM) ve analiz raporlarýnýn PLM sistemi üzerinde nasýl sürümlendirileceði ve onaylanacaðý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Ar-Ge Laboratuvarý Kimyasal Madde Depolama Kurallarý",
          categorySlug: "muhendislik-tasarim",
          content: "Testlerde kullanýlan yapýþtýrýcý, solvent ve diðer kimyasallarýn malzeme güvenlik bilgi formlarýna (MSDS) göre depolanmasý kurallarý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "DEPARTMENT", targetId: "Operasyon & Lojistik" }
        }
      ]
    },
    {
      tenantId: "cmp5fs87g00j924tav8nyskfe",
      name: "Akdeniz Enerji Sistemleri",
      authorId: "cmp5fs8b100jn24taa7bvcdlj", // onur.aktas@akdeniz-enerji.com
      categories: [
        { name: "Saha Operasyonlarý", slug: "saha-operasyonlari" },
        { name: "ÝSG & Çevre", slug: "isg-cevre" },
        { name: "BT & Altyapý", slug: "bt-altyapi" },
        { name: "Kurumsal Ýletiþim", slug: "kurumsal-iletisim" }
      ],
      procedures: [
        {
          title: "Yüksek Gerilim Altýnda Güvenli Çalýþma Talimatý",
          categorySlug: "isg-cevre",
          content: "Trafolarda ve yüksek gerilim hatlarýnda yapýlacak çalýþmalarda hattýn enerjisinin kesilmesi, topraklama yapýlmasý ve kilitme-etiketleme (LOTO) prosedürü.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Rüzgar Türbinleri Bakým ve Kontrol Prosedürü",
          categorySlug: "saha-operasyonlari",
          content: "Türbin kanatlarýnýn, jeneratör ve diþli kutularýnýn periyodik yað deðiþimi, mekanik tork kontrolleri ve aþýnma tespit yöntemleri.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "SCADA Sistemi Eriþim Güvenliði ve Þifre Politikasý",
          categorySlug: "bt-altyapi",
          content: "Elektrik daðýtým þebekesini izleyen SCADA bilgisayarlarýna dýþarýdan eriþim kurallarý, iki faktörlü kimlik doðrulama ve þifre deðiþtirme periyotlarý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "ROLE", targetId: "DevOps Mühendisi" }
        },
        {
          title: "Saha Çalýþmalarýnda Kiþisel Koruyucu Donaným (KKD) Kullanýmý",
          categorySlug: "isg-cevre",
          content: "Yalýtkan eldiven, baret, yalýtkan ayakkabý ve ark korumalý tulumlarýn saha operasyonlarýnda kullanýlmasý can güvenliði açýsýndan mecburidir.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Güneþ Enerjisi Santralleri Panel Temizlik Talimatý",
          categorySlug: "saha-operasyonlari",
          content: "Panellerin tozlanma kaynaklý verim kaybýný önlemek amacýyla saf su ve robotik temizleyiciler kullanýlarak yapýlacak temizlik sýklýðý ve yönergeleri.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Sosyal Medya Paylaþýmlarý ve Kurumsal Ýletiþim Ýlkeleri",
          categorySlug: "kurumsal-iletisim",
          content: "Çalýþanlarýmýzýn þirket projeleri ve tesisleri hakkýnda sosyal medyada paylaþým yaparken uymasý gereken gizlilik ve marka imajý kurallarý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "Pazarlama & PR" }
        },
        {
          title: "Enerji Þebekesi Acil Durum Müdahale Planý",
          categorySlug: "saha-operasyonlari",
          content: "Fýrtýna, deprem gibi afetlerde veya ani þebeke çökmelerinde jeneratörlerin devreye alýnmasý ve kritik abonelere enerji saðlama öncelik sýralamasý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "BT Sunucu Odasý Sýcaklýk ve Nem Takip Prosedürü",
          categorySlug: "bt-altyapi",
          content: "Sunucu odasýndaki klimalarýn arýza durumlarýnda sistem odasýnýn aþýrý ýsýnmasýný önlemek için alarm sistemlerinin kurulumu ve nöbetçi personele bildirim akýþý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "USER", targetId: "cmp5fs8cd00jt24tasgmub63v" } // Merve Çetin (User ID)
        },
        {
          title: "Atýk Yað ve Çevresel Kirlilik Kontrol Politikasý",
          categorySlug: "isg-cevre",
          content: "Trafolardan sýzabilecek yaðlarýn topraða karýþmasýný önlemek için kurulacak toplama havuzlarý ve atýk yaðlarýn geri dönüþüm tesislerine gönderim akýþý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Saha Araçlarý Zimmet ve Kullaným Yönetmeliði",
          categorySlug: "saha-operasyonlari",
          content: "Saha teknisyenlerine tahsis edilen 4x4 araçlarýn taþýt tanýma sistemleri, yakýt tasarrufu rehberi ve periyodik bakým takip sorumluluklarý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        }
      ]
    },
    {
      tenantId: "cmp5fsa7c00po24taj5tatisa",
      name: "Þehir Hastanesi Yönetim",
      authorId: "cmp5fsaby00q224tat1v49et9", // Zeynep Yýldýz (User ID)
      categories: [
        { name: "Hasta Hizmetleri", slug: "hasta-hizmetleri" },
        { name: "Týbbi Süreçler & ÝSG", slug: "tibbi-surecler-isg" },
        { name: "Finans & Satýn Alma", slug: "finans-satin-alma" },
        { name: "Bilgi Sistemleri", slug: "bilgi-sistemleri" }
      ],
      procedures: [
        {
          title: "Hasta Haklarý ve Mahremiyeti (KVKK) Politikasý",
          categorySlug: "hasta-hizmetleri",
          content: "Hastalarýn tedavi, taný ve kiþisel saðlýk verilerinin gizliliði esastýr. Hasta yakýnlarýna bilgi verilmesi süreçleri ve hekim-hasta gizliliði sýnýrlarý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Týbbi Atýklarýn Güvenli Ýmhasý ve Ayrýþtýrýlmasý",
          categorySlug: "tibbi-surecler-isg",
          content: "Enjektör, bistüri gibi kesici-delici aletlerin kýrmýzý atýk kutularýna, evsel atýklarýn ise siyah poþetlere atýlmasý enfeksiyon riskini önlemek için hayati önem taþýr.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Sterilizasyon ve Dezenfeksiyon Cihazlarý Kullaným Talimatý",
          categorySlug: "tibbi-surecler-isg",
          content: "Ameliyathane aletlerinin otoklav cihazlarýnda steril edilmesi süreçleri, indikatör testleri ve sterilizasyon geçerlilik sürelerinin takibi.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Hastane Bilgi Yönetim Sistemi (HBYS) Güvenliði",
          categorySlug: "bilgi-sistemleri",
          content: "HBYS terminallerinin açýk býrakýlmamasý, her personelin kendi þifresiyle iþlem yapmasý ve yetkisiz reçete giriþi yapýlmasýnýn engellenmesi kurallarý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: { type: "ROLE", targetId: "BT Destek Uzmaný" }
        },
        {
          title: "Týbbi Cihaz ve Sarf Malzeme Satýn Alma Süreci",
          categorySlug: "finans-satin-alma",
          content: "Hastanenin acil sarf malzeme ihtiyaçlarýnýn ihale ve doðrudan temin yöntemleriyle alýmý, teknik þartname hazýrlama komisyonu çalýþma ilkeleri.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "DEPARTMENT", targetId: "Finans & Muhasebe" }
        },
        {
          title: "Acil Durum ve Kýrmýzý Kod (Yangýn) Müdahale Planý",
          categorySlug: "tibbi-surecler-isg",
          content: "Yangýn durumunda kýrmýzý kod verildiðinde hastalarýn tahliye öncelikleri, acil çýkýþ kapýlarýnýn yönlendirilmesi ve yangýn söndürme ekiplerinin görevleri.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Soðuk Zincir Ýlaç Muhafaza ve Takip Talimatý",
          categorySlug: "tibbi-surecler-isg",
          content: "Aþýlar, insülinler ve bazý serumlarýn 2-8 derece arasýndaki dolaplarda saklanmasý, dolap sýcaklýk kartlarýnýn günde iki kez kontrol edilip imzalanmasý.",
          status: "PUBLISHED",
          isMandatory: true,
          permission: null // Public
        },
        {
          title: "Tedarik Zinciri ve Stok Seviyesi Raporlama Prosedürü",
          categorySlug: "finans-satin-alma",
          content: "Kritik ilaç ve sarf malzeme stoklarýnýn minimum seviyeye inmeden önce tedarik birimine bildirilmesi ve sipariþ aþamalarýnýn izlenmesi yöntemi.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: { type: "USER", targetId: "cmp5fsadf00q824tackpl0mqj" } // Nil Çakýr (User ID)
        },
        {
          title: "Yoðun Bakým Ünitesi Ziyaretçi Kabul Kurallarý",
          categorySlug: "hasta-hizmetleri",
          content: "Yoðun bakým hastalarýnýn enfeksiyon kapmasýný önlemek için ziyaret saatleri, koruyucu önlük/galoþ giyilmesi mecburiyeti ve ziyaretçi sýnýrlarý.",
          status: "PUBLISHED",
          isMandatory: false,
          permission: null // Public
        },
        {
          title: "Hastane Personeli Nöbet Deðiþim ve Devir Prosedürü",
          categorySlug: "hasta-hizmetleri",
          content: "Nöbetçi hemþire ve hekimlerin hasta dosyalarýný, yatan hasta durumlarýný ve kritik olaylarý nöbeti devralan ekibe yazýlý ve sözlü devretme esaslarý.",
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
          data: {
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
        data: {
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
          data: {
            procedureId: procedure.id,
            type: proc.permission.type,
            targetId: proc.permission.targetId
          }
        });
        console.log(`  L With Permission: ${proc.permission.type} -> ${proc.permission.targetId}`);
      }

      // Create an audit log
      await prisma.procedureLog.create({
        data: {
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

