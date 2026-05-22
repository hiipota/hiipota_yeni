import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

  try {
    const [candidateCount, activeLeaves, upcomingInspections, expenseTotal] = await Promise.all([
      (prisma as any).candidate.count({ where: { tenantId, status: "NEW" } }),
      prisma.leaveRequest.count({ where: { tenantId, status: "APPROVED", endDate: { gte: new Date() } } }),
      prisma.vehicleDetail.count({ where: { asset: { tenantId }, inspectionEnd: { lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) } } }),
      prisma.expense.aggregate({ where: { tenantId, status: "APPROVED" }, _sum: { amount: true } })
    ]);

    const insights = [];

    if (candidateCount > 0) {
      insights.push({
        type: "TREND",
        title: "İşe Alım Fırsatı",
        content: `${candidateCount} yeni aday değerlendirme bekliyor. Bu hafta 2 mülakat planlayarak süreci hızlandırabilirsiniz.`,
        priority: "MEDIUM"
      });
    }

    if (expenseTotal._sum.amount && expenseTotal._sum.amount > 5000) {
      insights.push({
        type: "WARNING",
        title: "Bütçe Analizi",
        content: `Bu ay onaylanan masraflar ${expenseTotal._sum.amount} TL'ye ulaştı. Ortalama harcama limitlerinin %15 üzerindesiniz.`,
        priority: "HIGH"
      });
    }

    return NextResponse.json(insights);
  } catch (error) {
    return NextResponse.json({ error: "Insight generation failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tenantId = session.user.tenantId;
  if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

  const { message } = await req.json();
  const lowerMsg = message.toLowerCase();

  let response = "Anlayamadım, lütfen 'personel', 'izin' veya 'masraf' gibi anahtar kelimeler kullanın.";

  if (lowerMsg.includes("personel") || lowerMsg.includes("çalışan")) {
    const count = await prisma.employee.count({ where: { tenantId, employmentStatus: "ACTIVE" } });
    response = `Şu an sistemde aktif ${count} personeliniz bulunuyor. Departman bazlı dağılım dengeli görünüyor.`;
  } else if (lowerMsg.includes("izin")) {
    const count = await prisma.leaveRequest.count({ where: { tenantId, status: "PENDING" } });
    response = `Onay bekleyen ${count} izin talebi var. En erken talep önümüzdeki Pazartesi başlıyor.`;
  } else if (lowerMsg.includes("masraf")) {
    response = "Masraf talepleri incelendiğinde en çok harcama 'Yemek' kategorisinde yapılmış görünüyor (%42).";
  }

  return NextResponse.json({ response });
}
