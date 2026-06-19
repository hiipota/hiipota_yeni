"use client";

import { LAST_AGENT_CHANGE_AT, formatLastAgentChange } from "@/lib/last-agent-change";

export default function LastChangeStamp() {
  const stamp = formatLastAgentChange(LAST_AGENT_CHANGE_AT);

  return (
    <div
      className="fixed bottom-3 right-3 z-40 pointer-events-none select-none"
      aria-label={`Son kod değişikliği: ${stamp}`}
    >
      <p className="text-[10px] font-semibold text-slate-600/70 dark:text-slate-300/65 tracking-wide tabular-nums">
        {stamp}
      </p>
    </div>
  );
}
