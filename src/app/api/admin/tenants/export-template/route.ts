import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const data = [
      {
        "Şirket Adı (Zorunlu)": "Örnek Teknoloji A.Ş.",
        "Admin Adı (Zorunlu)": "Ahmet",
        "Admin Soyadı (Zorunlu)": "Yılmaz",
        "Admin E-posta (Zorunlu)": "ahmet.yilmaz@ornek.com",
        "Geçici Şifre (Zorunlu)": "Ornek123!",
        "Maksimum Çalışan Limiti (Opsiyonel)": 100,
        "Lisans Bitiş Tarihi (Opsiyonel)": "2027-12-31",
        "Tema Rengi (Opsiyonel)": "#4f46e5",
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Şirketler");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="sirket_tanitim_sablonu.xlsx"',
      },
    });
  } catch (error: any) {
    console.error("Export template error:", error);
    return NextResponse.json({ error: "Şablon oluşturulamadı", details: error.message }, { status: 500 });
  }
}