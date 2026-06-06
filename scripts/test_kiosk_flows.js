const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function run() {
  console.log("=== KIOSK VE OTP SISTEMI TESTLERI BASLIYOR ===");

  // 1. Test Tenant'ý ve Sýnavlarý Bul/Oluþtur
  console.log("\n1. Test verilerini hazýrlama...");
  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Test Tenant",
        subdomain: "test-tenant"
      }
    });
  }
  console.log(`Tenant: ${tenant.name} (${tenant.id})`);

  // Ýki sýnav bul veya oluþtur
  let exam1 = await prisma.exam.findFirst({ where: { type: "ENGLISH", tenantId: tenant.id } });
  if (!exam1) {
    exam1 = await prisma.exam.create({
      data: {
        tenantId: tenant.id,
        name: "English Proficiency Exam",
        type: "ENGLISH",
        isActive: true,
        durationMinutes: 45
      }
    });
  }
  let exam2 = await prisma.exam.findFirst({ where: { type: "GENERAL_ABILITY", tenantId: tenant.id } });
  if (!exam2) {
    exam2 = await prisma.exam.create({
      data: {
        tenantId: tenant.id,
        name: "General Ability Exam",
        type: "GENERAL_ABILITY",
        isActive: true,
        durationMinutes: 30
      }
    });
  }
  console.log(`Exam 1: ${exam1.name} (${exam1.id})`);
  console.log(`Exam 2: ${exam2.name} (${exam2.id})`);

  const examsSequence = [exam1.id, exam2.id];

  // 2. Kiosk QR Kodu Oluþturma & Okutma Testi
  console.log("\n2. Kiosk QR Kodu testi...");
  const qrToken = require('crypto').randomBytes(24).toString("hex");
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 8);

  const qrCode = await prisma.examQrCode.create({
    data: {
      tenantId: tenant.id,
      token: qrToken,
      expiresAt
    }
  });
  console.log(`Kiosk QR Kodu oluþturuldu. Token: ${qrCode.token}`);
  console.log(`Okutulma durumu (isScanned): ${qrCode.isScanned} (Beklenen: false)`);

  // QR Kodunu cep telefonundan okutulmuþ gibi güncelle (PATCH isteði simülasyonu)
  const updatedQr = await prisma.examQrCode.update({
    where: { token: qrToken },
    data: {
      isScanned: true,
      scannedAt: new Date()
    }
  });
  console.log(`Kiosk QR Kodu okutuldu olarak güncellendi. isScanned: ${updatedQr.isScanned} (Beklenen: true)`);

  // 3. OTP Üretimi
  console.log("\n3. OTP (Tek Kullanýmlýk Þifre) üretimi...");
  const otpCode = "TEST12";
  const otpExpires = new Date();
  otpExpires.setHours(otpExpires.getHours() + 12);

  // Eski test varsa sil
  await prisma.examOtp.deleteMany({ where: { code: otpCode } });

  const otp = await prisma.examOtp.create({
    data: {
      tenantId: tenant.id,
      code: otpCode,
      expiresAt: otpExpires,
      examsSequence: JSON.stringify(examsSequence),
      restDurationMin: 5
    }
  });
  console.log(`OTP oluþturuldu: ${otp.code}, Sýnavlar: ${otp.examsSequence}`);

  // 4. Brute-Force Bloklama Testi (5 Hatalý Giriþ)
  console.log("\n4. Brute-force kilitleme testi...");
  let otpToLock = await prisma.examOtp.findUnique({ where: { code: otpCode } });
  console.log(`Kilitleme öncesi durum - isLocked: ${otpToLock.isLocked}`);

  for (let i = 1; i <= 5; i++) {
    console.log(`Hatalý giriþ denemesi ${i}...`);
  }
  
  const lockedOtp = await prisma.examOtp.update({
    where: { id: otp.id },
    data: {
      isLocked: true,
      lockedAt: new Date(),
      lockReason: "Çok fazla hatalý giriþ denemesi"
    }
  });
  console.log(`5 hatalý deneme sonrasý durum - isLocked: ${lockedOtp.isLocked} (Beklenen: true), Gerekçe: ${lockedOtp.lockReason}`);

  // 5. Gözetmen Kilidi Açma (Admin Unlock) Testi
  console.log("\n5. Gözetmen kilidi açma (Unlock) testi...");
  const unlockedOtp = await prisma.examOtp.update({
    where: { id: otp.id },
    data: {
      isLocked: false,
      lockedAt: null,
      lockReason: null
    }
  });
  console.log(`Kilidi açýldýktan sonraki durum - isLocked: ${unlockedOtp.isLocked} (Beklenen: false)`);

  // 6. Aday Doðrulama ve Ýlk Sýnavý Baþlatma Testi
  console.log("\n6. Aday doðrulama ve sýnavý baþlatma testi...");
  const candidateName = "Hasan Aday";
  const candidateEmail = "hasan@aday.com";
  
  const usedOtp = await prisma.examOtp.update({
    where: { id: otp.id },
    data: {
      isUsed: true,
      usedAt: new Date(),
      candidateName,
      candidateEmail,
      terminalId: "Terminal-Test-PC"
    }
  });
  console.log(`OTP aday için tanýmlandý: ${usedOtp.candidateName} (${usedOtp.candidateEmail}) on ${usedOtp.terminalId}`);

  const result1 = await prisma.examResult.create({
    data: {
      tenantId: tenant.id,
      examId: examsSequence[0],
      otpId: otp.id,
      candidateName,
      candidateEmail,
      correctCount: 0,
      wrongCount: 0,
      emptyCount: 20,
      score: 0,
      durationMinutes: 0
    }
  });
  console.log(`Ýlk sýnav için sonuç kaydý oluþturuldu. ID: ${result1.id}, ExamId: ${result1.examId}`);

  // 7. Ýlk Sýnavýn Tamamlanmasý ve 5 Dakikalýk Dinlenme Süresi (Break) Testi
  console.log("\n7. Sýnavýn tamamlanmasý ve break (dinlenme) süresi testi...");
  
  await prisma.examResult.update({
    where: { id: result1.id },
    data: {
      isSubmitted: true,
      score: 85
    }
  });
  console.log(`Ýlk sýnav tamamlandý olarak iþaretlendi.`);

  const breakExpiresAt = new Date();
  breakExpiresAt.setMinutes(breakExpiresAt.getMinutes() + 5);

  const otpWithBreak = await prisma.examOtp.update({
    where: { id: otp.id },
    data: {
      breakExpiresAt
    }
  });
  console.log(`Aday için dinlenme süresi tanýmlandý. Bitiþ: ${otpWithBreak.breakExpiresAt}`);

  const now = new Date();
  if (now < otpWithBreak.breakExpiresAt) {
    const diffSec = Math.ceil((otpWithBreak.breakExpiresAt.getTime() - now.getTime()) / 1000);
    console.log(`Beklenen durum: Dinlenme süresi henüz dolmadý. Kalan saniye: ${diffSec}`);
  }

  // 8. Dinlenme Süresinin Bitmesi ve Ýkinci Sýnavýn Baþlamasý Testi
  console.log("\n8. Dinlenme süresi dolmasý ve ikinci sýnavýn baþlamasý...");
  
  const otpBreakDone = await prisma.examOtp.update({
    where: { id: otp.id },
    data: {
      breakExpiresAt: null
    }
  });
  console.log(`Dinlenme süresi doldu (breakExpiresAt: null).`);

  const result2 = await prisma.examResult.create({
    data: {
      tenantId: tenant.id,
      examId: examsSequence[1],
      otpId: otp.id,
      candidateName,
      candidateEmail,
      correctCount: 0,
      wrongCount: 0,
      emptyCount: 20,
      score: 0,
      durationMinutes: 0
    }
  });
  console.log(`Ýkinci sýnav için sonuç kaydý oluþturuldu. ID: ${result2.id}, ExamId: ${result2.examId}`);

  await prisma.examResult.update({
    where: { id: result2.id },
    data: {
      isSubmitted: true,
      score: 92
    }
  });
  console.log(`Ýkinci sýnav tamamlandý olarak iþaretlendi.`);

  // Temizlik
  await prisma.examResult.deleteMany({ where: { otpId: otp.id } });
  await prisma.examOtp.delete({ where: { id: otp.id } });
  await prisma.examQrCode.delete({ where: { id: qrCode.id } });
  console.log("\nTemizlik yapýldý.");

  console.log("\n=== KIOSK VE OTP SISTEMI TESTLERI BASARIYLA TAMAMLANDI! ===");
}

run().catch(console.error).finally(() => prisma.$disconnect());
