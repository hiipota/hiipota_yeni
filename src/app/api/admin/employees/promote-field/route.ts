import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_EMPLOYEE_FIELDS } from "@/lib/employee-fields";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { field } = await req.json();

  // 1. Yeni alan konfigürasyonunu oluştur
  const newGlobalField = {
    key: `custom_${field.name.toLowerCase().replace(/\s+/g, "_")}`,
    label: field.name,
    type: field.type.toLowerCase(),
    required: "OPTIONAL",
    showOnEntry: true,
    description: `${field.name} alanı (Sistem genelinde eklenmiştir).`,
    order: 99 // En sona ekle
  };

  // 2. Tüm tenant'ları çek
  const tenants = await (prisma.tenant as any).findMany({
    select: { id: true, employeeFieldsConfig: true }
  });

  // 3. Her tenant'ın konfigürasyonunu güncelle
  const updates = tenants.map((tenant: any) => {
    let currentConfig = [];
    try {
      currentConfig = JSON.parse(tenant.employeeFieldsConfig || "[]");
      if (!Array.isArray(currentConfig) || currentConfig.length === 0) {
        currentConfig = [...DEFAULT_EMPLOYEE_FIELDS];
      }
    } catch (e) {
      currentConfig = [...DEFAULT_EMPLOYEE_FIELDS];
    }

    // Zaten var mı kontrol et
    if (!currentConfig.find(f => f.key === newGlobalField.key)) {
      currentConfig.push(newGlobalField);
    }

    return (prisma.tenant as any).update({
      where: { id: tenant.id },
      data: { employeeFieldsConfig: JSON.stringify(currentConfig) }
    });
  });

  await Promise.all(updates);

  return NextResponse.json({ success: true });
}
