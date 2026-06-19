import { MENU_DEFINITIONS } from "./menu-definitions";
import { MODULE_KEY_ALIASES } from "./session-auth";

/** Ayar sayfası / kartı → modül anahtarı (null = her zaman görünür) */
export const SETTINGS_PATH_MODULES: Record<string, string> = {
  "/panel/overtime/settings": "overtime",
  "/panel/leave/settings": "leave",
  "/panel/expense/settings": "expense",
  "/panel/fleet/settings": "fleet",
  "/panel/projects/settings": "projects",
  "/panel/movements/settings": "movements",
  "/panel/onboarding/settings": "onboarding_settings",
  "/panel/performance/360/settings": "performance360",
  "/panel/announcements/settings": "announcements",
  "/panel/cma/ayarlar": "cma",
  "/panel/marketplace/admin": "marketplace",
  "/panel/employees/settings": "employees",
};

export function normalizeModuleId(id: string): string {
  return id.replace(/_/g, "-");
}

function moduleIdsMatch(activeId: string, targetId: string): boolean {
  if (normalizeModuleId(activeId) === normalizeModuleId(targetId)) return true;

  const aliasKeys = [targetId, normalizeModuleId(targetId)];
  for (const key of aliasKeys) {
    const aliases = MODULE_KEY_ALIASES[key] || [];
    if (aliases.some((a) => normalizeModuleId(activeId) === normalizeModuleId(a))) {
      return true;
    }
  }

  return false;
}

export function isModuleActiveForSettings(
  moduleId: string | null | undefined,
  activeModules: string[],
  isSuperAdmin: boolean
): boolean {
  if (isSuperAdmin) return true;
  if (!moduleId) return true;

  const def =
    MENU_DEFINITIONS[moduleId] ??
    MENU_DEFINITIONS[normalizeModuleId(moduleId)];

  if (def?.isCore) return true;

  const target = normalizeModuleId(moduleId);
  return activeModules.some((m) => moduleIdsMatch(m, target));
}

export function moduleIdForSettingsPath(href: string): string | null {
  if (SETTINGS_PATH_MODULES[href]) return SETTINGS_PATH_MODULES[href];

  for (const [prefix, moduleId] of Object.entries(SETTINGS_PATH_MODULES)) {
    if (href.startsWith(prefix)) return moduleId;
  }

  return null;
}

export function isSettingsPathVisible(
  href: string,
  activeModules: string[],
  isSuperAdmin: boolean,
  explicitModuleId?: string | null
): boolean {
  const moduleId =
    explicitModuleId !== undefined
      ? explicitModuleId
      : moduleIdForSettingsPath(href);

  return isModuleActiveForSettings(moduleId, activeModules, isSuperAdmin);
}
