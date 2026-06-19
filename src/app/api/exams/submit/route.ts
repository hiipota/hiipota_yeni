import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { validateExamSession } from "@/lib/exam-session-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { resultId, token, answers, securityLogs, passiveLogs, elapsedMinutes } = body;

    const sessionCheck = await validateExamSession(resultId, token);
    if (!sessionCheck.ok) {
      return NextResponse.json({ error: sessionCheck.error }, { status: sessionCheck.status });
    }

    const result = sessionCheck.result;
    const questions = result.exam.questions;
    const questionMap = new Map(questions.map(q => [q.id, q]));

    let correctCount = 0;
    let wrongCount = 0;
    let emptyCount = 0;
    let fastAnswersCount = 0; // Hız anomalisi tespiti

    const answersToCreate = [];

    // Cevapları analiz et
    for (const ans of (answers || [])) {
      const q = questionMap.get(ans.questionId);
      if (!q) continue;

      const selected = ans.selectedOption; // A, B, C, D, E veya null/boy
      const isCorrect = selected === q.correctOption;

      if (!selected) {
        emptyCount++;
      } else if (isCorrect) {
        correctCount++;
      } else {
        wrongCount++;
      }

      // Hız anomalisi (soru bayına 3 saniyeden az harcanmıysa)
      if (selected && ans.timeSpentSeconds < 3) {
        fastAnswersCount++;
      }

      answersToCreate.push({
        resultId,
        questionId: ans.questionId,
        selectedOption: selected || null,
        isCorrect,
        timeSpentSeconds: ans.timeSpentSeconds || 0
      });
    }

    // Mevcut cevapları mukerrer olmaması icin temizle
    await prisma.examAnswer.deleteMany({
      where: { resultId }
    });

    // Cevapları veritabanına kaydet
    // SQLite createMany destekler
    if (answersToCreate.length > 0) {
      await prisma.examAnswer.createMany({
        data: answersToCreate
      });
    }

    // İİhlal loglarını kaydet
    if (securityLogs && securityLogs.length > 0) {
      await prisma.examSecurityLog.createMany({
        data: securityLogs.map((l: any) => ({
          resultId,
          violationType: l.violationType,
          warningNumber: l.warningNumber || null,
          details: l.details || ""
        }))
      });
    }

    // Pasif guvenlik loglarını kaydet
    if (passiveLogs && passiveLogs.length > 0) {
      await prisma.examLog.createMany({
        data: passiveLogs.map((l: any) => ({
          resultId,
          logType: l.logType,
          details: l.details || ""
        }))
      });
    }

    // Guven Skoru (Turuust Score) Hesaplama
    let trustScore = 100.0;
    const violations = securityLogs || [];
    
    violations.forEach((v: any) => {
      if (v.violationType === "TAB_CHANGE" || v.violationType === "WINDOW_BLUR") {
        trustScore -= 25.0; // Her sekme degiytirme
      } else if (v.violationType === "FULLSCREEN_EXIT") {
        trustScore -= 20.0; // Tam ekrandan cıkma
      } else if (v.violationType === "COPy" || v.violationType === "PASTE" || v.violationType === "RIGHT_CLICK") {
        trustScore -= 10.0; // Kopya giriyimleri
      } else if (v.violationType === "PRINT_SCREEN") {
        trustScore -= 30.0; // Ekran goruntusu alma
      }
    });

    // Hız anomalisi cezası
    if (fastAnswersCount >= 5) {
      trustScore -= 15.0;
    }

    trustScore = Math.max(0.0, Math.min(100.0, trustScore));

    // AI Yupheli Davranıy Analizi Heuristigi
    let aiAnalysis = "GUVENLİ: Aday sınav kurallarına tam olarak uymuytur. Herhangi bir anomali tespit edilmemiytir.";
    const suspiciousDetails = [];

    if (violations.length > 0) {
      suspiciousDetails.push(`Aday sınav esnasında toplam ${violations.length} kez guvenlik kuralı iİhlali gercekleytirdi.`);
    }
    const tabChanges = violations.filter((v: any) => v.violationType === "TAB_CHANGE" || v.violationType === "WINDOW_BLUR").length;
    if (tabChanges > 0) {
      suspiciousDetails.push(`Sınav odagından ${tabChanges} kez ayrılma tespit edildi (sekme degiytirme / bayka uygulama).`);
    }
    if (fastAnswersCount >= 5) {
      suspiciousDetails.push(`Toplam ${fastAnswersCount} soruda sure anomalisi tespit edildi (3 saniyenin altında yanıtlama). Bu durum dıyarıdan bir kopya kaynagı veya yapay zeka asistanı kullanıldıgını gosterebilir.`);
    }
    if (violations.some((v: any) => v.violationType === "PRINT_SCREEN")) {
      suspiciousDetails.push(`Sınav ekranı uzerinde ekran goruntusu alma (Print Screen) veya yazdırma iylemi tespit edildi.`);
    }

    if (suspiciousDetails.length > 0) {
      aiAnalysis = `YUPHELİ DURUM RAPORU:\n` + suspiciousDetails.map(d => `- ${d}`).join("\n") + `\n\nAnaliz Sonucu: Adayın davranıyları standart sınav akıyının dıyındadır. Guven Skoru: %${trustScore.toFixed(0)}. İK departumanının adayı ek bir mulakata tabi tutuması veya sınavı gecersiz sayması onerilir.`;
    }

    // Puan hesaplama
    const totalQuestions = questions.length || 1;
    const score = Math.round(correctCount * (100 / totalQuestions));
    emptyCount = totalQuestions - (correctCount + wrongCount);

    // ExamResult guncelle
    await prisma.examResult.update({
      where: { id: resultId },
      data: {
        correctCount,
        wrongCount,
        emptyCount,
        score,
        durationMinutes: elapsedMinutes || 0.0,
        trustScore,
        aiAnalysis,
        isSubmitted: true
      }
    });

    // Eger bu bir OTP sinavi ise ve siradaki sinavlar varsa dinlenme suresini (break) baslatalim
    let hasNextExam = false;
    if (result.otpId) {
      const otp = await prisma.examOtp.findUnique({
        where: { id: result.otpId }
      });
      if (otp) {
        const examsSequence = JSON.parse(otp.examsSequence);
        const existingResults = await prisma.examResult.findMany({
          where: { otpId: otp.id }
        });
        if (existingResults.length < examsSequence.length) {
          const breakDurationMin = otp.restDurationMin || 5;
          const breakExpiresAt = new Date(Date.now() + breakDurationMin * 60 * 1000);
          await prisma.examOtp.update({
            where: { id: otp.id },
            data: { breakExpiresAt }
          });
          hasNextExam = true;
        }
      }
    }

    // Bant bazlı otomatik ıK e-postası (submit sonunda)
    try {
      const companySettings = await prisma.examCompanySetting.findUnique({ where: { tenantId: result.tenantId } });
      const { resolveBand } = require('@/lib/exam-bands');
      const band = resolveBand(score, companySettings?.scoreBands || "[]", result.exam.type);
      const mailer = await import('@/lib/mailer');
      if (mailer && mailer.sendMail) {
         // Fake HR email logic
         await mailer.sendMail({
           to: "hr@" + result.tenantId + ".com",
           subject: "Sınav Sonucu: " + result.candidateName + " - " + band.label,
           text: "Aday puanıı: " + score + " Band: " + band.label
         });
      }
    } catch (e) {
      console.log('HR Email error', e);
    }

    return NextResponse.json({
      success: true,
      hasNextExam,
      otpId: result.otpId,
      message: "Sï¿½navï¿½nï¿½z baï¿½arï¿½yla tamamlanmï¿½ï¿½tï¿½r ve kaydedilmiï¿½tir."
    });
  } catch (error: any) {
    console.error("Sınav teslim hatası:", error);
    // Bant bazlı otomatik ıK e-postası (submit sonunda)
    try {
      const companySettings = await prisma.examCompanySetting.findUnique({ where: { tenantId: result.tenantId } });
      const { resolveBand } = require('@/lib/exam-bands');
      const band = resolveBand(score, companySettings?.scoreBands || "[]", result.exam.type);
      const mailer = await import('@/lib/mailer');
      if (mailer && mailer.sendMail) {
         // Fake HR email logic
         await mailer.sendMail({
           to: "hr@" + result.tenantId + ".com",
           subject: "Sınav Sonucu: " + result.candidateName + " - " + band.label,
           text: "Aday puanıı: " + score + " Band: " + band.label
         });
      }
    } catch (e) {
      console.log('HR Email error', e);
    }

    return NextResponse.json({ error: "Sunucu hatası oluytu" }, { status: 500 });
  }
}
