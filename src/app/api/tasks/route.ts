import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { notifyProjectTaskAssigned } from "@/lib/mail-studio/event-mail";
import { resolveUserEmail } from "@/lib/mail-studio/approval-mail";

async function notifyTaskAssignees(
  taskId: string,
  projeId: string,
  taskName: string,
  userIds: string[],
  dueDate?: Date | null
) {
  const proje = await prisma.proje.findUnique({
    where: { id: projeId },
    select: { proje_adi: true, sirket_id: true },
  });
  if (!proje) return;

  const dueStr = dueDate?.toLocaleDateString("tr-TR") || "";
  for (const uid of userIds) {
    const email = await resolveUserEmail(uid);
    if (!email) continue;
    const user = await prisma.user.findUnique({
      where: { id: uid },
      select: { firstName: true, lastName: true },
    });
    void notifyProjectTaskAssigned(proje.sirket_id, email, {
      taskId,
      taskName,
      projectName: proje.proje_adi,
      dueDate: dueStr,
      assigneeName: user ? `${user.firstName} ${user.lastName}`.trim() : "",
    });
  }
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const projectId = searchParams.get("projectId");
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  // SUPER_ADMIN için tenantId opsiyonel, diğerleri için zorunlu (projectId yoksa)
  if (!tenantId && !projectId && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
  }

  try {
    const tasks = await prisma.gorev.findMany({
      where: {
        ...(tenantId ? { proje: { sirket_id: tenantId } } : {}),
        ...(projectId ? { proje_id: projectId } : {})
      },
      include: {
        atananlar: { include: { kullanici: { select: { id: true, firstName: true, lastName: true } } } },
        olusturan: { select: { id: true, firstName: true, lastName: true } },
        alt_gorevler: true,
        _count: { select: { yorumlar: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(tasks);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { gorev_adi, aciklama, proje_id, atanan_id, oncelik, bitis_tarihi, durum } = body;

    const task = await prisma.gorev.create({
      data: {
        gorev_adi,
        aciklama,
        proje_id,
        olusturan_id: session.user.id,
        durum: durum || "Yapılacak",
        oncelik: oncelik || "Orta",
        bitis_tarihi: bitis_tarihi ? new Date(bitis_tarihi) : null,
        atananlar: atanan_id ? {
          create: { kullanici_id: atanan_id }
        } : undefined
      }
    });

    if (atanan_id) {
      void notifyTaskAssignees(
        task.id,
        proje_id,
        gorev_adi,
        [atanan_id],
        bitis_tarihi ? new Date(bitis_tarihi) : null
      );
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { id, durum, tamamlanma_orani, atananlar } = body;

    const existing = await prisma.gorev.findUnique({
      where: { id },
      select: { gorev_adi: true, proje_id: true, bitis_tarihi: true },
    });

    const task = await prisma.gorev.update({
      where: { id },
      data: {
        durum,
        tamamlanma_orani,
        // Update assignees if provided
        ...(atananlar ? {
          atananlar: {
            deleteMany: {},
            create: atananlar.map((uid: string) => ({ kullanici_id: uid }))
          }
        } : {})
      }
    });

    if (atananlar?.length && existing) {
      void notifyTaskAssignees(
        id,
        existing.proje_id,
        existing.gorev_adi,
        atananlar,
        existing.bitis_tarihi
      );
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.gorev.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
