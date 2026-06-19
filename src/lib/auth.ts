import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { logActivity } from "./activity";

import { resolveAuthorizedModules } from "./session-auth";

const sessionStatusCache = new Map<string, { status: string, expires: number }>();

async function loadUserAuthContext(userId: string) {
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      photoUrl: true,
      isAlsoEmployee: true,
      permissions: true,
      employee: { select: { id: true } },
      tenant: {
        select: {
          activeModules: true,
          idleTimeoutMinutes: true,
          twoFactorMode: true,
          moduleManagers: true,
        },
      },
    },
  });

  if (!dbUser) return null;

  const authorizedModules = resolveAuthorizedModules(
    dbUser.tenant?.moduleManagers,
    userId,
    dbUser.employee?.id
  );

  const examsPermission = await prisma.modulePermission.findFirst({
    where: { userId, module: "EXAMS" },
  });

  return {
    photoUrl:
      dbUser.photoUrl && dbUser.photoUrl.length < 1000 ? dbUser.photoUrl : null,
    isAlsoEmployee: dbUser.isAlsoEmployee,
    employeeId: dbUser.employee?.id || null,
    activeModules: dbUser.tenant?.activeModules || "[]",
    idleTimeoutMinutes: dbUser.tenant?.idleTimeoutMinutes || 15,
    twoFactorMode: dbUser.tenant?.twoFactorMode || "NONE",
    permissions: dbUser.permissions || "[]",
    authorizedModules: JSON.stringify(authorizedModules),
    hasExamsPermission: !!examsPermission,
  };
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === "development",
  session: {
    strategy: "jwt",
    maxAge: 180 * 24 * 60 * 60, // 180 days
  },
  pages: {
    signIn: "/", 
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "E-posta", type: "email" },
        password: { label: "Şifre", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("E-posta ve şifre gereklidir.");
        }

        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: credentials.email },
              { username: credentials.email }
            ]
          },
          include: { tenant: true },
        });

        if (!user || !user.passwordHash) {
          throw new Error("Kullanıcı bulunamadı.");
        }

        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash
        );

        if (!isPasswordValid) {
          throw new Error("Geçersiz şifre.");
        }

        return {
          id: user.id,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
          name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.username,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        const u = user as any;
        token.id = u.id;
        token.role = u.role;
        token.tenantId = u.tenantId;
        token.name = u.name;

        // FETCH ADDITIONAL DATA ONCE ON LOGIN
        try {
            const authContext = await loadUserAuthContext(u.id as string);
            if (authContext) {
                token.photoUrl = authContext.photoUrl;
                token.isAlsoEmployee = authContext.isAlsoEmployee;
                token.employeeId = authContext.employeeId;
                token.activeModules = authContext.activeModules;
                token.idleTimeoutMinutes = authContext.idleTimeoutMinutes;
                token.twoFactorMode = authContext.twoFactorMode;
                token.permissions = authContext.permissions;
                token.authorizedModules = authContext.authorizedModules;
                token.hasExamsPermission = authContext.hasExamsPermission;
            }
        } catch (e) {
            console.error("JWT user fetch error:", e);
        }

        // Create SessionLog with Safe Parameterized Query
        try {
          const logId = `sl_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
          await prisma.$executeRaw`
            INSERT INTO SessionLog (id, userId, tenantId, username, firstName, lastName, loginAt, lastSeenAt, status, lastModule, minutesActive)
            VALUES (${logId}, ${u.id}, ${u.tenantId || null}, ${u.email || 'unknown'}, ${u.name || 'User'}, '', datetime('now'), datetime('now'), 'ACTIVE', '/panel', 0)
          `;
          token.sessionLogId = logId;
        } catch (e) {
          // Fallback: Find most recent active session
          try {
            const existing: any[] = await prisma.$queryRaw`
              SELECT id FROM SessionLog 
              WHERE userId = ${u.id} AND status = 'ACTIVE' 
              ORDER BY loginAt DESC LIMIT 1
            `;
            if (existing[0]) token.sessionLogId = existing[0].id;
          } catch (innerError) {
            console.error("Session log fallback failed:", innerError);
          }
        }
      }
      if (trigger === "update" && token.id) {
        try {
          const authContext = await loadUserAuthContext(token.id as string);
          if (authContext) {
            token.permissions = authContext.permissions;
            token.authorizedModules = authContext.authorizedModules;
            token.hasExamsPermission = authContext.hasExamsPermission;
            token.activeModules = authContext.activeModules;
          }
        } catch (e) {
          console.error("JWT session refresh error:", e);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (!token || !session?.user) return session;

      const sUser = session.user as any;
      sUser.id = (token.id as string) || "";
      sUser.role = (token.role as string) || "USER";
      sUser.tenantId = token.tenantId as string;
      sUser.name = (token.name as string) || "";
      sUser.sessionLogId = token.sessionLogId as string;

      // Load cached DB user info from token instead of DB
      sUser.photoUrl = token.photoUrl;
      sUser.isAlsoEmployee = token.isAlsoEmployee;
      sUser.employeeId = token.employeeId;
      sUser.activeModules = token.activeModules || "[]";
      sUser.idleTimeoutMinutes = token.idleTimeoutMinutes || 15;
      sUser.twoFactorMode = token.twoFactorMode || "NONE";
      sUser.hasExamsPermission = token.hasExamsPermission;
      sUser.permissions = token.permissions || "[]";
      try {
        sUser.authorizedModules = token.authorizedModules
          ? JSON.parse(token.authorizedModules as string)
          : [];
      } catch {
        sUser.authorizedModules = [];
      }

      // KICK CHECK (With In-Memory Cache)
      if (token.sessionLogId) {
        try {
          const sid = token.sessionLogId as string;
          const now = Date.now();
          let status = 'ACTIVE';
          
          const cached = sessionStatusCache.get(sid);
          if (cached && cached.expires > now) {
            status = cached.status;
          } else {
            const logResult = await prisma.$queryRaw<{status: string}[]>`SELECT status FROM SessionLog WHERE id = ${sid}`;
            status = logResult[0]?.status || 'ACTIVE'; // If row is missing, assume ACTIVE to prevent lockouts
            sessionStatusCache.set(sid, { status, expires: now + 30000 }); // Cache for 30 seconds
            
            if (sessionStatusCache.size > 1000) {
              for (const [key, val] of sessionStatusCache.entries()) {
                if (val.expires <= now) sessionStatusCache.delete(key);
              }
            }
          }

          if (status === 'PASSIVE') {
            return { ...session, user: null as any };
          }
        } catch (e) {
          console.error("Session kick check error:", e);
        }
      }

      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (!user?.id) return;
      
      try {
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date(), lastSeenAt: new Date(), lastLogoutAt: null }
        }).catch(() => {});

        const reqHeaders = await headers();
        const ip = reqHeaders.get("x-forwarded-for") || reqHeaders.get("x-real-ip") || "0.0.0.0";

        await logActivity({
          tenantId: (user as any).tenantId || "SYSTEM",
          userId: user.id,
          type: "LOGIN",
          category: "AUTH",
          content: "Sisteme giriş yapıldı.",
          ipAddress: ip,
          metadata: { method: "Credentials" }
        });
      } catch (e) {
        console.error("Sign-in event error:", e);
      }
    }
  }
};

