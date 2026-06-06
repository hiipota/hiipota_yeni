import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logSystem } from "@/lib/system-logger";

/** GET /api/employees/[id] */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const employee = await prisma.employee.findUnique({
    where: { id: params.id },
    include: {
      tenant: { select: { name: true } },
      user: { select: { role: true } },
      firstManager: { select: { id: true, firstName: true, lastName: true } },
      reportingManager: { select: { id: true, firstName: true, lastName: true } },
      leaveApprover1: { select: { id: true, firstName: true, lastName: true } },
      leaveApprover2: { select: { id: true, firstName: true, lastName: true } },
      customFieldValues: { include: { definition: true } },
      documents: true,
      offboardingRecord: true,
      employmentHistories: true,
      subordinates1: { select: { id: true, firstName: true, lastName: true, title: true, department: true, photoUrl: true } },
      subordinates2: { select: { id: true, firstName: true, lastName: true, title: true, department: true, photoUrl: true } },
      leaveApprovals1: { select: { id: true, firstName: true, lastName: true, title: true, department: true, photoUrl: true } },
      leaveApprovals2: { select: { id: true, firstName: true, lastName: true, title: true, department: true, photoUrl: true } },
    },
  });

  if (!employee) return NextResponse.json({ error: "Personel bulunamadıı" }, { status: 404 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";

  // Süper Admin verilerine erişim kısıtlaması
  if (!isSuperAdmin && (employee.user as any)?.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "Bu verilere erişim yetkiniz yok." }, { status: 403 });
  }
  if (!isSuperAdmin && employee.tenantId !== session.user.tenantId) {
    return NextResponse.json({ error: "Erişim yetkisi yok" }, { status: 403 });
  }

  // Yetki Kontrolü: EMPLOYEE sadece kendi kaydını görebilir
  if (session.user.role === "EMPLOYEE" && employee.email !== session.user.email) {
    return NextResponse.json({ error: "Sadece kendi bilgilerinizi görebilirsiniz" }, { status: 403 });
  }

  // Özel alanları düzleştir
  const flat: any = { ...employee };
  employee.customFieldValues.forEach(cv => {
    const key = `custom_${cv.definition.name.toLowerCase().replace(/\s+/g, "_")}`;
    flat[key] = cv.value;
  });
  delete flat.customFieldValues;

  return NextResponse.json({ employee: flat });
}

