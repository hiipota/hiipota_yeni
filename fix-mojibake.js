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
  'Alnd': 'Alındı',
  'Kapatld': 'Kapatıldı',
  'irket': 'Şirket',
  'Disiplin Kaytlar': 'Disiplin Kayıtları',
  'sreleri': 'süreçleri',
  'SǬreler': 'Süreçler',
  'Kayt': 'Kayıt',
  'Olutur': 'Oluştur',
  'Disiplin Kayd': 'Disiplin Kaydı',
  'imdilik': 'Şimdilik',
  'iinde': 'içinde',
  'gsteriyoruz': 'gösteriyoruz',
  'Ykleniyor': 'Yükleniyor',
  'Detay': 'Detayı',
  'GR': 'GİRİŞ',
  'TARH': 'TARİHİ',
  'ZN': 'İZİN',
  'BAKYES': 'BAKİYESİ',
  'Ad': 'Adı',
  'stununu': 'sütununu',
  'gncel': 'güncel',
  'ynet': 'yönet',
  'RKET': 'ŞİRKET',
  'Hazrlanyor': 'Hazırlanıyor',
  'aktarld': 'aktarıldı',
  'SPER': 'SÜPER',
  'TERMNAL': 'TERMİNAL',
  'YNETM': 'YÖNETİMİ',
  'zlk dosyalarn': 'özlük dosyalarını',
  'SE': 'SEÇ',
  'Modl': 'Modül',
  'YEN': 'YENİ',
  'LSTES': 'LİSTESİ',
  'FLTRELER': 'FİLTRELERİ',
  'GZLE': 'GİZLE',
  'FLTRELE': 'FİLTRELE',
  'TM': 'TÜMÜ',
  'AKTF': 'AKTİF',
  'PASF': 'PASİF',
  'GN': 'GÜN',
  'Dzenle': 'Düzenle',
  'olutur': 'oluştur',
  'anonimletir': 'anonimleştir',
  'Kullanc': 'Kullanıcı',
  'hesaplarn': 'hesaplarını',
  'deerlerini': 'değerlerini',
  'kiisel': 'kişisel',
  'kayd': 'kaydı',
  'devred': 'devredışı',
  'brak': 'bırak',
  'mha': 'İmha',
  'kapsamnda': 'kapsamında',
  'tm': 'tüm',
  'anonimletirildi': 'anonimleştirildi',
  'ilikili': 'ilişkili',
  'Grntlendi': 'Görüntülendi',
  'Kuyrua': 'Kuyruğa',
  'hatas': 'hatası',
  'Ynetim': 'Yönetim',
  'nsan': 'İnsan',
  'Kaynaklar': 'Kaynakları',
  'Sat': 'Satış',
  'Mdr': 'Müdür',
  'Takm': 'Takım',
  'Yllk': 'Yıllık',
  'zin': 'İzin',
  'cretli': 'ücretli',
  'sreli': 'süreli',
  'Hastalk': 'Hastalık',
  'Salk': 'Sağlık',
  'dayal': 'dayalı',
  'Babalk': 'Babalık',
  'lm': 'Ölüm',
  'yaknn': 'yakının',
  'vefat': 'vefatı',
  'Gnderim': 'Gönderim',
  'Altyaps': 'Altyapısı',
  'leride': 'İleride',
  'Geersiz': 'Geçersiz',
  'numaras': 'numarası',
  'Simlasyon': 'Simülasyon',
  'Gelitirme': 'Geliştirme',
  'SMLASYON': 'SİMÜLASYON',
  'ars': 'çağrısı',
  'rnei': 'örneği',
  'salaycs': 'sağlayıcısı',
  'Hatas': 'Hatası',
  'Veritabanndan': 'Veritabanından',
  'zel': 'özel',
  'ablonu': 'şablonu',
  'htiyaca': 'İhtiyaca',
  'gre': 'göre',
  'dier': 'diğer',
  'modller': 'modüller',
  'ablon': 'şablon',
  'dndr': 'döndür',
  'deikenleri': 'değişkenleri',
  'deitirir': 'değiştirir',
  'D-NEM': 'DÖNEMİ',
  'SǬreler': 'Süreçler',
  'DeYerlendirme': 'Değerlendirme',
  'bulunmamY': 'bulunmamış',
  'sonulanmY': 'sonuçlanmış',
  '-NERLEN': 'ÖNERİLEN',
  'E?TMLER': 'EĞİTİMLER',
  '-NERLER': 'ÖNERİLER'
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

  // Process specific mapped words for the FFFD character
  for (const [bad, good] of Object.entries(replacements)) {
    if (content.includes(bad)) {
      content = content.split(bad).join(good);
      changed = true;
    }
  }

  // Process UTF-8 decoding issues
  for (const [bad, good] of Object.entries(utf8Replacements)) {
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
