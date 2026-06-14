const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function shuffleOptions(q) {
  if (!q.optionA || !q.correctOption) return;
  const options = [q.optionA, q.optionB, q.optionC, q.optionD, q.optionE];
  const correctVal = q['option' + q.correctOption];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  q.optionA = options[0]; 
  q.optionB = options[1]; 
  q.optionC = options[2]; 
  q.optionD = options[3]; 
  q.optionE = options[4];
  q.correctOption = ['A','B','C','D','E'][options.indexOf(correctVal)];
}

function getGyShortQuestions() {
  const questions = [
    // EASY (9 Questions: 1-9)
    { 
      orderNo: 1, difficulty: "EASY", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıdaki şekil örüntüsünde soru işareti <b>[ ? ]</b> yerine hangi şekil gelmelidir?</p>
  <svg width="100%" height="80" viewBox="0 0 400 80" class="max-w-md bg-slate-900 border border-slate-800 rounded-xl p-4">
    <polygon points="30,60 50,20 70,60" fill="#3b82f6" stroke="#60a5fa" stroke-width="2" />
    <circle cx="110" cy="40" r="20" fill="#10b981" stroke="#34d399" stroke-width="2" />
    <rect x="150" y="20" width="40" height="40" rx="4" fill="#8b5cf6" stroke="#a78bfa" stroke-width="2" />
    <polygon points="210,60 230,20 250,60" fill="#3b82f6" stroke="#60a5fa" stroke-width="2" />
    <circle cx="290" cy="40" r="20" fill="#10b981" stroke="#34d399" stroke-width="2" />
    <rect x="330" y="20" width="40" height="40" rx="8" fill="#1e293b" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="4" />
    <text x="350" y="48" fill="#e2e8f0" font-size="24" font-weight="bold" text-anchor="middle">?</text>
  </svg>
</div>`, 
      optionA: "Mavi Üçgen (▲)", optionB: "Yeşil Daire (●)", optionC: "Mor Kare (■)", optionD: "Kırmızı Baklava (♦)", optionE: "Sarı Yıldız (★)", 
      correctOption: "C" 
    },
    { 
      orderNo: 2, difficulty: "EASY", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıdaki ok örüntüsündeki artış kuralına göre boş bırakılan <b>[ ? ]</b> kutuya hangisi gelmelidir?</p>
  <svg width="100%" height="100" viewBox="0 0 450 100" class="max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-4">
    <rect x="10" y="10" width="80" height="80" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5" />
    <path d="M35,50 L65,50 M55,40 L65,50 L55,60" fill="none" stroke="#60a5fa" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M105,50 L115,50" fill="none" stroke="#475569" stroke-width="2" />
    <rect x="130" y="10" width="80" height="80" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5" />
    <path d="M150,40 L170,40 M163,35 L170,40 L163,45" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" />
    <path d="M150,60 L170,60 M163,55 L170,60 L163,65" fill="none" stroke="#34d399" stroke-width="2.5" stroke-linecap="round" />
    <path d="M225,50 L235,50" fill="none" stroke="#475569" stroke-width="2" />
    <rect x="250" y="10" width="80" height="80" rx="8" fill="#1e293b" stroke="#475569" stroke-width="1.5" />
    <path d="M265,30 L285,30 M278,25 L285,30 L278,35" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" />
    <path d="M265,50 L285,50 M278,45 L285,50 L278,55" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" />
    <path d="M265,70 L285,70 M278,65 L285,70 L278,75" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round" />
    <path d="M345,50 L355,50" fill="none" stroke="#475569" stroke-width="2" />
    <rect x="370" y="10" width="80" height="80" rx="8" fill="#0f172a" stroke="#f1f5f9" stroke-width="2" stroke-dasharray="4" />
    <text x="410" y="58" fill="#f1f5f9" font-size="28" font-weight="bold" text-anchor="middle">?</text>
  </svg>
</div>`, 
      optionA: "1 Ok", optionB: "2 Ok", optionC: "3 Ok", optionD: "4 Ok", optionE: "5 Ok", 
      correctOption: "D" 
    },
    { 
      orderNo: 3, difficulty: "EASY", 
      questionText: "Bir araç 4 saatte 360 km yol gitmiştir. Aynı hızla bu araç 7 saatte kaç km yol gider?", 
      optionA: "560", optionB: "600", optionC: "620", optionD: "630", optionE: "640", 
      correctOption: "D" 
    },
    { 
      orderNo: 4, difficulty: "EASY", 
      questionText: "Aşağıdaki kelime çiftlerinden hangisi arasındaki ilişki 'Fırça - Resim' arasındaki ilişkiye benzer?", 
      optionA: "Kalem - Silgi", optionB: "Makas - Kumaş", optionC: "Klavye - Yazı", optionD: "Boya - Duvar", optionE: "Çekiç - Çivi", 
      correctOption: "C" 
    },
    { 
      orderNo: 5, difficulty: "EASY", 
      questionText: "Bir sınıftaki öğrencilerin %60'ı gözlüklüdür. Sınıfta 12 gözlüksüz öğrenci olduğuna göre toplam öğrenci sayısı kaçtır?", 
      optionA: "20", optionB: "24", optionC: "30", optionD: "32", optionE: "36", 
      correctOption: "C" 
    },
    { 
      orderNo: 6, difficulty: "EASY", 
      questionText: "Hangi sayının 4 katının 10 eksiği, aynı sayının 2 katının 20 fazlasına eşittir?", 
      optionA: "10", optionB: "12", optionC: "15", optionD: "18", optionE: "20", 
      correctOption: "C" 
    },
    { 
      orderNo: 7, difficulty: "EASY", 
      questionText: "Bir işçi bir işi tek başına 10 günde bitirebilmektedir. Aynı işi aynı kapasitede 5 işçi birlikte kaç günde bitirir?", 
      optionA: "2", optionB: "3", optionC: "4", optionD: "5", optionE: "6", 
      correctOption: "A" 
    },
    { 
      orderNo: 8, difficulty: "EASY", 
      questionText: "Aşağıdaki kelimelerden hangisi grup yönünden diğerlerinden farklıdır?", 
      optionA: "Masa", optionB: "Sandalye", optionC: "Dolap", optionD: "Televizyon", optionE: "Sehpa", 
      correctOption: "D" 
    },
    { 
      orderNo: 9, difficulty: "EASY", 
      questionText: "Bir baba 42, oğlu ise 12 yaşındadır. Kaç yıl önce babanın yaşı oğlunun yaşının 4 katıydı?", 
      optionA: "2", optionB: "3", optionC: "4", optionD: "5", optionE: "6", 
      correctOption: "A" 
    },

    // MEDIUM (8 Questions: 10-17)
    { 
      orderNo: 10, difficulty: "MEDIUM", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Verilen dairesel dilim karartma örüntüsüne göre soru işareti <b>[ ? ]</b> yerine gelecek şekil hangisidir?</p>
  <svg width="100%" height="110" viewBox="0 0 450 110" class="max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-4">
    <circle cx="50" cy="50" r="35" fill="none" stroke="#475569" stroke-width="2" />
    <path d="M50,15 A35,35 0 0,0 50,85 Z" fill="#60a5fa" />
    <line x1="50" y1="15" x2="50" y2="85" stroke="#475569" stroke-width="1.5" />
    <line x1="15" y1="50" x2="85" y2="50" stroke="#475569" stroke-width="1.5" />
    <text x="50" y="102" fill="#94a3b8" font-size="10" text-anchor="middle">1. Adım</text>
    <path d="M105,50 L115,50" fill="none" stroke="#475569" stroke-width="2" />
    <circle cx="160" cy="50" r="35" fill="none" stroke="#475569" stroke-width="2" />
    <path d="M125,50 A35,35 0 0,1 195,50 Z" fill="#60a5fa" />
    <line x1="160" y1="15" x2="160" y2="85" stroke="#475569" stroke-width="1.5" />
    <line x1="125" y1="50" x2="195" y2="50" stroke="#475569" stroke-width="1.5" />
    <text x="160" y="102" fill="#94a3b8" font-size="10" text-anchor="middle">2. Adım</text>
    <path d="M215,50 L225,50" fill="none" stroke="#475569" stroke-width="2" />
    <circle cx="270" cy="50" r="35" fill="none" stroke="#475569" stroke-width="2" />
    <path d="M270,15 A35,35 0 0,1 270,85 Z" fill="#60a5fa" />
    <line x1="270" y1="15" x2="270" y2="85" stroke="#475569" stroke-width="1.5" />
    <line x1="235" y1="50" x2="305" y2="50" stroke="#475569" stroke-width="1.5" />
    <text x="270" y="102" fill="#94a3b8" font-size="10" text-anchor="middle">3. Adım</text>
    <path d="M325,50 L335,50" fill="none" stroke="#475569" stroke-width="2" />
    <rect x="355" y="15" width="70" height="70" rx="10" fill="#0f172a" stroke="#f1f5f9" stroke-width="2" stroke-dasharray="4" />
    <text x="390" y="58" fill="#f1f5f9" font-size="28" font-weight="bold" text-anchor="middle">?</text>
  </svg>
</div>`, 
      optionA: "Üst yarısı boyalı daire", optionB: "Alt yarısı boyalı daire", optionC: "Sol yarısı boyalı daire", optionD: "Sağ yarısı boyalı daire", optionE: "Tamamı boyalı daire", 
      correctOption: "B" 
    },
    { 
      orderNo: 11, difficulty: "MEDIUM", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıdaki 3x3 şekil matrisinde soru işareti <b>[ ? ]</b> yerine hangi sembol gelmelidir?</p>
  <svg width="240" height="240" viewBox="0 0 240 240" class="bg-slate-900 border border-slate-800 rounded-xl p-4">
    <line x1="80" y1="10" x2="80" y2="230" stroke="#334155" stroke-width="2" />
    <line x1="160" y1="10" x2="160" y2="230" stroke="#334155" stroke-width="2" />
    <line x1="10" y1="80" x2="230" y2="80" stroke="#334155" stroke-width="2" />
    <line x1="10" y1="160" x2="230" y2="160" stroke="#334155" stroke-width="2" />
    <polygon points="45,25 25,65 65,65" fill="#3b82f6" stroke="#60a5fa" stroke-width="2" />
    <circle cx="120" cy="45" r="20" fill="#10b981" stroke="#34d399" stroke-width="2" />
    <rect x="180" y="25" width="40" height="40" rx="4" fill="#8b5cf6" stroke="#a78bfa" stroke-width="2" />
    <rect x="20" y="105" width="40" height="40" rx="4" fill="#8b5cf6" stroke="#a78bfa" stroke-width="2" />
    <polygon points="120,105 100,145 140,145" fill="#3b82f6" stroke="#60a5fa" stroke-width="2" />
    <circle cx="200" cy="125" r="20" fill="#10b981" stroke="#34d399" stroke-width="2" />
    <circle cx="40" cy="205" r="20" fill="#10b981" stroke="#34d399" stroke-width="2" />
    <rect x="100" y="185" width="40" height="40" rx="4" fill="#8b5cf6" stroke="#a78bfa" stroke-width="2" />
    <rect x="175" y="185" width="50" height="40" rx="8" fill="#0f172a" stroke="#f1f5f9" stroke-width="2" stroke-dasharray="3" />
    <text x="200" y="213" fill="#f1f5f9" font-size="24" font-weight="bold" text-anchor="middle">?</text>
  </svg>
</div>`, 
      optionA: "Daire (●)", optionB: "Kare (■)", optionC: "Üçgen (▲)", optionD: "Baklava (♦)", optionE: "Yıldız (★)", 
      correctOption: "C" 
    },
    { 
      orderNo: 12, difficulty: "MEDIUM", 
      questionText: "Bir manav elindeki elmaların önce 2/5'ini, sonra kalan elmaların 1/3'ünü satıyor. Geriye 18 kg elma kaldığına göre başlangıçta kaç kg elma vardı?", 
      optionA: "36", optionB: "40", optionC: "45", optionD: "50", optionE: "60", 
      correctOption: "C" 
    },
    { 
      orderNo: 13, difficulty: "MEDIUM", 
      questionText: "A musluğu boş bir havuzu 8 saatte doldururken, havuzun altındaki B musluğu dolu havuzu 12 saatte boşaltmaktadır. İki musluk aynı anda açılırsa boş havuz kaç saatte dolar?", 
      optionA: "16", optionB: "20", optionC: "24", optionD: "28", optionE: "30", 
      correctOption: "C" 
    },
    { 
      orderNo: 14, difficulty: "MEDIUM", 
      questionText: "Bir sınıftaki öğrenciler sıralara 2'şerli otururlarsa 4 öğrenci ayakta kalıyor, 3'erli otururlarsa 3 sıra boş kalıyor. Sınıftaki sıra sayısı kaçtır?", 
      optionA: "10", optionB: "11", optionC: "12", optionD: "13", optionE: "14", 
      correctOption: "D" 
    },
    { 
      orderNo: 15, difficulty: "MEDIUM", 
      questionText: "Bir satıcı bir ürünü %30 kârla satarken, satış fiyatı üzerinden %20 indirim yapıyor. Satıcının son kâr/zarar durumu nedir?", 
      optionA: "%4 kâr", optionB: "%6 kâr", optionC: "%10 kâr", optionD: "%2 zarar", optionE: "Ne kâr ne zarar", 
      correctOption: "A" 
    },
    { 
      orderNo: 16, difficulty: "MEDIUM", 
      questionText: "Aşağıdaki sayı dizisinde soru işareti yerine hangi sayı gelmelidir?\n\n3, 7, 15, 31, 63, ?", 
      optionA: "125", optionB: "127", optionC: "129", optionD: "131", optionE: "135", 
      correctOption: "B" 
    },
    { 
      orderNo: 17, difficulty: "MEDIUM", 
      questionText: "Sözel Mantık: Mert, Can, Ege ve Alp yan yana dizilmiştir. Can, Alp'in hemen sağındadır. Ege en soldadır. Mert, Alp'in solunda olduğuna göre soldan sağa doğru sıralama nasıldır?", 
      optionA: "Ege - Mert - Alp - Can", optionB: "Ege - Alp - Can - Mert", optionC: "Ege - Mert - Can - Alp", optionD: "Mert - Ege - Alp - Can", optionE: "Ege - Can - Alp - Mert", 
      correctOption: "A" 
    },

    // HARD (8 Questions: 18-25)
    { 
      orderNo: 18, difficulty: "HARD", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıdaki geometrik beşgen örüntüsündeki dönüşüm kuralına göre soru işareti <b>[ ? ]</b> yerine hangisi gelmelidir?</p>
  <svg width="100%" height="100" viewBox="0 0 480 100" class="max-w-xl bg-slate-900 border border-slate-800 rounded-xl p-3">
    <g transform="translate(5, 5)">
      <polygon points="35,10 65,30 55,65 15,65 5,30" fill="#f43f5e" stroke="#fda4af" stroke-width="1.5" />
      <circle cx="35" cy="40" r="3" fill="#fff" />
      <text x="35" y="80" fill="#94a3b8" font-size="9" text-anchor="middle">1 (Yukarı)</text>
    </g>
    <path d="M80,40 L85,40" fill="none" stroke="#475569" stroke-width="1.5" />
    <g transform="translate(95, 5)">
      <polygon points="65,35 45,65 10,55 10,15 45,5" fill="#f43f5e" stroke="#fda4af" stroke-width="1.5" />
      <circle cx="30" cy="35" r="3" fill="#fff" />
      <text x="35" y="80" fill="#94a3b8" font-size="9" text-anchor="middle">2 (Sağa)</text>
    </g>
    <path d="M170,40 L175,40" fill="none" stroke="#475569" stroke-width="1.5" />
    <g transform="translate(185, 5)">
      <polygon points="35,65 5,45 15,10 55,10 65,45" fill="#f43f5e" stroke="#fda4af" stroke-width="1.5" />
      <circle cx="35" cy="30" r="3" fill="#fff" />
      <text x="35" y="80" fill="#94a3b8" font-size="9" text-anchor="middle">3 (Aşağıya)</text>
    </g>
    <path d="M260,40 L265,40" fill="none" stroke="#475569" stroke-width="1.5" />
    <g transform="translate(275, 5)">
      <polygon points="5,35 25,5 60,15 60,55 25,65" fill="#f43f5e" stroke="#fda4af" stroke-width="1.5" />
      <circle cx="40" cy="35" r="3" fill="#fff" />
      <text x="35" y="80" fill="#94a3b8" font-size="9" text-anchor="middle">4 (Sola)</text>
    </g>
    <path d="M350,40 L355,40" fill="none" stroke="#475569" stroke-width="1.5" />
    <rect x="370" y="5" width="70" height="70" rx="8" fill="#0f172a" stroke="#f1f5f9" stroke-width="1.5" stroke-dasharray="3" />
    <text x="405" y="48" fill="#f1f5f9" font-size="24" font-weight="bold" text-anchor="middle">?</text>
  </svg>
</div>`, 
      optionA: "Tepe noktası sola bakan beşgen", optionB: "Tepe noktası sağa bakan beşgen", optionC: "Tepe noktası yukarı bakan beşgen (1. Şekil)", optionD: "Tepe noktası aşağı bakan beşgen", optionE: "Kare", 
      correctOption: "C" 
    },
    { 
      orderNo: 19, difficulty: "HARD", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıdaki şekil grubu dönüşüm kuralına göre soru işareti <b>[ ? ]</b> yerine hangisi gelmelidir?</p>
  <svg width="100%" height="130" viewBox="0 0 450 130" class="max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-4">
    <g transform="translate(10, 10)">
      <rect x="0" y="0" width="130" height="40" rx="6" fill="#1e293b" stroke="#334155" />
      <circle cx="25" cy="20" r="10" fill="#3b82f6" />
      <polygon points="65,10 55,30 75,30" fill="#10b981" />
      <rect x="95" y="10" width="20" height="20" rx="2" fill="#8b5cf6" />
      <text x="160" y="26" fill="#94a3b8" font-size="18" text-anchor="middle">➔</text>
      <rect x="190" y="0" width="130" height="40" rx="6" fill="#1e293b" stroke="#334155" />
      <polygon points="215,10 205,30 225,30" fill="#10b981" />
      <rect x="245" y="10" width="20" height="20" rx="2" fill="#8b5cf6" />
      <circle cx="295" cy="20" r="10" fill="#3b82f6" />
    </g>
    <g transform="translate(10, 70)">
      <rect x="0" y="0" width="130" height="40" rx="6" fill="#1e293b" stroke="#334155" />
      <polygon points="25,7 28,15 37,15 30,20 33,28 25,23 17,28 20,20 13,15 22,15" fill="#f59e0b" />
      <polygon points="65,10 75,20 65,30 55,20" fill="#ec4899" />
      <polygon points="105,10 115,15 115,25 105,30 95,25 95,15" fill="#06b6d4" />
      <text x="160" y="26" fill="#94a3b8" font-size="18" text-anchor="middle">➔</text>
      <rect x="190" y="0" width="130" height="40" rx="8" fill="#0f172a" stroke="#f1f5f9" stroke-dasharray="3" />
      <text x="255" y="26" fill="#f1f5f9" font-size="20" font-weight="bold" text-anchor="middle">?</text>
    </g>
  </svg>
</div>`, 
      optionA: "[ Yıldız - Baklava - Altıgen ]", optionB: "[ Baklava - Altıgen - Yıldız ]", optionC: "[ Altıgen - Yıldız - Baklava ]", optionD: "[ Baklava - Yıldız - Altıgen ]", optionE: "[ Altıgen - Baklava - Yıldız ]", 
      correctOption: "B" 
    },
    { 
      orderNo: 20, difficulty: "HARD", 
      questionText: "Bir torbada 3 kırmızı, 5 mavi ve 4 sarı bilye vardır. Torbadan geri atılmaksızın ardı ardına çekilen iki bilyenin de sarı olma olasılığı nedir?", 
      optionA: "1/11", optionB: "2/11", optionC: "1/22", optionD: "3/22", optionE: "5/22", 
      correctOption: "A" 
    },
    { 
      orderNo: 21, difficulty: "HARD", 
      questionText: "Bir koşuda A yarışı bitirdiğinde B'nin bitirmesine 20 metre, C'nin bitirmesine 38 metre kalmıştır. B yarışı bitirdiğinde ise C'nin bitirmesine 20 metre kalmıştır. Koşucuların hızları sabit olduğuna göre yarış pisti kaç metredir?", 
      optionA: "160", optionB: "180", optionC: "200", optionD: "220", optionE: "240", 
      correctOption: "C" 
    },
    { 
      orderNo: 22, difficulty: "HARD", 
      questionText: "Saat tam 09:00'da akrep ile yelkovan arasındaki küçük açı kaç derecedir?", 
      optionA: "60°", optionB: "90°", optionC: "120°", optionD: "150°", optionE: "180°", 
      correctOption: "B" 
    },
    { 
      orderNo: 23, difficulty: "HARD", 
      questionText: "Bir gruptaki kişilerin yaş ortalaması 20'dir. Bu gruba yaş ortalaması 35 olan 4 kişi katıldığında grubun yeni yaş ortalaması 25 olduğuna göre başlangıçta grupta kaç kişi vardı?", 
      optionA: "6", optionB: "8", optionC: "10", optionD: "12", optionE: "15", 
      correctOption: "B" 
    },
    { 
      orderNo: 24, difficulty: "HARD", 
      questionText: "A, B ve C sıfırdan farklı rakamlar olmak üzere, A = B + 3 ve B = C - 4 koşulunu sağlayan 3 basamaklı kaç farklı ABC doğal sayısı yazılabilir?", 
      optionA: "3", optionB: "4", optionC: "5", optionD: "6", optionE: "7", 
      correctOption: "D" 
    },
    { 
      orderNo: 25, difficulty: "HARD", 
      questionText: "Bir işi A işçisi tek başına 10 günde, B işçisi ise 15 günde bitirebilmektedir. İkisi birlikte işe başladıktan 4 gün sonra A işçisi işi bırakıyor. Kalan işi B işçisi tek başına kaç günde tamamlar?", 
      optionA: "2", optionB: "3", optionC: "4", optionD: "5", optionE: "6", 
      correctOption: "A" 
    }
  ];

  questions.forEach(shuffleOptions);
  return questions;
}

