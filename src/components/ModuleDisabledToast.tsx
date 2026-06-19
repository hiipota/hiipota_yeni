"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { MODULE_DISABLED_LABELS } from "@/lib/module-route-guards";

export default function ModuleDisabledToast() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const shownRef = useRef<string | null>(null);

  useEffect(() => {
    const moduleId = searchParams.get("moduleDisabled");
    if (!moduleId || shownRef.current === moduleId) return;

    shownRef.current = moduleId;
    const label = MODULE_DISABLED_LABELS[moduleId] || moduleId;
    toast.info(`${label} modülü şirketiniz için aktif değil. Yöneticinize başvurun.`);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("moduleDisabled");
    const next = params.toString() ? `/panel?${params.toString()}` : "/panel";
    router.replace(next);
  }, [searchParams, router]);

  return null;
}
