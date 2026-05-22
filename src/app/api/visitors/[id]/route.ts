import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const { id } = params;
  const body = await req.json();

  try {
    const visitor = await prisma.visitor.update({
      where: { id, tenantId: session.user.tenantId },
      data: {
        checkOut: body.action === "CHECKOUT" ? new Date() : undefined,
        status: body.action === "CHECKOUT" ? "OUTSIDE" : undefined,
        ...body.data
      }
    });

    return NextResponse.json(visitor);
  } catch (error) {
    console.error("Visitor PUT Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session?.user?.role || "")) {
    return NextResponse.json({ error: "Yetkisiz işlem" }, { status: 403 });
  }

  const { id } = params;

  try {
    await prisma.visitor.delete({
      where: { id, tenantId: session?.user?.tenantId as string }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Visitor DELETE Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
