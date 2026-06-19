import fs from "fs";
import path from "path";

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..", "src");

const replacements = [
  // Code identifiers (Faz 4 missed variants with ğ)
  ["pçağrısıeInt", "parseInt"],
  ["pçağrısıeFloat", "parseFloat"],
  ["pçağrısıedAttachments", "parsedAttachments"],
  ["pçağrısıed", "parsed"],
  ["pçağrısıing", "parsing"],
  ["retentionYeçağrısı", "retentionYears"],
  ["chçağrısıet", "charset"],
  ["Pçağrısıe ", "Parse "],
  ["ProjeSşşablonu", "ProjeSablonu"],

  // Activity / audit action types
  ["UPDATE_MODULE_SEÇTTINGS", "UPDATE_MODULE_SETTINGS"],
  ["SEÇCURITY_MATRIX_UPDATE", "SECURITY_MATRIX_UPDATE"],

  // Discipline status enums
  ["DEFENSE!_REQUESTED", "DEFENSE_REQUESTED"],
  ["DEFENSE!_RECEIVED", "DEFENSE_RECEIVED"],
  ["DEFENSEÇ_REQUESTED", "DEFENSE_REQUESTED"],
  ["DEFENSEÇ_RECEIVED", "DEFENSE_RECEIVED"],
  ["CLOSE!D", "CLOSED"],
  ["CLOSEÇD", "CLOSED"],

  // HTML / markup
  ["<htüml>", "<html>"],
  ["</htüml>", "</html>"],
  ["htüml:", "html:"],

  // Turkish text — longer phrases first
  ["İİnsan Kaynaklarıı", "İnsan Kaynakları"],
  ["Anonim KaÖlümak İstiyorum", "Anonim Kalmak İstiyorum"],
  ["iletiÖlümixtir", "iletilmiştir"],
  ["talep ediÖlümektedir", "talep edilmektedir"],
  ["Savunma teslim süresi doÖlümuxtur", "Savunma teslim süresi dolmuştur"],
  ["değixtirilemez", "değiştirilemez"],
  ["Henüz anahtar üretiÖlümemiş", "Henüz anahtar üretilmemiş"],
  ["Henüz yedekleme geçmixi bulunmuyor", "Henüz yedekleme geçmişi bulunmuyor"],
  ["BelirtiÖlümemiş", "Belirtilmemiş"],
  ["dolduruÖlüması zorunlu değildir", "doldurulması zorunlu değildir"],
  ["belirli bir süre veriÖlümelidir", "belirli bir süre verilmelidir"],
  ["Bu oyunda yer aÖlümıyorsunuz", "Bu oyunda yer almıyorsunuz"],
  ["Rakip seçiÖlümedi", "Rakip seçilmedi"],
  ["Trafik yığıÖlüması", "Trafik yığılması"],
  ["Yeni Gelixtirici Anahtarı", "Yeni Geliştirici Anahtarı"],
  ["Gelixtirici Araçları", "Geliştirici Araçları"],
  ["Hiipota Gelixtirici Portalı", "Hiipota Geliştirici Portalı"],
  ["Gelixmiş Kategori Yönetimi", "Gelişmiş Kategori Yönetimi"],
  ["Tükenmixlik (Burnout)", "Tükenmişlik (Burnout)"],
  ["Tükenmixlik Görüşmesi", "Tükenmişlik Görüşmesi"],
  ["Tükenmixlik Önleyici", "Tükenmişlik Önleyici"],
  ["Son Değixtiren", "Son Değiştiren"],
  ["Aylık Daşılım Grafixi", "Aylık Dağılım Grafiği"],
  ["Aylık Daşılım (Son 6 Ay)", "Aylık Dağılım (Son 6 Ay)"],
  ["Şirketlerin Yeni Ekledixi Kategoriler", "Şirketlerin Yeni Eklediği Kategoriler"],
  ["Kategorilere Göre Daşılım", "Kategorilere Göre Dağılım"],
  ["Personellere Göre Daşılım", "Personellere Göre Dağılım"],
  ["Departümanlara Göre Dağılım", "Departmanlara Göre Dağılım"],
  ["Departüman Dağılımı", "Departman Dağılımı"],
  ["Durum Dexiximi:", "Durum Değişimi:"],
  ["Durumu dexixtirmek", "Durumu değiştirmek"],
  ["Durumu değixtirmek", "Durumu değiştirmek"],
  ["değixtirdi", "değiştirdi"],
  ["anonimlextirilir", "anonimleştirilir"],
  ["anonimlextirildi", "anonimleştirildi"],
  ["anonimlextir", "anonimleştir"],
  ["vçağrısıayılan değerlerinden", "varsayılan değerlerinden"],
  ["Vçağrısıayılan olanları", "Varsayılan olanları"],
  ["güncellenmixleri", "güncellenmişleri"],
  ["silinmixtir", "silinmiştir"],
  ["geçmixi", "geçmişi"],
  ["yapıcağına", "yapacağına"],
  ["yollçağrısıınız", "yollarsınız"],
  ["tekrçağrısıız olmalıdır", "tekrarsız olmalıdır"],
  ["Tekrçağrısıız", "Tekrarsız"],
  ["tekrçağrısıız", "tekrarsız"],
  ["Geç KaÖlüma", "Geç Kalma"],
  ["YeniÖlümezler", "Yenilmezler"],
  ["yeniÖlümezler", "yenilmezler"],
  ["Axağıdaki alana", "Aşağıdaki alana"],
  ["Axağıda belirtilen", "Aşağıda belirtilen"],
  ["Savunma stendi", "Savunma İstendi"],
  ["yavaxlamaması", "yavaşlamaması"],
  ["User kaydı vçağrısıa devredışı", "User kaydı ya devre dışı"],
  ["devredışı", "devre dışı"],
  ["ilixkili", "ilişkili"],
  ["Departüman,", "Departman,"],
  ["departümanı ile", "departmanı ile"],
  ["Veritabanından Tenant'a özel (veya global) şşablonu", "Veritabanından Tenant'a özel (veya global) şablonu"],
  ["default şşablonu", "default şablonu"],
  ["DB hatası vçağrısıa", "DB hatası ya"],

  // KVKK / exam PDF — iş/kişi corruption
  ["Kixisel Verilerin", "Kişisel Verilerin"],
  ["kixisel verileriniz", "kişisel verileriniz"],
  ["Kixisel verileriniz", "Kişisel verileriniz"],
  ["ixlenip ixlenmediğini", "işlenip işlenmediğini"],
  ["ixlenmixse", "işlenmişse"],
  ["ixlenmektedir", "işlenmektedir"],
  ["ixlenebilecektir", "işlenebilecektir"],
  ["ixlenecektir", "işlenecektir"],
  ["ixlenebilir", "işlenebilir"],
  ["ixlenmesinin", "işlenmesinin"],
  ["ixlenmesi", "işlenmesi"],
  ["ixlemi", "işlemi"],
  ["ixaretleyiniz", "işaretleyiniz"],
  ["ixaret", "işaret"],
  ["ixe alım", "işe alım"],
  ["sözlexmenin", "sözleşmenin"],
  ["mexru menfaatleri", "meşru menfaatleri"],
  ["baxka adaylarla iletixim", "başka adaylarla iletişim"],
  ["Baxarılar dileriz", "Başarılar dileriz"],
  ["baxka", "başka"],

  // Faz 8 round 2 — script missed or new patterns
  ["kixisel", "kişisel"],
  ["Kixisel", "Kişisel"],
  ["erixim", "erişim"],
  ["Erixim", "Erişim"],
  ["kaydıet", "kaydet"],
  ["deerlerini", "değerlerini"],
  ["göreen", "green"],
  ["Departüment", "Department"],
  ["Departüments", "Departments"],
  ["VisitorAppointüment", "VisitorAppointment"],
  ["CmaSXirketAyar", "CmaSirketAyar"],
  ["aggöregate", "aggregate"],
  ["EXPENSEÇ", "EXPENSE"],
  ["Anonimlextirme", "Anonimleştirme"],
  ["Anonimlextirildi", "Anonimleştirildi"],
  ["Anonimlextir", "Anonimleştir"],
  ["deikenleri", "değişkenleri"],
  ["formatnda deitirir", "formatında değiştirir"],
  ["göree dier", "göre diğer"],
  ["syncDepartümentAndPosition", "syncDepartmentAndPosition"],

  // Faz 8 round 3 — residual ix/ş corruption
  ["Baxarıyla", "Başarıyla"],
  ["Baxarılı", "Başarılı"],
  ["alışverixi", "alışverişi"],
  ["erixebilir", "erişebilir"],
  ["kixileri", "kişileri"],
  ["departümana", "departmana"],
  ["departümanı", "departmanı"],
  ["Departümana", "Departmana"],
];

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(tsx?|ts)$/.test(entry.name)) files.push(full);
  }
  return files;
}

let changed = 0;
for (const file of walk(ROOT)) {
  let content = fs.readFileSync(file, "utf8");
  const original = content;
  for (const [from, to] of replacements) {
    content = content.split(from).join(to);
  }
  if (content !== original) {
    fs.writeFileSync(file, content, "utf8");
    changed++;
    console.log(path.relative(ROOT, file));
  }
}
console.log(`\nFaz 8: ${changed} file(s) updated.`);
