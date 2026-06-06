import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";

const ipFailedAttempts = new Map<string, number>();
const codeFailedAttempts = new Map<string, number>();

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { candidateName, candidateEmail, code, token, terminalId, manualMode } = body;

    if (!candidateName || !candidateEmail || !code || !token) {
      return NextResponse.json({ error: "Tüm alanlar zorunludur" }, { status: 400 });
    }

    const reqHeaders = await headers();
    const ipAddress = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip") || "0.0.0.0";

    const ipAttempts = ipFailedAttempts.get(ipAddress) || 0;
    if (ipAttempts >= 10) {
      return NextResponse.json({ 
        error: "Çok fazla hatalı deneme yaptınız. Girişiniz geçici olarak engellenmiştir. Lütfen gözetmenle iletişime geçin." 
      }, { status: 429 });
    }

    const qr = await prisma.examQrCode.findUnique({
      where: { token }
    });

    if (!qr) {
      ipFailedAttempts.set(ipAddress, ipAttempts + 1);
      return NextResponse.json({ error: "Geçersiz veya süresi dolmuş Kiosk QR kodu." }, { status: 400 });
    }

    if (!qr.isActive || new Date() > qr.expiresAt) {
      return NextResponse.json({ error: "Bu QR kodunun geçerlilik süresi dolmuştur. Lütfen sınav salonu görevlisi ile iletişime geçiniz." }, { status: 400 });
    }

    const cleanCode = code.trim().toUpperCase();
    const otp = await prisma.examOtp.findUnique({
      where: { code: cleanCode }
    });

    if (!otp) {
      ipFailedAttempts.set(ipAddress, ipAttempts + 1);
      return NextResponse.json({ error: "Geçersiz geçici şifre (OTP)." }, { status: 400 });
    }

    if (otp.isLocked) {
      return NextResponse.json({ error: "Bu şifre bloke edilmiştir. Lütfen gözetmen ile iletişime geçerek kilidi açtırın." }, { status: 400 });
    }

    if (new Date() > otp.expiresAt) {
      return NextResponse.json({ error: "Bu şifrenin geçerlilik süresi dolmuştur." }, { status: 400 });
    }

    const codeAttempts = codeFailedAttempts.get(cleanCode) || 0;
    if (codeAttempts >= 5) {
      await prisma.examOtp.update({
        where: { id: otp.id },
        data: {
          isLocked: true,
          lockedAt: new Date(),
          lockReason: "Çok fazla hatalı giriş denemesi"
        }
      });
      return NextResponse.json({ error: "Bu şifre çok sayıda hatalı giriş nedeniyle bloke edilmiştir. Lütfen gözetmen ile iletişime geçin." }, { status: 400 });
    }

    if (otp.isUsed) {
      const matchEmail = otp.candidateEmail?.trim().toLowerCase() === candidateEmail.trim().toLowerCase();
      const matchName = otp.candidateName?.trim().toLowerCase() === candidateName.trim().toLowerCase();

      if (!matchEmail || !matchName) {
        codeFailedAttempts.set(cleanCode, codeAttempts + 1);
        ipFailedAttempts.set(ipAddress, ipAttempts + 1);
        return NextResponse.json({ error: "Bu tek kullanımlık şifre daha önce başka bir aday için kullanılmıştır." }, { status: 400 });
      }
    }

    if (otp.breakExpiresAt && new Date() < otp.breakExpiresAt) {
      const remainingSec = Math.ceil((otp.breakExpiresAt.getTime() - Date.now()) / 1000);
      return NextResponse.json({
        isWaitingBreak: true,
        remainingSeconds: remainingSec,
        breakExpiresAt: otp.breakExpiresAt,
        otpId: otp.id,
        error: `Dinlenme süresindesiniz. Lütfen ${remainingSec} saniye bekleyin.`
      }, { status: 425 });
    }

    if (!otp.isUsed) {
      await prisma.examOtp.update({
        where: { id: otp.id },
        data: {
          isUsed: true,
          usedAt: new Date(),
          candidateName: candidateName.trim(),
          candidateEmail: candidateEmail.trim(),
          terminalId: terminalId || "Bilinmiyor"
        }
      });
    }

    ipFailedAttempts.delete(ipAddress);
    codeFailedAttempts.delete(cleanCode);

    const examsSequence = JSON.parse(otp.examsSequence);
    const existingResults = await prisma.examResult.findMany({
      where: { otpId: otp.id },
      orderBy: { createdAt: 'asc' }
    });

    let currentExamId = null;
    let nextResultId = null;

    if (existingResults.length === 0) {
      currentExamId = examsSequence[0];
    } else {
      const lastResult = existingResults[existingResults.length - 1];
      if (!lastResult.isSubmitted) {
        currentExamId = lastResult.examId;
        nextResultId = lastResult.id;
      } else {
        const nextIndex = existingResults.length;
        if (nextIndex < examsSequence.length) {
          currentExamId = examsSequence[nextIndex];
        } else {
          return NextResponse.json({ error: "Sınav serisindeki tüm sınavları zaten tamamladınız." }, { status: 400 });
        }
      }
    }

    if (!nextResultId) {
      const newResult = await prisma.examResult.create({
        data: {
          tenantId: otp.tenantId,
          examId: currentExamId,
          otpId: otp.id,
          candidateName: candidateName.trim(),
          candidateEmail: candidateEmail.trim(),
          correctCount: 0,
          wrongCount: 0,
          emptyCount: 50,
          score: 0,
          durationMinutes: 0
        }
      });
      nextResultId = newResult.id;
    }

    return NextResponse.json({
      success: true,
      resultId: nextResultId,
      examId: currentExamId,
      token: token
    });

  } catch (error) {
    console.error("Kiosk Verify error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const otpId = searchParams.get("otpId");
    const resultId = searchParams.get("resultId");

    if (!otpId && !resultId) {
      return NextResponse.json({ error: "otpId veya resultId gereklidir" }, { status: 400 });
    }

    let otp = null;
    if (otpId) {
      otp = await prisma.examOtp.findUnique({
        where: { id: otpId }
      });
    } else if (resultId) {
      const result = await prisma.examResult.findUnique({
        where: { id: resultId }
      });
      if (result && result.otpId) {
        otp = await prisma.examOtp.findUnique({
          where: { id: result.otpId }
        });
      }
    }

    if (!otp) {
      return NextResponse.json({ error: "OTP oturumu bulunamadı" }, { status: 404 });
    }

    const skipBreak = searchParams.get("skipBreak") === "true";
    if (skipBreak && otp.breakExpiresAt) {
      await prisma.examOtp.update({
        where: { id: otp.id },
        data: { breakExpiresAt: null }
      });
      otp.breakExpiresAt = null;
    }

    const examsSequence = JSON.parse(otp.examsSequence);
    const results = await prisma.examResult.findMany({
      where: { otpId: otp.id },
      orderBy: { createdAt: 'asc' }
    });

    let remainingSeconds = 0;
    if (otp.breakExpiresAt) {
      remainingSeconds = Math.max(0, Math.ceil((new Date(otp.breakExpiresAt).getTime() - Date.now()) / 1000));
      if (remainingSeconds === 0) {
        await prisma.examOtp.update({
          where: { id: otp.id },
          data: { breakExpiresAt: null }
        });
      }
    }

    let nextExamId = null;
    let nextResultId = null;
    const lastResult = results[results.length - 1];

    if (results.length < examsSequence.length) {
      if (lastResult && lastResult.isSubmitted) {
        nextExamId = examsSequence[results.length];
      } else if (lastResult) {
        nextExamId = lastResult.examId;
        nextResultId = lastResult.id;
      }
    }

    if (nextExamId && !nextResultId && remainingSeconds === 0) {
      const newResult = await prisma.examResult.create({
        data: {
          tenantId: otp.tenantId,
          examId: nextExamId,
          otpId: otp.id,
          candidateName: otp.candidateName || "Kiosk Adayı",
          candidateEmail: otp.candidateEmail || "kiosk@example.com",
          correctCount: 0,
          wrongCount: 0,
          emptyCount: 50,
          score: 0,
          durationMinutes: 0
        }
      });
      nextResultId = newResult.id;
    }

    return NextResponse.json({
      success: true,
      otpId: otp.id,
      candidateName: otp.candidateName,
      candidateEmail: otp.candidateEmail,
      examsSequence,
      totalExams: examsSequence.length,
      completedExams: results.filter(r => r.isSubmitted).length,
      remainingSeconds,
      nextExamId,
      nextResultId
    });
  } catch (error) {
    console.error("Kiosk Verify GET error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}