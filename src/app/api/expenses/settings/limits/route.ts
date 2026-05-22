import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const limits = await (prisma as any).expenseLimit.findMany({
      where: { tenantId: session.user.tenantId },
      orderBy: { category: 'asc' }
    });
    return NextResponse.json(limits);
  } catch (err) {
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await req.json();
    const { id, category, limitAmount, period } = body;

    const limit = await (prisma as any).expenseLimit.upsert({
      where: id ? { id } : {
        tenantId_category_period: {
            tenantId: session.user.tenantId,
            category,
            period
        }
      },
      update: { limitAmount, period },
      create: {
        tenantId: session.user.tenantId,
        category,
        limitAmount,
        period
      }
    });

    return NextResponse.json(limit);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}
