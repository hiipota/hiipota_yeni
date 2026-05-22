import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const paramTenantId = searchParams.get("tenantId");
  let tenantId = session.user.tenantId;

  if (session.user.role === "SUPER_ADMIN" && paramTenantId) {
    tenantId = paramTenantId;
  }

  if (!tenantId) {
    return NextResponse.json({ error: "Tenant ID bulunamadı" }, { status: 400 });
  }

  const type = searchParams.get("type"); // "question" or "template"

  try {
    if (type === "question") {
      const questions = await prisma.evalQuestionTemplate.findMany({
        where: { tenantId },
        orderBy: { category: "asc" },
      });
      return NextResponse.json(questions);
    }

    const templates = await prisma.evalTemplate.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(templates);
  } catch (error) {
    console.error("360 Templates GET Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const data = await req.json();
  const { type, ...payload } = data;

  try {
    if (type === "question") {
      const question = await prisma.evalQuestionTemplate.create({
        data: {
          ...payload,
          tenantId,
        },
      });
      return NextResponse.json(question);
    }

    if (type === "template") {
      const template = await prisma.evalTemplate.create({
        data: {
          ...payload,
          tenantId,
          questions: JSON.stringify(payload.questions || []),
        },
      });
      return NextResponse.json(template);
    }

    return NextResponse.json({ error: "Geçersiz tip" }, { status: 400 });
  } catch (error) {
    console.error("360 Templates POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
