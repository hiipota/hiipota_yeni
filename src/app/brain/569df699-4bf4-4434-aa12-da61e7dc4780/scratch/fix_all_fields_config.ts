import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: "Teknopark" } }
  });

  if (!tenant) return;

  // Tüm varsayılan alanları tanımlıyoruz
  const ALL_FIELDS = [
    {
      key: "photo",
      label: "Fotoğraf Yükle",
      type: "file",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Profil fotoğrafı.",
      order: 1
    },
    {
      key: "firstName",
      label: "Ad",
      type: "text",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Personelin adı.",
      order: 2
    },
    {
      key: "lastName",
      label: "Soyad",
      type: "text",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Personelin soyadı.",
      order: 3
    },
    {
      key: "gender",
      label: "Cinsiyet",
      type: "select",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Cinsiyet bilgisi.",
      order: 4
    },
    {
      key: "birthDate",
      label: "Doğum Tarihi",
      type: "date",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Doğum tarihi.",
      order: 5
    },
    {
      key: "nationalId",
      label: "TC Kimlik No",
      type: "number",
      required: "OPTIONAL", // Kullanıcı bunu OPSİYONEL istedi
      showOnEntry: true,
      description: "TC Kimlik Numarası.",
      order: 6
    },
    {
      key: "phone",
      label: "Cep Telefonu",
      type: "tel",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "İletişim numarası.",
      order: 7
    },
    {
      key: "address",
      label: "Ev Adresi",
      type: "text",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "İkamet adresi.",
      order: 8
    },
    {
      key: "bloodType",
      label: "Kan Grubu",
      type: "select",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Kan grubu.",
      order: 9
    },
    {
      key: "emergencyName",
      label: "Acil Durum Kişisi",
      type: "text",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Acil durum iletişim kişisi.",
      order: 10
    },
    {
      key: "emergencyPhone",
      label: "Acil Durum Telefonu",
      type: "tel",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Acil durum iletişim telefonu.",
      order: 11
    },
    {
      key: "educationLevel",
      label: "Eğitim Durumu",
      type: "select",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Eğitim seviyesi.",
      order: 12
    },
    {
      key: "hireDate",
      label: "İşe Giriş Tarihi",
      type: "date",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Şirkete giriş tarihi.",
      order: 13
    },
    {
      key: "seniorityDate",
      label: "Kıdem Tarihi",
      type: "date",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Kıdem esas tarihi.",
      order: 14
    },
    {
      key: "contractType",
      label: "Sözleşme Tipi",
      type: "select",
      required: "REQUIRED",
      showOnEntry: true,
      description: "İstihdam türü.",
      order: 15
    },
    {
      key: "department",
      label: "Departman",
      type: "select",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Bağlı olduğu birim.",
      order: 16
    },
    {
      key: "title",
      label: "Pozisyon / Unvan",
      type: "text",
      required: "REQUIRED",
      showOnEntry: true,
      description: "Görev tanımı.",
      order: 17
    },
    {
      key: "salary",
      label: "Ücret",
      type: "currency",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Maaş bilgisi.",
      order: 18
    },
    {
      key: "iban",
      label: "IBAN",
      type: "text",
      required: "OPTIONAL", // Kullanıcı bunu OPSİYONEL istedi
      showOnEntry: true,
      description: "Banka hesap numarası.",
      order: 19
    },
    {
      key: "firstManagerId",
      label: "İlk Yönetici",
      type: "user-select",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Doğrudan bağlı olduğu yönetici.",
      order: 20
    },
    {
      key: "reportingManagerId",
      label: "Raporlama Yöneticisi",
      type: "user-select",
      required: "OPTIONAL",
      showOnEntry: true,
      description: "Hiyerarşik yönetici.",
      order: 21
    }
  ];

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      employeeFieldsConfig: JSON.stringify(ALL_FIELDS)
    }
  });

  console.log("Teknopark için tüm personel alanları (TC/IBAN opsiyonel olacak şekilde) başarıyla yüklendi.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
