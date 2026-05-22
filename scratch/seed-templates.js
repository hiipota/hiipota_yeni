const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const stepsData = {
  ONBOARDING: [
    {
      questionText: 'Yeni personelin özlük evraklarý teslim alýndý mý?',
      description: 'Özlük dosyasý hazýrlýðý ve kimlik belgesi, diploma, adli sicil kaydý vb. evraklarýn kontrolü.',
      approverDescription: 'Özlük evraklarýnýn eksiksiz ve mevzuata uygun þekilde teslim edildiðini doðrulayýn.',
      executorDescription: 'Personelden gerekli evraklarý talep edin, teslim alýn ve sisteme yükleyin.',
      department: 'Ýnsan Kaynaklarý',
      order: 1
    },
    {
      questionText: 'Ýþ sözleþmesi imzalandý mý?',
      description: 'Belirli/belirsiz süreli iþ sözleþmesi ve gizlilik taahhütnamesinin karþýlýklý imzalanmasý.',
      approverDescription: 'Ýmzalanan sözleþmenin yasal þartlara ve þirket politikalarýna uygunluðunu onaylayýn.',
      executorDescription: 'Sözleþmeyi hazýrlatýp adaya imzalatýn, ýslak imzalý nüshayý arþive kaldýrýn.',
      department: 'Hukuk/ÝK',
      order: 2
    },
    {
      questionText: 'SGK iþe giriþ bildirgesi yapýldý mý?',
      description: 'Ýþe baþlama tarihinden en geç 1 gün önce SGK bildiriminin tamamlanmasý.',
      approverDescription: 'SGK iþe giriþ bildirgesinin yasal süresi içinde yapýldýðýný kontrol edin.',
      executorDescription: 'SGK iþe giriþ bildirgesini gerçekleþtirip e-bildirge çýktýsýný özlük dosyasýna ekleyin.',
      department: 'Ýnsan Kaynaklarý',
      order: 3
    },
    {
      questionText: 'Kurumsal e-posta hesabý açýldý mý?',
      description: 'isim.soyisim@sirket.com formatýnda kurumsal e-posta hesabýnýn açýlmasý.',
      approverDescription: 'Açýlan e-posta hesabýnýn aktifleþtiðini onaylayýn.',
      executorDescription: 'IT sistemleri üzerinden e-posta adresini oluþturun ve giriþ þifresini iletin.',
      department: 'IT',
      order: 4
    },
    {
      questionText: 'Bilgisayar/laptop zimmetlendi mi?',
      description: 'Çalýþana verilecek laptop, monitör ve çevre birimlerinin zimmetlenip teslim edilmesi.',
      approverDescription: 'Zimmet tutanaðýnýn imzalandýðýný ve ekipmanlarýn teslim edildiðini doðrulayýn.',
      executorDescription: 'Gerekli donanýmý hazýrlayýn, zimmet formu doldurup çalýþana teslim edin.',
      department: 'IT',
      order: 5
    },
    {
      questionText: 'Yemek kartý teslim edildi mi?',
      description: 'Yemek kartýnýn aktif edilip çalýþana verilmesi.',
      approverDescription: 'Yemek kartýnýn teslim edildiðini doðrulayýn.',
      executorDescription: 'Yemek kartýný firmadan talep edip çalýþana ulaþtýrýn.',
      department: 'Ýdari Ýþler',
      order: 6
    },
    {
      questionText: 'Oryantasyon eðitimi tamamlandý mý?',
      description: 'Þirket kültürü, kurallar ve iþleyiþ hakkýnda oryantasyon sunumu.',
      approverDescription: 'Oryantasyon eðitim formunun imzalandýðýný doðrulayýn.',
      executorDescription: 'Ýlk gün oryantasyon toplantýsýný organize edin ve sunumu gerçekleþtirin.',
      department: 'Ýnsan Kaynaklarý',
      order: 7
    }
  ],
  OFFBOARDING: [
    {
      questionText: 'Ýstifa dilekçesi veya fesih ihbarnamesi imzalandý mý?',
      description: 'Ýliþki kesme evraklarýnýn ve dilekçenin alýnmasý.',
      approverDescription: 'Dilekçe veya fesih bildiriminin hukuki geçerliliðini onaylayýn.',
      executorDescription: 'Ýlgili evraklarý imzalatýp dijital ve fiziki özlük dosyasýna kaydedin.',
      department: 'Hukuk/ÝK',
      order: 1
    },
    {
      questionText: 'SGK iþten çýkýþ bildirgesi yapýldý mý?',
      description: 'Yasal 10 günlük süre içerisinde iþten ayrýlýþ bildiriminin yapýlmasý.',
      approverDescription: 'SGK ayrýlýþ bildirgesinin yasal süresi içinde verildiðini onaylayýn.',
      executorDescription: 'SGK iþten çýkýþ kaydýný yapýp bildirgeyi arþive ekleyin.',
      department: 'Ýnsan Kaynaklarý',
      order: 2
    },
    {
      questionText: 'Tüm zimmetli þirket malzemeleri iade alýndý mý?',
      description: 'Laptop, telefon, giriþ kartý vb. zimmetlerin geri alýnmasý.',
      approverDescription: 'Zimmet iade tutanaðýnýn eksiksiz imzalandýðýný doðrulayýn.',
      executorDescription: 'Çalýþana teslim edilen tüm malzemeleri fiziki olarak iade alýn.',
      department: 'Ýdari Ýþler',
      order: 3
    },
    {
      questionText: 'E-posta ve sistem eriþimleri kapatýldý mý?',
      description: 'Tüm kurumsal hesaplarýn ve þifrelerin iptal edilmesi.',
      approverDescription: 'Tüm sistem eriþimlerinin kesildiðini onaylayýn.',
      executorDescription: 'E-posta, VPN, CRM ve diðer tüm sistemlerdeki kullanýcý hesaplarýný pasife alýn.',
      department: 'IT',
      order: 4
    },
    {
      questionText: 'Kalan izin haklarý hesaplanýp ödendi mi?',
      description: 'Kullanýlmayan yýllýk izin günlerinin hesaplanýp bordroya yansýtýlmasý.',
      approverDescription: 'Kullanýlmayan izin ücreti hesabýnýn doðruluðunu onaylayýn.',
      executorDescription: 'Ýzin sisteminden kalan günleri kontrol edip muhasebeye bildirin.',
      department: 'Muhasebe/ÝK',
      order: 5
    },
    {
      questionText: 'Ýþten ayrýlýþ mülakatý yapýldý mý?',
      description: 'Geri bildirim ve ayrýlýþ nedenlerinin görüþülmesi.',
      approverDescription: 'Ayrýlýþ mülakat formunu inceleyip onaylayýn.',
      executorDescription: 'Personel ile ayrýlýþ mülakatý gerçekleþtirip sonuçlarý raporlayýn.',
      department: 'Ýnsan Kaynaklarý',
      order: 6
    },
    {
      questionText: 'Son maaþ ve tazminatlar ödendi mi?',
      description: 'Kýdem, ihbar ve maaþ hakediþlerinin bankaya yatýrýlmasý.',
      approverDescription: 'Kýdem/ihbar tazminatlarý ve maaþ ödeme makbuzunu onaylayýn.',
      executorDescription: 'Ödeme talimatýný bankaya iletin ve makbuzu özlük dosyasýna ekleyin.',
      department: 'Muhasebe',
      order: 7
    }
  ],
  INTERNAL: [
    {
      questionText: 'Transfer talebi ve onayý alýndý mý?',
      description: 'Departmanlar arasý geçiþ onayýnýn ve yöneticilerin mutabakatýnýn alýnmasý.',
      approverDescription: 'Transfer onay formunun tüm yöneticilerce imzalandýðýný kontrol edin.',
      executorDescription: 'Yöneticilerle görüþmeleri tamamlayýp transfer talep formunu onaylatýn.',
      department: 'Ýnsan Kaynaklarý',
      order: 1
    },
    {
      questionText: 'Yeni departman ve unvan bilgileri sisteme girildi mi?',
      description: 'Özlük dosyasýnda departman, unvan ve yönetici güncellemelerinin yapýlmasý.',
      approverDescription: 'Sistemde yapýlan atama güncellemelerini doðrulayýn.',
      executorDescription: 'IK bilgi sistemi üzerinde personelin unvan ve departman alanlarýný güncelleyin.',
      department: 'Ýnsan Kaynaklarý',
      order: 2
    },
    {
      questionText: 'Zimmet devri ve yeni ekipman ihtiyacý karþýlandý mý?',
      description: 'Varsa yeni lokasyona ait anahtar, kart ve yeni ekipman tahsisi.',
      approverDescription: 'Yeni zimmetlerin çalýþana teslim edildiðini onaylayýn.',
      executorDescription: 'Gerekýi ekipman ve eriþim kartlarýný hazýrlayýp çalýþana zimmetleyin.',
      department: 'Ýdari Ýþler/IT',
      order: 3
    },
    {
      questionText: 'E-posta gruplarý ve klasör yetkileri güncellendi mi?',
      description: 'Eski departman yetkilerinin kaldýrýlmasý ve yenilerinin tanýmlanmasý.',
      approverDescription: 'Eriþim yetki matrisinin doðru güncellendiðini doðrulayýn.',
      executorDescription: 'Personeli yeni e-posta gruplarýna ekleyin, eski yetkilerini kaldýrýn.',
      department: 'IT',
      order: 4
    },
    {
      questionText: 'Devir teslim tutanaðý hazýrlandý mý?',
      description: 'Eski görevdeki iþlerin ve sorumluluklarýn devredilmesine dair tutanak.',
      approverDescription: 'Devir teslim tutanaðýnýn her iki tarafça imzalandýðýný onaylayýn.',
      executorDescription: 'Eski ve yeni yöneticilerle birlikte devir teslim sürecini koordine edin.',
      department: 'Ýlgili Departman',
      order: 5
    }
  ]
};

