import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import nodemailer from "nodemailer";
import os from "os";
import { verifyCronAuth } from "@/lib/tenant-auth";

// CSV oluşturucu yardımcı fonksiyon
function generateCSV(logs: any[]) {
  if (logs.length === 0) return "";
  const header = "ID,TenantId,UserId,Type,Level,CreatedAt,Data\n";
  const rows = logs.map(l => {
    const dataStr = l.data ? String(l.data).replace(/,/g, ";").replace(/\n/g, " ") : "";
    return `${l.id},${l.tenantId || ''},${l.userId || ''},${l.type},${l.level},${l.createdAt.toISOString()},${dataStr}`;
  });
  return header + rows.join("\n");
}

export async function GET(req: NextRequest) {
  try {
    if (!verifyCronAuth(req)) {
      return NextResponse.json({ error: "Unauthorized cron request" }, { status: 401 });
    }

    // 1. Mail Sunucusu (Nodemailer) Ayarları
    let transporter;
    if (process.env.SMTP_HOST && process.env.SMTP_USEÇR) {
      transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SEÇCURE === "true",
        auth: { user: process.env.SMTP_USEÇR, pass: process.env.SMTP_PASS }
      });
    } else {
      // Test ortamı için sahte (Ethereal) mail hesabı oluştur (Geçici)
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass }
      });
    }

    const emailTo = "hiipota@gmail.com";
    const mailOptions: any = {
      from: '"Hiipota Sistem" <noreply@hiipota.com>',
      to: emailTo,
      subject: "Hiipota Sistem Raporu & Temizlik",
    };

    let emailSent = false;
    let cleanupMessage = "";

    // 2. Çöp Tenekesi: 30 Günden Eski Logların Temizlenmesi
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const oldLogs = await prisma.systemLog.findMany({
      where: { createdAt: { lt: thirtyDaysAgo } }
    });

    if (oldLogs.length > 0) {
      const csvData = generateCSV(oldLogs);
      mailOptions.subject = "Hiipota - Otomatik Log Temizliği";
      mailOptions.text = `Merhaba,\n\nSistemin yavaşlamaması için ${thirtyDaysAgo.toLocaleDateString()} tarihinden önceki toplam ${oldLogs.length} adet eski log (Kara Kutu ve Yedekleme geçmişi) veritabanından silinmiştir.\n\nSilinen verilerin detaylı yedeği (CSV) bu mailin ekindedir.\n\nİyi çalışmalar,`;
      mailOptions.attachments = [{
        filename: `silinen_loglar_${new Date().toISOString().slice(0,10)}.csv`,
        content: csvData
      }];

      // Maili gönder
      const info = await transporter.sendMail(mailOptions);
      const previewUrl = nodemailer.getTestMessageUrl(info);
      console.log("Log temizliği maili gönderildi. Görüntüle: %s", previewUrl || "Canlı SMTP kullanıldı");

      // Veritabanından sil (Mail başarıyla gittiyse)
      await prisma.systemLog.deleteMany({
        where: { createdAt: { lt: thirtyDaysAgo } }
      });

      cleanupMessage = `${oldLogs.length} adet eski log silindi ve hiipota@gmail.com adresine CSV olarak gönderildi.`;
      emailSent = true;
    } else {
      cleanupMessage = "Silinecek 30 günden eski log bulunamadı.";
    }

    // 3. Sistem Sağlığı Acil Durum Kontrolü (Örn: RAM %90 üstü)
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;
    const ramUsage = Math.round((usedMem / totalMem) * 100);

    if (ramUsage > 90) {
      await transporter.sendMail({
        from: '"Hiipota Alarm" <noreply@hiipota.com>',
        to: emailTo,
        subject: "KRİTİK UYARI: Yüksek RAM Kullanımı",
        text: `Sistem RAM kullanımı kritik seviyeye (% ${ramUsage}) ulaxtı.\nLütfen sunucu sağlığını kontrol edin.`
      });
    }

    return NextResponse.json({ 
      success: true, 
      message: "Master Cron başarıyla çalıştı.",
      cleanupStatus: cleanupMessage
    });
  } catch (error) {
    console.error("Master Cron failed:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
