import { Suspense } from "react";
import MailStudioShell from "@/components/mail/MailStudioShell";

export default function MailStudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <Suspense fallback={<div className="py-12 text-center text-slate-400 text-sm">Yükleniyor…</div>}>
        <MailStudioShell>{children}</MailStudioShell>
      </Suspense>
    </div>
  );
}
