import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_EMPLOYEE_FIELDS, EmployeeFieldConfig } from "@/lib/employee-fields";
import { resolveScopedTenantId } from "@/lib/tenant-auth";
import * as XLSX from "xlsx";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });

    const scope = resolveScopedTenantId(session, req.nextUrl.searchParams.get("tenantId"));
    if (!scope.ok) {
      return NextResponse.json({ error: scope.error }, { status: scope.status });
    }
    const tenantId = scope.tenantId;

    // Tenant konfigürasyonunu al
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { employeeFieldsConfig: true }
    });

    let fieldsConfig: EmployeeFieldConfig[] = DEFAULT_EMPLOYEE_FIELDS;
    if (tenant?.employeeFieldsConfig) {
      try {
        const parsed = JSON.parse(tenant.employeeFieldsConfig);
        if (Array.isArray(parsed) && parsed.length > 0) {
          fieldsConfig = parsed;
        }
      } catch (e) {
        console.error("Parsed employeeFieldsConfig error:", e);
      }
    }

    // Alanları Zorunlu ve Opsiyonel olarak ayır (NOT_NEEDED olanları filtrele)
    const requiredFields = fieldsConfig
      .filter(f => f.required === "REQUIRED" && f.key !== "photo")
      .sort((a, b) => a.order - b.order);

    const optionalFields = fieldsConfig
      .filter(f => f.required === "OPTIONAL" && f.key !== "photo")
      .sort((a, b) => a.order - b.order);

    // Başlıkları oluştur (Zorunlular başta, Opsiyoneller sonda)
    const headers: string[] = [];
    const mapping: Record<string, string> = {};

    requiredFields.forEach(f => {
      const headerName = `${f.label} (Zorunlu)`;
      headers.push(headerName);
      mapping[headerName] = f.key;
    });

    optionalFields.forEach(f => {
      const headerName = `${f.label} (Opsiyonel)`;
      headers.push(headerName);
      mapping[headerName] = f.key;
    });

    // Özel Alanları (Custom Fields) da en sona opsiyonel ekleyelim
    const customFields = await prisma.customFieldDefinition.findMany({
      where: { tenantId }
    });

    customFields.forEach(cf => {
      const headerName = `${cf.name} (Özel Alan)`;
      headers.push(headerName);
      mapping[headerName] = `custom_${cf.id}`;
    });

    // Örnek satır oluştur
    const sampleRow: Record<string, any> = {};
    headers.forEach(h => {
      if (h.includes("Ad ") || h.includes("Adı")) sampleRow[h] = "Ahmet";
      else if (h.includes("Soyad")) sampleRow[h] = "Yılmaz";
      else if (h.includes("E-Posta") || h.includes("email") || h.includes("E-posta")) sampleRow[h] = "ahmet.yilmaz@ornek.com";
      else if (h.includes("TC ") || h.includes("Kimlik")) sampleRow[h] = "10000000000";
      else if (h.includes("Tarih")) sampleRow[h] = "1990-01-01";
      else if (h.includes("Telefon")) sampleRow[h] = "5551234567";
      else if (h.includes("Maaş")) sampleRow[h] = 30000;
      else if (h.includes("IBAN")) sampleRow[h] = "TR000000000000000000000000";
      else if (h.includes("Cinsiyet")) sampleRow[h] = "Erkek";
      else sampleRow[h] = "";
    });

    const worksheet = XLSX.utils.json_to_sheet([sampleRow]);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Personel Listesi");

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="personel_toplu_aktarim_sablonu.xlsx"',
      },
    });

  } catch (error: any) {
    console.error("Export employee template error:", error);
    return NextResponse.json({ error: "Şablon oluşturulamadı", details: error.message }, { status: 500 });
  }
}