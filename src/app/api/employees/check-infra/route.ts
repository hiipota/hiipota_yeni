import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession();
  if (!session?.user) return NextResponse.json({ smtpReady: false, smsReady: false });

  const tid = (session.user as any).tenantId;
  if (!tid) return NextResponse.json({ smtpReady: false, smsReady: false });

  const tenant = await prisma.tenant.findUnique({ where: { id: tid }, select: { smtpSettings: true, smsSettings: true } });
  if (!tenant) return NextResponse.json({ smtpReady: false, smsReady: false });

  let smtpReady = false, smsReady = false;
  try { const s = JSON.parse(tenant.smtpSettings); smtpReady = !!(s.host || s.apiKey); } catch {}
  try { const s = JSON.parse(tenant.smsSettings); smsReady = !!(s.apiKey || s.accountSid); } catch {}

  return NextResponse.json({ smtpReady, smsReady });
}
