export const TOGGLEABLE_MODULE_ROUTES: { prefix: string; moduleId: string }[] = [
  { prefix: "/panel/onboarding/settings", moduleId: "onboarding_settings" },
  { prefix: "/panel/onboarding/tracking", moduleId: "onboarding_tracking" },
  { prefix: "/panel/performance/360", moduleId: "performance360" },
  { prefix: "/panel/performance", moduleId: "performance" },
  { prefix: "/panel/training-needs", moduleId: "training-needs" },
  { prefix: "/panel/announcements", moduleId: "announcements" },
  { prefix: "/panel/marketplace", moduleId: "marketplace" },
  { prefix: "/panel/onboarding", moduleId: "onboarding_tracking" },
  { prefix: "/panel/assets", moduleId: "assets" },
  { prefix: "/panel/expense", moduleId: "expense" },
  { prefix: "/panel/bank", moduleId: "bank" },
  { prefix: "/panel/compliance", moduleId: "compliance" },
  { prefix: "/panel/movements", moduleId: "movements" },
  { prefix: "/panel/overtime", moduleId: "overtime" },
  { prefix: "/panel/fleet", moduleId: "fleet" },
  { prefix: "/panel/projects", moduleId: "projects" },
  { prefix: "/panel/surveys", moduleId: "surveys" },
  { prefix: "/panel/crm", moduleId: "crm" },
  { prefix: "/panel/exams", moduleId: "exams" },
  { prefix: "/panel/procedures", moduleId: "procedures" },
  { prefix: "/panel/meetings", moduleId: "meetings" },
  { prefix: "/panel/game", moduleId: "game" },
  { prefix: "/panel/workflows", moduleId: "workflows" },
  { prefix: "/panel/cma", moduleId: "cma" },
  { prefix: "/panel/billing", moduleId: "billing" },
];

const SORTED_ROUTES = [...TOGGLEABLE_MODULE_ROUTES].sort(
  (a, b) => b.prefix.length - a.prefix.length
);

export function getDisabledModuleForPath(
  path: string,
  activeModules: string[]
): string | null {
  for (const { prefix, moduleId } of SORTED_ROUTES) {
    if (path.startsWith(prefix) && !activeModules.includes(moduleId)) {
      return moduleId;
    }
  }
  return null;
}

export const MODULE_DISABLED_LABELS: Record<string, string> = {
  announcements: "Duyurular",
  assets: "Zimmet Yönetimi",
  performance: "Performans",
  performance360: "360° Değerlendirme",
  marketplace: "Pazar Yeri",
  crm: "CRM",
  exams: "Sınav Modülü",
  expense: "Masraf Yönetimi",
  surveys: "Anketler",
  onboarding_settings: "Evrak Şablonları",
  onboarding_tracking: "Evrak Takibi",
  "training-needs": "Eğitim İhtiyaç Analizi",
};
