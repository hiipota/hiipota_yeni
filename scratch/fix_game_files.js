const fs = require('fs');
const path = require('path');

const fileFixes = {
  "src/utils/game-limits.ts": [
    { search: "import { prisma } from  ../lib/prisma;", replace: 'import { prisma } from "../lib/prisma";' },
    { search: "workStartHour: 09:00", replace: 'workStartHour: "09:00"' },
    { search: "workEndHour: 18:00", replace: 'workEndHour: "18:00"' },
    { search: "now.toLocaleTimeString(tr-TR", replace: 'now.toLocaleTimeString("tr-TR"' },
    { search: "timeZone: Europe/Istanbul", replace: 'timeZone: "Europe/Istanbul"' },
    { search: "now.toLocaleDateString(en-US", replace: 'now.toLocaleDateString("en-US"' },
    { search: "weekday: short", replace: 'weekday: "short"' },
    { search: "turkeyDayStr === Sat", replace: 'turkeyDayStr === "Sat"' },
    { search: "turkeyDayStr === Sun", replace: 'turkeyDayStr === "Sun"' },
    { search: "timeStr = ${String(hours).padStart(2, '0')}:;", replace: "timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;" },
    { search: "gStartTimeStr = ${String(gStartHour).padStart(2, '0')}:;", replace: "gStartTimeStr = `${String(gStartHour).padStart(2, '0')}:${String(gStartMin).padStart(2, '0')}`;" },
    { search: "gDayStr === Sat", replace: 'gDayStr === "Sat"' },
    { search: "gDayStr === Sun", replace: 'gDayStr === "Sun"' },
    { search: "in: [PENDING, SETUP, PLAYING]", replace: 'in: ["PENDING", "SETUP", "PLAYING"]' }
  ],
  "src/app/api/games/active/route.ts": [
    { search: "import { NextRequest, NextResponse } from  next/server;", replace: 'import { NextRequest, NextResponse } from "next/server";' },
    { search: "import { authOptions } from @/lib/auth;", replace: 'import { authOptions } from "@/lib/auth";' },
    { search: "import { prisma } from @/lib/prisma;", replace: 'import { prisma } from "@/lib/prisma";' },
    { search: "import { checkGameLimits } from @/utils/game-limits;", replace: 'import { checkGameLimits } from "@/utils/game-limits";' },
    { search: "error: Yetkisiz eriim", replace: 'error: "Yetkisiz erişim"' },
    { search: "error: irket bilgisi bulunamad", replace: 'error: "Şirket bilgisi bulunamadı"' },
    { search: "status: PENDING", replace: 'status: "PENDING"' },
    { search: "orderBy: { startedAt: desc }", replace: 'orderBy: { startedAt: "desc" }' },
    { search: "status: { in: [SETUP, PLAYING] }", replace: 'status: { in: ["SETUP", "PLAYING"] }' },
    { search: "status: { in: [FINISHED, DECLINED, CANCELLED] }", replace: 'status: { in: ["FINISHED", "DECLINED", "CANCELLED"] }' },
    { search: "orderBy: { endedAt: desc }", replace: 'orderBy: { endedAt: "desc" }' },
    { search: "error: Oyunlar yklenirken hata olutu", replace: 'error: "Oyunlar yüklenirken hata oluştu"' }
  ],
  "src/app/api/games/admin-report/route.ts": [
    { search: "import { NextRequest, NextResponse } from  next/server;", replace: 'import { NextRequest, NextResponse } from "next/server";' },
    { search: "import { authOptions } from @/lib/auth;", replace: 'import { authOptions } from "@/lib/auth";' },
    { search: "import { prisma } from @/lib/prisma;", replace: 'import { prisma } from "@/lib/prisma";' },
    { search: "error: Yetkisiz eriim", replace: 'error: "Yetkisiz erişim"' },
    { search: "role !== SUPER_ADMIN && role !== COMPANY_ADMIN && role !== HR_ADMIN", replace: 'role !== "SUPER_ADMIN" && role !== "COMPANY_ADMIN" && role !== "HR_ADMIN"' },
    { search: "error: Bu ilem iin yetkiniz yok", replace: 'error: "Bu işlem için yetkiniz yok"' },
    { search: "error: irket bilgisi bulunamad", replace: 'error: "Şirket bilgisi bulunamadı"' },
    { search: "orderBy: { startedAt: desc }", replace: 'orderBy: { startedAt: "desc" }' },
    { search: "g.mode === COMPUTER", replace: 'g.mode === "COMPUTER"' },
    { search: "g.status === FINISHED", replace: 'g.status === "FINISHED"' },
    { search: "error: Rapor yklenirken hata olutu", replace: 'error: "Rapor yüklenirken hata oluştu"' }
  ],
  "src/app/api/games/admin-settings/route.ts": [
    { search: "import { NextRequest, NextResponse } from  next/server;", replace: 'import { NextRequest, NextResponse } from "next/server";' },
    { search: "import { authOptions } from @/lib/auth;", replace: 'import { authOptions } from "@/lib/auth";' },
    { search: "import { prisma } from @/lib/prisma;", replace: 'import { prisma } from "@/lib/prisma";' },
    { search: "import { getGameSettings } from @/utils/game-limits;", replace: 'import { getGameSettings } from "@/utils/game-limits";' },
    { search: "error: Yetkisiz eriim", replace: 'error: "Yetkisiz erişim"' },
    { search: "error: irket bilgisi bulunamad", replace: 'error: "Şirket bilgisi bulunamadı"' },
    { search: "userRole !== SUPER_ADMIN && userRole !== COMPANY_ADMIN", replace: 'userRole !== "SUPER_ADMIN" && userRole !== "COMPANY_ADMIN"' },
    { search: "error: Bu ilem iin yetkiniz yok", replace: 'error: "Bu işlem için yetkiniz yok"' },
    { search: "workStartHour: workStartHour || 09:00", replace: 'workStartHour: workStartHour || "09:00"' },
    { search: "workEndHour: workEndHour || 18:00", replace: 'workEndHour: workEndHour || "18:00"' },
    { search: "error: Ayarlar yklenirken hata olutu", replace: 'error: "Ayarlar yüklenirken hata oluştu"' },
    { search: "error: Ayarlar kaydedilirken hata olutu", replace: 'error: "Ayarlar kaydedilirken hata oluştu"' }
  ],
  "src/app/api/games/invite/route.ts": [
    { search: "import { NextRequest, NextResponse } from  next/server;", replace: 'import { NextRequest, NextResponse } from "next/server";' },
    { search: "import { authOptions } from @/lib/auth;", replace: 'import { authOptions } from "@/lib/auth";' },
    { search: "import { prisma } from @/lib/prisma;", replace: 'import { prisma } from "@/lib/prisma";' },
    { search: "import { checkGameLimits } from @/utils/game-limits;", replace: 'import { checkGameLimits } from "@/utils/game-limits";' },
    { search: "error: Yetkisiz eriim", replace: 'error: "Yetkisiz erişim"' },
    { search: "error: irket bilgisi bulunamad", replace: 'error: "Şirket bilgisi bulunamadı"' },
    { search: "error: Kullanclar yklenirken hata olutu", replace: 'error: "Kullanıcılar yüklenirken hata oluştu"' },
    { search: "error: Gnlk oyun limitinize veya srenize ulatnz!", replace: 'error: "Günlük oyun limitinize veya sürenize ulaştınız!"' },
    { search: "error: Rakip seilmedi", replace: 'error: "Rakip seçilmedi"' },
    { search: "status: { in: [PENDING, SETUP, PLAYING] }", replace: 'status: { in: ["PENDING", "SETUP", "PLAYING"] }' },
    { search: "error: Bu oyuncuyla zaten aktif bir oyununuz veya davetiniz bulunuyor.", replace: 'error: "Bu oyuncuyla zaten aktif bir oyununuz veya davetiniz bulunuyor."' },
    { search: "mode: PLAYER", replace: 'mode: "PLAYER"' },
    { search: "status: PENDING", replace: 'status: "PENDING"' },
    { search: "error: Davet gnderilirken hata olutu", replace: 'error: "Davet gönderilirken hata oluştu"' },
    { search: "error: Eksik parametreler", replace: 'error: "Eksik parametreler"' },
    { search: "error: Oyun bulunamad", replace: 'error: "Oyun bulunamadı"' },
    { search: "game.status !== PENDING", replace: 'game.status !== "PENDING"' },
    { search: "error: Geersiz ilem", replace: 'error: "Geçersiz işlem"' },
    { search: "action === ACCEPT", replace: 'action === "ACCEPT"' },
    { search: "status: SETUP", replace: 'status: "SETUP"' },
    { search: "status: DECLINED", replace: 'status: "DECLINED"' },
    { search: "error: lem yaplrken hata olutu", replace: 'error: "İşlem yapılırken hata oluştu"' }
  ],
  "src/app/api/games/stats/route.ts": [
    { search: "import { NextRequest, NextResponse } from  next/server;", replace: 'import { NextRequest, NextResponse } from "next/server";' },
    { search: "import { authOptions } from @/lib/auth;", replace: 'import { authOptions } from "@/lib/auth";' },
    { search: "import { prisma } from @/lib/prisma;", replace: 'import { prisma } from "@/lib/prisma";' },
    { search: "const f = firstName || ;", replace: 'const f = firstName || "";' },
    { search: "const l = lastName || ;", replace: 'const l = lastName || "";' },
    { search: 'return username.slice(0, 2) + *** + username.slice(-1);', replace: 'return username.slice(0, 2) + "***" + username.slice(-1);' },
    { search: 'return ***;', replace: 'return "***";' },
    { search: "if (str.length === 0) return ;", replace: 'if (str.length === 0) return "";' },
    { search: 'if (str.length === 1) return str + ***;', replace: 'if (str.length === 1) return str + "***";' },
    { search: 'return str[0] + ***;', replace: 'return str[0] + "***";' },
    { search: "return (maskString(f) +   + maskString(l)).trim();", replace: 'return (maskString(f) + " " + maskString(l)).trim();' },
    { search: "error:  Yetkisiz eriim", replace: 'error: "Yetkisiz erişim"' },
    { search: "error: irket bilgisi bulunamad", replace: 'error: "Şirket bilgisi bulunamadı"' },
    { search: "status: FINISHED", replace: 'status: "FINISHED"' },
    { search: "toLocaleString(en-US", replace: 'toLocaleString("en-US"' },
    { search: "timeZone: Europe/Istanbul", replace: 'timeZone: "Europe/Istanbul"' },
    { search: "winnerId === TIE", replace: 'winnerId === "TIE"' },
    { search: "g.player2Id !== COMPUTER", replace: 'g.player2Id !== "COMPUTER"' },
    { search: "g.winnerId === TIE", replace: 'g.winnerId === "TIE"' },
    { search: 'name = u ? maskName(u.firstName, u.lastName, u.username) : Gizli Kullanc;', replace: 'name = u ? maskName(u.firstName, u.lastName, u.username) : "Gizli Kullanıcı";' },
    { search: "error: statistikler yklenirken hata olutu", replace: 'error: "İstatistikler yüklenirken hata oluştu"' }
  ],
  "src/app/api/games/[id]/route.ts": [
    { search: "import { NextRequest, NextResponse } from  next/server;", replace: 'import { NextRequest, NextResponse } from "next/server";' },
    { search: "import { authOptions } from @/lib/auth;", replace: 'import { authOptions } from "@/lib/auth";' },
    { search: "import { prisma } from @/lib/prisma;", replace: 'import { prisma } from "@/lib/prisma";' },
    { search: "list.push( + a + b + c + d);", replace: 'list.push("" + a + b + c + d);' },
    { search: "error: Yetkisiz eriim", replace: 'error: "Yetkisiz erişim"' },
    { search: "error: Oyun bulunamad", replace: 'error: "Oyun bulunamadı"' },
    { search: "game.status !== SETUP", replace: 'game.status !== "SETUP"' },
    { search: "error: Say belirleme aamasnda deil", replace: 'error: "Sayı belirleme aşamasında değil"' },
    { search: "error: Bu oyunda yer almyorsunuz", replace: 'error: "Bu oyunda yer almıyorsunuz"' },
    { search: "error: Say 4 haneli bir rakam olmaldr", replace: 'error: "Sayı 4 haneli bir rakam olmalıdır"' },
    { search: "error: Say 0 ile balayamaz", replace: 'error: "Sayı 0 ile başlayamaz"' },
    { search: "error: Saynn rakamlar birbirinden farkl olmaldr", replace: 'error: "Sayının rakamları birbirinden farklı olmalıdır"' },
    { search: "game.mode === COMPUTER", replace: 'game.mode === "COMPUTER"' },
    { search: "status: PLAYING", replace: 'status: "PLAYING"' },
    { search: "error: Say kaydedilirken hata olutu", replace: 'error: "Sayı kaydedilirken hata oluştu"' },
    { search: "game.status !== PLAYING", replace: 'game.status !== "PLAYING"' },
    { search: "error: Oyun aktif oyun aamasnda deil", replace: 'error: "Oyun aktif oyun aşamasında değil"' },
    { search: "error: Sra sizde deil", replace: 'error: "Sıra sizde değil"' },
    { search: "error: Tahmin 4 haneli bir rakam olmaldr", replace: 'error: "Tahmin 4 haneli bir rakam olmalıdır"' },
    { search: "error: Tahmin 0 ile balayamaz", replace: 'error: "Tahmin 0 ile başlayamaz"' },
    { search: "error: Tahminin rakamlar birbirinden farkl olmaldr", replace: 'error: "Tahminin rakamları birbirinden farklı olmalıdır"' },
    { search: "error: Rakip says hazr deil", replace: 'error: "Rakip sayısı hazır değil"' },
    { search: "winnerId = TIE;", replace: 'winnerId = "TIE";' },
    { search: "game.mode === COMPUTER", replace: 'game.mode === "COMPUTER"' },
    { search: "g.playerId === COMPUTER", replace: 'g.playerId === "COMPUTER"' },
    { search: "playerId: COMPUTER,", replace: 'playerId: "COMPUTER",' },
    { search: "winnerId = COMPUTER;", replace: 'winnerId = "COMPUTER";' },
    { search: "attempts2: game.mode === COMPUTER", replace: 'attempts2: game.mode === "COMPUTER"' },
    { search: "updateData.status = FINISHED;", replace: 'updateData.status = "FINISHED";' },
    { search: "orderBy: { turnNumber: asc }", replace: 'orderBy: { turnNumber: "asc" }' },
    { search: "updatedGame.status !== FINISHED", replace: 'updatedGame.status !== "FINISHED"' },
    { search: "error: Tahmin iletilirken hata olutu", replace: 'error: "Tahmin iletilirken hata oluştu"' }
  ]
};

