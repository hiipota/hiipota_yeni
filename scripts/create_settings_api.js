const fs = require('fs');
const path = require('path');

const apiDir = path.join(__dirname, '..', 'src', 'app', 'api', 'training-needs', 'settings');
if (!fs.existsSync(apiDir)){
  fs.mkdirSync(apiDir, { recursive: true });
}

const settingsRoute = `import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

const DEFAULT_TEMPLATES = [
  {
    type: "INVITATION",
    subject: "[Şirket Adı] Eğitim İhtiyaç Analizi Süreci Başladı",
    body: \`Merhaba {{Ad Soyad}},\\n\\n{{Dönem Adı}} kapsamındaki Eğitim İhtiyaç Analizi süreci başlamıştır.\\n\\nBu çalışma kapsamında; işinizde ihtiyaç duyduğunuz eğitimleri ve gelişim alanlarını sisteme girmeniz beklenmektedir.\\n\\nLütfen eğitim seçimlerinizi yaparken:\\n* iş süreçlerinizde yaşadığınız ihtiyaçları,\\n* gelişmek istediğiniz alanları,\\n* iş verimliliğinizi artıracağını düşündüğünüz eğitimleri\\nmümkün olduğunca detaylı açıklamalarla belirtiniz.\\n\\nPaylaşacağınız bilgiler, şirketimizin eğitim ve gelişim planlamalarında değerlendirilmek üzere kullanılacaktır.\\n\\nEğitim talepleri ve yönetici değerlendirmeleri; şirket öncelikleri, bütçe planlamaları, operasyonel uygunluk ve katılım yoğunluğu gibi kriterlerle birlikte değerlendirilecektir.\\n\\nBu nedenle yapılan talepler, ilgili eğitimin kesin planlanacağı anlamına gelmemektedir.\\n\\nSon Katılım Tarihi:\\n{{Bitiş Tarihi}}\\n\\nSisteme giriş:\\n{{Sistem Linki}}\\n\\nTeşekkür ederiz.\\nİnsan Kaynakları Departmanı\`
  },
  {
    type: "REMINDER",
    subject: "Eğitim İhtiyaç Analizi Hatırlatması",
    body: \`Merhaba {{Ad Soyad}},\\n\\nHenüz Eğitim İhtiyaç Analizi formunu tamamlamadığınız görülmektedir.\\n\\nKatılımınız, şirketimizin gelişim ve eğitim planlamaları açısından önemlidir.\\n\\nİşinizde ihtiyaç duyduğunuz gelişim alanlarını ve eğitim taleplerinizi sistem üzerinden paylaşmanız beklenmektedir.\\n\\nTüm talepler şirket öncelikleri ve planlamaları doğrultusunda değerlendirmeye alınacaktır.\\n\\nLütfen belirtilen süre içerisinde formunuzu tamamlayınız.\\n\\nTeşekkür ederiz.\`
  },
  {
    type: "APPROVAL",
    subject: "Personel Eğitim Değerlendirmesi Onayınızı Bekliyor",
    body: \`Merhaba {{Amir Ad Soyad}},\\n\\nSize bağlı personellerden birinin eğitim ihtiyaç analizi değerlendirmesi onayınızı beklemektedir.\\n\\nPersonelin gelişim ihtiyaçlarını değerlendirmeniz ve gerekli durumlarda kendi görüşlerinizi eklemeniz beklenmektedir.\\n\\nYapılan değerlendirmeler, şirket eğitim planlamalarında dikkate alınacaktır.\\n\\nEğitim talepleri nihai planlama sürecinde bütçe, operasyonel uygunluk ve şirket öncelikleri doğrultusunda ayrıca değerlendirilecektir.\\n\\nLütfen sisteme giriş yaparak değerlendirmenizi tamamlayınız.\`
  }
];

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

    if (!tenantId) return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });

    // Veritabanındaki şablonları çek
    const dbTemplates = await prisma.trainingNeedsMailTemplate.findMany({
      where: {
        OR: [
          { tenantId: null },
          { tenantId }
        ]
      }
    });

    // İlgili tenant için özelleştirilmiş şablonları ve eksik olanlar için varsayılanları eşleştir
    const result = DEFAULT_TEMPLATES.map(def => {
      const tenantTemplate = dbTemplates.find(t => t.tenantId === tenantId && t.type === def.type);
      const globalTemplate = dbTemplates.find(t => t.tenantId === null && t.type === def.type);

      return {
        type: def.type,
        subject: tenantTemplate?.subject || globalTemplate?.subject || def.subject,
        body: tenantTemplate?.body || globalTemplate?.body || def.body,
        isCustom: !!tenantTemplate
      };
    });

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { type, subject, body: templateBody, tenantId } = body;

    const activeTenantId = session.user.role === "SUPER_ADMIN" ? (tenantId || null) : session.user.tenantId;

    // Şablonu güncelle veya oluştur
    const template = await prisma.trainingNeedsMailTemplate.upsert({
      where: {
        tenantId_type: {
          tenantId: activeTenantId,
          type
        }
      },
      update: {
        subject,
        body: templateBody
      },
      create: {
        tenantId: activeTenantId,
        type,
        subject,
        body: templateBody
      }
    });

    // Audit Log
    await prisma.trainingNeedsAuditLog.create({
      data: {
        tenantId: session.user.tenantId || "",
        userId: session.user.id,
        action: "UPDATE_MAIL_TEMPLATE",
        details: JSON.stringify({ type, tenantId: activeTenantId })
      }
    });

    return NextResponse.json(template);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
`;

fs.writeFileSync(path.join(apiDir, 'route.ts'), settingsRoute);
console.log('Settings API Route code prepared!');
