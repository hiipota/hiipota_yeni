import { headers } from "next/headers";
import { logSystemEvent } from "./audit-logger";

const SENSITIVE_KEY = /password|secret|token|apikey|apiKey|authToken|iban/i;

function scrubValue(key: string, value: unknown): unknown {
  if (SENSITIVE_KEY.test(key)) return "***";
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = scrubValue(k, v);
    }
    return out;
  }
  return value;
}

export function sanitizeSettingsPayload(data: Record<string, unknown>): string {
  const scrubbed: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    scrubbed[k] = scrubValue(k, v);
  }
  return JSON.stringify(scrubbed).slice(0, 1800);
}

export async function logSettingsChange(params: {
  tenantId: string;
  userId: string | null | undefined;
  area: string;
  summary: string;
  changes?: Record<string, unknown>;
}) {
  try {
    const headersList = await headers();
    const ip = headersList.get("x-forwarded-for") || undefined;
    const details = params.changes
      ? `${params.summary} | ${sanitizeSettingsPayload(params.changes)}`
      : params.summary;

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
