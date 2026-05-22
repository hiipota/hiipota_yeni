export type Role = "SUPER_ADMIN" | "COMPANY_ADMIN" | "HR_ADMIN" | "EMPLOYEE";
export type Action = "VIEW" | "CREATE" | "UPDATE" | "DELETE" | "EXPORT";
export type Resource = "EMPLOYEES" | "ANNOUNCEMENTS" | "ASSETS" | "LOGS" | "SETTINGS";

export const PERMISSIONS: Record<Role, Record<Resource, Action[]>> = {
  SUPER_ADMIN: {
    EMPLOYEES: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
    ANNOUNCEMENTS: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
    ASSETS: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
    LOGS: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
    SETTINGS: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
  },
  COMPANY_ADMIN: {
    EMPLOYEES: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
    ANNOUNCEMENTS: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
    ASSETS: ["VIEW", "CREATE", "UPDATE", "DELETE", "EXPORT"],
    LOGS: ["VIEW", "EXPORT"],
    SETTINGS: ["VIEW", "UPDATE"],
  },
  HR_ADMIN: {
    EMPLOYEES: ["VIEW", "CREATE", "UPDATE", "EXPORT"],
    ANNOUNCEMENTS: ["VIEW", "CREATE", "UPDATE"],
    ASSETS: ["VIEW"],
    LOGS: ["VIEW"],
    SETTINGS: ["VIEW"],
  },
  EMPLOYEE: {
    EMPLOYEES: ["VIEW"],
    ANNOUNCEMENTS: ["VIEW"],
    ASSETS: ["VIEW"],
    LOGS: [],
    SETTINGS: [],
  },
};

export function hasPermission(role: string, resource: Resource, action: Action): boolean {
  if (!role || !PERMISSIONS[role as Role]) return false;
  return PERMISSIONS[role as Role][resource].includes(action);
}
