import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const userRole = session.user.role;
    const isManager = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN";

    const procedure = await prisma.procedure.findUnique({
      where: { id },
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
        },
        relationsFrom: {
          include: {
            toProcedure: {
              select: {
                id: true,
                title: true,
                status: true,
                department: true,
              }
            }
          }
        },
        relationsTo: {
          include: {
            fromProcedure: {
              select: {
                id: true,
                title: true,
                status: true,
                department: true,
              }
            }
          }
        }
      }
    });

    if (!procedure) {
      return NextResponse.json({ error: "Prosedür bulunamadı" }, { status: 404 });
    }

    // Verify tenant
    if (userRole !== "SUPER_ADMIN" && procedure.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    // Check visibility / permissions for normal readers
    if (!isManager) {
      if (procedure.status !== "PUBLISHED" && procedure.status !== "REVISED") {
        return NextResponse.json({ error: "Bu prosedür henüz yayında değil" }, { status: 403 });
      }

      if (procedure.expiresAt && new Date(procedure.expiresAt) <= new Date()) {
        return NextResponse.json({ error: "Bu prosedürün süresi dolmuştur" }, { status: 403 });
      }

      // Check dynamic permissions
      if (procedure.permissions.length > 0) {
        const employee = await prisma.employee.findUnique({ where: { userId: session.user.id } });
        let hasAccess = false;
        for (const perm of procedure.permissions) {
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

        if (!hasAccess) {
          return NextResponse.json({ error: "Bu prosedürü okuma yetkiniz bulunmamaktadır" }, { status: 403 });
        }
      }
    }

    // Log the read access log automatically (but do not mark as confirmed read unless user clicks)
    // Create view record if doesn't exist
    const existingRead = await prisma.procedureRead.findUnique({
      where: {
        procedureId_userId: {
          procedureId: id,
          userId: session.user.id
        }
      }
    });

    if (!existingRead) {
      await prisma.procedureRead.create({
        data: {
          procedureId: id,
          userId: session.user.id,
          isConfirmed: false,
          readDuration: 0,
        }
      });
    }

    return NextResponse.json(procedure);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const userRole = session.user.role;
    const isManager = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN";

    const oldProcedure = await prisma.procedure.findUnique({
      where: { id },
      include: { permissions: true }
    });

    if (!oldProcedure) {
      return NextResponse.json({ error: "Prosedür bulunamadı" }, { status: 404 });
    }

    // Check tenant
    if (userRole !== "SUPER_ADMIN" && oldProcedure.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    // Writer constraints
    const isAuthor = oldProcedure.authorId === session.user.id;
    if (!isManager && !isAuthor) {
      return NextResponse.json({ error: "Sadece kendi oluşturduğunuz prosedürleri düzenleyebilirsiniz" }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      content,
      fileUrl,
      categoryId,
      department,
      roleRestriction,
      status, // DRAFT, PUBLISHED, REVISED, ARCHIVED, EXPIRED, UNPUBLISHED
      isMandatory,
      mandatoryDeadline,
      expiresAt,
      readTimeEstimate,
      permissions, // Array of { type, targetId }
      relations, // Array of procedure IDs to link
      changeLog // Description of revisions
    } = body;

    // Writer cannot unpublish/archive published procedures
    if (!isManager && status && status !== oldProcedure.status) {
      if (oldProcedure.status === "PUBLISHED" && (status === "ARCHIVED" || status === "UNPUBLISHED")) {
        return NextResponse.json({ error: "Prosedürü yayından kaldırma yetkiniz yok" }, { status: 403 });
      }
    }

    const updatedProcedure = await prisma.$transaction(async (tx) => {
      // Versioning / Revision History Logic:
      // If the procedure was already PUBLISHED and the content or file is changing, we save the old content into ProcedureVersion.
      let newVersion = oldProcedure.version;
      const isContentChanged = (content && content !== oldProcedure.content) || (fileUrl && fileUrl !== oldProcedure.fileUrl);

      if (oldProcedure.status === "PUBLISHED" && isContentChanged) {
        // Create a new version log for the old content
        await tx.procedureVersion.create({
          data: {
            procedureId: id,
            version: oldProcedure.version,
            title: oldProcedure.title,
            content: oldProcedure.content,
            fileUrl: oldProcedure.fileUrl,
            changeLog: changeLog || "Düzenleme yapıldı",
            updatedById: session.user.id
          }
        });

        // Increment version number
        newVersion = oldProcedure.version + 1;
      }

      // Update the main procedure
      const updated = await tx.procedure.update({
        where: { id },
        data: {
          title: title || oldProcedure.title,
          content: content !== undefined ? content : oldProcedure.content,
          fileUrl: fileUrl !== undefined ? fileUrl : oldProcedure.fileUrl,
          categoryId: categoryId || oldProcedure.categoryId,
          department: department !== undefined ? department : oldProcedure.department,
          roleRestriction: roleRestriction !== undefined ? roleRestriction : oldProcedure.roleRestriction,
          status: status || oldProcedure.status,
          version: newVersion,
          isMandatory: isMandatory !== undefined ? isMandatory : oldProcedure.isMandatory,
          mandatoryDeadline: mandatoryDeadline !== undefined ? (mandatoryDeadline ? new Date(mandatoryDeadline) : null) : oldProcedure.mandatoryDeadline,
          expiresAt: expiresAt !== undefined ? (expiresAt ? new Date(expiresAt) : null) : oldProcedure.expiresAt,
          readTimeEstimate: readTimeEstimate !== undefined ? parseInt(readTimeEstimate || "0") : oldProcedure.readTimeEstimate,
        }
      });

      // Update permissions if supplied
      if (permissions !== undefined) {
        // Delete old permissions
        await tx.procedurePermission.deleteMany({ where: { procedureId: id } });
        // Create new permissions
        if (permissions && permissions.length > 0) {
          await tx.procedurePermission.createMany({
            data: permissions.map((p: any) => ({
              procedureId: id,
              type: p.type,
              targetId: p.targetId
            }))
          });
        }
      }

      // Update relations if supplied
      if (relations !== undefined) {
        // Delete old relations
        await tx.procedureRelation.deleteMany({ where: { fromProcedureId: id } });
        // Create new relations
        if (relations && relations.length > 0) {
          await tx.procedureRelation.createMany({
            data: relations.map((relId: string) => ({
              fromProcedureId: id,
              toProcedureId: relId
            }))
          });
        }
      }

      // Audit Log
      await tx.procedureLog.create({
        data: {
          tenantId: oldProcedure.tenantId,
          procedureId: id,
          userId: session.user.id,
          action: "UPDATE",
          details: JSON.stringify({
            previousVersion: oldProcedure.version,
            newVersion,
            statusChanged: status && status !== oldProcedure.status ? `${oldProcedure.status} -> ${status}` : undefined,
            changeLog
          })
        }
      });

      return updated;
    });

    return NextResponse.json(updatedProcedure);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const { id } = await params;
    const userRole = session.user.role;
    const isManager = userRole === "SUPER_ADMIN" || userRole === "COMPANY_ADMIN" || userRole === "HR_ADMIN";

    const procedure = await prisma.procedure.findUnique({ where: { id } });
    if (!procedure) return NextResponse.json({ error: "Prosedür bulunamadı" }, { status: 404 });

    // Check tenant
    if (userRole !== "SUPER_ADMIN" && procedure.tenantId !== session.user.tenantId) {
      return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 403 });
    }

    // Constraints: Yazar can delete own. Writer cannot delete other's.
    const isAuthor = procedure.authorId === session.user.id;
    if (!isManager && !isAuthor) {
      return NextResponse.json({ error: "Sadece kendi prosedürlerinizi silebilirsiniz" }, { status: 403 });
    }

    // We do soft delete by changing status to ARCHIVED if it was already published, 
    // or hard delete if it is a draft.
    if (procedure.status === "PUBLISHED" || procedure.status === "REVISED") {
      // Soft Delete (Archive)
      await prisma.procedure.update({
        where: { id },
        data: { status: "ARCHIVED" }
      });

      await prisma.procedureLog.create({
        data: {
          tenantId: procedure.tenantId,
          procedureId: id,
          userId: session.user.id,
          action: "ARCHIVE",
          details: "Prosedür arşivlendi (soft-delete)"
        }
      });

      return NextResponse.json({ success: true, archived: true });
    } else {
      // Hard delete draft
      await prisma.procedure.delete({ where: { id } });
      return NextResponse.json({ success: true, deleted: true });
    }
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
