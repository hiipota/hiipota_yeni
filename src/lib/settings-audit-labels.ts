/** Ayar değişiklik günlüğü için Türkçe alan ve değer etiketleri */

export const SETTINGS_AREA_LABELS: Record<string, string> = {
  LOADER: "Yükleyici Ekranı",
  TENANT_MODULES: "Şirket Modülleri",
  MODULE_PACKAGE: "Modül Paketi",
  TENANT: "Şirket Ayarları",
  SECURITY: "Güvenlik",
  SMTP: "E-posta (SMTP)",
  SMS: "SMS",
  INTEGRATION_TEST: "Bağlantı Testi",
  IDLE_TIMEOUT: "Oturum Süresi",
  MENU_ORDER: "Menü Sırası",
  MODULE_MANAGERS: "Modül Sorumluları",
};

const LOADER_ICON_LABELS: Record<string, string> = {
  swan: "Zarif Kuğu",
  shooting_star: "Kayan Yıldız",
  butterfly: "Mistik Kelebek",
  arrow: "Hedefe Giden Ok",
  magic_carpet: "Uçan Halı",
  steam_train: "Buharlı Tren (Sağa)",
  train: "Tren",
  logo: "Şirket Logosu",
  flag_tr: "Türk Bayrağı",
  cat: "Şirin Kedi",
  dog: "Şirin Köpek",
  turtle: "Şirin Kaplumbağa",
  rabbit: "Şirin Tavşan",
  default: "Sade Parlama",
  ball: "Altın Kupa",
  car: "Spor Araba",
  profilePhoto: "Profil Fotoğrafı",
  rocket: "Roket Fırlatma",
  flame: "Alev Topu",
  heart: "Nabız Kalp",
  star: "Parlayan Yıldız",
  plane: "Uçak",
  ghost: "Hayalet",
  orbit: "Yörünge",
};

const LOADER_BAR_STYLE_LABELS: Record<string, string> = {
  aurora: "Kuzey Işıkları",
  liquid_gold: "Erimiş Altın",
  galactic: "Galaktik Geçit",
  train_track: "Tren Yolu",
  tr: "Kırmızı - Beyaz (Türkiye)",
  default: "Sade Klasik (Mavi)",
  gs: "Galatasaray (Sarı - Kırmızı)",
  fb: "Fenerbahçe (Sarı - Lacivert)",
  bjk: "Beşiktaş (Siyah - Beyaz)",
  rainbow: "Gökkuşağı (Çok Renkli)",
  neon: "Neon Işıltı",
};

const LOADER_SOUND_LABELS: Record<string, string> = {
  chime: "Çınlama",
  flight_attendant: "Uçak Sesi",
  train: "Tren",
  arrow: "Ok",
  wind_chime: "Rüzgar Çanı",
  magic: "Sihir",
  zen: "Zen",
};

const FIELD_LABELS: Record<string, string> = {
  loaderIcon: "Simge",
  loaderBarStyle: "Çubuk stili",
  loaderAllowProfilePhoto: "Profil fotoğrafı",
  loaderBarTrail: "İz efekti",
  loaderSoundEnabled: "Tamamlanınca ses",
  loaderSoundType: "Ses tipi",
  loaderSoundVolume: "Ses seviyesi",
  loaderSpeed: "Yükleme hızı",
  loaderPerformanceMode: "Performans modu",
  idleTimeoutMinutes: "Oturum süresi",
  lockoutDurationMinutes: "Hesap kilitleme süresi",
  passwordExpiryDays: "Şifre geçerlilik süresi",
  maxFailedAttempts: "Maks. hatalı giriş denemesi",
  host: "Sunucu adresi",
  port: "Port",
  fromEmail: "Gönderen e-posta",
  provider: "SMS sağlayıcı",
  senderId: "Gönderen kimliği",
  menuOrder: "Menü sırası",
  activeModules: "Aktif modüller",
  moduleManagers: "Modül sorumluları",
  modulePackageId: "Modül paketi",
  testResult: "Test sonucu",
  integration: "Entegrasyon",
};

function yesNo(value: unknown): string {
  return value === true || value === "true" ? "Açık" : "Kapalı";
}

function labelFromMap(map: Record<string, string>, id: unknown): string {
  if (typeof id !== "string") return String(id ?? "—");
  return map[id] ?? id.replace(/_/g, " ");
}

function parseModuleList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).sort();
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String).sort() : [];
    } catch {
      return [];
    }
  }
  return [];
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a === "string" && typeof b === "string") return a === b;
  return JSON.stringify(a) === JSON.stringify(b);
}

