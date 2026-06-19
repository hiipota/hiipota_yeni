import { TOGGLEABLE_MODULES } from "./menu-definitions";

export type ModulePackageId = "standard" | "pro" | "enterprise";

export type ModulePackage = {
  id: ModulePackageId;
  label: string;
  description: string;
  modules: string[];
};

const STANDARD_MODULES = [
  "surveys",
  "announcements",
  "assets",
  "expense",
  "overtime",
  "onboarding_settings",
  "onboarding_tracking",
];

const PRO_MODULES = [
  ...STANDARD_MODULES,
  "performance",
  "performance360",
  "movements",
  "fleet",
  "projects",
  "training-needs",
  "procedures",
  "meetings",
];

export const MODULE_PACKAGES: ModulePackage[] = [
  {
    id: "standard",
    label: "Standart",
    description: "Temel İK: anket, duyuru, zimmet, masraf, mesai, evrak",
    modules: STANDARD_MODULES,
  },
  {
    id: "pro",
    label: "Pro",
    description: "Standart + performans, 360°, hareket, filo, proje, eğitim",
    modules: PRO_MODULES,
  },
  {
    id: "enterprise",
    label: "Enterprise",
    description: "Tüm isteğe bağlı modüller",
    modules: TOGGLEABLE_MODULES.map((m) => m.id),
  },
];

export function resolvePackageModules(packageId: ModulePackageId): string[] {
  const pkg = MODULE_PACKAGES.find((p) => p.id === packageId);
  if (!pkg) return [];

  let modules = [...pkg.modules];
  if (modules.includes("performance360") && !modules.includes("performance")) {
    modules.push("performance");
  }
  return Array.from(new Set(modules));
}

export function packageLabel(packageId: string): string {
  return MODULE_PACKAGES.find((p) => p.id === packageId)?.label ?? packageId;
}
