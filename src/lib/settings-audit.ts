import { headers } from "next/headers";
import { logSystemEvent } from "./audit-logger";
import { buildAuditDetailsText } from "./settings-audit-labels";

const SENSITIVE_KEY = /password|secret|token|apikey|apiKey|authToken|iban/i;

function scrubChanges(data: Record<string, unknown>): Record<string, unknown> {
  const scrubbed: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    if (SENSITIVE_KEY.test(k)) {
      scrubbed[k] = "***";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      const nested: Record<string, unknown> = {};
      for (const [nk, nv] of Object.entries(v as Record<string, unknown>)) {
        nested[nk] = SENSITIVE_KEY.test(nk) ? "***" : nv;
      }
      scrubbed[k] = nested;
    } else {
      scrubbed[k] = v;
    }
  }
  return scrubbed;
}

export async function logSettingsChange(params: {
  tenantId: string;
  userId: string | null | undefined;
  area: string;
  summary: string;
  changes?: Record<string, unknown>;
  previousChanges?: Record<string, unknown>;
}) {
  try {
    const headersList = await headers();
    const ip = headersList.get("x-forwarded-for") || undefined;
    const changes = params.changes ? scrubChanges(params.changes) : undefined;
    const previousChanges = params.previousChanges
      ? scrubChanges(params.previousChanges)
      : undefined;
    const details = buildAuditDetailsText(
      params.summary,
      params.area,
      changes,
      previousChanges
    );

    await logSystemEvent(
      params.tenantId,
      params.userId ?? null,
      "SETTINGS_CHANGE",
      params.area,
      details,
      ip
    );
  } catch (error) {
    console.error("Settings audit log failed:", error);
  }
}