async function main() {
  console.log('Clearing existing templates...');
  await prisma.workflowTemplate.deleteMany();
  
  // Seed global templates
  console.log('Seeding global templates...');
  const templateNames = {
    ONBOARDING: 'Kurumsal Ýþe Giriþ Süreci',
    OFFBOARDING: 'Kurumsal Ýþten Çýkýþ Süreci',
    INTERNAL: 'Þirket Ýçi Hareket Protokolü'
  };

  const types = ['ONBOARDING', 'OFFBOARDING', 'INTERNAL'];
  for (let i = 0; i < types.length; i++) {
    const type = types[i];
    const globalTemplate = await prisma.workflowTemplate.create({
      data: {
        name: templateNames[type],
        type: type,
        tenantId: null,
        isActive: true,
        steps: {
          create: stepsData[type]
        }
      }
    });
    console.log('Created Global template for ' + type + ': ' + globalTemplate.id);
  }

  // Seed for all existing tenants
  const tenants = await prisma.tenant.findMany();
  for (let i = 0; i < tenants.length; i++) {
    const t = tenants[i];
    if (t.id === 'SYSTEM') continue;
    console.log('Seeding templates for tenant: ' + t.name + ' (' + t.id + ')...');
    for (let j = 0; j < types.length; j++) {
      const type = types[j];
      const tenantTemplate = await prisma.workflowTemplate.create({
        data: {
          name: templateNames[type],
          type: type,
          tenantId: t.id,
          isActive: true,
          steps: {
            create: stepsData[type]
          }
        }
      });
      console.log('  - Created ' + type + ' template for ' + t.name + ': ' + tenantTemplate.id);
    }
  }

  console.log('Done!');
}

main().catch(console.error).finally(() => prisma.disconnect);
