import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type"); // goals or reviews
  const tenantId = session.user.tenantId;

  try {
    if (type === "goals") {
      const goals = await prisma.performanceGoal.findMany({
        where: { 
          tenantId,
          ...(session.user.role === 'EMPLOYEE' ? { employee: { email: session.user.email as string } } : {})
        },
        select: {
          id: true,
          title: true,
          description: true,
          weight: true,
          progress: true,
          dueDate: true,
          status: true,
          employee: { select: { firstName: true, lastName: true } }
        },
        orderBy: { createdAt: 'desc' }
      });
      return NextResponse.json({ data: goals });
    }

    if (type === "reviews") {
      const reviews = await prisma.performanceReview.findMany({
        where: { 
          tenantId,
          ...(session.user.role === 'EMPLOYEE' ? { employee: { email: session.user.email as string } } : {})
        },
        select: {
          id: true,
          period: true,
          status: true,
          overallScore: true,
          feedback: true,
          employee: { select: { firstName: true, lastName: true } },
          reviewer: { select: { firstName: true, lastName: true } }
        },
        orderBy: { createdAt: 'desc' }
      });
      return NextResponse.json({ data: reviews });
    }

    // Default: Stats for dashboard
    const [goalCount, reviewCount, avgScore] = await Promise.all([
      prisma.performanceGoal.count({ where: { tenantId } }),
      prisma.performanceReview.count({ where: { tenantId, status: 'FINALIZED' } }),
      prisma.performanceReview.aggregate({
        where: { tenantId, status: 'FINALIZED' },
        _avg: { overallScore: true }
      })
    ]);

    return NextResponse.json({
      stats: {
        totalGoals: goalCount,
        finalizedReviews: reviewCount,
        averageScore: avgScore._avg.overallScore || 0
      }
    });

  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { type, ...data } = body;

    if (type === "goal") {
      const goal = await prisma.performanceGoal.create({
        data: {
          tenantId: session.user.tenantId,
          employeeId: data.employeeId,
          title: data.title,
          description: data.description,
          weight: parseInt(data.weight),
          dueDate: data.dueDate ? new Date(data.dueDate) : null,
          status: "ACTIVE"
        }
      });
      return NextResponse.json({ data: goal, success: true });
    }

    if (type === "review") {
      const review = await prisma.performanceReview.create({
        data: {
          tenantId: session.user.tenantId,
          employeeId: data.employeeId,
          reviewerId: data.reviewerId,
          period: data.period,
          status: "DRAFT"
        }
      });
      return NextResponse.json({ data: review, success: true });
    }

    return NextResponse.json({ error: "Geçersiz tip" }, { status: 400 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
