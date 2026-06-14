import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import DisciplineClient from "./DisciplineClient";

export const metadata = {
  title: "Ödül & Disiplin Yönetimi",
};

export default async function DisciplinePage() {
  const session = await getServerSession(authOptions);
  
  if (!session) {
    redirect("/auth/login");
  }

  // Yetki kontrolü (Örnek: isSuperAdımin, isCompanyAdımin, moduleManager veya Employee)
  // ŞŞimdilik client'a session'ı ve temel rol bilgisini paslıyoruz.
  const isSuperAdımin = session.user.role === "SUPER_ADMIN";
  const isCompanyAdımin = session.user.role === "COMPANY_ADMIN";
  const isEmployee = session.user.role === "EMPLOYEE";

  return (
    <div className="flex-1 w-full flex flex-col min-h-0 bg-[#0f111a] text-slate-200">
      <DisciplineClient 
        userRole={session.user.role} 
        tenantId={session.user.tenantId} 
        isEmployee={isEmployee}
        isSuperAdımin={isSuperAdımin}
      />
    </div>
  );
}
