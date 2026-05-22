import { prisma } from "./prisma";

export async function logSystem({
  tenantId,
  userId,
  type = "DEBUG",
  level = "BASIC",
  data,
  sessionId = "system-process"
}: {
  tenantId?: string;
  userId?: string;
  type?: "DEBUG" | "AUDIT" | "ERROR";
  level?: "BASIC" | "DETAILED" | "FULL";
  data: any;
  sessionId?: string;
}) {
  try {
    let dataStr = typeof data === "string" ? data : JSON.stringify(data);
    // Mask sensitive data
    dataStr = dataStr.replace(/"password"\s*:\s*"[^"]+"/g, '"password":"***"');
    dataStr = dataStr.replace(/"token"\s*:\s*"[^"]+"/g, '"token":"***"');

    return await prisma.systemLog.create({
      data: {
        tenantId: tenantId || "system",
        userId: userId || "system",
        type,
        level,
        data: dataStr,
        sessionId,
      },
    });
  } catch (e) {
    console.error("Critical error while logging to DB:", e);
  }
}
