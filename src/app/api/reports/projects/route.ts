import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  if (!tenantId && session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
  }

  try {
    const projects = await prisma.proje.findMany({
      where: tenantId ? { sirket_id: tenantId } : {},
      include: {
        gorevler: {
          include: {
            zaman_kayitlari: true,
            atananlar: { include: { kullanici: true } }
          }
        }
      }
    });

    const report = projects.map((project: any) => {
      const totalTasks = project.gorevler.length;
      const completedTasks = project.gorevler.filter((t: any) => t.durum === "Tamamlandı").length;
      const delayedTasks = project.gorevler.filter((t: any) => t.bitis_tarihi && new Date(t.bitis_tarihi) < new Date() && t.durum !== "Tamamlandı").length;
      const totalTimeMinutes = project.gorevler.reduce((acc: number, task: any) => {
        return acc + task.zaman_kayitlari.reduce((tacc: number, entry: any) => tacc + entry.sure_dakika, 0);
      }, 0);

      return {
        id: project.id,
        proje_adi: project.proje_adi,
        totalTasks,
        completedTasks,
        delayedTasks,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        totalTimeMinutes
      };
    });

    return NextResponse.json(report);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
