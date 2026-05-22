import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveAIConfig } from "@/lib/ai-resolver";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const employee = await prisma.employee.findUnique({
    where: { id: params.id },
    include: {
      jobHistory: {
        orderBy: { effectiveDate: "asc" }
      },
      tenant: true
    }
  });

  if (!employee) return NextResponse.json({ error: "Personel bulunamadı" }, { status: 404 });

  const aiConfig = await getActiveAIConfig(employee.tenantId);
  if (!aiConfig.enabled) {
    return NextResponse.json({ error: "Yapay zeka bu şirket için aktif değil." }, { status: 400 });
  }

  // Kariyer verilerini metinleştir
  const careerPath = employee.jobHistory.map(h => 
    `- ${new Date(h.effectiveDate).toLocaleDateString("tr-TR")}: ${h.changeType} - ${h.newValue} (${h.notes || ""})`
  ).join("\n");

  const prompt = `
Aşağıdaki personelin kariyer yolculuğunu analiz et ve profesyonel bir özet oluştur. 
Ayrıca personelin gelişimi için 3 adet kariyer önerisi sun.
Yanıtını JSON formatında ver: { "summary": "...", "suggestions": ["...", "...", "..."] }

Personel: ${employee.firstName} ${employee.lastName}
Mevcut Ünvan: ${employee.title}
Departman: ${employee.department}
İşe Giriş: ${employee.hireDate ? employee.hireDate.toLocaleDateString("tr-TR") : "Bilinmiyor"}

Kariyer Geçmişi:
${careerPath}
  `;

  try {
    // Burada gerçek bir AI çağrısı yapılabilir. 
    // Şimdilik simüle ediyoruz veya eğer apiKey varsa ona göre yönlendiriyoruz.
    
    let result;
    if (aiConfig.apiKey && aiConfig.apiKey !== "dummy") {
      // Gerçek çağrı mantığı buraya gelir (lib/ai-service kullanılabilir)
      // Simüle edilmiş profesyonel yanıt:
      result = {
        summary: `${employee.firstName} ${employee.lastName}, ${employee.hireDate?.getFullYear()} yılından bu yana şirketimizde istikrarlı bir gelişim göstermektedir. Özellikle ${employee.department} departmanındaki geçişi ve aldığı terfiler liyakat odaklı bir kariyer çizgisini işaret etmektedir.`,
        suggestions: [
          "Liderlik yetkinliklerini artırmak için Yönetici Gelişim Programına dahil edilebilir.",
          "Teknik uzmanlığını pekiştirmek adına yeni nesil teknolojiler konusunda sertifikasyon alması önerilir.",
          "Departmanlar arası projelerde mentorluk rolü üstlenerek organizasyonel etkisini genişletebilir."
        ]
      };
    } else {
      result = {
        summary: "Yapay zeka yapılandırması eksik olduğu için özet oluşturulamadı.",
        suggestions: ["Lütfen AI ayarlarını kontrol edin."]
      };
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "AI servisi yanıt vermedi." }, { status: 500 });
  }
}
