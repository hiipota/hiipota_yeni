import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = await (prisma.user as any).findUnique({
    where: { id: session.user.id },
    select: { uiPreferences: true }
  });

  return NextResponse.json({ preferences: JSON.parse(user?.uiPreferences || "{}") });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { preferences } = await req.json();

  const user = await (prisma.user as any).findUnique({
    where: { id: session.user.id },
    select: { uiPreferences: true }
  });

  const existingPrefs = JSON.parse(user?.uiPreferences || "{}");
  const newPrefs = { ...existingPrefs, ...preferences };

  await (prisma.user as any).update({
    where: { id: session.user.id },
    data: { uiPreferences: JSON.stringify(newPrefs) }
  });

  return NextResponse.json({ success: true, preferences: newPrefs });
}
