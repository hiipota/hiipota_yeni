import { redirect } from "next/navigation";

export default function MailStudioIndexPage() {
  redirect("/panel/settings/mail-studio/templates?tenantId=SYSTEM");
}
