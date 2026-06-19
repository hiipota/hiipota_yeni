import { DEFAULT_LEAVE_TYPE_CODE, LEGACY_LEAVE_CODE_ALIASES } from "@/lib/leave-type-catalog";

type LeaveTypeLike = { id: string; code: string; isActive?: boolean };

/** Yeni izin formu varsayılan tür: yıllık ücretli izin */
export function resolveDefaultLeaveTypeId(types: LeaveTypeLike[]): string {
  if (!types.length) return "";

  const active = types.filter((t) => t.isActive !== false);
  const list = active.length ? active : types;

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
