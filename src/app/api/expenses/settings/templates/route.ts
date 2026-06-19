import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    // Fetch both global and tenant-specific templates
    const [globals, company] = await Promise.all([
        (prisma as any).expenseMailTemplate.findMany({ where: { tenantId: null } }),
        (prisma as any).expenseMailTemplate.findMany({ where: { tenantId: session.user.tenantId } })
    ]);

    // Merge: Company templates override globals of same type
    const merged = [...globals];
    company.forEach((ct: any) => {
        const idx = merged.findIndex(gt => gt.type === ct.type);
        if (idx > -1) {
            merged[idx] = ct;
        } else {
            merged.push(ct);
        }
    });

    return NextResponse.json(merged);
  } catch (err) {
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}

const MANAGE_ROLES = ["SUPER_ADMIN", "COMPANY_ADMIN", "HR_ADMIN"];

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const user = session.user as any;
  if (!MANAGE_ROLES.includes(user.role)) {
    return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { type, subject, body: content } = body;

    const template = await (prisma as any).expenseMailTemplate.upsert({
      where: {
        tenantId_type: {
            tenantId: session.user.tenantId,
            type
        }
      },
      update: { subject, body: content },
      create: {
        tenantId: session.user.tenantId,
        type,
        subject,
        body: content
      }
    });

    return NextResponse.json(template);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server Error" }, { status: 500 });
  }
}
