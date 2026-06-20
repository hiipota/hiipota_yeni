import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getActiveAIConfig } from "@/lib/ai-resolver";
import crypto from "crypto";
import {
  mailOnRequestCreated,
  getCompanyName,
  resolveFirstManager,
} from "@/lib/mail-studio/approval-mail";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');
  const category = searchParams.get('category');
  const status = searchParams.get('status');
  const employeeId = searchParams.get('employeeId');

  try {
    const isSuperAdmin = session.user.role === 'SUPER_ADMIN';
    const isCompanyAdmin = session.user.role === 'COMPANY_ADMIN';
    
    let whereClause: any = {
      ...(isSuperAdmin ? {} : { tenantId: session.user.tenantId }),
      ...(category && category !== 'ALL' ? { category } : {}),
      ...(status && status !== 'ALL' ? { status } : {}),
      ...(employeeId && employeeId !== 'ALL' ? { employeeId } : {}),
      ...(startDate || endDate ? {
        expenseDate: {
          ...(startDate ? { gte: new Date(startDate) } : {}),
          ...(endDate ? { lte: new Date(endDate) } : {}),
        }
      } : {})
    };

    if (!isSuperAdmin && !isCompanyAdmin && !employeeId) {
      const sessionEmpId = (session.user as any).employeeId;
      const me = sessionEmpId ? { id: sessionEmpId } : await prisma.employee.findUnique({
        where: { email: session.user.email },
        select: { id: true }
      });

      if (me) {
        const subordinates = await prisma.employee.findMany({
          where: {
            OR: [
              { firstManagerId: me.id },
              { reportingManagerId: me.id }
            ]
          },
          select: { id: true }
        });

        const subordinateIds = subordinates.map(s => s.id);
        whereClause.employeeId = { in: [me.id, ...subordinateIds] };
      } else {
        whereClause.employee = { email: session.user.email };
      }
    }

    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '30');
    const skip = (page - 1) * pageSize;

    const [expenses, total] = await Promise.all([
      (prisma as any).expense.findMany({
        where: whereClause,
        include: {
          tenant: { select: { name: true } },
          employee: { select: { firstName: true, lastName: true, email: true, department: true, photoUrl: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: pageSize
      }),
      (prisma as any).expense.count({ where: whereClause })
    ]);

    return NextResponse.json({ data: expenses, total, page, pageSize });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.tenantId || !session?.user?.email) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { 
      title, amount, category, receiptUrl, currency = "TRY", 
      latitude, longitude, expenseDate, projectId, budgetCode 
    } = body;

    const sessionEmpId = (session.user as any).employeeId;
    let employee = null;
    if (sessionEmpId) {
      const nameParts = (session.user.name || "").split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";
      employee = {
        id: sessionEmpId,
        firstName,
        lastName
      };
    } else {
      employee = await prisma.employee.findUnique({
        where: { email: session.user.email }
      });
    }

    if(!employee) return NextResponse.json({error: "Personel kaydı bulunamadı"}, {status: 404});

    const parsedAmount = parseFloat(amount);

    // 1. Duplicate Check (Mükerrer Kayıt Engeli)
    if (receiptUrl) {
      const hash = crypto.createHash('md5').update(receiptUrl + parsedAmount + category).digest('hex');
      const existing = await (prisma as any).expense.findFirst({
        where: { 
          tenantId: session.user.tenantId,
          receiptHash: hash,
          status: { not: "REJECTED" }
        }
      });

      if (existing) {
        return NextResponse.json({ error: "Bu fiş daha önce sisteme girilmiş görünüyor. Lütfen mükerrer kaydı kontrol edin." }, { status: 400 });
      }
      body.receiptHash = hash;
    }

    // 2. Limit Management & Policy Violation Check
    const limit = await (prisma as any).expenseLimit.findFirst({
      where: {
        tenantId: session.user.tenantId,
        category: category,
        period: "MONTHLY"
      }
    });

    let isPolicyViolation = false;
    let violationNote = null;

    if (limit && parsedAmount > limit.limitAmount) {
      isPolicyViolation = true;
      violationNote = `Kategori limiti aşıldı: ${parsedAmount} > ${limit.limitAmount} ${limit.currency || 'TRY'}`;
      console.warn(`Policy Violation: ${violationNote}`);
    }

    // 3. AI Integration (Yapay Zeka Entegrasyonu)
    const aiConfig = await getActiveAIConfig(session.user.tenantId);
    let ocrData = null;
    if (aiConfig.enabled && receiptUrl) {
      ocrData = JSON.stringify({
        vendor: "Simulated AI Vendor",
        taxAmount: (parsedAmount * 0.2).toFixed(2),
        confidence: 0.98,
        aiModel: aiConfig.model || "default",
        isFatura: true
      });
    }

    const expense = await (prisma as any).expense.create({
      data: {
        tenantId: session.user.tenantId,
        employeeId: employee.id,
        title,
        amount: parsedAmount,
        currency,
        category,
        receiptUrl,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
        projectId,
        budgetCode,
        receiptHash: body.receiptHash,
        ocrData,
        // Strategic Fields
        kmValue: body.kmValue ? parseFloat(body.kmValue) : null,
        vehiclePlate: body.vehiclePlate,
        ccLastFour: body.ccLastFour,
        statementId: body.statementId,
        isPolicyViolation,
        violationNote,
        status: "PENDING"
      }
    });

    // 4. Notifications & Workflow
    const admins = await prisma.user.findMany({
      where: { 
        tenantId: session.user.tenantId,
        role: { in: ["COMPANY_ADMIN", "HR_ADMIN"] }
      }
    });

    for (const admin of admins) {
      await prisma.notification.create({
        data: {
          userId: admin.id,
          title: "Yeni Masraf Talebi",
          content: `${employee.firstName} ${employee.lastName} ${amount} ${currency} tutarında masraf girdi.`,
          type: "ACTION",
          link: "/panel/expense"
        }
      });
    }

    const companyName = await getCompanyName(session.user.tenantId);
    const manager = await resolveFirstManager(employee.id, session.user.tenantId);
    void mailOnRequestCreated(
      {
        module: "expense",
        tenantId: session.user.tenantId,
        entityId: expense.id,
        employeeId: employee.id,
        employee: {
          firstName: employee.firstName,
          lastName: employee.lastName,
          email: employee.email,
          department: employee.department,
        },
        manager: manager || undefined,
        companyName,
        details: `${title} — ${parsedAmount} ${currency}`,
        portalPath: "/panel/expense",
        extra: {
          amount: String(parsedAmount),
          currency,
          expense_category: category || "",
        },
        referenceId: expense.id,
      },
      { approverEmail: manager?.email }
    );

    return NextResponse.json({ data: expense, success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
