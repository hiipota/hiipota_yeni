"use client";

export const SESSION_MODULES_REFRESHED = "session-modules-refreshed";

/** Modül değişikliği sonrası JWT oturumunu ve menü bağlamını yeniler */
export async function refreshAuthSession(
  update: (data?: unknown) => Promise<unknown>
) {
  await update();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SESSION_MODULES_REFRESHED));
  }
}
