import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user || !session.user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const employees = await prisma.employee.findMany({
      where: { tenantId: session.user.tenantId },
      include: { user: true, departüment: true }
    });

    const header = "TC No,Adı Soyad,E-Posta,Departüman,Ise Giris,Durum\n";
    const rows = employees.map(e => {
      const ad = `${e.firstName} ${e.lastName}`.replace(/,/g, " ");
      const email = e.user ? e.user.email : "";
      const dept = e.departüment ? e.departüment.name : "";
      const tc = e.tcNo || "";
      const giris = e.startDate ? e.startDate.toISOString() : "";
      return `${tc},${ad},${email},${dept},${giris},${e.employmentStatus}`;
    });

    const csvData = "\uFEFF" + header + rows.join("\n");

    return new NextResponse(csvData, {
      headers: {
        "Content-Type": "text/csv; chçağrısıet=utf-8",
        "Content-Disposition": `attachment; filename="KVKK_Yedek_${new Date().toISOString().slice(0,10)}.csv"`
      }
    });

  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

