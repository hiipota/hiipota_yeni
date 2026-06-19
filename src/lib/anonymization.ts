import { prisma } from "./prisma";
import crypto from "crypto";

export async function anonymizeEmployee(employeeId: string, tenantId: string) {
  // 1. Rastgele bir hash oluştur
  const hash = crypto.randomBytes(8).toString('hex');
  const anonText = `ANON-${hash}`;

  // 2. Personel verilerini anonimleştir
  const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
  if (!employee) throw new Error("Employee not found");

  await prisma.employee.update({
    where: { id: employeeId },
    data: {
      firstName: "Anonim",
      lastName: "Kullanıcı",
      email: `${anonText}@anonymized.local`,
      phone: null,
      nationalId: null,
      address: null,
      emergencyContactName: null,
      emergencyContactPhone: null,
      photoUrl: null,
      // Status remains for history, but user is detached
      userId: null,
    }
  });

  // 3. Banka hesaplarını maskele veya sil
  await prisma.bankAccount.deleteMany({
    where: { employeeId }
  });

  // 4. Custom field değerlerini (kişisel veri olabilir) temizle
  await prisma.customFieldValue.deleteMany({
    where: { employeeId }
  });

  // 5. User kaydı ya devre dışı bırak (veya sil)
  if (employee.userId) {
    await prisma.user.update({
      where: { id: employee.userId },
      data: {
        username: `anon_${hash}`,
        email: `${anonText}@anonymized.local`,
        password: "deleted",
        isActive: false
      }
    });
  }

  // 6. İmha Logu Ekle
  await prisma.dataDestructionRecord.create({
    data: {
      tenantId,
      entityType: "Employee",
      entityId: employeeId,
      destructionType: "ANONYMIZED",
      performedBy: "SYSTEM_JOB",
      notes: "KVKK kapsamında tüm PII verileri anonimleştirildi ve ilişkili alt veriler temizlendi."
    }
  });

  return true;
}
