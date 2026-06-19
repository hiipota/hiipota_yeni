import {
  DEFAULT_LEAVE_TYPE_CODE,
  LEAVE_TYPE_CATALOG,
  LEGACY_LEAVE_CODE_ALIASES,
} from "@/lib/leave-type-catalog";

type LeaveTypeLike = {
  id: string;
  code: string;
  name?: string;
  isActive?: boolean;
  gender?: string | null;
};

const SORT_ORDER = Object.fromEntries(
  LEAVE_TYPE_CATALOG.map((e) => [e.code, e.sortOrder])
);

/** Yeni izin formu varsayılan tür: yıllık ücretli izin */
export function resolveDefaultLeaveTypeId(types: LeaveTypeLike[]): string {
  const list = filterLeaveTypesByGender(types);
  if (!list.length) return "";

  const direct = list.find((t) => t.code === DEFAULT_LEAVE_TYPE_CODE);
  if (direct) return direct.id;

  for (const [legacy, canonical] of Object.entries(LEGACY_LEAVE_CODE_ALIASES)) {
    if (canonical !== DEFAULT_LEAVE_TYPE_CODE) continue;
    const match = list.find((t) => t.code === legacy);
    if (match) return match.id;
  }

  const annualLike = list.find(
    (t) =>
      t.code.includes("ANNUAL") ||
      t.code.includes("YILLIK") ||
      /yıllık/i.test(t.code)
  );
  if (annualLike) return annualLike.id;

  return list[0]?.id ?? "";
}

/** Cinsiyete özel izin türlerini filtreler (doğum, babalık, süt vb.) */
export function filterLeaveTypesByGender<T extends LeaveTypeLike>(
  types: T[],
  employeeGender?: string | null
): T[] {
  const active = types.filter((t) => t.isActive !== false);
  const base = active.length ? active : types;

  const filtered = employeeGender
    ? base.filter((t) => !t.gender || t.gender === employeeGender)
    : base;

  return sortLeaveTypesForDisplay(filtered);
}

export function sortLeaveTypesForDisplay<T extends LeaveTypeLike>(types: T[]): T[] {
  return [...types].sort((a, b) => {
    const ao = SORT_ORDER[a.code] ?? 999;
    const bo = SORT_ORDER[b.code] ?? 999;
    if (ao !== bo) return ao - bo;
    return (a.name ?? a.code).localeCompare(b.name ?? b.code, "tr");
  });
}

/** API tarafında cinsiyet uyumu */
export function isLeaveTypeAllowedForGender(
  leaveTypeGender: string | null | undefined,
  employeeGender: string | null | undefined
): boolean {
  if (!leaveTypeGender) return true;
  if (!employeeGender) return true;
  return leaveTypeGender === employeeGender;
}
