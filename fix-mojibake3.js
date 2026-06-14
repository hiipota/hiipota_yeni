const fs = require('fs');
const path = require('path');

function walk(dir, files = []) {
  const list = fs.readdirSync(dir);
  for (let file of list) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      if (!filePath.includes('node_modules') && !filePath.includes('.next')) {
        walk(filePath, files);
      }
    } else {
      if (filePath.endsWith('.ts') || filePath.endsWith('.tsx') || filePath.endsWith('.json') || filePath.endsWith('.md') || filePath.endsWith('.js') || filePath.endsWith('.mjs') || filePath.endsWith('.cjs')) {
        files.push(filePath);
      }
    }
  }
  return files;
}

const allFiles = [...walk('./src'), ...walk('./prisma')];

const replacements = {
  'Al\uFFFDnd\uFFFD': 'Alındı',
  'Kapat\uFFFDld\uFFFD': 'Kapatıldı',
  '\uFFFDirket': 'Şirket',
  'Disiplin Kay\uFFFDtlar\uFFFD': 'Disiplin Kayıtları',
  's\uFFFDre\uFFFDleri': 'süreçleri',
  'Kay\uFFFDt': 'Kayıt',
  'Olu\uFFFDtur': 'Oluştur',
  'Disiplin Kayd\uFFFD': 'Disiplin Kaydı',
  '\uFFFDimdilik': 'Şimdilik',
  'i\uFFFDinde': 'içinde',
  'g\uFFFDsteriyoruz': 'gösteriyoruz',
  'Y\uFFFDkleniyor': 'Yükleniyor',
  'Detay\uFFFD': 'Detayı',
  'G\uFFFDR\uFFFD\uFFFD': 'GİRİŞ',
  'TAR\uFFFDH\uFFFD': 'TARİHİ',
  '\uFFFDZ\uFFFDN': 'İZİN',
  'BAK\uFFFDYES\uFFFD': 'BAKİYESİ',
  'Ad\uFFFD': 'Adı',
  's\uFFFDtununu': 'sütununu',
  'g\uFFFDncel': 'güncel',
  'y\uFFFDnet': 'yönet',
  '\uFFFD\uFFFDRKET': 'ŞİRKET',
  'Haz\uFFFDrlan\uFFFDyor': 'Hazırlanıyor',
  'aktar\uFFFDld\uFFFD': 'aktarıldı',
  'S\uFFFDPER': 'SÜPER',
  'TERM\uFFFDNAL': 'TERMİNAL',
  'Y\uFFFDNET\uFFFDm\uFFFD': 'YÖNETİMİ',
  'Y\uFFFDNET\uFFFDm': 'YÖNETİMİ',
  'Y\uFFFDNET\uFFFD': 'YÖNETİMİ',
  '\uFFFDzl\uFFFDk dosyalar\uFFFDn\uFFFD': 'özlük dosyalarını',
  'SE\uFFFD': 'SEÇ',
  'Mod\uFFFDl': 'Modül',
  'YEN\uFFFD': 'YENİ',
  'L\uFFFDSTES\uFFFD': 'LİSTESİ',
  'F\uFFFDLTRELER\uFFFD': 'FİLTRELERİ',
  'G\uFFFDZLE': 'GİZLE',
  'F\uFFFDLTRELE': 'FİLTRELE',
  'T\uFFFDm\uFFFD': 'TÜMÜ',
  'T\uFFFDm': 'TÜMÜ',
  'T\uFFFDm': 'TÜM',
  'AKT\uFFFDf': 'AKTİF',
  'AKT\uFFFD': 'AKTİF',
  'PAS\uFFFDf': 'PASİF',
  'PAS\uFFFD': 'PASİF',
  'G\uFFFDn': 'GÜN',
  'G\uFFFDN': 'GÜN',
  'D\uFFFDzenle': 'Düzenle',
  'olu\uFFFDtur': 'oluştur',
  'anonimle\uFFFDtir': 'anonimleştir',
  'Kullan\uFFFDc\uFFFD': 'Kullanıcı',
  'hesaplar\uFFFDn\uFFFD': 'hesaplarını',
  'de\uFFFDğerlerini': 'değerlerini',
  'de\uFFFDgerlerini': 'değerlerini',
  'de\uFFFDgrlerini': 'değerlerini',
  'ki\uFFFDisel': 'kişisel',
  'kayd\uFFFDn': 'kaydın',
  'devred\uFFFD\uFFFD\uFFFD': 'devredışı',
  'b\uFFFDr\uFFFDk': 'bırak',
  'b\uFFFDrak': 'bırak',
  '\uFFFDmha': 'İmha',
  'kapsam\uFFFDnda': 'kapsamında',
  't\uFFFDm': 'tüm',
  'anonimle\uFFFDtirildi': 'anonimleştirildi',
  'ili\uFFF0kili': 'ilişkili',
  'ili\uFFFDkili': 'ilişkili',
  'G\uFFFDnt\uFFFDlendi': 'Görüntülendi',
  'G\uFFFDnt\uFFFDi': 'Görüntülendi',
  'Kuyru\uFFFDğa': 'Kuyruğa',
  'Kuyru\uFFFDh': 'Kuyruğa',
  'hatas\uFFFD': 'hatası',
  'Y\uFFFDnetim': 'Yönetim',
  '\uFFFDnsan': 'İnsan',
  'Kaynaklar\uFFFD': 'Kaynakları',
  'Sat\uFFFD\uFFFD': 'Satış',
  'M\uFFFDd\uFFFDr': 'Müdür',
  'Tak\uFFFDm': 'Takım',
  'Y\uFFFDll\uFFFDk': 'Yıllık',
  '\uFFFDzni': 'İzni',
  '\uFFFDcretli': 'ücretli',
  's\uFFFDreli': 'süreli',
  'Hastal\uFFFDk': 'Hastalık',
  'Sa\uFFFDl\uFFFDk': 'Sağlık',
  'dayal\uFFFD': 'dayalı',
  'Babal\uFFFDk': 'Babalık',
  '\uFFFDl\uFFFDm': 'Ölüm',
  'yak\uFFFDn\uFFFDn': 'yakının',
  'vefat\uFFFD': 'vefatı',
  'G\uFFFDnderim': 'Gönderim',
  'Altyap\uFFFDs\uFFFD': 'Altyapısı',
  '\uFFFDleride': 'İleride',
  'Ge\uFFFDersiz': 'Geçersiz',
  'numaras\uFFFD': 'numarası',
  'Sim\uFFFDlasyon': 'Simülasyon',
  'Geli\uFFFDtirme': 'Geliştirme',
  'S\uFFFDm\uFFFDLASYON': 'SİMÜLASYON',
  'S\uFFFDm': 'SİMÜLASYON',
  '\uFFFDsa\uFFFDsa': 'çağrısı',
  '\uFFFDsa\uFFFDr\uFFFDs\uFFFD': 'çağrısı',
  '\uFFFDsa\uFFFDr\uFFFDs': 'çağrısı',
  '\uFFFDrne\uFFFD\uFFFDi': 'örneği',
  'sa\uFFFDlay\uFFFDc\uFFFDs\uFFFD': 'sağlayıcısı',
  'Hatas\uFFFD': 'Hatası',
  'Veritaban\uFFFDndan': 'Veritabanından',
  '\uFFFDzel': 'özel',
  '\uFFFDablonu': 'şablonu',
  '\uFFFDhtiyaca': 'İhtiyaca',
  'g\uFFFDr': 'göre',
  'g\uFFFDre': 'göre',
  'di\uFFFDger': 'diğer',
  'di\uFFFD\uFFFD\uFFFD': 'diğer',
  'mod\uFFFDller': 'modüller',
  '\uFFFDablon': 'şablon',
  'd\uFFFDnd\uFFFDr': 'döndür',
  'de\uFFFD\uFFFDikenleri': 'değişkenleri',
  'de\uFFFDikenleri': 'değişkenleri',
  'de\uFFFD\uFFFD\uFFFDi': 'değiştirir',
  'D\uFFFD-NEM\uFFFD': 'DÖNEMİ',
  'S\u01ECre\uFFFDler': 'Süreçler',
  'De\uFFFDYerlendirme': 'Değerlendirme',
  'bulunmam\uFFFDY': 'bulunmamış',
  'sonu\uFFFDlanm\uFFFDY': 'sonuçlanmış',
  '\uFFFD-NER\uFFFDLEN': 'ÖNERİLEN',
  'E\uFFFD?\uFFFDt\uFFFDMLER': 'EĞİTİMLER',
  '\uFFFD-NER\uFFFDlER': 'ÖNERİLER',
  'Ak\uFFFDll\uFFFD': 'Akıllı',
  '\uFFFD-neriler': 'Öneriler',
  '\uFFFdzellik': 'özellik',
  'Sonu\uFFFD': 'Sonuç',
  'bulunamad\uFFFD': 'bulunamadı'
};

const utf8Replacements = {
  'Ã–': 'Ö',
  'Ã¶': 'ö',
  'Ä±': 'ı',
  'Ã¼': 'ü',
  'Ã§': 'ç',
  'ÄŸ': 'ğ',
  'ÅŸ': 'ş',
  'Ã‡': 'Ç',
  'Ä°': 'İ',
  'Åž': 'Ş',
  'Äž': 'Ğ',
  'Ã—': '×'
};

let totalChanged = 0;

allFiles.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let changed = false;

  for (const [bad, good] of Object.entries(utf8Replacements)) {
    if (content.includes(bad)) {
      content = content.split(bad).join(good);
      changed = true;
    }
  }

  for (const [bad, good] of Object.entries(replacements)) {
    if (content.includes(bad)) {
      content = content.split(bad).join(good);
      changed = true;
    }
  }

  if (changed) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Fixed:', file);
    totalChanged++;
  }
});

console.log('Total files fixed:', totalChanged);
