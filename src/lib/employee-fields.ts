export interface EmployeeFieldConfig {
  key: string;
  label: string;
  type: "text" | "number" | "date" | "select" | "tel" | "file" | "currency" | "user-select" | "long-text";
  required: "REQUIRED" | "OPTIONAL" | "NOT_NEEDED";
  showOnEntry: boolean;
  description: string;
  order: number;
}

export const DEFAULT_EMPLOYEE_FIELDS: EmployeeFieldConfig[] = [
  {
    key: "photo",
    label: "Fotoğraf Yükle",
    type: "file",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personele ait profil fotoğrafı. Kimlik kartı, organizasyon şeması ve sistem içi tanımlama için kullanılır.",
    order: 1
  },
  {
    key: "firstName",
    label: "Ad",
    type: "text",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin resmi adı. Özlük dosyası ve resmi yazışmalarda bu bilgi kullanılır.",
    order: 2
  },
  {
    key: "lastName",
    label: "Soyad",
    type: "text",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin soyadı. Kimlik bilgileriyle uyumlu olmalıdır.",
    order: 3
  },
  {
    key: "gender",
    label: "Cinsiyet",
    type: "select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin cinsiyeti. Çeşitlilik raporları, yasal haklar ve özlük süreçlerinde kullanılır.",
    order: 4
  },
  {
    key: "birthDate",
    label: "Doğum Tarihi",
    type: "date",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin doğum tarihi. Yaş hesabı, emeklilik takibi ve yasal uyum için kullanılır.",
    order: 5
  },
  {
    key: "nationalId",
    label: "TC Kimlik No",
    type: "number",
    required: "REQUIRED",
    showOnEntry: true,
    description: "11 haneli Türkiye Cumhuriyeti kimlik numarası. SGK bildirimleri ve yasal raporlar için zorunludur.",
    order: 6
  },
  {
    key: "phone",
    label: "Cep Telefonu",
    type: "tel",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin kişisel cep telefonu numarası. Acil durum iletişimi ve SMS bildirimleri için kullanılır.",
    order: 7
  },
  {
    key: "address",
    label: "Ev Adresi",
    type: "text",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin ikamet adresi. Resmi yazışmalar ve acil durum bildirimlerinde kullanılır.",
    order: 8
  },
  {
    key: "bloodType",
    label: "Kan Grubu",
    type: "select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin kan grubu bilgisi. İş kazası veya acil sağlık durumlarında hayat kurtarıcı olabilir.",
    order: 9
  },
  {
    key: "emergencyName",
    label: "Acil Durum Kişisi – Ad Soyad",
    type: "text",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "İş kazası, hastalık veya acil durumlarda ulaşılacak kişinin adı.",
    order: 10
  },
  {
    key: "emergencyPhone",
    label: "Acil Durum Kişisi – Telefon",
    type: "tel",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Acil durum iletişim kişisinin telefon numarası.",
    order: 11
  },
  {
    key: "educationLevel",
    label: "Eğitim Durumu",
    type: "select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin en yüksek tamamladığı eğitim seviyesi.",
    order: 12
  },
  {
    key: "hireDate",
    label: "İşe Giriş Tarihi",
    type: "date",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin şirkete başladığı resmi tarih. Kıdem hesabı ve izin hak edişi için referanstır.",
    order: 13
  },
  {
    key: "seniorityDate",
    label: "Kıdeme Esas Giriş Tarihi",
    type: "date",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin izin hak edişi ve kıdem tazminatı hesaplamalarında baz alınacak tarih. Genellikle işe giriş tarihi ile aynıdır.",
    order: 14
  },
  {
    key: "terminationDate",
    label: "İşten Ayrılma Tarihi",
    type: "date",
    required: "NOT_NEEDED",
    showOnEntry: false,
    description: "Personelin şirketten ayrıldığı veya ayrılacağı tarih.",
    order: 15
  },
  {
    key: "contractType",
    label: "Sözleşme Tipi",
    type: "select",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin istihdam türü. İzin hak edişi ve bordro hesaplamalarını etkiler.",
    order: 16
  },
  {
    key: "department",
    label: "Departman",
    type: "select",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin bağlı olduğu organizasyon birimi.",
    order: 17
  },
  {
    key: "title",
    label: "Pozisyon / Unvan",
    type: "text",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin görev tanımı ve unvanı. Hiyerarşi ve yetki seviyesini belirler.",
    order: 18
  },
  {
    key: "salary",
    label: "Ücret",
    type: "currency",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin brüt maaş bilgisi. Hassas veri içerir.",
    order: 19
  },
  {
    key: "iban",
    label: "IBAN / Banka Bilgisi",
    type: "text",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin maaş ödemelerinin aktarılacağı banka hesap numarası.",
    order: 20
  },
  {
    key: "extensionPhone",
    label: "Dahili Telefon",
    type: "text",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin ofis içi dahili telefon numarası.",
    order: 21
  },
  {
    key: "firstManagerId",
    label: "İlk Kademe Yöneticisi",
    type: "user-select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin doğrudan bağlı olduğu yönetici.",
    order: 22
  },
  {
    key: "reportingManagerId",
    label: "En Üst Kademe Yöneticisi",
    type: "user-select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin organizasyon hiyerarşisindeki en üst yöneticisi.",
    order: 23
  },
  {
    key: "leaveApprover1Id",
    label: "İzin Onaylayacak Yönetici 1",
    type: "user-select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Personelin izin taleplerini birinci aşamada onaylayacak yönetici.",
    order: 24
  },
  {
    key: "leaveApprover2Id",
    label: "İzin Onaylayacak Yönetici 2",
    type: "user-select",
    required: "OPTIONAL",
    showOnEntry: true,
    description: "Alternatif izin onaylayıcı yönetici.",
    order: 25
  }
,
  {
    key: "workMode",
    label: "Çalışma Modeli",
    type: "select",
    required: "REQUIRED",
    showOnEntry: true,
    description: "Personelin çalışma düzeni (Ofis, Hibrit, Uzaktan).",
    order: 22
  }
];
