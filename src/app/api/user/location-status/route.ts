import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  try {
    const { status } = await req.json();
    const normalizedStatus = status.toUpperCase(); // GRANTED, DENIED, ERROR

    await (prisma as any).user.update({
      where: { email: session.user.email },
      data: {
        lastLocationStatus: normalizedStatus,
        lastLocationAt: new Date()
      }
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
