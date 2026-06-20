/** İzin türü form alanı varsayılanları (şirket ayarlarından özelleştirilebilir) */

export type LeaveFormFieldDefaults = {
  reasonFieldLabel: string;
  reasonFieldPlaceholder: string;
  reasonFieldRequired: boolean;
  enforceMinNotice: boolean;
};

export const LEAVE_FORM_FIELD_DEFAULTS: Record<string, LeaveFormFieldDefaults> = {
  ANNUAL_PAID: {
    reasonFieldLabel: "İzin sırasında bulunulacak adres",
    reasonFieldPlaceholder: "Mahalle, ilçe, il ve ulaşılabilir telefon numaranızı yazın…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  SICK: {
    reasonFieldLabel: "Sağlık raporu bilgisi",
    reasonFieldPlaceholder: "Rapor numarası, hastane/kurum adı ve rapor tarihi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  EXCUSE: {
    reasonFieldLabel: "Mazeret açıklaması",
    reasonFieldPlaceholder: "İzin alma nedeninizi kısaca belirtin (okul, resmi iş vb.)…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  MARRIAGE: {
    reasonFieldLabel: "Düğün / tören bilgisi",
    reasonFieldPlaceholder: "Tören tarihi, yeri veya resmi evlilik belgesi bilgisi…",
    reasonFieldRequired: false,
    enforceMinNotice: false,
  },
  BEREAVEMENT_1: {
    reasonFieldLabel: "Vefat eden yakın bilgisi",
    reasonFieldPlaceholder: "Yakınlık derecesi (eş, anne, baba, çocuk, kardeş) ve vefat tarihi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  BEREAVEMENT_2: {
    reasonFieldLabel: "Vefat eden yakın bilgisi",
    reasonFieldPlaceholder: "Yakınlık derecesi ve vefat tarihi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  MATERNITY: {
    reasonFieldLabel: "Doğum / annelik izni bilgisi",
    reasonFieldPlaceholder: "Tahmini veya gerçekleşen doğum tarihi, hekim/kurum bilgisi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  PATERNITY: {
    reasonFieldLabel: "Doğum bilgisi",
    reasonFieldPlaceholder: "Bebeğin doğum tarihi ve doğum belgesi bilgisi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  BREASTFEEDING: {
    reasonFieldLabel: "Süt izni kullanım planı",
    reasonFieldPlaceholder: "Hangi gün/saat aralıklarında kullanılacağını belirtin…",
    reasonFieldRequired: false,
    enforceMinNotice: false,
  },
  PREGNANCY_CHECKUP: {
    reasonFieldLabel: "Kontrol randevu bilgisi",
    reasonFieldPlaceholder: "Randevu tarihi, saati ve sağlık kurumu…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  ADOPTION: {
    reasonFieldLabel: "Evlat edinme bilgisi",
    reasonFieldPlaceholder: "Mahkeme kararı tarihi veya evlat edinme belgesi bilgisi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  UNPAID: {
    reasonFieldLabel: "Ücretsiz izin gerekçesi",
    reasonFieldPlaceholder: "Ücretsiz izin alma nedeninizi açıklayın…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  COMP_TIME: {
    reasonFieldLabel: "Denkleştirme kaynağı",
    reasonFieldPlaceholder: "Hangi fazla mesai günlerinden karşılanacağını belirtin…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  TRAINING: {
    reasonFieldLabel: "Eğitim / seminer bilgisi",
    reasonFieldPlaceholder: "Eğitim adı, kurum, başlangıç-bitiş tarihleri…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  MILITARY: {
    reasonFieldLabel: "Askerlik bilgisi",
    reasonFieldPlaceholder: "Sevk/terhis tarihi, birlik veya tezkere bilgisi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  ADMIN: {
    reasonFieldLabel: "İdari izin nedeni",
    reasonFieldPlaceholder: "İdari izin verilme gerekçesi veya şirket kararı…",
    reasonFieldRequired: false,
    enforceMinNotice: false,
  },
  RELOCATION: {
    reasonFieldLabel: "Taşınma adresi",
    reasonFieldPlaceholder: "Eski ve yeni adres bilgisi, taşınma tarihi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  DISASTER: {
    reasonFieldLabel: "Olay açıklaması",
    reasonFieldPlaceholder: "Yaşanan olay, etkilenme durumu ve bulunulacak adres…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  NURSING: {
    reasonFieldLabel: "Bakım detayı",
    reasonFieldPlaceholder: "Engelli çocuk bakım ihtiyacı ve kullanım planı…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  PUBLIC_DUTY: {
    reasonFieldLabel: "Görevlendirme bilgisi",
    reasonFieldPlaceholder: "Mahkeme, noter veya resmi kurum adı; celp/görev tarihi…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  TRAVEL: {
    reasonFieldLabel: "Gidilecek adres",
    reasonFieldPlaceholder: "Bayram/tatil döneminde gidilecek il, ilçe ve adres…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
  SABBATICAL: {
    reasonFieldLabel: "Ara verme planı",
    reasonFieldPlaceholder: "Ara verme nedeni, süresi ve dönüş planı…",
    reasonFieldRequired: true,
    enforceMinNotice: false,
  },
};

export function getLeaveFormFieldDefaults(code: string): LeaveFormFieldDefaults {
  return (
    LEAVE_FORM_FIELD_DEFAULTS[code] ?? {
      reasonFieldLabel: "Açıklama",
      reasonFieldPlaceholder: "İzin talebinizle ilgili ek bilgi…",
      reasonFieldRequired: false,
      enforceMinNotice: false,
    }
  );
}
