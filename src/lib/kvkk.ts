import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

/**
 * KVKK/GDPR Uyumlu Veri Anonimleştirme (Data Anonymization)
 * Bu fonksiyon bir personelin kişisel verilerini geri döndürülemez şekilde maskeler,
 * ancak sistem raporlamalarının bozulmaması için istatistiksel verilerini korur.
 */
export async function anonymizeEmployee(employeeId: string, performedBy: string) {
  const employee = await prisma.employee.findUnique({ where: { id: employeeId } });
  if (!employee) throw new Error("Personel bulunamadı");

  const maskString = (str: string) => {
    if (!str) return str;
    return str.charAt(0) + "***";
  };

  const maskEmail = (email: string) => {
    if (!email || !email.includes('@')) return email;
    const parts = email.split('@');
    return `${parts[0].charAt(0)}***@${parts[1]}`;
  };

  // Anonimleştir
  await prisma.employee.update({
    where: { id: employeeId },
    data: {
      firstName: maskString(employee.firstName),
      lastName: maskString(employee.lastName),
      email: maskEmail(employee.email),
      phone: "*** *** ** **",
      nationalId: "***********",
      address: "Anonimleştirildi",
      emergencyName: "Anonim",
      emergencyPhone: "***",
      iban: "TR**********************",
      bloodType: "-",
      photoUrl: null,
      qrCodeData: null,
      qrDataConfigJson: "{}"
    }
  });

  // Destruction Record Log
  await prisma.dataDestructionRecord.create({
    data: {
      tenantId: employee.tenantId,
      entityType: "EMPLOYEE",
      entityId: employeeId,
      reason: "KVKK Unutulma Hakkı / Veri İmhası",
      performedBy: performedBy
    }
  });

  return { success: true, message: "Personel verileri başarıyla anonimleştirildi." };
}
