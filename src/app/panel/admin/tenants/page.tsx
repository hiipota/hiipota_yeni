import { redirect } from "next/navigation";

/** Eski şirket yönetimi URL'si — tek merkeze yönlendir */
export default function AdminTenantsRedirect({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const tab = searchParams.tab === "backups" ? "backups" : undefined;
  redirect(`/panel/settings/tenants${tab ? "?tab=backups" : ""}`);
}
