/** İstemci + sunucu güvenli şablon değişken değiştirme (Prisma bağımlılığı yok) */

export function renderTemplateVariables(
  template: string,
  variables: Record<string, string | number>
): string {
  let rendered = template;
  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g");
    rendered = rendered.replace(regex, String(value));
  }
  return rendered;
}
