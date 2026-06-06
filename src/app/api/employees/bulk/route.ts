import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { sendMail } from "@/lib/mailer";
import { initializeOnboardingDocuments } from "@/lib/onboarding";

function parseDate(val: any): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  const str = String(val).trim();
  if (!str) return null;

  // Try standard YYYY-MM-DD
  let match = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (match) {
    return new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
  }

  // Try DD-MM-YYYY or DD.MM.YYYY
  match = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (match) {
    return new Date(parseInt(match[3]), parseInt(match[2]) - 1, parseInt(match[1]));
  }

  // Try timestamp / standard parse
  const parsed = Date.parse(str);
  if (!isNaN(parsed)) {
    return new Date(parsed);
  }

  // SheetJS Excel date serial number (e.g. 43101)
  const num = Number(str);
  if (!isNaN(num) && num > 10000 && num < 100000) {
    return new Date((num - 25569) * 86400 * 1000);
  }

  return null;
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"].includes(session.user.role)) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
    }

    const { employees, tenantId: bodyTenantId, confirmConflicts } = await req.json();
    const tenantId = bodyTenantId || session.user.tenantId;

    if (!tenantId || !Array.isArray(employees)) {
      return NextResponse.json({ error: "Geçersiz veri" }, { status: 400 });
    }

    // Check capacity limit before import
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: { maxEmployees: true, name: true, capacityWarningLimit: true, settingsJson: true }
    });

    const currentCount = await prisma.employee.count({
      where: { tenantId, employmentStatus: "ACTIVE" }
    });

    const maxEmployees = tenant?.maxEmployees || 50;

    const results = {
      success: 0, // Yeni eklenenler
      updated: 0, // Güncellenen Çakışmalar
      failed: 0,  // Hatalılar
      conflicts: [] as any[], // Çakışanlar
      errors: [] as any[]
    };

    for (const empData of employees) {
      try {
        // Temel zorunlu alan doğrulamaları
        if (!empData.firstName || !empData.lastName || !empData.email) {
          throw new Error("Ad, Soyad ve E-Posta zorunlu alanlardır.");
        }

        const fieldsToSet: any = { tenantId };

        const setIfDefined = (key: string, val: any, parser?: (v: any) => any) => {
          if (val !== undefined) {
            fieldsToSet[key] = val === "" ? null : (parser ? parser(val) : val);
          }
        };

        setIfDefined("firstName", empData.firstName, (v) => String(v).trim());
        setIfDefined("lastName", empData.lastName, (v) => String(v).trim());
        setIfDefined("email", empData.email, (v) => String(v).trim().toLowerCase());
        setIfDefined("phone", empData.phone, (v) => String(v).trim());
        setIfDefined("department", empData.department, (v) => String(v).trim());
        setIfDefined("title", empData.title, (v) => String(v).trim());
        setIfDefined("nationalId", empData.nationalId, (v) => String(v).trim());
        setIfDefined("gender", empData.gender, (v) => String(v).trim());
        setIfDefined("birthDate", empData.birthDate, parseDate);
        setIfDefined("address", empData.address, (v) => String(v).trim());
        setIfDefined("bloodType", empData.bloodType, (v) => String(v).trim());
        setIfDefined("emergencyName", empData.emergencyName, (v) => String(v).trim());
        setIfDefined("emergencyPhone", empData.emergencyPhone, (v) => String(v).trim());
        setIfDefined("educationLevel", empData.educationLevel, (v) => String(v).trim());
        setIfDefined("hireDate", empData.hireDate, parseDate);
        setIfDefined("seniorityDate", empData.seniorityDate, parseDate);
        setIfDefined("contractType", empData.contractType, (v) => String(v).trim());
        setIfDefined("salary", empData.salary, (v) => parseFloat(String(v).replace(/[^0-9.]/g, '')));
        setIfDefined("iban", empData.iban, (v) => String(v).trim());
        setIfDefined("extensionPhone", empData.extensionPhone, (v) => String(v).trim());
        setIfDefined("employmentStatus", empData.employmentStatus, (v) => String(v).trim());

        // Çakışma Kontrolü
        let existingEmployee = null;
        let conflictReason = "";

        // 1. TC Kimlik No ile kontrol
        if (fieldsToSet.nationalId) {
          existingEmployee = await prisma.employee.findFirst({
            where: {
              tenantId,
              nationalId: fieldsToSet.nationalId
            }
          });
          if (existingEmployee) {
            conflictReason = `TC Kimlik No Çakışması (${fieldsToSet.nationalId})`;
          }
        }

        // 2. Ad + Soyad + Doğum Tarihi ile kontrol
        if (!existingEmployee && fieldsToSet.firstName && fieldsToSet.lastName && fieldsToSet.birthDate) {
          existingEmployee = await prisma.employee.findFirst({
            where: {
              tenantId,
              firstName: { equals: fieldsToSet.firstName },
              lastName: { equals: fieldsToSet.lastName },
              birthDate: fieldsToSet.birthDate
            }
          });
          if (existingEmployee) {
            const formattedDate = fieldsToSet.birthDate.toLocaleDateString('tr-TR');
            conflictReason = `Ad, Soyad ve Doğum Tarihi Çakışması (${fieldsToSet.firstName} ${fieldsToSet.lastName} - ${formattedDate})`;
          }
        }

        // 3. E-posta ile kontrol
        if (!existingEmployee && fieldsToSet.email) {
          existingEmployee = await prisma.employee.findFirst({
            where: {
              email: fieldsToSet.email
            }
          });
          if (existingEmployee) {
            if (existingEmployee.tenantId === tenantId) {
              conflictReason = `E-posta Adresi Çakışması (${fieldsToSet.email})`;
            } else {
              conflictReason = `E-posta Başka Şirkette Kullanımda (${fieldsToSet.email})`;
            }
          }
        }

        if (existingEmployee) {
          if (confirmConflicts) {
            // Üzerine yazma onayı verilmiş
            if (existingEmployee.tenantId !== tenantId) {
              throw new Error(`E-posta (${fieldsToSet.email}) başka bir şirkette tanımlıdır, üzerine yazılamaz.`);
            }
            await prisma.employee.update({
              where: { id: existingEmployee.id },
              data: fieldsToSet
            });
            results.updated++;
          } else {
            // Çakışan listesine ekle
            results.conflicts.push({
              rowData: empData,
              existingEmployee: {
                id: existingEmployee.id,
                firstName: existingEmployee.firstName,
                lastName: existingEmployee.lastName,
                email: existingEmployee.email,
                nationalId: existingEmployee.nationalId,
                birthDate: existingEmployee.birthDate ? existingEmployee.birthDate.toISOString().split('T')[0] : null
              },
              conflictReason
            });
          }
        } else {
          // Yeni kayıt
          // Kapasite kontrolü (Yalnızca yeni kayıtlar için)
          if (currentCount + results.success >= maxEmployees) {
            throw new Error(`Şirket personel limiti (${maxEmployees}) aşılıyor.`);
          }

          // Sistem genelinde e-posta kontrolü
          if (fieldsToSet.email) {
            const emailInUse = await prisma.employee.findUnique({
              where: { email: fieldsToSet.email }
            });
            if (emailInUse) {
              throw new Error(`E-posta adresi (${fieldsToSet.email}) sistemde başka bir personel tarafından kullanılmaktadır.`);
            }
          }

          const newEmp = await prisma.employee.create({ data: fieldsToSet });
          results.success++;
          results.newEmployeeIds = results.newEmployeeIds || [];
          results.newEmployeeIds.push(newEmp.id);
        }

      } catch (err: any) {
        results.failed++;
        results.errors.push({ 
          email: empData.email || `${empData.firstName} ${empData.lastName}`, 
          error: err.message 
        });
      }
    }

    if (results.newEmployeeIds && results.newEmployeeIds.length > 0) {
      await initializeOnboardingDocuments(tenantId, results.newEmployeeIds);
    }

    // Kapasite uyarı limiti kontrolü
    const totalNewCount = currentCount + results.success;
    const usagePercent = (totalNewCount / maxEmployees) * 100;
    const warningLimit = tenant?.capacityWarningLimit ?? 85;

    let warningTriggered = false;
    if (usagePercent >= warningLimit) {
      warningTriggered = true;
      
      const tenantSettings = JSON.parse(tenant?.settingsJson || "{}");
      if (tenantSettings.capacityMailNotificationEnabled !== false) {
        const admins = await prisma.user.findMany({
          where: {
            tenantId,
            role: "COMPANY_ADMIN"
          },
          select: { email: true }
        });
        const adminEmails = admins.map(a => a.email).filter(Boolean);
        if (session.user.email && !adminEmails.includes(session.user.email)) {
          adminEmails.push(session.user.email);
        }
        if (adminEmails.length > 0) {
          const mailSubject = `Hiipota - Personel Kapasite Uyarısı (%${Math.round(usagePercent)})`;
          const mailBody = `
            <div style="font-family:sans-serif;color:#334155;line-height:1.6;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.05);">
              <div style="background:linear-gradient(135deg,#e11d48,#be123c);color:#ffffff;padding:24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;">Hiipota</h1>
                <p style="margin:4px 0 0;font-size:14px;opacity:0.9;">Kapasite Uyarı Bildirimi</p>
              </div>
              <div style="padding:24px;">
                <h2 style="margin:0 0 16px;font-size:18px;color:#1e293b;">Merhaba,</h2>
                <p><b>${tenant?.name}</b> şirketi için personel doluluk oranı belirlenen uyarı limitine ulaşmıştır veya bu limiti aşmıştır.</p>
                <div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:8px;padding:16px;margin:20px 0;">
                  <p style="margin:0 0 8px;"><strong>Mevcut Personel Sayısı:</strong> ${totalNewCount}</p>
                  <p style="margin:0 0 8px;"><strong>Maksimum Kapasite:</strong> ${maxEmployees}</p>
                  <p style="margin:0 0 8px;"><strong>Doluluk Oranı:</strong> %${Math.round(usagePercent)}</p>
                  <p style="margin:0;"><strong>Belirlenen Uyarı Limiti:</strong> %${warningLimit}</p>
                </div>
                <p style="font-size:13px;color:#64748b;">Yeni personel ekleyebilmek için lisans limitlerinizi artırmanız gerekebilir. Lütfen Sistem Yöneticinizle iletişime geçin.</p>
              </div>
              <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
                Bu e-posta otomatik olarak gönderilmiştir. Lütfen yanıtlamayınız.
              </div>
            </div>
          `;
          for (const email of adminEmails) {
            try {
              await sendMail(email, mailSubject, mailBody);
            } catch (err) {
              console.error(`Kapasite uyarı maili gönderilemedi (${email}):`, err);
            }
          }
        }
      }
    }

    await logActivity({
      tenantId,
      userId: session.user.id,
      type: "BULK_IMPORT",
      content: `${results.success} yeni personel eklendi, ${results.updated} personel güncellendi. ${results.failed} hata oluştu. Kapasite Doluluk Oranı: %${Math.round(usagePercent)}`,
    });

    return NextResponse.json({ 
      success: true, 
      results,
      warningTriggered,
      capacityInfo: {
        currentCount: totalNewCount,
        maxEmployees,
        usagePercent,
        warningLimit
      }
    });

  } catch (error: any) {
    console.error("Bulk import employees error:", error);
    return NextResponse.json({ error: "Aktarım tamamlanamadı", details: error.message }, { status: 500 });
  }
}