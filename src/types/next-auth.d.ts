import NextAuth, { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface User {
    id: string
    role: string
    tenantId: string | null
    passwordVerifiedAt: string | null
    activeModules?: string
    employeeId?: string
    needs2FA?: boolean
    twoFactorMode?: string
  }

  interface Session {
    user: {
      id: string
      role: string
      tenantId: string | null
      passwordVerifiedAt: string | null
      activeModules: string
      employeeId?: string
      needs2FA?: boolean
      twoFactorMode?: string
      permissions?: string
      authorizedModules?: string[]
      hasExamsPermission?: boolean
    } & DefaultSession["user"]
  }
}