console.log("Fixing game files...");

for (const [file, replacements] of Object.entries(fileFixes)) {
  const filePath = path.resolve(file);
  if (!fs.existsSync(filePath)) {
    console.log("File not found, skipping:", filePath);
    continue;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  for (const rep of replacements) {
    if (content.includes(rep.search)) {
      content = content.split(rep.search).join(rep.replace);
    }
  }

  // Also do a general clean-up of Mojibake characters
  content = content.replace(/Yetkisiz eriim/g, 'Yetkisiz erişim')
                   .replace(/irket bilgisi bulunamad/g, 'Şirket bilgisi bulunamadı')
                   .replace(/Ayarlar yklenirken hata olutu/g, 'Ayarlar yüklenirken hata oluştu')
                   .replace(/Bu ilem iin yetkiniz yok/g, 'Bu işlem için yetkiniz yok')
                   .replace(/Ayarlar kaydedilirken hata olutu/g, 'Ayarlar kaydedilirken hata oluştu')
                   .replace(/Kullanclar yklenirken hata olutu/g, 'Kullanıcılar yüklenirken hata oluştu')
                   .replace(/Oyun bulunamad/g, 'Oyun bulunamadı')
                   .replace(/Say belirleme aamasnda deil/g, 'Sayı belirleme aşamasında değil')
                   .replace(/Say 4 haneli/g, 'Sayı 4 haneli')
                   .replace(/Say 0 ile/g, 'Sayı 0 ile')
                   .replace(/Saynn rakamlar/g, 'Sayının rakamları')
                   .replace(/Oyun aktif oyun aamasnda deil/g, 'Oyun aktif oyun aşamasında değil')
                   .replace(/Sra sizde deil/g, 'Sıra sizde değil')
                   .replace(/Tahmin 4 haneli/g, 'Tahmin 4 haneli')
                   .replace(/Tahmin 0 ile/g, 'Tahmin 0 ile')
                   .replace(/Tahminin rakamlar/g, 'Tahminin rakamları')
                   .replace(/Rakip says hazr deil/g, 'Rakip sayısı hazır değil')
                   .replace(/Tahmin iletilirken hata olutu/g, 'Tahmin iletilirken hata oluştu')
                   .replace(/Gizli Kullanc/g, 'Gizli Kullanıcı')
                   .replace(/statistikler yklenirken hata olutu/g, 'İstatistikler yüklenirken hata oluştu')
                   .replace(/Rapor yklenirken hata olutu/g, 'Rapor yüklenirken hata oluştu')
                   .replace(/Gnlk oyun limitinize veya srenize ulatnz!/g, 'Günlük oyun limitinize veya sürenize ulaştınız!')
                   .replace(/Rakip seilmedi/g, 'Rakip seçilmedi')
                   .replace(/Bu oyuncuyla zaten aktif bir oyununuz veya davetiniz bulunuyor./g, 'Bu oyuncuyla zaten aktif bir oyununuz veya davetiniz bulunuyor.')
                   .replace(/Davet gnderilirken hata olutu/g, 'Davet gönderilirken hata oluştu')
                   .replace(/Eksik parametreler/g, 'Eksik parametreler')
                   .replace(/Geersiz ilem/g, 'Geçersiz işlem')
                   .replace(/lem yaplrken hata olutu/g, 'İşlem yapılırken hata oluştu')
                   .replace(/Bu oyunda yer almyorsunuz/g, 'Bu oyunda yer almıyorsunuz')
                   .replace(/Yetkisiz eriYim/g, 'Yetkisiz erişim')
                   .replace(/\?irket bilgisi bulunamad/g, 'Şirket bilgisi bulunamadı')
                   .replace(/Ayarlar yǬklenirken hata olutu/g, 'Ayarlar yüklenirken hata oluştu')
                   .replace(/Bu iYlem iin yetkiniz yok/g, 'Bu işlem için yetkiniz yok')
                   .replace(/Ayarlar kaydedilirken hata olutu/g, 'Ayarlar kaydedilirken hata oluştu')
                   .replace(/Kullanclar yǬklenirken hata olutu/g, 'Kullanıcılar yüklenirken hata oluştu')
                   .replace(/Oyun bulunamad/g, 'Oyun bulunamadı')
                   .replace(/Say belirleme aamasnda deil/g, 'Sayı belirleme aşamasında değil')
                   .replace(/Oyun aktif oyun aamasnda deil/g, 'Oyun aktif oyun aşamasında değil')
                   .replace(/Sra sizde deil/g, 'Sıra sizde değil')
                   .replace(/Rakip says hazr deil/g, 'Rakip sayısı hazır değil')
                   .replace(/Tahmin iletilirken hata olutu/g, 'Tahmin iletilirken hata oluştu')
                   .replace(/Ylem yaplrken hata olutu/g, 'İşlem yapılırken hata oluştu')
                   .replace(/statistikler yǬklenirken hata olutu/g, 'İstatistikler yüklenirken hata oluştu')
                   .replace(/Rapor yǬklenirken hata olutu/g, 'Rapor yüklenirken hata oluştu')
                   .replace(/GǬnlǬk oyun limitinize veya sǬrenize ulatnz!/g, 'Günlük oyun limitinize veya sürenize ulaştınız!')
                   .replace(/Rakip seilmedi/g, 'Rakip seçilmedi')
                   .replace(/Davet gnderilirken hata olutu/g, 'Davet gönderilirken hata oluştu');

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log("Successfully fixed:", file);
  } else {
    console.log("No fixes needed or applied for:", file);
  }
}
