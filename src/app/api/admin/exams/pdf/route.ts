import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import puppeteer from "puppeteer";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";


function tr2en(text: string) {
  return text
    .replace(/ğ/g, 'g').replace(/Ğ/g, 'G')
    .replace(/ü/g, 'u').replace(/Ü/g, 'U')
    .replace(/ş/g, 's').replace(/Ş/g, 'S')
    .replace(/ı/g, 'i').replace(/İ/g, 'I')
    .replace(/ö/g, 'o').replace(/Ö/g, 'O')
    .replace(/ç/g, 'c').replace(/Ç/g, 'C');
}

function maskName(fullName: string) {
  if (!fullName) return "A**** T*******U"; // Fallback
  return fullName.split(' ').map(part => {
    if (part.length <= 2) return part[0] + '*'.repeat(3);
    return part[0] + '*'.repeat(Math.max(3, part.length - 2)) + part[part.length - 1].toUpperCase();
  }).join(' ');
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return new NextResponse("Yetkisiz", { status: 401 });
    }

    const body = await req.json();
    const { typesToPrint, showCorrectAnswers, hideDifficulty, tenantId } = body;

    if (!typesToPrint || !Array.isArray(typesToPrint) || typesToPrint.length === 0) {
      return new NextResponse("Geçersiz veri", { status: 400 });
    }

    const targetTenantId = (session.user as any).role === "SUPER_ADMIN" ? tenantId : (session.user as any).tenantId;
    if (!targetTenantId) return new NextResponse("Tenant ID eksik", { status: 400 });
    const allQuestions = await prisma.examQuestion.findMany({
      where: { exam: { tenantId: targetTenantId } },
      include: {
        exam: {
          select: { title: true, type: true }
        }
      },
      orderBy: [
        { exam: { type: "asc" } },
        { orderNo: "asc" }
      ]
    });

    const getExamTypeName = (t: string) => {
      switch (t) {
        case "ENGLISH": return "İngilizce Dil Sınavı";
        case "GERMAN": return "Almanca Dil Sınavı";
        case "GENERAL_KNOWLEDGE": return "Genel Kültür Testi";
        case "GENERAL_ABILITY": return "Genel Yetenek Testi";
        case "GENERAL_ABILITY_SHORT": return "Genel Yetenek Testi (Kısa)";
        case "GENERAL_KNOWLEDGE_SHORT": return "Genel Kültür Testi (Kısa)";
        default: return t;
      }
    };

    const browser = await puppeteer.launch({
      headless: "new",
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const examPdfBuffers: { typeName: string, buffer: Uint8Array }[] = [];

    const now = new Date();
    const months = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
    const dateStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} saat ${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const maskedUser = maskName((session.user as any).name || (session.user as any).username || "");
    const todayStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

    for (const type of typesToPrint) {
      const examQuestions = allQuestions.filter(q => q.exam.type === type);
      if (examQuestions.length === 0) continue;
      
      const examTitle = getExamTypeName(type);
      const totalQ = examQuestions.length;

      const renderQuestion = (q: any) => {
        const opts = ["A", "B", "C", "D", "E"].filter(o => q["option"+o]).map(o => {
          const isCorrect = showCorrectAnswers && q.correctOption === o;
          const markStyle = isCorrect ? ' style="border:1.5px solid #2563eb; color:#2563eb; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; width:16px; height:16px; margin-right:2px;"' : '';
          const textStyle = isCorrect ? ' style="color:#2563eb; font-weight:900;"' : '';
          return `<span class="opt"${textStyle}><b${markStyle}>${o}</b>) ${q["option"+o]}</span>`;
        }).join("");

        const para = q.paragraphText
          ? `<div class="qp">${q.paragraphText.length > 150 ? q.paragraphText.substring(0,150)+'…' : q.paragraphText}</div>`
          : "";

        return `<div class="q" style="page-break-inside: avoid; margin-bottom: 20px;">
          ${para}
          <div class="qt" style="font-size:12px; margin: 8px 0;">
            <div style="font-weight:bold; float:left; margin-right:6px;">
              S.${q.orderNo})
              ${hideDifficulty ? "" : `<span style="color:#64748b; font-size:10px; font-weight:normal; margin-left:2px;">(${q.difficulty==="EASY"?"KOLAY":q.difficulty==="MEDIUM"?"ORTA":"ZOR"})</span>`}
            </div>
            ${q.questionText}
            <div style="clear:both;"></div>
          </div>
          <div class="qo" style="display:grid; grid-template-columns: 1fr 1fr; column-gap: 8px; row-gap: 6px;">${opts}</div>
        </div>`;
      };

      const htmlContent = `
      <!DOCTYPE html>
      <html lang="tr">
      <head>
      <meta charset="utf-8"/>
      <style>
      * { box-sizing: border-box; font-family: 'Segoe UI', sans-serif; }
      body { margin: 0; padding: 20px 40px; font-size: 11px; color: #1e293b; position: relative; min-height: 100vh; }
      .watermark {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-45deg);
        font-size: 160px;
        font-weight: 900;
        color: #e2e8f0; /* Solid light gray, no transparency, no blur */
        /* Removed text-shadow to prevent physical printer spooler crashes */
        z-index: -999;
        pointer-events: none;
        white-space: nowrap;
      }
      .page-break { page-break-after: always; }
      .cover { text-align: center; margin-top: 100px; }
      .cover h1 { font-size: 24px; margin-bottom: 10px; color: #0f172a; }
      .cover h2 { font-size: 18px; color: #475569; font-weight: normal; }
      .cover .m { margin-top: 20px; font-weight: bold; color: #64748b; }
      .kvkk { margin-top: 60px; text-align: left; font-size: 9px; color: #475569; }
      .kvkk h3 { font-size: 11px; color: #0f172a; margin-bottom: 10px; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
      .kvkk p { margin-bottom: 8px; line-height: 1.3; }
      .kvkk .at { font-weight: bold; margin-bottom: 2px; color: #334155; }
      .sig-box { margin-top: 40px; display: flex; justify-content: space-between; padding: 0 40px; }
      .sig-line { width: 150px; border-bottom: 1px solid #000; height: 30px; }
      .header-title { font-size: 14px; font-weight: bold; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-bottom: 20px; color: #0f172a; }
      .questions-container { column-count: 2; column-gap: 40px; column-rule: 1px solid #1e40af; }
      </style>
      </head>
      <body>
        <div class="watermark">HIIPOTA</div>
        <div class="cover page-break">
          <h1>SINAV SORU KİTAPÇIĞI</h1>
          <h2>${examTitle}</h2>

          <div class="m">${todayStr} &bull; ${totalQ} Soru &bull; Sınav Süresi: ${totalQ} Dakika</div>
          
          <div class="instructions" style="margin-top: 30px; text-align: left; padding: 15px; border: 1px solid #e2e8f0; border-radius: 6px; background-color: #f8fafc;">
            <h3 style="margin-top: 0; color: #0f172a; font-size: 13px;">📝 Sınav Yönergesi ve Kurallar</h3>
            <ul style="margin-bottom: 0; padding-left: 20px; font-size: 11px; line-height: 1.5; color: #334155;">
              <li>Bu sınav toplam <b>${totalQ}</b> sorudan oluxmaktadır.</li>
              <li>Sınav için ayrılan toplam süre <b>${totalQ}</b> dakikadır. Lütfen sürenizi verimli kullanınız.</li>
              <li>Sınavda <b>yanlış cevaplar doğru cevapları götürmemektedir</b>. Bu sebeple hiçbir soruyu boş bırakmamanız tavsiye edilir.</li>
              <li>Sınav süresince kopya çekmek, başka adaylarla iletişim kurmak veya dışarıdan yardım almak kesinlikle yasaktır ve tespiti halinde sınavınız iptal edilecektir.</li>
              <li>Tüm soruları dikkatlice okuyunuz ve en uygun seçeneği işaretleyiniz. Başarılar dileriz.</li>
            </ul>
          </div>

          <div class="kvkk">
            <h3>🛡️ KİŞİSEL VERİLERİN KORUNMASI AYDINLATMA METNİ</h3>
            <p>6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") uyarınca, veri sorumlusu sıfatıyla tarafımızca elde edilen kişisel verileriniz aşağıdaki şartlar dahilinde işlenebilecektir.</p>
            <p class="at">1. Kişisel Verilerin İşlenme Amacı</p>
            <p>Sınav kağıdınızda yer alan kimlik ve performans verileriniz; yetenek ölçümü, işe alım ve değerlendirme süreçlerinin yürütülmesi, kurum içi performans takibi ve insan kaynakları politikalarımızın uygulanması amacıyla KVKK'nın 5. ve 6. maddelerinde belirtilen şartlara uygun olarak işlenecektir.</p>
            <p class="at">2. İşlenen Kişisel Verilerin Kimlere ve Hangi Amaçla Aktarılabileceği</p>
            <p>Söz konusu kişisel verileriniz, yukarıda belirtilen amaçların gerçeklextirilmesi doğrultusunda yetkili kamu kurum ve kuruluxları ile şirketimizin ilgili departman yöneticilerine KVKK'nın 8. ve 9. maddeleri çerçevesinde aktarılabilecektir.</p>
            <p class="at">3. Kişisel Veri Toplamanın Yöntemi ve Hukuki Sebebi</p>
            <p>Kişisel verileriniz, bu sınav kitapçığı aracılığıyla fiziksel/dijital ortamda toplanmakta olup; KVKK Md. 5/2-c uyarınca "bir sözleşmenin kurulması veya ifasıyla doğrudan doğruya ilgili olması" ve Md. 5/2-f uyarınca "veri sorumlusunun meşru menfaatleri için veri işlenmesinin zorunlu olması" hukuki sebeplerine dayanarak işlenmektedir.</p>
            <p class="at">4. İlgili Kixinin Hakları</p>
            <p>KVKK'nın 11. maddesi kapsamında, kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, eksik/yanlış işlenmişse düzeltilmesini isteme ve kanuni şartlar oluştuğunda silinmesini talep etme haklarına sahipsiniz.</p>
            <p style="margin-top: 15px; font-style: italic; text-align: center; font-weight: bold; font-size: 10px; color: #0f172a;">Yukarıda yer alan aydınlatma metnini okudum, anladım ve sınav kurallarını kabul ediyorum.</p>
            <div class="sig-box">
              <div>Tarih / Saat <div class="sig-line"></div></div>
              <div>Ad / Soyad / İmza <div class="sig-line" style="width: 250px;"></div></div>
            </div>
          </div>
        </div>
        <div>
          <div class="header-title">${examTitle} - Soru Havuzu</div>
          <div class="questions-container">
            ${examQuestions.map(renderQuestion).join("\n")}
          </div>
        </div>
      </body>
      </html>
      `;

      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
      const pdfBuf = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '30px', bottom: '50px', left: '20px', right: '20px' },
        displayHeaderFooter: false
      });
      examPdfBuffers.push({ typeName: examTitle, buffer: pdfBuf });
      await page.close();
    }

    await browser.close();

    if (examPdfBuffers.length === 0) {
      return new NextResponse("Yazdırılacak soru bulunamadı", { status: 404 });
    }

    const crypto = await import('crypto');
    const traceId = crypto.randomBytes(8).toString('hex');
    const qrBuffer = await QRCode.toBuffer(traceId, { errorCorrectionLevel: 'M', margin: 1, scale: 2 });
    
    await prisma.examPrintLog.create({
      data: {
        tenantId: targetTenantId,
        traceId,
        printedByUserId: (session.user as any).id,
        examTypes: typesToPrint.join(","),
        ipAddress: req.headers.get("x-forwarded-for") || req.ip || "unknown"
      }
    });

    const mergedPdf = await PDFDocument.create();
    const font = await mergedPdf.embedFont(StandardFonts.Helvetica);
    const fontBold = await mergedPdf.embedFont(StandardFonts.HelveticaBold);
    const qrImage = await mergedPdf.embedPng(qrBuffer);
    const qrDims = qrImage.scale(1);

    let totalOverallPages = 0;
    const examPageCounts: number[] = [];
    
    const loadedPdfs = await Promise.all(examPdfBuffers.map(async (ep) => {
      const pdf = await PDFDocument.load(ep.buffer);
      const count = pdf.getPageCount();
      examPageCounts.push(count);
      totalOverallPages += count;
      return pdf;
    }));

    let currentOverallPage = 1;

    for (let i = 0; i < loadedPdfs.length; i++) {
      const srcPdf = loadedPdfs[i];
      const examName = examPdfBuffers[i].typeName;
      const examTotalPages = examPageCounts[i];
      const copiedPages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());

      for (let j = 0; j < copiedPages.length; j++) {
        const page = copiedPages[j];
        const { width, height } = page.getSize();
        
        page.drawText(tr2en(dateStr), {
          x: 30,
          y: height - 20,
          size: 8,
          font: font,
          color: rgb(0.3, 0.3, 0.3)
        });

        const titleText = "Hiipota Soru Bankasi";
        const titleWidth = fontBold.widthOfTextAtSize(titleText, 8);
        page.drawText(titleText, {
          x: width - 30 - titleWidth,
          y: height - 20,
          size: 8,
          font: fontBold,
          color: rgb(0.1, 0.1, 0.1)
        });

        const footerLeft = tr2en(`Her hakki saklidir. ${maskedUser}`);
        page.drawText(footerLeft, {
          x: 30,
          y: 20,
          size: 8,
          font: font,
          color: rgb(0.3, 0.3, 0.3)
        });

        const footerRight = tr2en(`${examName} ${j + 1}/${examTotalPages} , ${currentOverallPage}/${totalOverallPages}`);
        const rightWidth = fontBold.widthOfTextAtSize(footerRight, 8);
        page.drawText(footerRight, {
          x: width - 30 - rightWidth,
          y: 20,
          size: 8,
          font: fontBold,
          color: rgb(0.1, 0.1, 0.1)
        });

        
        
        const wmText = "HIIPOTA GUYVENL� SINAV";
        page.drawText(wmText, {
          x: width / 2 - fontBold.widthOfTextAtSize(wmText, 40) / 2,
          y: height / 2,
          size: 40,
          font: fontBold,
          color: rgb(0.95, 0.95, 0.95),
        });
        
        page.drawImage(qrImage, {
          x: width - 30 - qrDims.width,
          y: 28,
          width: qrDims.width,
          height: qrDims.height,
        });
        
        page.drawText(`Kod: ${traceId}`, {
          x: width - 30 - qrDims.width,
          y: 20,
          size: 6,
          font: font,
          color: rgb(0.3, 0.3, 0.3)
        });

        mergedPdf.addPage(page);

        currentOverallPage++;
      }
    }

    const finalPdfBytes = await mergedPdf.save();

    return new NextResponse(finalPdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'attachment; filename="SoruBankasi.pdf"'
      }
    });

  } catch (error: any) {
    console.error("PDF Generation Error:", error);
    return new NextResponse("Sunucu hatası: " + (error.message || String(error)) + "\nStack: " + error.stack, { status: 500 });
  }
}
