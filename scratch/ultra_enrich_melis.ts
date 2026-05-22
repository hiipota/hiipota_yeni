import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const melisEmail = 'melis.yilmaz@teknopark.com';
  
  const melisEmp = await prisma.employee.findFirst({ where: { email: melisEmail } });
  const melisUser = await prisma.user.findFirst({ where: { email: melisEmail } });
  
  if (!melisEmp || !melisUser) {
    console.error("Melis not found!");
    return;
  }

  const tenantId = melisEmp.tenantId;

  // 1. İzinler - Her durum için 20 (Toplam 60)
  const leaveTypes = await prisma.leaveType.findMany({ where: { tenantId } });
  if (leaveTypes.length > 0) {
    const statuses = ['APPROVED', 'PENDING', 'REJECTED'];
    for (const status of statuses) {
      for (let i = 0; i < 20; i++) {
        await prisma.leaveRequest.create({
          data: {
            tenantId,
            employeeId: melisEmp.id,
            leaveTypeId: leaveTypes[i % leaveTypes.length].id,
            leaveTypeCode: leaveTypes[i % leaveTypes.length].code,
            startDate: new Date(2025, 1, 1 + i),
            endDate: new Date(2025, 1, 2 + i),
            workingDays: 1,
            status,
            reason: `${status} İzin Talebi - Örnek ${i + 1}`,
          }
        });
      }
    }
    console.log("İzinler: Aşama başına 20 (Toplam 60) oluşturuldu.");
  }

  // 2. Masraflar - Her durum için 20 (Toplam 60)
  const expStatuses = ['APPROVED', 'PENDING', 'REJECTED'];
  for (const status of expStatuses) {
    for (let i = 0; i < 20; i++) {
      await prisma.expense.create({
        data: {
          tenantId,
          employeeId: melisEmp.id,
          title: `${status} Masraf - Örnek ${i + 1}`,
          amount: 500 + (i * 20),
          currency: 'TRY',
          category: i % 2 === 0 ? 'Seyahat' : 'Yemek',
          status,
          createdAt: new Date(2026, 3, 1 + i),
        }
      });
    }
  }
  console.log("Masraflar: Aşama başına 20 (Toplam 60) oluşturuldu.");

  // 3. Destek Talepleri (Tickets) - Her durum için 20 (Toplam 40)
  const ticketStatuses = ['OPEN', 'RESOLVED'];
  const itTemplate = await prisma.ticketTemplate.findFirst({ where: { tenantId } });
  if (itTemplate) {
    for (const status of ticketStatuses) {
      for (let i = 0; i < 20; i++) {
        await prisma.ticket.create({
          data: {
            tenantId,
            templateId: itTemplate.id,
            requesterId: melisUser.id,
            subject: `${status} Destek Talebi ${i + 1}`,
            description: `Açıklama ${i + 1}`,
            priority: i % 2 === 0 ? 'HIGH' : 'MEDIUM',
            status,
            createdAt: new Date(2026, 3, 1 + i),
          }
        });
      }
    }
    console.log("Destek Talepleri: Aşama başına 20 (Toplam 40) oluşturuldu.");
  }

  // 4. Duyurular Okundu Bilgisi
  const announcements = await prisma.announcement.findMany({ where: { tenantId } });
  for (const ann of announcements) {
    await prisma.announcementLog.upsert({
      where: { id: `log-${ann.id}-${melisUser.id}` },
      update: { readAt: new Date() },
      create: {
        id: `log-${ann.id}-${melisUser.id}`,
        announcementId: ann.id,
        userId: melisUser.id,
        openedAt: new Date(),
        readAt: new Date()
      }
    });
  }
  console.log("Duyurular: Melis için okundu işaretlendi.");

  // 5. Aktiviteler - Format düzeltme
  await prisma.activity.deleteMany({ where: { userId: melisUser.id } });
  const actions = [
    "İzin Talebi Oluşturuldu",
    "Masraf Kaydı Eklendi",
    "Zimmet Teslim Alındı",
    "Performans Değerlendirmesi Tamamlandı",
    "Destek Talebi Açıldı"
  ];
  for (let i = 0; i < 50; i++) {
    await prisma.activity.create({
      data: {
        tenantId,
        userId: melisUser.id,
        type: 'ACTION',
        content: `Melis bir işlem gerçekleştirdi (${actions[i % actions.length]})`,
        createdAt: new Date(Date.now() - (i * 3600000)), // Her saat başı bir aktivite
      }
    });
  }
  console.log("Aktivite Akışı: 50 adet güncel formatta kayıt oluşturuldu.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
