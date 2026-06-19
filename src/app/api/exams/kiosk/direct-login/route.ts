import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const otpId = searchParams.get("otpId");
    const signature = searchParams.get("signature");

    if (!otpId || !signature) {
      return new NextResponse("Eksik parametre", { status: 400 });
    }

    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      return new NextResponse("Sunucu yapılandırma hatası", { status: 500 });
    }

    const expectedSignature = crypto.createHmac("sha256", secret)
                                    .update(otpId)
                                    .digest("hex");

    if (signature !== expectedSignature) {
      return new NextResponse("Ge�ersiz imza", { status: 403 });
    }

    const otp = await prisma.examOtp.findUnique({ where: { id: otpId } });
    if (!otp) return new NextResponse("OTP bulunamad�", { status: 404 });
    if (otp.isLocked) return new NextResponse("Bu link bloke edilmi�", { status: 403 });
    if (new Date() > otp.expiresAt) return new NextResponse("Bu linkin s�resi dolmu�", { status: 400 });

    const examsSequence = JSON.parse(otp.examsSequence || "[]");
    const results = await prisma.examResult.findMany({ where: { otpId: otp.id }, orderBy: { createdAt: 'asc' } });
    
    let nextExamId = null;
    let nextResultId = null;
    const lastResult = results[results.length - 1];

    if (results.length < examsSequence.length) {
      if (lastResult && lastResult.isSubmitted) {
        nextExamId = examsSequence[results.length];
      } else if (lastResult) {
        nextExamId = lastResult.examId;
        nextResultId = lastResult.id;
      } else {
        nextExamId = examsSequence[0];
      }
    }

    if (!nextExamId) {
      return new NextResponse("T�m s�navlar tamamlanm��", { status: 400 });
    }

    if (!nextResultId) {
      const newResult = await prisma.examResult.create({
        data: {
          tenantId: otp.tenantId,
          examId: nextExamId,
          otpId: otp.id,
          candidateName: otp.candidateName || "Aday",
          candidateEmail: otp.candidateEmail || "aday@example.com",
          correctCount: 0,
          wrongCount: 0,
          emptyCount: 50,
          score: 0,
          durationMinutes: 0
        }
      });
      nextResultId = newResult.id;
      
      await prisma.examOtp.update({
        where: { id: otp.id },
        data: { isUsed: true, usedAt: new Date() }
      });
    }

    return NextResponse.redirect(new URL(`/exam/take/remote?resultId=${nextResultId}`, req.url));
  } catch (error) {
    console.error(error);
    return new NextResponse("Sunucu hatas�", { status: 500 });
  }
}
