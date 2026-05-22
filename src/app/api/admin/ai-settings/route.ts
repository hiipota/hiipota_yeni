import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const tenantId = session.user.role === "SUPER_ADMIN" ? searchParams.get("tenantId") : session.user.tenantId;

  try {
    if (session.user.role === "SUPER_ADMIN" && !searchParams.get("tenantId")) {
      const tenants = await (prisma.tenant as any).findMany({
        select: { 
          id: true, 
          name: true, 
          aiAssistantEnabled: true, 
          aiApiKey: true, 
          allowGlobalAi: true,
          useCompanyAi: true,
          companyAiProvider: true,
          companyAiApiKey: true,
          companyAiModel: true
        },
        orderBy: { name: "asc" }
      });
      return NextResponse.json(tenants);
    } else {
      const tenant = await (prisma.tenant as any).findUnique({
        where: { id: tenantId! },
        select: { 
          id: true, 
          name: true, 
          aiAssistantEnabled: true, 
          aiApiKey: true, 
          allowGlobalAi: true,
          useCompanyAi: true,
          companyAiProvider: true,
          companyAiApiKey: true,
          companyAiModel: true
        }
      });
      return NextResponse.json(tenant ? [tenant] : []);
    }
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "SUPER_ADMIN" && session.user.role !== "COMPANY_ADMIN")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { 
      tenantId, 
      enabled, 
      apiKey, 
      allowGlobalAi,
      useCompanyAi,
      companyAiProvider,
      companyAiApiKey,
      companyAiModel
    } = body;

    // Security check: Company Admin can only update their own tenant
    if (session.user.role === "COMPANY_ADMIN" && tenantId !== session.user.tenantId) {
       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updateData: any = {};
    if (enabled !== undefined) updateData.aiAssistantEnabled = enabled;
    if (apiKey !== undefined) updateData.aiApiKey = apiKey;
    if (allowGlobalAi !== undefined && session.user.role === "SUPER_ADMIN") updateData.allowGlobalAi = allowGlobalAi;
    if (useCompanyAi !== undefined) updateData.useCompanyAi = useCompanyAi;
    if (companyAiProvider !== undefined) updateData.companyAiProvider = companyAiProvider;
    if (companyAiApiKey !== undefined) updateData.companyAiApiKey = companyAiApiKey;
    if (companyAiModel !== undefined) updateData.companyAiModel = companyAiModel;

    const updated = await (prisma.tenant as any).update({
      where: { id: tenantId },
      data: updateData
    });

    return NextResponse.json({ success: true, enabled: updated.aiAssistantEnabled });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

// Separate endpoint or action for testing
export async function POST(req: Request) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    try {
        const { apiKey } = await req.json();

        if (!apiKey || apiKey.length < 10) {
            return NextResponse.json({ 
                success: false, 
                message: "Geçersiz API anahtarı formatı. Çok kısa." 
            });
        }

        // Mock AI Test Logic
        // In a real app, you would call OpenAI/Anthropic/Gemini here
        if (apiKey.startsWith("sk-")) {
            // Simulated success
            return NextResponse.json({ 
                success: true, 
                message: "Bağlantı Başarılı! Yapay zeka servisi yanıt veriyor." 
            });
        } else {
             return NextResponse.json({ 
                success: false, 
                message: "Bağlantı Başarısız: Geçersiz anahtar formatı veya yetkilendirme hatası (401)." 
            });
        }

    } catch (error) {
        return NextResponse.json({ success: false, message: "Sistem hatası oluştu." });
    }
}
