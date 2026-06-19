import { prisma } from "./prisma";

export interface TemplateVariables {
  [key: string]: string | number;
}

/**
 * Veritabanından Tenant'a özel (veya global) şablonu getirir.
 */
export async function getTemplateContent(
  tenantId: string,
  category: "LEAVE" | "EXPENSE" | "FLEET" | "ANNOUNCEMENT" | "APPROVAL",
  type: string,
  defaultContent: string
): Promise<string> {
  try {
    let template = null;
    switch (category) {
      case "LEAVE":
        template = await prisma.leaveMailTemplate.findFirst({ where: { tenantId, type } });
        break;
      case "EXPENSE":
        template = await prisma.expenseMailTemplate.findFirst({ where: { tenantId, type } });
        break;
      // İhtiyaca göre diğer modüller eklenebilir
    }

    if (template && template.body) {
      return template.body;
    }
  } catch (error) {
    console.error("şablon getirme hatası:", error);
  }

  // Tenant özel şablon yoksa veya DB hatası ya default şablonu döndür
  return defaultContent;
}

/**
 * Dinamik değişkenleri {{degisken}} formatında değiştirir.
 */
export function renderTemplateVariables(template: string, variables: TemplateVariables): string {
  let rendered = template;
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
    rendered = rendered.replace(regex, String(value));
  }
  return rendered;
}
