
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import * as XLSX from "xlsx";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const tenantId = isSuperAdmin ? null : session.user.tenantId;

    const where: any = {};
    if (tenantId) where.tenantId = tenantId;
    
    // Fetch all employees
    const employees = await prisma.employee.findMany({
      where,
      include: { tenant: true }
    });

    if (employees.length === 0) {
      return NextResponse.json({ error: "No data to export" }, { status: 400 });
    }

    const exportData = employees.map((emp: any) => ({
      "Şirket": emp.tenant?.name || "-",
      "Ad": emp.firstName,
      "Soyad": emp.lastName,
      "E-posta": emp.email,
      "Departman": emp.department || "-",
      "Unvan": emp.title || "-",
      "Telefon": emp.phone || "-",
      "Durum": emp.employmentStatus
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Personel");
    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    await sendMail(
      session.user.email!,
      "Personel Listesi Export",
      `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Personel Listesi Dışa Aktarma</h2>
          <p>Talebiniz üzerine hazırlanan personel listesi aşağıdadır.</p>
          <div style="background: #f8fafc; padding: 15px; border-radius: 8px; border: 1px solid #e2e8f0; margin-top: 20px;">
            <p style="margin: 0; font-size: 14px; color: #64748b;">Not: Sistem simülasyon modunda olduğu için dosya eki yerine bu bilgilendirme mesajı gönderilmiştir.</p>
          </div>
        </div>
      `
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Export email error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
