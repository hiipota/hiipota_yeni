import { sendModuleMail } from "@/lib/mail-studio/service";
import { triggerModuleMail } from "@/lib/mail-studio/trigger-service";

export type ModuleMailOptions = {
  forceRealSend?: boolean;
  bypassAutomation?: boolean;
  referenceId?: string;
  cc?: string;
};

/** Mail Stüdyosu şablonları + otomasyon kuralları ile modül bildirimi gönderir */
export async function sendModuleNotification(
  module: string,
  tenantId: string,
  type: string,
  recipient: string,
  variables: Record<string, string | number | undefined | null>,
  options?: ModuleMailOptions
) {
  if (options?.forceRealSend || options?.bypassAutomation) {
    return sendModuleMail(module, tenantId, type, recipient, variables, {
      forceRealSend: options.forceRealSend,
      referenceId: options.referenceId,
      cc: options.cc,
    });
  }

  return triggerModuleMail(module, tenantId, type, recipient, variables, {
    referenceId: options?.referenceId,
  });
}

/** API yanıtını bloklamadan mail dener; hata olursa loglar */
export function fireModuleMail(
  module: string,
  tenantId: string,
  type: string,
  recipient: string | null | undefined,
  variables: Record<string, string | number | undefined | null>,
  options?: ModuleMailOptions
) {
  if (!recipient || !recipient.includes("@")) return;
  void sendModuleNotification(module, tenantId, type, recipient, variables, options).catch(
    (err) => console.error(`[fireModuleMail] ${module}/${type} → ${recipient}`, err)
  );
}
