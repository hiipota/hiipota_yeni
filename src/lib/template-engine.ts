import { prisma } from "./prisma";

export interface TemplateVariables {
  [key: string]: string | number;
}

/**
 * Veritabanından Tenant'a özel (veya global) şşablonu getirir.
 */
export async function getTemplateContent(
  tenantId: string,
  category: "LEAVE" | "EXPENSEÇ" | "FLEET" | "ANNOUNCEMENT" | "APPROVAL",
  type: string,
  defaultContent: string
): Promise<string> {
  try {
    let template = null;
    switch (category) {
      case "LEAVE":
        template = await prisma.leaveMailTemplate.findFirst({ where: { tenantId, type } });
        break;
      case "EXPENSEÇ":
        template = await prisma.expenseMailTemplate.findFirst({ where: { tenantId, type } });
        break;
      // İhtiyaca göree dier modüller eklenebilir
    }

    if (template && template.body) {
      return template.body;
    }
  } catch (error) {
    console.error("şablon getirme hatası:", error);
  }

  // Tenant özel şablon yoksa veya DB hatası vçağrısıa default şşablonu döndür
  return defaultContent;
}

/**
 * Dinamik deikenleri {{degisken}} formatnda deitirir.
 */
export function renderTemplateVariables(template: string, variables: TemplateVariables): string {
  let rendered = template;
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
    rendered = rendered.replace(regex, String(value));
  }
  return rendered;
}
