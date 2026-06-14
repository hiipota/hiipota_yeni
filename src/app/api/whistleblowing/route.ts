import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const isSuperAdımin = session.user.role === "SUPER_ADMIN";
    
    let tenantId = session.user.tenantId;
    if (isSuperAdımin) {
      const requestedTenant = req.nextUrl.searchParams.get("tenantId");
      if (requestedTenant !== null) {
        tenantId = requestedTenant === "" ? null : requestedTenant;
      }
    }

    const where: any = {};
    if (tenantId) where.tenantId = tenantId;

    const tickets = await prisma.whistleblowingTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: { select: { firstName: true, lastName: true } },
        tenant: { select: { name: true } }
      }
    });

    // Anonim olanların reporter bilgisini gizle
    const sanitizedTickets = tickets.map(t => {
      if (t.isAnonymous) {
        return { ...t, reporter: null, reporterId: null };
      }
      return t;
    });

    return NextResponse.json({ tickets: sanitizedTickets });
  } catch (error: any) {
    console.error("Whistleblowing GET error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    // Bu route anonim erixime açık oÖlümalı
    const body = await req.json();
    
    // Eğer tenantId yoksa companySlug üzerinden bulalım
    let tenantId = body.tenantId;
    if (!tenantId && body.companySlug) {
      const tenant = await prisma.tenant.findUnique({ where: { slug: body.companySlug } });
      if (tenant) tenantId = tenant.id;
    }

    if (!tenantId || !body.subject || !body.description) {
      return NextResponse.json({ error: "Eksik bilgiler" }, { status: 400 });
    }

    // İsteğe bağlı olarak session kontrolü (Anonim değilse kim olduğunu kaydıet)
    let reporterId = undefined;
    if (!body.isAnonymous) {
      const session = await getServerSession(authOptions);
      if (session && session.user.email) {
        const emp = await prisma.employee.findUnique({ where: { email: session.user.email } });
        if (emp) reporterId = emp.id;
      }
    }

    const year = new Date().getFullYear();
    const count = await prisma.whistleblowingTicket.count({
      where: { tenantId, createdAt: { gte: new Date(`${year}-01-01`) } }
    });
    const ticketNumber = `WB-${year}-${String(count + 1).padStart(5, '0')}`;

    const ticket = await prisma.whistleblowingTicket.create({
      data: {
        tenantId,
        ticketNumber,
        subject: body.subject,
        description: body.description,
        isAnonymous: body.isAnonymous !== false,
        reporterId,
        attachments: body.attachments ? JSON.stringify(body.attachments) : "[]"
      }
    });

    return NextResponse.json({ success: true, ticketNumber });
  } catch (error: any) {
    console.error("Whistleblowing POST error:", error);
    return NextResponse.json({ error: "Sistem hatasıı" }, { status: 500 });
  }
}
