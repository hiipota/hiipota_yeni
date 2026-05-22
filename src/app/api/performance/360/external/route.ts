import { NextResponse } from "next/server";
import { prisma as prismaClient } from "@/lib/prisma";

const prisma = prismaClient as any;

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token");

  if (!token) return NextResponse.json({ error: "Token eksik" }, { status: 400 });

  try {
    const reviewer = await prisma.externalReviewer.findUnique({
      where: { token },
      include: {
        tenant: { select: { name: true } },
        participants: {
          include: {
            evaluatee: { select: { firstName: true, lastName: true } },
            period: { select: { templateId: true } }
          }
        }
      }
    });

    if (!reviewer || reviewer.expiresAt < new Date()) {
      return NextResponse.json({ error: "Geçersiz veya süresi dolmuş bağlantı" }, { status: 404 });
    }

    const participant = reviewer.participants[0];
    if (!participant) return NextResponse.json({ error: "Değerlendirme bulunamadı" }, { status: 404 });

    // Mock questions if template not found or use default
    const questions = [
      { id: "q1", category: "İletişim", question: "Çalışanın ekip içi iletişimi ve nezaketi nasıldır?", description: "Açık sözlülük ve dinleme becerileri dahil." },
      { id: "q2", category: "Teknik", question: "Çalışanın işindeki teknik yetkinliği beklentileri karşılıyor mu?", description: "Hata payı ve hız bazlı değerlendirme." },
      { id: "q3", category: "Güven", question: "Çalışana kritik işlerde ne kadar güvenirsiniz?", description: "Sorumluluk bilinci ve teslimat kalitesi." }
    ];

    return NextResponse.json({
      evaluateeName: `${participant.evaluatee.firstName} ${participant.evaluatee.lastName}`,
      evaluatorName: `${reviewer.firstName} ${reviewer.lastName}`,
      relationship: participant.relationship,
      companyName: reviewer.tenant.name,
      questions
    });
  } catch (error) {
    console.error("External Portal GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const data = await req.json();
  const { token, responses } = data;

  try {
    const reviewer = await prisma.externalReviewer.findUnique({
      where: { token },
      include: { participants: true }
    });

    if (!reviewer || reviewer.expiresAt < new Date()) {
      return NextResponse.json({ error: "Bağlantı geçersiz" }, { status: 404 });
    }

    const participant = reviewer.participants[0];
    
    // Save responses
    const responsePromises = Object.entries(responses).map(([qId, r]: any) => {
      return prisma.evalResponse.create({
        data: {
          tenantId: reviewer.tenantId,
          participantId: participant.id,
          questionId: qId,
          score: r.score,
          comment: r.comment
        }
      });
    });

    await Promise.all(responsePromises);

    // Update participant status
    await prisma.evalParticipant.update({
      where: { id: participant.id },
      data: { status: "COMPLETED", completedAt: new Date() }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("External Portal POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
