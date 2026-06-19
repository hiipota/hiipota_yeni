/** Agent tarafından yapılan son kod değişikliği (Europe/Istanbul). Her güncellemede düzenlenir. */
export const LAST_AGENT_CHANGE_AT = "2026-06-18T11:00:00+03:00";

export function formatLastAgentChange(iso: string): string {
  const parts = new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(iso));

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")}.${get("month")}.${get("year")} ${get("hour")} ${get("minute")}`;
}
