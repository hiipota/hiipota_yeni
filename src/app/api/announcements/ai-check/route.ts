import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { content } = await request.json();
    if (!content) return NextResponse.json({ error: 'Content required' }, { status: 400 });

    const tenant = await prisma.tenant.findUnique({
      where: { id: session.user.tenantId }
    });

    const globalSettings = await prisma.globalSetting.findUnique({
      where: { id: 'current' }
    });

    // Determine which AI to use
    let aiEnabled = false;
    let apiKey = null;

    if (tenant?.useCompanyAi && tenant?.companyAiApiKey) {
      aiEnabled = true;
      apiKey = tenant.companyAiApiKey;
    } else if (tenant?.allowGlobalAi && globalSettings?.globalAiEnabled) {
      aiEnabled = true;
      apiKey = globalSettings.globalAiApiKey;
    }

    // AI logic simulation (In a real app, you'd call OpenAI/Google AI here)
    // For this task, we simulate the analysis based on content
    
    let score = "LOW";
    let summary = "İçerik kurumsal standartlara uygun ve yapıcı bir dil içeriyor. Güvenle yayımlanabilir.";

    const criticalWords = ["istifa", "grev", "boykot", "kriz", "zarar", "hata", "tehlike"];
    const hasCritical = criticalWords.some(w => content.toLowerCase().includes(w));

    if (hasCritical) {
      score = "VERY_HIGH";
      summary = "Kritik anahtar kelimeler tespit edildi. Bu içerik kurumsal risk taşıyabilir, yönetici onayı gereklidir.";
    } else if (content.length < 50) {
      score = "MEDIUM";
      summary = "İçerik bilgilendirme için biraz kısa görünüyor. Daha fazla detay eklemek etkileşimi artırabilir.";
    }

    return NextResponse.json({ 
      data: { 
        score, 
        summary,
        aiUsed: aiEnabled ? "CUSTOM_AI" : "SYSTEM_DEFAULT"
      } 
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
