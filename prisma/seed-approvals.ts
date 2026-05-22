
// @ts-nocheck
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Approval data with realistic corporate standards...");
  try {
    const tenant = await prisma.tenant.findFirst();
    if (!tenant) {
      console.error("No tenant found!");
      return;
    }

    const tenantId = tenant.id;

    // 1. Employee: Melis Yılmaz (Teknopark)
    const melis = await prisma.employee.upsert({
      where: { email: "melis.yilmaz@teknopark.com" },
      update: {},
      create: {
        tenantId,
        firstName: "Melis",
        lastName: "Yılmaz",
        email: "melis.yilmaz@teknopark.com",
        department: "Teknopark AR-GE",
        title: "Kıdemli Yazılım Mühendisi",
        employmentStatus: "ACTIVE",
        phone: "+90 555 123 4567"
      }
    });

    // 2. Employee: Selin Aksoy (Manager for Melis)
    const selin = await prisma.employee.upsert({
      where: { email: "selin.aksoy@company.com" },
      update: {},
      create: {
        tenantId,
        firstName: "Selin",
        lastName: "Aksoy",
        email: "selin.aksoy@company.com",
        department: "Teknopark AR-GE",
        title: "Yazılım Müdürü",
        employmentStatus: "ACTIVE"
      }
    });

    // Link Melis to Selin
    await prisma.employee.update({
      where: { id: melis.id },
      data: { reportingManagerId: selin.id }
    });

    // 3. Standard Rejection Reasons
    const reasons = [
      { module: "LEAVE", reason: "Yıllık izin kotası yetersiz." },
      { module: "LEAVE", reason: "Departman doluluk oranı kritik seviyede." },
      { module: "EXPENSE", reason: "Hatalı veya eksik fiş/fatura görüntüsü." },
      { module: "EXPENSE", reason: "Harcama limiti aşılmış." },
      { module: "OVERTIME", reason: "Fazla mesai gerekçesi yetersiz bulundu." }
    ];

    for (const r of reasons) {
      await prisma.standardRejectionReason.create({
        data: { ...r, tenantId }
      });
    }

    // 4. Approval Mail Templates (Kurumsal Dil)
    const mailTemplates = [
      {
        type: "NEW_APPROVAL",
        subject: "Yeni Onay Talebi: {requester_name} - {request_type}",
        body: `
          <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 20px; background-color: #ffffff;">
            <div style="text-align: center; margin-bottom: 25px;">
              <h2 style="color: #4f46e5; margin: 0; font-style: italic; text-transform: uppercase; letter-spacing: 2px;">Merkezi Onay Konsolu</h2>
            </div>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">Sayın <strong>{approver_name}</strong>,</p>
            <p style="color: #475569; font-size: 16px; line-height: 1.6;">Aşağıda detayları belirtilen yeni bir onay talebi havuzunuza eklenmiştir:</p>
            <div style="background-color: #f8fafc; border: 1px solid #f1f5f9; padding: 20px; border-radius: 15px; margin: 25px 0;">
              <p style="margin: 5px 0; color: #64748b; font-size: 14px; text-transform: uppercase; font-weight: bold;">Talep Eden</p>
              <p style="margin: 0 0 15px 0; color: #1e293b; font-size: 18px; font-weight: bold;">{requester_name}</p>
              <p style="margin: 5px 0; color: #64748b; font-size: 14px; text-transform: uppercase; font-weight: bold;">Talep Türü</p>
              <p style="margin: 0 0 15px 0; color: #1e293b; font-size: 16px;">{request_type}</p>
              <p style="margin: 5px 0; color: #64748b; font-size: 14px; text-transform: uppercase; font-weight: bold;">Detaylar</p>
              <p style="margin: 0; color: #1e293b; font-size: 16px;">{request_details}</p>
            </div>
            <div style="text-align: center; margin-top: 30px;">
              <a href="{approval_url}" style="background-color: #4f46e5; color: #ffffff; padding: 15px 40px; text-decoration: none; border-radius: 12px; font-weight: bold; display: inline-block; box-shadow: 0 10px 15px -3px rgba(79, 70, 229, 0.3);">SİSTEME GİRİŞ YAP</a>
            </div>
            <hr style="border: none; border-top: 1px solid #f1f5f9; margin: 30px 0;">
            <p style="font-size: 12px; color: #94a3b8; text-align: center;">Bu e-posta <strong>Hiipota Kurumsal Yönetim Sistemi</strong> tarafından otomatik olarak oluşturulmuştur.</p>
          </div>
        `
      },
      {
        type: "POKE_NOTIFICATION",
        subject: "HATIRLATMA: Bekleyen Onay İşlemi - {request_type}",
        body: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #fee2e2; border-radius: 20px; background-color: #fffafb;">
            <h3 style="color: #b91c1c;">İşlem Bekliyor: {requester_name}</h3>
            <p>Sayın {approver_name}, {request_type} talebi hala onayınızı beklemektedir. Sürecin aksamaması için kontrol etmenizi rica ederiz.</p>
            <p style="font-size: 13px; color: #7f1d1d;"><i>Not: Bu bir nazik hatırlatmadır.</i></p>
          </div>
        `
      }
    ];

    for (const t of mailTemplates) {
      await prisma.approvalMailTemplate.upsert({
        where: { tenantId_type: { tenantId, type: t.type } },
        update: t,
        create: { ...t, tenantId }
      });
    }

    // 5. Create realistic pending requests for Melis
    const leaveType = await prisma.leaveType.findFirst({ where: { tenantId } }) || 
                      await prisma.leaveType.create({ data: { tenantId, name: "Yıllık İzin", defaultDays: 14 } });

    await prisma.leaveRequest.create({
      data: {
        tenantId,
        employeeId: melis.id,
        leaveTypeId: leaveType.id,
        leaveTypeCode: "ANNUAL",
        startDate: new Date(Date.now() + 86400000 * 5),
        endDate: new Date(Date.now() + 86400000 * 8),
        workingDays: 3,
        reason: "Yaz tatili planı",
        status: "PENDING",
        isCritical: true,
        approvals: {
          create: {
            tenantId,
            approverId: selin.id,
            status: "PENDING",
            approverOrder: 1
          }
        }
      }
    });

    await prisma.expense.create({
      data: {
        tenantId,
        employeeId: melis.id,
        title: "Teknopark AR-GE Sunucu Masrafı",
        category: "Teknoloji",
        amount: 4500,
        currency: "TRY",
        status: "PENDING",
        isCritical: false,
        ocrData: JSON.stringify({ totalAmount: 4500, date: "2026-05-10" })
      }
    });

    console.log("Seeding completed successfully!");
  } catch (error) {
    console.error("Error seeding data:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