export function formatFieldValue(area: string, key: string, value: unknown): string {
  switch (key) {
    case "loaderIcon":
      return labelFromMap(LOADER_ICON_LABELS, value);
    case "loaderBarStyle":
      return labelFromMap(LOADER_BAR_STYLE_LABELS, value);
    case "loaderAllowProfilePhoto":
    case "loaderBarTrail":
    case "loaderSoundEnabled":
    case "loaderPerformanceMode":
      return yesNo(value);
    case "loaderSoundType":
      return labelFromMap(LOADER_SOUND_LABELS, value);
    case "loaderSoundVolume":
      return `%${value}`;
    case "loaderSpeed":
      return `${value} (1 yavaş – 100 hızlı)`;
    case "activeModules": {
      const mods = parseModuleList(value);
      return `${mods.length} adet`;
    }
    case "menuOrder":
      return Array.isArray(value) ? `${value.length} öğe` : String(value ?? "—");
    case "moduleManagers":
      return value && typeof value === "object"
        ? `${Object.keys(value as object).length} modül`
        : String(value ?? "—");
    case "modulePackageId":
      return labelFromMap(
        { standard: "Standart", pro: "Pro", enterprise: "Enterprise" },
        value
      );
    case "idleTimeoutMinutes":
    case "lockoutDurationMinutes":
      return `${value} dakika`;
    case "passwordExpiryDays":
      return `${value} gün`;
    default:
      if (key.startsWith("loader")) {
        return String(value ?? "—");
      }
      return String(value ?? "—");
  }
}

function getFieldLabel(area: string, key: string): string {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  if (key.startsWith("loader")) {
    return key.replace(/^loader/, "").replace(/([A-Z])/g, " $1").trim() || key;
  }
  return key;
}

function formatChangeLine(
  area: string,
  key: string,
  value: unknown,
  previousValue?: unknown
): string | null {
  if (value === undefined) return null;

  const label = getFieldLabel(area, key);
  const newText = formatFieldValue(area, key, value);

  if (
    previousValue !== undefined &&
    !valuesEqual(previousValue, value)
  ) {
    const oldText = formatFieldValue(area, key, previousValue);
    if (oldText !== newText) {
      return `${label}: ${oldText} → ${newText}`;
    }
  }

  return `${label}: ${newText}`;
}

export function formatSettingsChanges(
  area: string,
  changes: Record<string, unknown>,
  previousChanges?: Record<string, unknown>
): string[] {
  const bullets: string[] = [];

  for (const [key, value] of Object.entries(changes)) {
    const line = formatChangeLine(area, key, value, previousChanges?.[key]);
    if (line) bullets.push(line);
  }

  return bullets;
}

export function buildAuditDetailsText(
  summary: string,
  area: string,
  changes?: Record<string, unknown>,
  previousChanges?: Record<string, unknown>
): string {
  if (!changes || Object.keys(changes).length === 0) return summary;

  const bullets = formatSettingsChanges(area, changes, previousChanges);
  if (bullets.length === 0) return summary;

  return [summary, ...bullets.map((b) => `— ${b}`)].join("\n");
}

export function parseAuditDetails(
  area: string,
  details: string
): { summary: string; items: string[] } {
  if (!details) return { summary: "", items: [] };

  if (details.includes("\n— ")) {
    const [summary, ...rest] = details.split("\n");
    return {
      summary,
      items: rest.map((line) => line.replace(/^—\s*/, "")),
    };
  }

  const pipeIdx = details.indexOf(" | ");
  if (pipeIdx >= 0) {
    const summary = details.slice(0, pipeIdx);
    const jsonPart = details.slice(pipeIdx + 3).trim();
    try {
      const data = JSON.parse(jsonPart) as Record<string, unknown>;
      return { summary, items: formatSettingsChanges(area, data) };
    } catch {
      return { summary: details, items: [] };
    }
  }

  return { summary: details, items: [] };
}

export function getSettingsAreaLabel(area: string): string {
  return SETTINGS_AREA_LABELS[area] ?? area.replace(/_/g, " ");
}

/** Karşılaştırma ekranı için yükleyici alan etiketleri */
export const LOADER_COMPARE_KEYS = [
  "loaderIcon",
  "loaderBarStyle",
  "loaderAllowProfilePhoto",
  "loaderBarTrail",
  "loaderSoundEnabled",
  "loaderSoundType",
  "loaderSoundVolume",
  "loaderSpeed",
  "loaderPerformanceMode",
] as const;

export function formatCompareRow(
  key: string,
  valueA: unknown,
  valueB: unknown
): { label: string; a: string; b: string; differs: boolean } {
  const label = getFieldLabel("LOADER", key);
  const a = formatFieldValue("LOADER", key, valueA);
  const b = formatFieldValue("LOADER", key, valueB);
  return { label, a, b, differs: a !== b };
}
