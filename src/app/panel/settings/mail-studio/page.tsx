"use client";

import MailTemplateStudio from "@/components/mail/MailTemplateStudio";

export default function MailStudioPage() {
  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto">
      <MailTemplateStudio title="Mail Stüdyosu" initialModule="leave" />
    </div>
  );
}
