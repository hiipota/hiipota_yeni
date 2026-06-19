import fs from "fs";
import path from "path";

const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1")), "..", "src");

const replacements = [
  ["JSON.pçaxrısıe", "JSON.parse"],
  ["pçaxrısıed", "parsed"],
  ["pçaxrısıing", "parsing"],
  ["setAdıminReports", "setAdminReports"],
  ["setAdıminError", "setAdminError"],
  ["Ayarı kaydıediÖlümiş şŞirket", "Ayarı kaydedilmiş şirket"],
  ["görebiÖlümesi", "görebilmesi"],
  ["rakibiniİzin", "rakibinizin"],
  ["karşılaxtırılarak", "karşılaştırılarak"],
  ["yollçaxrısıınız", "yollarsınız"],
  ["tekrçaxrısıız", "tekrarsız"],
  ["Tekrçaxrısıız", "Tekrarsız"],
  ["vçaxrısıayılan", "varsayılan"],
  ["baxlattışınız", "başlattığınız"],
  ["baxlattığınız", "başlattığınız"],
  ["baxlatılamadı", "başlatılamadı"],
  ["baxlatamazsınız", "başlatamazsınız"],
  ["baxlatın", "başlatın"],
  ["baxladığında", "başladığında"],
  ["baxlıyor", "başlıyor"],
  ["baxlar.", "başlar."],
  ["baxlar ", "başlar "],
  ["baxlayan", "başlayan"],
  ["baxlayamaz", "başlayamaz"],
  ["baxarıyla", "başarıyla"],
  ["baxarısız", "başarısız"],
  ["baxardı", "başardı"],
  ["maskelenmixtir", "maskelenmiştir"],
  ["maskelenmix", "maskelenmiş"],
  ["paylaşı\u0013lümaz", "paylaşılmaz"],
  ["oynadışınıza", "oynadığınıza"],
  ["sıklışınız", "sıklığınız"],
  ["etkileximi", "etkileşimi"],
  ["gelixtir", "geliştir"],
  ["arkadaxlarınla", "arkadaşlarınla"],
  ["exlen", "eğlen"],
  ["bulunabi\u0013lümeleri", "bulunabilmeleri"],
  ["kaydıedi\u0013lümemiş", "kaydedilmemiş"],
  ["kaydıedi\u0013lümix", "kaydedilmiş"],
  ["kaydıediÖlümiş", "kaydedilmiş"],
  ["kaydıedildi", "kaydedildi"],
  ["kaydıedilemedi", "kaydedilemedi"],
  ["kaydıedilerken", "kaydedilirken"],
  ["kaydıedin", "kaydedin"],
  ["oluxturuldu", "oluşturuldu"],
  ["oluxturduxunuz", "oluşturduğunuz"],
  ["oluxturma", "oluşturma"],
  ["oluxtu", "oluştu"],
  ["Sistem hatasıı", "Sistem hatası"],
  ["Fetch hatasıı", "Fetch hatası"],
  ["iİzinleri", "izinleri"],
  ["iİzin kullanmayan", "izin kullanmayan"],
  ["yapçağrısıa", "yapıcağına"],
  ["departümanına", "departmanına"],
  ["Departümanı", "Departmanı"],
  ["doÖlümasına", "dolmasına"],
  ["siİzin", "sizin"],
  ["buÖlümadan", "bulmadan"],
  ["buÖlüma", "bulmaya"],
  ["buÖlümak", "bulmak"],
  ["oÖlüma", "olma"],
  ["oÖlümalıdır", "olmalıdır"],
  ["oÖlümak", "olmak"],
  ["bu\u0013lümadan", "bulmadan"],
  ["bu\u0013lüma", "bulmaya"],
  ["bu\u0013lümak", "bulmak"],
  ["bu\u0013lümayı", "bulmayı"],
  ["o\u0013lümalıdır", "olmalıdır"],
  ["o\u0013lümadışını", "olmadığını"],
  ["o\u0013lüma", "olma"],
  ["o\u0013lümak", "olmak"],
  ["istedixinize", "istediğinize"],
  ["yönettixiniz", "yönettiğiniz"],
  ["izledixiniz", "izlediğiniz"],
  ["yaptışınız", "yaptığınız"],
  ["yaptışı", "yaptığı"],
  ["aldışınız", "aldığınız"],
  ["aldışı", "aldığı"],
  ["girdixiniz", "girdiğiniz"],
  ["belirledixi", "belirlediği"],
  ["yaptışında", "yaptığında"],
  ["etümek", "etmek"],
  ["etümeye", "etmeye"],
  ["axağıdaki", "aşağıdaki"],
  ["texekkür", "teşekkür"],
  ["Texekkür", "Teşekkür"],
  ["şŞirket", "şirket"],
  ["xXirket", "şirket"],
  ["Öözel", "Özel"],
  ["öözel", "özel"],
  ["Öözellik", "Özellik"],
  ["öözellik", "özellik"],
  ["Adıı", "Adı"],
  ["Adıım", "Adım"],
  ["Adıınız", "Adınız"],
  ["Adımin", "Admin"],
  ["bilğisi", "bilgisi"],
  ["dixer", "diğer"],
  ["Exer", "Eğer"],
  ["İx ", "İş "],
  ["Devam etümek", "Devam etmek"],
  ["Yeni\u0013lümezler", "Yenilmezler"],
  ["yeni\u0013lümez", "yenilmez"],
  ["\u0013düller", "Ödüller"],
  ['dataKey="\u0013dül"', 'dataKey="Ödül"'],
  ["\u0013özel", "Özel"],
  ["\u0013ZEL", "ÖZEL"],
  ["\u0013rnek", "Örnek"],
  ["\u0013rn:", "örn:"],
  ["\u0013zet", "Özet"],
  ["\u0013DSL", "ÖDÜL"],
  ["\u0013özellikleri", "özellikleri"],
  ["Detayıı", "Detayı"],
  ["Kaydıı", "Kaydı"],
  ["text-red-455", "text-red-400"],
  ["border-red-455", "border-red-400"],
  ["from-red-650", "from-red-600"],
  ["to-red-750", "to-red-700"],
  ["from-red-655", "from-red-600"],
  ["hover:to-red-750", "hover:to-red-700"],
  ["text-green-450", "text-green-400"],
  ["bg-slate-1000", "bg-slate-100"],
  ["border-slate-1000", "border-slate-100"],
  ["text-slate-1000", "text-slate-100"],
  ["a️ ", "⚠️ "],
  ["\u001fx\u001c ", "📍 "],
  ["\u001fx\u001c", "📍"],
  ["\u001fx\u0013", "🏆"],
  ["\u001fx\u0019 ", "💡 "],
  ["\u001fx\u001c\u001e", "📎"],
  ["Dexeri", "Değeri"],
  ["olmadışını", "olmadığını"],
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
const pass2 = [
  ["pçaxrısıeFloat", "parseFloat"],
  ["ixlemi", "işlemi"],
  ["ixlem ", "işlem "],
  ["ixlem.", "işlem."],
  ["ixlem,", "işlem,"],
  ["ixlem\n", "işlem\n"],
  ["ixaretli", "işaretli"],
  ["ixareti", "işareti"],
  ["ixlemi sürdürmek", "işlemi sürdürmek"],
  ["kaydıediÖlümez", "kaydedilemez"],
  ["kaydıedilirsiniz", "kaydedilirsiniz"],
  ["kaydıedilirken", "kaydedilirken"],
  ["bildiriminiİzin", "bildiriminizin"],
  ["çalışaİnsanız", "çalışansanız"],
  ["şirketiniİzin", "şirketinizin"],
  ["onay bekleyen iİzin", "onay bekleyen izin"],
  ["iİzin ve", "izin ve"],
  ["baxlamayan", "başlamayan"],
  ["slate-1000", "slate-100"],
  ["slate-650", "slate-600"],
  ["GERİ D\u0013N", "GERİ DÖN"],
  ["TSMSNS G\u0013STER", "TÜMÜNÜ GÖSTER"],
  ["G\u0013STERİLECEK", "GÖSTERİLECEK"],
  ["HARİTA YSKLENİYOR", "HARİTA YÜKLENİYOR"],
  ["clusterHtüml", "clusterHtml"],
  ["listHtüml", "listHtml"],
  ["avatçaxrısıHtüml", "avatarsHtml"],
  ["topAvatçaxrısı", "topAvatars"],
  ["avatçaxrısı", "avatars"],
  ["htüml:", "html:"],
  ["showAdıdModal", "showAddModal"],
  ["setShowAdıdModal", "setShowAddModal"],
  ["handleAdıdField", "handleAddField"],
  ["handleAdıdCategory", "handleAddCategory"],
  ["setAdıdingCategory", "setAddingCategory"],
  ["AdıdEmployeeModal", "AddEmployeeModal"],
  ["AdıdAssetModal", "AddAssetModal"],
  ["ipAdıdress", "ipAddress"],
  ["görentlendi", "görüntülendi"],
  ["SE!YA", "SEYAHAT"],
  ['return "\u001fx\u001d"', 'return "🍽️"'],
  ['return "\u001fx"', 'return "🏨"'],
  ['return "\u001fxa\u0014"', 'return "🚗"'],
];

for (const file of walk(ROOT)) {
  let content = fs.readFileSync(file, "utf8");
  const original = content;
  for (const [from, to] of pass2) {
    content = content.split(from).join(to);
  }
  if (content !== original) {
    fs.writeFileSync(file, content, "utf8");
    changed++;
    console.log("[pass2] " + path.relative(ROOT, file));
  }
}
console.log(`\nUpdated ${changed} files total.`);
