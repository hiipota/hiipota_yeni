// src/app/api/tickets/reports/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * Utility: Convert an array of objects to CSV string.
 * Handles simple values; dates are ISO strings.
 */
function toCSV(data: any[], fields: string[]): string {
  const header = fields.join(",");
  const rows = data.map((item) =>
    fields
      .map((f) => {
        const val = item[f];
        if (val === null || val === undefined) return "";
        // Escape quotes and commas
        const escaped = String(val).replace(/"/g, '""');
        return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
      })
      .join(",")
  );
  return [header, ...rows].join("\n");
}

/**
 * GET /api/tickets/reports
 * Query parameters:
 *   start   – ISO date string (optional)
 *   end     – ISO date string (optional)
 *   format  – "csv" (default) or "excel"
 *   pivot   – field to group by (e.g., status, category, assigneeId)
 *
 * Returns CSV (or Excel‑compatible CSV) with optional pivot aggregation.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    const format = (searchParams.get("format") ?? "csv").toLowerCase();
    const pivot = searchParams.get("pivot");

    // Build where clause for date filtering
    const where: any = {};
    if (start || end) {
      where.createdAt = {};
      if (start) where.createdAt.gte = new Date(start);
      if (end) where.createdAt.lte = new Date(end);
    }

    // Fetch tickets with needed relations
    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        template: { select: { name: true, category: true } },
        requester: { select: { firstName: true, lastName: true } },
        assignee: { select: { firstName: true, lastName: true } },
      },
    });

    // Prepare data for CSV / pivot
    let csvData: any[] = [];
    const fields = [
      "id",
      "subject",
      "status",
      "approvalStatus",
      "priority",
      "createdAt",
      "updatedAt",
      "templateName",
      "category",
      "requester",
      "assignee",
    ];

    if (pivot) {
      // Dynamic pivot: count tickets per distinct value of the pivot field
      const grouping: Record<string, number> = {};
      tickets.forEach((t) => {
        let key: string = "";
        switch (pivot) {
          case "status":
            key = t.status;
            break;
          case "category":
            key = t.template?.category ?? "";
            break;
          case "assignee":
            key = t.assignee
              ? `${t.assignee.firstName} ${t.assignee.lastName}`
              : "UNASSIGNED";
            break;
          case "requester":
            key = `${t.requester.firstName} ${t.requester.lastName}`;
            break;
          default:
            key = (t as any)[pivot] ?? "";
        }
        grouping[key] = (grouping[key] || 0) + 1;
      });
      csvData = Object.entries(grouping).map(([key, count]) => ({
        [pivot]: key,
        count,
      }));
      const pivotFields = [pivot, "count"];
      const csv = toCSV(csvData, pivotFields);
      const headers = new Headers();
      headers.set(
        "Content-Type",
        format === "excel"
          ? "application/vnd.ms-excel"
          : "text/csv"
      );
      headers.set("Content-Disposition", `attachment; filename=ticket_report.${format}`);
      return new NextResponse(csv, { status: 200, headers });
    }

    // Normal flat export
    csvData = tickets.map((t) => ({
      id: t.id,
      subject: t.subject,
      status: t.status,
      approvalStatus: t.approvalStatus,
      priority: t.priority,
      createdAt: t.createdAt?.toISOString(),
      updatedAt: t.updatedAt?.toISOString(),
      templateName: t.template?.name ?? "",
      category: t.template?.category ?? "",
      requester: `${t.requester?.firstName ?? ""} ${t.requester?.lastName ?? ""}`.trim(),
      assignee: t.assignee
        ? `${t.assignee.firstName} ${t.assignee.lastName}`
        : "UNASSIGNED",
    }));

    const csv = toCSV(csvData, fields);
    const headers = new Headers();
    headers.set(
      "Content-Type",
      format === "excel" ? "application/vnd.ms-excel" : "text/csv"
    );
    headers.set(
      "Content-Disposition",
      `attachment; filename=ticket_report.${format}`
    );
    return new NextResponse(csv, { status: 200, headers });
  } catch (error) {
    console.error("[GET /api/tickets/reports]", error);
    return NextResponse.json(
      { error: "Sunucu hatası" },
      { status: 500 }
    );
  }
}