function getGkShortQuestions() {
  const questions = [
    // EASY (9 Questions: 1-9)
    { 
      orderNo: 1, difficulty: "EASY", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıda gösterilen kardeş ülkemiz Azerbaycan Cumhuriyeti'nin resmi devlet bayrağındaki renk sıralaması yukarıdan aşağıya doğru nasıldır?</p>
  <svg width="240" height="120" viewBox="0 0 240 120" class="border border-slate-800 rounded-lg shadow-lg">
    <rect x="0" y="0" width="240" height="40" fill="#41adff" />
    <rect x="0" y="40" width="240" height="40" fill="#ff4b4b" />
    <rect x="0" y="80" width="240" height="40" fill="#3fbe3f" />
    <circle cx="120" cy="60" r="14" fill="#fff" />
    <circle cx="124" cy="60" r="14" fill="#ff4b4b" />
    <polygon points="138,60 141,57 145,60 141,63" fill="#fff" />
    <polygon points="141,57 141,63 138,60 145,60" fill="#fff" transform="rotate(45, 141.5, 60)" />
  </svg>
</div>`, 
      optionA: "Mavi - Kırmızı - Yeşil", optionB: "Kırmızı - Mavi - Yeşil", optionC: "Yeşil - Kırmızı - Mavi", optionD: "Mavi - Yeşil - Kırmızı", optionE: "Kırmızı - Yeşil - Mavi", 
      correctOption: "A" 
    },
    { 
      orderNo: 2, difficulty: "EASY", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Türkiye fiziki haritasında renkler yükselti basamaklarını gösterir. Buna göre Çukurova Deltası haritada hangi renkle gösterilir?</p>
  <svg width="360" height="80" viewBox="0 0 360 80" class="max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-3">
    <rect x="10" y="20" width="60" height="25" fill="#22c55e" rx="4" />
    <text x="40" y="60" fill="#94a3b8" font-size="10" text-anchor="middle">0 - 500m</text>
    <rect x="80" y="20" width="60" height="25" fill="#eab308" rx="4" />
    <text x="110" y="60" fill="#94a3b8" font-size="10" text-anchor="middle">500 - 1000m</text>
    <rect x="150" y="20" width="60" height="25" fill="#f97316" rx="4" />
    <text x="180" y="60" fill="#94a3b8" font-size="10" text-anchor="middle">1000 - 1500m</text>
    <rect x="220" y="20" width="60" height="25" fill="#78350f" rx="4" />
    <text x="250" y="60" fill="#94a3b8" font-size="10" text-anchor="middle">1500m+</text>
    <rect x="290" y="20" width="60" height="25" fill="#3b82f6" rx="4" />
    <text x="320" y="60" fill="#94a3b8" font-size="10" text-anchor="middle">Deniz / Göl</text>
  </svg>
</div>`, 
      optionA: "Kahverengi", optionB: "Yeşil", optionC: "Sarı", optionD: "Mavi", optionE: "Turuncu", 
      correctOption: "B" 
    },
    { 
      orderNo: 3, difficulty: "EASY", 
      questionText: "Türkiye Cumhuriyeti'nin ikinci Cumhurbaşkanı kimdir?", 
      optionA: "Mustafa Kemal Atatürk", optionB: "İsmet İnönü", optionC: "Celal Bayar", optionD: "Adnan Menderes", optionE: "Fevzi Çakmak", 
      correctOption: "B" 
    },
    { 
      orderNo: 4, difficulty: "EASY", 
      questionText: "Dünyanın en derin gölü olan Baykal Gölü hangi ülkenin sınırları içerisindedir?", 
      optionA: "Kanada", optionB: "Rusya", optionC: "Amerika Birleşik Devletleri", optionD: "Çin", optionE: "Moğolistan", 
      correctOption: "B" 
    },
    { 
      orderNo: 5, difficulty: "EASY", 
      questionText: "İstiklal Marşı'mızın bestecisi kimdir?", 
      optionA: "Mehmet Akif Ersoy", optionB: "Osman Zeki Üngör", optionC: "Cemal Reşit Rey", optionD: "Adnan Saygun", optionE: "Ulvi Cemal Erkin", 
      correctOption: "B" 
    },
    { 
      orderNo: 6, difficulty: "EASY", 
      questionText: "Güneş sisteminde 'Kızıl Gezegen' olarak bilinen gezegen hangisidir?", 
      optionA: "Merkür", optionB: "Venüs", optionC: "Mars", optionD: "Jüpiter", optionE: "Satürn", 
      correctOption: "C" 
    },
    { 
      orderNo: 7, difficulty: "EASY", 
      questionText: "Türkiye'nin yüz ölçümü en büyük olan gölü hangisidir?", 
      optionA: "Tuz Gölü", optionB: "Van Gölü", optionC: "Beyşehir Gölü", optionD: "Eğirdir Gölü", optionE: "İznik Gölü", 
      correctOption: "B" 
    },
    { 
      orderNo: 8, difficulty: "EASY", 
      questionText: "Suyun kimyasal formülü aşağıdakilerden hangisidir?", 
      optionA: "CO2", optionB: "H2O", optionC: "NaCl", optionD: "O2", optionE: "H2SO4", 
      correctOption: "B" 
    },
    { 
      orderNo: 9, difficulty: "EASY", 
      questionText: "Bir yılda kaç hafta vardır?", 
      optionA: "48", optionB: "50", optionC: "52", optionD: "54", optionE: "56", 
      correctOption: "C" 
    },

    // MEDIUM (8 Questions: 10-17)
    { 
      orderNo: 10, difficulty: "MEDIUM", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Türkiye coğrafi konumu 36° - 42° Kuzey Enlemleri ile 26° - 45° Doğu Boylamları arasındadır. Aşağıdaki koordinat ızgarasında gösterilen A noktası hangi şıkta doğru belirtilmiştir?</p>
  <svg width="320" height="180" viewBox="0 0 320 180" class="max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-4">
    <line x1="40" y1="40" x2="280" y2="40" stroke="#334155" stroke-dasharray="2" />
    <text x="35" y="44" fill="#94a3b8" font-size="9" text-anchor="end">42° K</text>
    <line x1="40" y1="120" x2="280" y2="120" stroke="#334155" stroke-dasharray="2" />
    <text x="35" y="124" fill="#94a3b8" font-size="9" text-anchor="end">36° K</text>
    <line x1="70" y1="20" x2="70" y2="140" stroke="#334155" stroke-dasharray="2" />
    <text x="70" y="152" fill="#94a3b8" font-size="9" text-anchor="middle">26° D</text>
    <line x1="250" y1="20" x2="250" y2="140" stroke="#334155" stroke-dasharray="2" />
    <text x="250" y="152" fill="#94a3b8" font-size="9" text-anchor="middle">45° D</text>
    <rect x="70" y="40" width="180" height="80" fill="#3b82f6" fill-opacity="0.15" stroke="#3b82f6" stroke-dasharray="4" stroke-width="1.5" />
    <text x="160" y="84" fill="#60a5fa" font-size="14" font-weight="bold" text-anchor="middle">TÜRKİYE</text>
    <circle cx="155" cy="80" r="4" fill="#10b981" />
    <text x="162" y="77" fill="#10b981" font-size="10" font-weight="bold">A</text>
  </svg>
</div>`, 
      optionA: "39° Kuzey - 35° Doğu", optionB: "39° Güney - 35° Doğu", optionC: "39° Kuzey - 35° Batı", optionD: "39° Güney - 35° Batı", optionE: "45° Kuzey - 45° Doğu", 
      correctOption: "A" 
    },
    { 
      orderNo: 11, difficulty: "MEDIUM", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıda Göbeklitepe arkeolojik alanındaki dikilitaşlardan birinin şematik çizimi yer almaktadır. Bu dikilitaşlar hangi geometrik harf biçimindedir?</p>
  <svg width="180" height="180" viewBox="0 0 180 180" class="bg-slate-900 border border-slate-800 rounded-xl p-4">
    <rect x="40" y="20" width="100" height="30" rx="4" fill="#475569" stroke="#64748b" stroke-width="2" />
    <rect x="70" y="50" width="40" height="100" rx="2" fill="#475569" stroke="#64748b" stroke-width="2" />
    <path d="M78,70 L88,70 L88,90 L78,90 Z" fill="none" stroke="#94a3b8" stroke-width="1.5" />
    <path d="M92,80 Q100,80 102,90" fill="none" stroke="#94a3b8" stroke-width="1.5" />
    <ellipse cx="90" cy="155" rx="70" ry="15" fill="#1e293b" stroke="#334155" stroke-width="2" />
  </svg>
</div>`, 
      optionA: "T Biçimli", optionB: "L Biçimli", optionC: "H Biçimli", optionD: "O Biçimli", optionE: "Y Biçimli", 
      correctOption: "A" 
    },
    { 
      orderNo: 12, difficulty: "MEDIUM", 
      questionText: "Fransız İhtilali hangi yılda gerçekleşmiştir?", 
      optionA: "1689", optionB: "1789", optionC: "1799", optionD: "1804", optionE: "1815", 
      correctOption: "B" 
    },
    { 
      orderNo: 13, difficulty: "MEDIUM", 
      questionText: "Türk edebiyatının ilk romanı kabul edilen 'Taaşşuk-ı Talat ve Fitnat' eserinin yazarı kimdir?", 
      optionA: "Namık Kemal", optionB: "Şemsettin Sami", optionC: "Recaizade Mahmut Ekrem", optionD: "Halit Ziya Uşaklıgil", optionE: "Sami Paşazade Sezai", 
      correctOption: "B" 
    },
    { 
      orderNo: 14, difficulty: "MEDIUM", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Aşağıdaki astronomi şemasına göre, Ay hangi evredeyken Dünya'dan tamamen yuvarlak ve parlak görünür?</p>
  <svg width="320" height="180" viewBox="0 0 320 180" class="max-w-sm bg-slate-900 border border-slate-800 rounded-xl p-4">
    <text x="20" y="94" fill="#eab308" font-size="10" font-weight="bold">Güneş Işınları ➔</text>
    <line x1="90" y1="30" x2="90" y2="150" stroke="#334155" stroke-dasharray="3" />
    <circle cx="190" cy="90" r="20" fill="#3b82f6" stroke="#60a5fa" stroke-width="1.5" />
    <text x="190" y="94" fill="#fff" font-size="9" font-weight="bold" text-anchor="middle">Dünya</text>
    <circle cx="190" cy="90" r="55" fill="none" stroke="#334155" stroke-width="1.5" stroke-dasharray="4" />
    <circle cx="135" cy="90" r="8" fill="#1e293b" stroke="#475569" />
    <text x="135" y="78" fill="#94a3b8" font-size="8" text-anchor="middle">Yeni Ay</text>
    <circle cx="245" cy="90" r="8" fill="#fff" stroke="#e2e8f0" />
    <text x="245" y="78" fill="#fff" font-size="8" font-weight="bold" text-anchor="middle">Dolunay</text>
    <path d="M190,27 A8,8 0 0,1 190,43 Z" fill="#fff" />
    <circle cx="190" cy="35" r="8" fill="none" stroke="#475569" />
    <text x="190" y="23" fill="#94a3b8" font-size="8" text-anchor="middle">İlk Dördün</text>
    <path d="M190,137 A8,8 0 0,0 190,153 Z" fill="#fff" />
    <circle cx="190" cy="145" r="8" fill="none" stroke="#475569" />
    <text x="190" y="163" fill="#94a3b8" font-size="8" text-anchor="middle">Son Dördün</text>
  </svg>
</div>`, 
      optionA: "Dolunay", optionB: "Yeni Ay", optionC: "İlk Dördün", optionD: "Son Dördün", optionE: "Hilal", 
      correctOption: "A" 
    },
    { 
      orderNo: 15, difficulty: "MEDIUM", 
      questionText: "Kimya biliminde 'Na' sembolü hangi elementi temsil eder?", 
      optionA: "Sodyum", optionB: "Azot", optionC: "Neon", optionD: "Nikel", optionE: "Kalsiyum", 
      correctOption: "A" 
    },
    { 
      orderNo: 16, difficulty: "MEDIUM", 
      questionText: "Dünyanın en derin noktası kabul edilen Mariana Çukuru hangi okyanustadır?", 
      optionA: "Büyük Okyanus (Pasifik)", optionB: "Atlas Okyanusu", optionC: "Hint Okyanusu", optionD: "Arktik Okyanusu", optionE: "Güney Okyanusu", 
      correctOption: "A" 
    },
    { 
      orderNo: 17, difficulty: "MEDIUM", 
      questionText: "Osmanlı Devleti'nde Kanuni Sultan Süleyman döneminde ünlü denizcilerden olan ve 'Kitab-ı Bahriye' eserini yazan amiral kimdir?", 
      optionA: "Piri Reis", optionB: "Barbaros Hayreddin Paşa", optionC: "Seydi Ali Reis", optionD: "Turgut Reis", optionE: "Oruç Reis", 
      correctOption: "A" 
    },

    // HARD (8 Questions: 18-25)
    { 
      orderNo: 18, difficulty: "HARD", 
      questionText: "İstanbul Boğazı'nın simgelerinden biri olan Kız Kulesi'nin mimari yapısında en üstte yer alan kubbe tasarımı hangi dönem mimari esintilerini taşır?", 
      optionA: "Osmanlı Barok ve Klasik Dönem", optionB: "Bizans Askeri Mimarisi", optionC: "Roma Gotik Mimarisi", optionD: "Selçuklu Kümbet Mimarisi", optionE: "Helenistik Tapınak Mimarisi", 
      correctOption: "A" 
    },
    { 
      orderNo: 19, difficulty: "HARD", 
      questionText: `<div class="flex flex-col items-center gap-4 my-2">
  <p class="text-slate-300 text-sm">Fiyortlar, buzul aşındırması sonucu oluşmuş derin vadilerdir. Kuzey Avrupa'da fiyort kıyı tipine en sık rastlanan, kıyı çizgisi aşırı girintili çıkıntılı olan ülke hangisidir?</p>
  <svg width="280" height="160" viewBox="0 0 280 160" class="max-w-xs bg-slate-900 border border-slate-800 rounded-xl p-3">
    <path d="M60,20 Q80,40 70,60 T60,100 T50,140" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" />
    <text x="40" y="70" fill="#38bdf8" font-size="11" font-weight="bold">Norveç Denizi</text>
    <path d="M90,30 L130,40 L120,90 L90,120 Z" fill="#1e293b" stroke="#475569" stroke-width="1.5" />
    <text x="110" y="70" fill="#94a3b8" font-size="10">İsveç</text>
    <path d="M65,22 L85,38 L75,58 L65,98 Z" fill="#0284c7" stroke="#0ea5e9" stroke-width="1.5" />
    <text x="80" y="50" fill="#fff" font-size="10" font-weight="bold">Norveç</text>
  </svg>
</div>`, 
      optionA: "Norveç", optionB: "İsveç", optionC: "Finlandiya", optionD: "Danimarka", optionE: "İzlanda", 
      correctOption: "A" 
    },
    { 
      orderNo: 20, difficulty: "HARD", 
      questionText: "Mimar Sinan'ın 'Ustalık Eserim' olarak tanımladığı ünlü Selimiye Camii hangi ilimizdedir?", 
      optionA: "İstanbul", optionB: "Edirne", optionC: "Bursa", optionD: "Konya", optionE: "Kayseri", 
      correctOption: "B" 
    },
    { 
      orderNo: 21, difficulty: "HARD", 
      questionText: "Osmanlı Devleti'nde ilk Türkçe kitap basan matbaayı kuran matbaacı kimdir?", 
      optionA: "İbrahim Müteferrika", optionB: "Katip Çelebi", optionC: "Evliya Çelebi", optionD: "Şinasi", optionE: "Şemsettin Sami", 
      correctOption: "A" 
    },
    { 
      orderNo: 22, difficulty: "HARD", 
      questionText: "Nobel Kimya Ödülü'nü kazanan ilk Türk bilim insanı kimdir?", 
      optionA: "Aziz Sancar", optionB: "Cahit Arf", optionC: "Oktay Sinanoğlu", optionD: "Celal Şengör", optionE: "Gazi Yaşargil", 
      correctOption: "A" 
    },
    { 
      orderNo: 23, difficulty: "HARD", 
      questionText: "1912 yılında batan RMS Titanic gemisi, New York'a gitmek üzere hangi İngiliz limanından ilk ve son kez ayrılmıştır?", 
      optionA: "Liverpool", optionB: "London", optionC: "Southampton", optionD: "Belfast", optionE: "Bristol", 
      correctOption: "C" 
    },
    { 
      orderNo: 24, difficulty: "HARD", 
      questionText: "Divânu Lügati't-Türk adlı ilk Türkçe sözlük ve dil bilgisi kitabını 11. yüzyılda yazan yazar kimdir?", 
      optionA: "Kaşgarlı Mahmud", optionB: "Yusuf Has Hacib", optionC: "Edip Ahmet Yükneki", optionD: "Ahmet Yesevi", optionE: "Ali Şir Nevai", 
      correctOption: "A" 
    },
    { 
      orderNo: 25, difficulty: "HARD", 
      questionText: "İtalyan yazar Dante Alighieri'nin 'İlahi Komedya' adlı eserinde, yazarın Cehennem ve Araf yolculuğunda ona rehberlik eden antik Roma şairi kimdir?", 
      optionA: "Homeros", optionB: "Vergilius", optionC: "Ovidius", optionD: "Horatius", optionE: "Cicero", 
      correctOption: "B" 
    }
  ];

  questions.forEach(shuffleOptions);
  return questions;
}

async function main() {
  const tenants = await prisma.tenant.findMany();
  if (tenants.length === 0) {
    console.error("Tenant bulunamadı.");
    return;
  }

  for (const tenant of tenants) {
    const tenantId = tenant.id;
    console.log(`Tenant İşleniyor: ${tenant.name}`);

    const newExams = [
      { title: "Genel Yetenek Kısa", type: "GENERAL_ABILITY_SHORT" },
      { title: "Genel Kültür Kısa", type: "GENERAL_KNOWLEDGE_SHORT" }
    ];

    for (const e of newExams) {
      let exam = await prisma.exam.findFirst({
        where: { tenantId, type: e.type }
      });

      if (!exam) {
        exam = await prisma.exam.create({
          data: {
            tenantId,
            title: e.title,
            type: e.type,
            maxDuration: 25,
            maxScore: 100,
            isActive: true
          }
        });
        console.log(`- Yeni kısa sınav oluşturuldu: ${e.title}`);
      } else {
        console.log(`- Mevcut kısa sınav güncelleniyor: ${e.title}`);
        await prisma.examQuestion.deleteMany({ where: { examId: exam.id } });
      }

      let questionsToAdd = [];
      if (e.type === "GENERAL_ABILITY_SHORT") questionsToAdd = getGyShortQuestions();
      else if (e.type === "GENERAL_KNOWLEDGE_SHORT") questionsToAdd = getGkShortQuestions();

      for (const q of questionsToAdd) {
        await prisma.examQuestion.create({
          data: {
            examId: exam.id,
            questionText: q.questionText,
            paragraphText: q.paragraphText || null,
            optionA: q.optionA,
            optionB: q.optionB,
            optionC: q.optionC,
            optionD: q.optionD,
            optionE: q.optionE,
            correctOption: q.correctOption,
            difficulty: q.difficulty,
            orderNo: q.orderNo
          }
        });
      }
      console.log(`  - ${e.title} için ${questionsToAdd.length} soru eklendi.`);
    }
  }
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
