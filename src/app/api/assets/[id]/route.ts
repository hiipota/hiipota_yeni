import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { sendMail, assetAssignmentTemplate, assetPertTemplate } from "@/lib/mailer";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const { id } = params;
  const body = await req.json();

  try {
    const oldAsset = await prisma.asset.findUnique({
      where: { id },
      include: { tenant: true, employee: true }
    });

    if (!oldAsset) return NextResponse.json({ error: "Zimmet bulunamadı" }, { status: 404 });

    const isSuperAdmin = session.user.role === "SUPER_ADMIN";
    const tenantId = oldAsset.tenantId;

    // Güncelleme verisi
    const updateData: any = {
      name: body.name,
      brand: body.brand,
      model: body.model,
      category: body.category,
      serialNumber: body.serialNumber,
      status: body.status,
      condition: body.condition,
      purchasePrice: body.purchasePrice,
      images: body.images ? JSON.stringify(body.images) : undefined,
      specifications: body.specifications,
      warrantyExpiry: body.warrantyExpiry ? new Date(body.warrantyExpiry) : null,
      nextMaintenance: body.nextMaintenance ? new Date(body.nextMaintenance) : null,
      costCenter: body.costCenter,
    };

    // ATAMA veya TRANSFER İŞLEMİ
    if (body.status === "ASSIGNED" && body.employeeId && body.employeeId !== oldAsset.employeeId) {
      const assignmentDate = body.assignedAt ? new Date(body.assignedAt) : new Date();
      updateData.employeeId = body.employeeId;
      updateData.assignedAt = assignmentDate;

      // 1. Varsa eski zimmeti kapat (Devir işlemi ise)
      await prisma.assetAssignment.updateMany({
        where: { assetId: id, returnedAt: null },
        data: { returnedAt: assignmentDate }
      });

      // 2. Yeni zimmet kaydı aç
      const assignment = await prisma.assetAssignment.create({
        data: {
          assetId: id,
          employeeId: body.employeeId,
          assignedAt: assignmentDate,
        },
        include: { employee: true }
      });

      // 3. Mail gönder (Atanan kişiye)
      if (assignment.employee?.email) {
        const smtp = JSON.parse(oldAsset.tenant.smtpSettings || "{}");
        await sendMail(
          assignment.employee.email,
          "Yeni Zimmet Ataması",
          assetAssignmentTemplate(oldAsset.name, assignment.employee.firstName + " " + assignment.employee.lastName, assignmentDate.toLocaleDateString('tr-TR'), body.condition || ""),
          smtp
        );
      }

      // Aktivite Log
      await logActivity({
        tenantId,
        userId: session.user.id,
        type: "ASSET_ASSIGNED",
        content: `${oldAsset.name} zimmeti ${assignment.employee.firstName} ${assignment.employee.lastName} personeline atandı.`,
        metadata: { id }
      });
    } 
    
    // İADE (AVAILABLE) veya PERT İŞLEMİ
    else if ((body.status === "AVAILABLE" || body.status === "PERT") && oldAsset.employeeId) {
      updateData.employeeId = null;
      updateData.assignedAt = null;
      if (body.status === "PERT") {
        updateData.pertReason = body.pertReason;
      }

      // 1. Mevcut zimmeti kapat
      await prisma.assetAssignment.updateMany({
        where: { assetId: id, returnedAt: null },
        data: { returnedAt: new Date() }
      });

      // 2. Bildirimler
      const smtp = JSON.parse(oldAsset.tenant.smtpSettings || "{}");
      const moduleMgrs = JSON.parse(oldAsset.tenant.moduleManagers || "{}");
      const assetMgrId = moduleMgrs.assets;

      if (body.status === "PERT") {
        // Pert maili (Admin ve Zimmet Sorumlusuna)
        const recipients: string[] = [];
        // Şirket Adminini bul
        const admins = await prisma.user.findMany({
          where: { tenantId, role: "COMPANY_ADMIN" },
          select: { email: true }
        });
        admins.forEach(a => a.email && recipients.push(a.email));
        
        // Zimmet sorumlularını bul
        if (assetMgrId) {
          const mgrIds = Array.isArray(assetMgrId) ? assetMgrId : [assetMgrId];
          const managers = await prisma.employee.findMany({
            where: { id: { in: mgrIds } },
            select: { email: true }
          });
          managers.forEach(mgr => {
            if (mgr?.email && !recipients.includes(mgr.email)) recipients.push(mgr.email);
          });
        }

        for (const email of recipients) {
          await sendMail(
            email,
            "Cihaz Pert Bildirimi",
            assetPertTemplate(oldAsset.name, body.pertReason, new Date().toLocaleDateString('tr-TR'), oldAsset.tenant.name),
            smtp
          );
        }
      }

      // Aktivite Log
      await logActivity({
        tenantId,
        userId: session.user.id,
        type: body.status === "PERT" ? "SYSTEM" : "ASSET_RETURNED",
        content: `${oldAsset.name} zimmeti ${body.status === "PERT" ? 'PERT edildi' : 'iade alındı'}.`,
        metadata: { id }
      });
    }

    const asset = await prisma.asset.update({
      where: { id },
      data: updateData,
      include: { employee: true }
    });

    return NextResponse.json({ success: true, asset });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: "Güncelleme başarısız: " + error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  try {
    await prisma.asset.delete({ where: { id: params.id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Silme başarısız" }, { status: 500 });
  }
}
