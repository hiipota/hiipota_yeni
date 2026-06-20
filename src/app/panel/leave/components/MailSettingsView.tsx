"use client";

import { Suspense } from "react";
import MailTemplateStudio from "@/components/mail/MailTemplateStudio";
import { MailStudioScopeProvider } from "@/components/mail/mail-studio-scope";
import MailStudioScopeBar from "@/components/mail/MailStudioScopeBar";

function MailSettingsInner() {
  return (
    <div className="space-y-6">
      <MailStudioScopeBar />
      <MailTemplateStudio
        section="templates"
        initialModule="leave"
        title="İzin Mail Şablonları"
      />
    </div>
  );
}

export default function MailSettingsView() {
  return (
    <MailStudioScopeProvider>
      <Suspense fallback={<div className="py-8 text-center text-slate-400 text-sm">Yükleniyor…</div>}>
        <MailSettingsInner />
      </Suspense>
    </MailStudioScopeProvider>
  );
}
