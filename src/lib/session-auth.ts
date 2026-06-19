export const MODULE_KEY_ALIASES: Record<string, string[]> = {
  training_needs: ["training-needs"],
  "training-needs": ["training_needs"],
};

export function resolveAuthorizedModules(
  moduleManagersRaw: string | null | undefined,
  userId: string,
  employeeId: string | null | undefined
): string[] {
  const identityKeys = [userId, employeeId].filter(Boolean) as string[];
  const authorized = new Set<string>();

  try {
    const managers = JSON.parse(moduleManagersRaw || "{}");
    for (const [moduleKey, val] of Object.entries(managers)) {
      const ids = Array.isArray(val)
        ? val
        : typeof val === "string" && val
          ? [val]
          : [];

      if (ids.some((id) => identityKeys.includes(id))) {
        authorized.add(moduleKey);
        for (const alias of MODULE_KEY_ALIASES[moduleKey] || []) {
          authorized.add(alias);
        }
      }
    }
  } catch {
    // ignore malformed JSON
  }

  return Array.from(authorized);
}
