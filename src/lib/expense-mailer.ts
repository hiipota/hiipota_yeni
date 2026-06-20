import { fireModuleMail } from "@/lib/mail-studio/module-mail";
import { buildApprovalMailVars, getCompanyName } from "@/lib/mail-studio/approval-mail";

/** @deprecated Mail Stüdyosu sendModuleNotification kullanın */
export async function sendExpenseNotification(
  tenantId: string,
  type: string,
  replacements: Record<string, string>,
  to: string
) {
  const typeMap: Record<string, string> = {
    EXPENSE_APPROVED: "APPROVED",
    EXPENSE_REJECTED: "REQUEST_REJECTED",
  };
  const companyName = await getCompanyName(tenantId);
  const vars = buildApprovalMailVars({
    companyName,
    employee: {
      firstName: replacements.EMPLOYEE_NAME?.split(" ")[0] || "",
      lastName: replacements.EMPLOYEE_NAME?.split(" ").slice(1).join(" ") || "",
    },
    manager: {
      firstName: replacements.MANAGER_NAME?.split(" ")[0] || "",
      lastName: replacements.MANAGER_NAME?.split(" ").slice(1).join(" ") || "",
    },
    referenceNo: "EXP-LEGACY",
    details: `${replacements.TITLE || "Masraf"} — ${replacements.AMOUNT || ""}`,
    portalPath: "/panel/expense",
    extra: {
      amount: replacements.AMOUNT || "",
      currency: "TRY",
      expense_category: replacements.CATEGORY || "",
    },
  });
  fireModuleMail("expense", tenantId, typeMap[type] || type, to, vars);
}
