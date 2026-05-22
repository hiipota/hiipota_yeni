import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const employee = await prisma.employee.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      tenantId: true,
      email: true,
      createdAt: true,
      hireDate: true,
    }
  });

  if (!employee) return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  if (!isSuperAdmin && employee.tenantId !== session.user.tenantId) {
    return NextResponse.json({ error: "Erişim yetkisi yok" }, { status: 403 });
  }

  // Yetki Kontrolü: EMPLOYEE sadece kendi kaydını görebilir
  if (session.user.role === "EMPLOYEE" && employee.email !== session.user.email) {
    return NextResponse.json({ error: "Sadece kendi bilgilerinizi görebilirsiniz" }, { status: 403 });
  }

  const jobHistory = await prisma.employeeJobHistory.findMany({
    where: { employeeId: params.id },
    include: {
      changedBy: { select: { firstName: true, lastName: true } }
    },
    orderBy: { effectiveDate: "desc" }
  });

  const timeline = [];

  // Sistem Hareketleri
  if (employee.createdAt) {
    timeline.push({
      id: "created",
      type: "SYSTEM",
      title: "Sisteme Giriş",
      description: "Personel kaydı oluşturuldu.",
      date: employee.createdAt,
      color: "bg-green-500",
    });
  }

  if (employee.hireDate) {
    timeline.push({
      id: "hired",
      type: "SYSTEM",
      title: "İşe Giriş",
      description: "Personel işbaşı yaptı.",
      date: employee.hireDate,
      color: "bg-blue-500",
    });
  }

  // Job History (Maaş, Departman, Unvan)
  jobHistory.forEach((history: any) => {
    let title = "";
    let description = "";
    let color = "bg-slate-400";

    switch (history.changeType) {
      case "SALARY":
        title = "Maaş Güncellemesi";
        description = `Maaş bilgisi güncellendi. (Eski: ${history.oldValue} -> Yeni: ${history.newValue})`;
        color = "bg-emerald-500";
        break;
      case "DEPARTMENT":
        title = "Departman Değişikliği";
        description = `Departman güncellendi. (Eski: ${history.oldValue || "Yok"} -> Yeni: ${history.newValue || "Yok"})`;
        color = "bg-indigo-500";
        break;
      case "POSITION":
        title = "Ünvan Değişikliği";
        description = `Ünvan güncellendi. (Eski: ${history.oldValue || "Yok"} -> Yeni: ${history.newValue || "Yok"})`;
        color = "bg-amber-500";
        break;
      default:
        title = "Kayıt Güncellemesi";
        description = `Bilgiler güncellendi.`;
        color = "bg-slate-500";
    }

    if (history.changedBy) {
      description += ` (${history.changedBy.firstName} ${history.changedBy.lastName} tarafından)`;
    }

    timeline.push({
      id: history.id,
      type: "HISTORY",
      title,
      description,
      date: history.effectiveDate,
      color,
      isTemporary: history.isTemporary,
      returnDate: history.returnDate,
      jobDescriptionOld: history.jobDescriptionOld,
      jobDescriptionNew: history.jobDescriptionNew,
    });
  });

  // Tarihe göre büyükten küçüğe sırala (en yeni en üstte)
  timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return NextResponse.json({ timeline });
}
