import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const tenantId = session.user.tenantId;

    const categories = await prisma.trainingCategory.findMany({
      where: {
        OR: [
          { tenantId: null }, // Global eğitimler
          { tenantId: tenantId } // Şirkete özel eğitimler
        ]
      },
      include: {
        trainings: true
      }
    });

    return NextResponse.json(categories);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // Sadece Süper Admin veya Şirket Admin
    if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { action, name, categoryId, description, level, duration } = body;

    const tenantId = session.user.role === "SUPER_ADMIN" ? null : session.user.tenantId;

    if (action === "ADD_CATEGORY") {
      const category = await prisma.trainingCategory.create({
        data: {
          name,
          tenantId
        }
      });
      return NextResponse.json(category);
    } else if (action === "ADD_TRAINING") {
      const training = await prisma.trainingItem.create({
        data: {
          categoryId,
          name,
          description: description || "",
          level: level || "Orta Seviye",
          duration: duration || "1 Gün"
        }
      });
      return NextResponse.json(training);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { type, id, name, description, level, duration } = body;

    if (type === "CATEGORY") {
      const updated = await prisma.trainingCategory.update({
        where: { id },
        data: { name }
      });
      return NextResponse.json(updated);
    } else if (type === "TRAINING") {
      const updated = await prisma.trainingItem.update({
        where: { id },
        data: {
          name,
          description,
          level,
          duration
        }
      });
      return NextResponse.json(updated);
    }

    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