/** PUT /api/employees/[id] */
export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const existing = await prisma.employee.findUnique({ where: { id: params.id } });
  if (!existing) return NextResponse.json({ error: "Personel bulunamadıı" }, { status: 404 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const canEdit = isSuperAdmin || session.user.role === "COMPANY_ADMIN" || session.user.role === "HR_ADMIN";

  if (!canEdit || (!isSuperAdmin && existing.tenantId !== session.user.tenantId)) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  const body = await req.json();
  
  // Tarihçe Kontrolü (Job History)
  const historyEntries = [];
  if (body.salary !== undefined) {
    const newSalary = body.salary ? parseFloat(String(body.salary)) : null;
    if (existing.salary !== newSalary) {
      historyEntries.push({ changeType: "SALARY", oldValue: String(existing.salary || ""), newValue: String(newSalary || "") });
    }
  }
  if (body.department !== undefined && existing.department !== body.department) {
    historyEntries.push({ changeType: "DEPARTMENT", oldValue: existing.department || "", newValue: body.department || "" });
  }
  if (body.title !== undefined && existing.title !== body.title) {
    historyEntries.push({ changeType: "POSITION", oldValue: existing.title || "", newValue: body.title || "" });
  }

  // Standart alan güncellemesi
  const updated = await prisma.employee.update({
    where: { id: params.id },
    data: {
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone || null,
      department: body.department || null,
      title: body.title || null,
      nationalId: body.nationalId || null,
      employmentStatus: body.employmentStatus,
      photoUrl: body.photoUrl || null,
      firstManagerId: body.firstManagerId || null,
      reportingManagerId: body.reportingManagerId || null,
      gender: body.gender || null,
      birthDate: body.birthDate ? new Date(body.birthDate) : null,
      address: body.address || null,
      bloodType: body.bloodType || null,
      emergencyName: body.emergencyName || null,
      emergencyPhone: body.emergencyPhone || null,
      educationLevel: body.educationLevel || null,
      hireDate: body.hireDate ? new Date(body.hireDate) : null,
      seniorityDate: body.seniorityDate ? new Date(body.seniorityDate) : null,
      terminationDate: body.terminationDate ? new Date(body.terminationDate) : null,
      contractType: body.contractType || null,
      workMode: body.workMode || null,
      hrNotes: body.hrNotes || null,
      salary: body.salary ? parseFloat(String(body.salary)) : null,
      iban: body.iban || null,
      leaveApprover1Id: body.leaveApprover1Id || null,
      leaveApprover2Id: body.leaveApprover2Id || null,
      qrDataConfigJson: body.qrDataConfigJson ? JSON.stringify(body.qrDataConfigJson) : undefined,
    },
    include: {
      tenant: { select: { name: true } },
      firstManager: { select: { id: true, firstName: true, lastName: true } },
      reportingManager: { select: { id: true, firstName: true, lastName: true } },
      leaveApprover1: { select: { id: true, firstName: true, lastName: true } },
      leaveApprover2: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  // Özel alanları güncelle
  const customEntries = Object.entries(body).filter(([key]) => key.startsWith("custom_"));
  for (const [key, value] of customEntries) {
    const fieldName = key.replace("custom_", "").replace(/_/g, " ");
    
    let def = await prisma.customFieldDefinition.findFirst({
      where: { tenantId: existing.tenantId, name: { equals: fieldName } }
    });

    if (!def) {
      def = await prisma.customFieldDefinition.create({
        data: { tenantId: existing.tenantId, name: fieldName, type: "TEXT" }
      });
    }

    // Değer var mı kontrol et
    const existingValue = await prisma.customFieldValue.findFirst({
      where: { employeeId: params.id, definitionId: def.id }
    });

    if (existingValue) {
      await prisma.customFieldValue.update({
        where: { id: existingValue.id },
        data: { value: String(value ?? "") }
      });
    } else if (value) {
      await prisma.customFieldValue.create({
        data: {
          employeeId: params.id,
          definitionId: def.id,
          value: String(value)
        }
      });
    }
  }

  // Tarihçe kayıtlarını veritabanına ekle
  if (historyEntries.length > 0) {
    await prisma.employeeJobHistory.createMany({
      data: historyEntries.map(entry => ({
        ...entry,
        employeeId: params.id,
        changedById: session.user.id
      }))
    });
  }

  // AUDIT LOG
  await logSystem({
    tenantId: updated.tenantId,
    userId: session.user.id,
    type: "AUDIT",
    level: "DETAILED",
    data: { action: "UPDATE_EMPLOYEE", employeeId: params.id, changes: body }
  });

  return NextResponse.json({ success: true, employee: updated });
}

/** DELETE /api/employees/[id] — Pasife al */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const isSuperAdmin = session.user.role === "SUPER_ADMIN";
  const isAdmin = session.user.role === "COMPANY_ADMIN";

  if (!isSuperAdmin && !isAdmin) {
    return NextResponse.json({ error: "Yetki yetersiz" }, { status: 403 });
  }

  const defaultChecklist = [
    { task: "BT Ekipman İadesi (Laptop, Telefon)", status: "PENDING" },
    { task: "Şirket Kredi Kartı İptali", status: "PENDING" },
    { task: "Kurumsal Mail ve Sistem Erişimlerinin Kapatılması", status: "PENDING" },
    { task: "Personel Kartı ve Anahtar Teslimi", status: "PENDING" },
    { task: "Çıkış Mülakatının Yapılması", status: "PENDING" }
  ];

  const updated = await prisma.employee.update({
    where: { id: params.id },
    data: { 
      employmentStatus: "PASSIVE",
      offboardingChecklist: JSON.stringify(defaultChecklist)
    },
  });

  // AUDIT LOG
  await logSystem({
    tenantId: updated.tenantId,
    userId: session.user.id,
    type: "AUDIT",
    level: "BASIC",
    data: { action: "PASSIVATE_EMPLOYEE", employeeId: params.id }
  });

  return NextResponse.json({ success: true, message: "Personel pasife alındı." });
}
