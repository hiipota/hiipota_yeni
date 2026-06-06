import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Sadece Süper Admin bu işlemi yapabilir" }, { status: 403 });
    }

    const { tenants, sendWelcomeEmail } = await req.json();

    if (!Array.isArray(tenants)) {
      return NextResponse.json({ error: "Geçersiz veri formatı" }, { status: 400 });
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as any[]
    };

    for (const tData of tenants) {
      const companyName = tData["Şirket Adı (Zorunlu)"];
      const adminFirstName = tData["Admin Adı (Zorunlu)"];
      const adminLastName = tData["Admin Soyadı (Zorunlu)"];
      const adminEmail = tData["Admin E-posta (Zorunlu)"];
      const adminPassword = tData["Geçici Şifre (Zorunlu)"];
      const maxEmployeesVal = tData["Maksimum Çalışan Limiti (Opsiyonel)"];
      const licenseEndVal = tData["Lisans Bitiş Tarihi (Opsiyonel)"];
      const themeColorVal = tData["Tema Rengi (Opsiyonel)"] || "#4f46e5";

      try {
        if (!companyName || !adminFirstName || !adminLastName || !adminEmail || !adminPassword) {
          throw new Error("Zorunlu alanlardan biri eksik.");
        }

        // Email check
        const existingUser = await prisma.user.findFirst({
          where: {
            OR: [
              { email: adminEmail },
              { username: adminEmail }
            ]
          }
        });
        if (existingUser) {
          throw new Error(`Bu e-posta adresi (${adminEmail}) zaten kullanımda.`);
        }

        const slug = companyName.toLowerCase()
          .replace(/[^a-z0-9ğüşöçı]/g, '-')
          .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's')
          .replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c')
          .replace(/-+/g, '-')
          .trim() + '-' + Date.now().toString().slice(-4);

        const hashedPassword = await bcrypt.hash(adminPassword, 10);
        const maxEmployees = maxEmployeesVal ? parseInt(maxEmployeesVal) : 50;
        const licenseEnd = licenseEndVal ? new Date(licenseEndVal) : null;

        await prisma.$transaction(async (tx) => {
          // 1. Create Tenant
          const tenant = await tx.tenant.create({
            data: {
              name: companyName,
              slug,
              maxEmployees,
              licenseEnd,
              themeColor: themeColorVal,
              isActive: true
            }
          });

          // 2. Create User
          const user = await tx.user.create({
            data: {
              tenantId: tenant.id,
              username: adminEmail,
              email: adminEmail,
              passwordHash: hashedPassword,
              role: "COMPANY_ADMIN",
            }
          });

          // 3. Create Employee linked to User
          await tx.employee.create({
            data: {
              tenantId: tenant.id,
              userId: user.id,
              firstName: adminFirstName,
              lastName: adminLastName,
              email: adminEmail,
              department: "Yönetim",
              title: "Şirket Yöneticisi",
              hireDate: new Date(),
              employmentStatus: "ACTIVE",
            }
          });
        });

        results.success++;

        // Send Email if checked
        if (sendWelcomeEmail) {
          const mailSubject = `Hiipota Sistemine Hoş Geldiniz - ${companyName}`;
          const mailBody = `
            <div style="font-family:sans-serif;color:#334155;line-height:1.6;max-width:600px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.05);">
              <div style="background:linear-gradient(135deg,#4f46e5,#3b82f6);color:#ffffff;padding:24px;text-align:center;">
                <h1 style="margin:0;font-size:24px;">Hiipota</h1>
                <p style="margin:4px 0 0;font-size:14px;opacity:0.9;">Yönetim Destek Sistemi</p>
              </div>
              <div style="padding:24px;">
                <h2 style="margin:0 0 16px;font-size:18px;color:#1e293b;">Merhaba Sayın ${adminFirstName} ${adminLastName},</h2>
                <p><b>${companyName}</b> şirketi için Hiipota sisteminde Şirket Yöneticisi hesabınız oluşturulmuştur.</p>
                <p>Sisteme erişmek için aşağıdaki geçici bilgileri kullanabilirsiniz:</p>
                <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:20px 0;">
                  <p style="margin:0 0 8px;"><strong>Giriş Adresi:</strong> <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/login" style="color:#4f46e5;text-decoration:none;font-weight:bold;">Sisteme Giriş Yap</a></p>
                  <p style="margin:0 0 8px;"><strong>Kullanıcı Adı:</strong> ${adminEmail}</p>
                  <p style="margin:0;"><strong>Geçici Şifre:</strong> ${adminPassword}</p>
                </div>
                <p style="font-size:13px;color:#64748b;">Güvenliğiniz için ilk girişinizde şifrenizi güncellemenizi öneririz.</p>
              </div>
              <div style="background:#f1f5f9;padding:16px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
                Bu e-posta otomatik olarak gönderilmiştir. Lütfen yanıtlamayınız.
              </div>
            </div>
          `;
          await sendMail(adminEmail, mailSubject, mailBody);
        }

      } catch (err: any) {
        results.failed++;
        results.errors.push({ company: companyName || adminEmail, error: err.message });
      }
    }

    return NextResponse.json({ success: true, results });
  } catch (error: any) {
    console.error("Bulk import tenants error:", error);
    return NextResponse.json({ error: "Şirketler aktarılamadı", details: error.message }, { status: 500 });
  }
}