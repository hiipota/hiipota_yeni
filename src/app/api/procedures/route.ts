import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendMail } from "@/lib/mailer";

function slugify(text: string) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-") + "-" + Math.random().toString(36).substring(2, 7);
}

// Check if user has access to read a specific procedure based on permissions
async function checkUserProcedureAccess(userId: string, procedureId: string, tenantId: string) {
  // Find procedure with permissions
  const procedure = await prisma.procedure.findUnique({
    where: { id: procedureId },
    include: { permissions: true }
  });

  if (!procedure) return false;
  if (procedure.tenantId !== tenantId) return false;

  // Admins always have access
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) return false;
  if (user.role === "SUPER_ADMIN" || user.role === "COMPANY_ADMIN") return true;

  // Fetch employee record to get department & title
  const employee = await prisma.employee.findUnique({ where: { userId } });

  // If no permissions are specified, it's public inside the company
  if (procedure.permissions.length === 0) return true;

  // Check matching permissions
  for (const perm of procedure.permissions) {
    if (perm.type === "USER" && perm.targetId === userId) {
      return true;
    }
    if (employee) {
      if (perm.type === "DEPARTMENT" && employee.department && perm.targetId.toLowerCase() === employee.department.toLowerCase()) {
        return true;
      }
      if (perm.type === "ROLE" && employee.title && perm.targetId.toLowerCase() === employee.title.toLowerCase()) {
        return true;
      }
    }
    // Also check role in User model (e.g. "WRITER", "READER", "ADMIN")
    if (perm.type === "ROLE" && perm.targetId.toLowerCase() === user.role.toLowerCase()) {
      return true;
    }
  }

  return false;
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const tenantId = session.user.role === "SUPER_ADMIN" ? (searchParams.get("tenantId") || session.user.tenantId) : session.user.tenantId;

    if (!tenantId) {
      return NextResponse.json({ error: "Şirket bilgisi eksik" }, { status: 400 });
    }

    const categoryId = searchParams.get("categoryId");
    const status = searchParams.get("status"); // DRAFT, PUBLISHED etc.
    const search = searchParams.get("search");
    const mandatoryOnly = searchParams.get("mandatory") === "true";

    const userRole = session.user.role;
    const isManager = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN";

    // Build Prisma query
    const whereClause: any = {
      tenantId,
    };

    if (categoryId) {
      whereClause.categoryId = categoryId;
    }

    if (mandatoryOnly) {
      whereClause.isMandatory = true;
    }

    // Role-based visibility logic
    if (!isManager) {
      // Normal employee / reader can only see published or revised procedures
      whereClause.status = { in: ["PUBLISHED", "REVISED"] };
      whereClause.OR = [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } }
      ];
    } else if (status) {
      whereClause.status = status;
    }

    // Arama filtreleri
    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
        { department: { contains: search } },
        { category: { name: { contains: search } } }
      ];
    }

    // Fetch procedures
    const procedures = await prisma.procedure.findMany({
      where: whereClause,
      include: {
        category: true,
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
          }
        },
        permissions: true,
        reads: {
          where: { userId: session.user.id }
        }
      },
      orderBy: { updatedAt: "desc" }
    });

    // If manager, return all. If normal user, filter by dynamic permissions
    if (isManager) {
      return NextResponse.json(procedures);
    }

    // Filter procedures based on user's department/role/user-level permissions
    const employee = await prisma.employee.findUnique({
      where: { userId: session.user.id }
    });

    const filteredProcedures = [];
    for (const proc of procedures) {
      if (proc.permissions.length === 0) {
        filteredProcedures.push(proc);
        continue;
      }

      let hasAccess = false;
      for (const perm of proc.permissions) {
        if (perm.type === "USER" && perm.targetId === session.user.id) {
          hasAccess = true;
          break;
        }
        if (employee) {
          if (perm.type === "DEPARTMENT" && employee.department && perm.targetId.toLowerCase() === employee.department.toLowerCase()) {
            hasAccess = true;
            break;
          }
          if (perm.type === "ROLE" && employee.title && perm.targetId.toLowerCase() === employee.title.toLowerCase()) {
            hasAccess = true;
            break;
          }
        }
        if (perm.type === "ROLE" && perm.targetId.toLowerCase() === userRole.toLowerCase()) {
          hasAccess = true;
          break;
        }
      }

      if (hasAccess) {
        filteredProcedures.push(proc);
      }
    }

    return NextResponse.json(filteredProcedures);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const userRole = session.user.role;
    // Yazar, Modül Yetkilisi, Company Admin, Super Admin can create
    const isAuthorized = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN" || ((session.user as any).isAlsoEmployee); 
    if (!isAuthorized) {
      return NextResponse.json({ error: "Bu işlem için yetkiniz yok" }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      content,
      fileUrl,
      categoryId,
      department,
      roleRestriction,
      status = "DRAFT",
      isMandatory = false,
      mandatoryDeadline,
      expiresAt,
      readTimeEstimate = 0,
      permissions = [], // Array of { type: "USER"|"DEPARTMENT"|"ROLE", targetId: string }
      relations = [],   // Array of procedure IDs to link to
    } = body;

    if (!title || !categoryId) {
      return NextResponse.json({ error: "Başlık ve kategori zorunludur" }, { status: 400 });
    }

    const tenantId = userRole === "SUPER_ADMIN" ? (body.tenantId || session.user.tenantId) : session.user.tenantId;
    if (!tenantId) return NextResponse.json({ error: "Şirket bilgisi eksik" }, { status: 400 });

    const slug = slugify(title);

    // Start transaction to create procedure and dependencies
    const newProcedure = await prisma.$transaction(async (tx) => {
      const procedure = await tx.procedure.create({
        data: {
          tenantId,
          categoryId,
          authorId: session.user.id,
          title,
          slug,
          content,
          fileUrl,
          department,
          roleRestriction,
          status,
          isMandatory,
          mandatoryDeadline: mandatoryDeadline ? new Date(mandatoryDeadline) : null,
          expiresAt: expiresAt ? new Date(expiresAt) : null,
          readTimeEstimate: parseInt(readTimeEstimate || "0"),
        }
      });

      // Add permissions
      if (permissions && permissions.length > 0) {
        await tx.procedurePermission.createMany({
          data: permissions.map((p: any) => ({
            procedureId: procedure.id,
            type: p.type,
            targetId: p.targetId
          }))
        });
      }

      // Add relations (Self-referential relations)
      if (relations && relations.length > 0) {
        await tx.procedureRelation.createMany({
          data: relations.map((relId: string) => ({
            fromProcedureId: procedure.id,
            toProcedureId: relId
          }))
        });
      }

      // Audit Log
      await tx.procedureLog.create({
        data: {
          tenantId,
          procedureId: procedure.id,
          userId: session.user.id,
          action: "CREATE",
          details: JSON.stringify({
            title,
            status,
            isMandatory,
            permissions
          })
        }
      });

      return procedure;
    });

    // Event notification logic: if published and mandatory, notify users!
    if (status === "PUBLISHED" || status === "REVISED") {
      // Trigger background notification assignment and mailing
      // Fetch tenant info for SMTP settings
      const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
      const smtpSettings = tenant?.smtpSettings ? JSON.parse(tenant.smtpSettings) : null;

      // Find all users in the tenant
      const allUsers = await prisma.user.findMany({
        where: { tenantId },
        include: { employee: true }
      });

      // Filter users who have access to this new procedure
      const usersToNotify = [];
      for (const u of allUsers) {
        if (u.id === session.user.id) continue; // Don't notify author

        let hasAccess = false;
        if (permissions.length === 0) {
          hasAccess = true;
        } else {
          for (const perm of permissions) {
            if (perm.type === "USER" && perm.targetId === u.id) {
              hasAccess = true;
              break;
            }
            if (u.employee) {
              if (perm.type === "DEPARTMENT" && u.employee.department && perm.targetId.toLowerCase() === u.employee.department.toLowerCase()) {
                hasAccess = true;
                break;
              }
              if (perm.type === "ROLE" && u.employee.title && perm.targetId.toLowerCase() === u.employee.title.toLowerCase()) {
                hasAccess = true;
                break;
              }
            }
            if (perm.type === "ROLE" && perm.targetId.toLowerCase() === u.role.toLowerCase()) {
              hasAccess = true;
              break;
            }
          }
        }

        if (hasAccess) {
          usersToNotify.push(u);
        }
      }

      // Create Notification entries
      if (usersToNotify.length > 0) {
        await prisma.notification.createMany({
          data: usersToNotify.map(u => ({
            userId: u.id,
            title: isMandatory ? "🚨 Zorunlu Okuma Görevi" : "📄 Yeni Prosedür Yayınlandı",
            content: `"${title}" başlıklı prosedür yayına alındı. Lütfen inceleyin.`,
            type: isMandatory ? "WARNING" : "INFO",
            category: "PROCEDURE",
            targetId: newProcedure.id,
            link: `/panel/procedures/${newProcedure.id}`
          }))
        });

        // Send Email notifications if SMTP configured
        if (smtpSettings?.host) {
          const emailSubject = isMandatory ? `🚨 Zorunlu Prosedür Okuma Görevi: ${title}` : `📄 Yeni Prosedür Yayınlandı: ${title}`;
          const emailBody = `
            <div style="font-family: sans-serif; line-height: 1.5; color: #333;">
              <h2 style="color: #4f46e5;">Yeni Prosedür Yayında</h2>
              <p>Merhaba,</p>
              <p>Şirketiniz bünyesinde <strong>"${title}"</strong> başlıklı yeni bir prosedür yayınlanmıştır.</p>
              ${isMandatory ? `<p style="background: #fef3c7; border: 1px solid #fcd34d; padding: 12px; border-radius: 8px; color: #92400e;"><strong>⚠️ Bu prosedürün okunması zorunludur!</strong> ${mandatoryDeadline ? `Son okuma tarihi: ${new Date(mandatoryDeadline).toLocaleDateString("tr-TR")}` : ''}</p>` : ''}
              <p>Prosedürü incelemek ve okundu olarak işaretlemek için aşağıdaki bağlantıyı kullanabilirsiniz:</p>
              <p style="margin-top: 24px;">
                <a href="${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/panel/procedures/${newProcedure.id}" 
                   style="background: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
                  Prosedürü Görüntüle
                </a>
              </p>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
              <p style="font-size: 12px; color: #6b7280;">Bu mail sistem tarafından otomatik olarak gönderilmiştir. Lütfen yanıtlamayınız.</p>
            </div>
          `;

          // Fire-and-forget sending emails in the background to avoid blocking response
          for (const u of usersToNotify) {
            if (u.email) {
              sendMail(u.email, emailSubject, emailBody, smtpSettings).catch(err => {
                console.error(`Failed to send procedure email to ${u.email}:`, err);
              });
            }
          }
        }
      }
    }

    return NextResponse.json(newProcedure);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
