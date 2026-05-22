import { prisma } from "./prisma";

export interface AIConfig {
  enabled: boolean;
  provider: string | null;
  apiKey: string | null;
  model: string | null;
  source: "COMPANY" | "GLOBAL" | "NONE";
}

export async function getActiveAIConfig(tenantId: string): Promise<AIConfig> {
  const [tenant, globalSetting] = await Promise.all([
    (prisma.tenant as any).findUnique({
      where: { id: tenantId },
      select: {
        aiAssistantEnabled: true,
        useCompanyAi: true,
        companyAiProvider: true,
        companyAiApiKey: true,
        companyAiModel: true,
        allowGlobalAi: true,
      }
    }),
    (prisma as any).globalSetting.findUnique({
      where: { id: "current" }
    })
  ]);

  const t = tenant as any;

  if (!t || !t.aiAssistantEnabled) {
    return { enabled: false, provider: null, apiKey: null, model: null, source: "NONE" };
  }

  // 1. Priority: Company's own AI
  if (t.useCompanyAi && t.companyAiApiKey) {
    return {
      enabled: true,
      provider: t.companyAiProvider,
      apiKey: t.companyAiApiKey,
      model: t.companyAiModel,
      source: "COMPANY"
    };
  }

  // 2. Fallback: Global AI (if allowed by Super Admin)
  if (t.allowGlobalAi && globalSetting?.globalAiEnabled && globalSetting?.globalAiApiKey) {
    return {
      enabled: true,
      provider: globalSetting.globalAiProvider,
      apiKey: globalSetting.globalAiApiKey,
      model: globalSetting.globalAiModel,
      source: "GLOBAL"
    };
  }

  // 3. AI is disabled
  return {
    enabled: false,
    provider: null,
    apiKey: null,
    model: null,
    source: "NONE"
  };
}
