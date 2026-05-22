import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const tenantId = session.user.tenantId;
    if (!tenantId) return NextResponse.json({ celebrations: [] });

    const employees = await prisma.employee.findMany({
      where: { 
        tenantId,
        employmentStatus: "ACTIVE"
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        photoUrl: true,
        birthDate: true,
        hireDate: true,
        department: true
      }
    });

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentDay = now.getDate();

    const celebrations = employees.flatMap(emp => {
      const items = [];
      
      // Birthdays
      if (emp.birthDate) {
        const bDate = new Date(emp.birthDate);
        if (bDate.getMonth() === currentMonth) {
          items.push({
            type: "BIRTHDAY",
            employee: emp,
            date: bDate,
            day: bDate.getDate(),
            isToday: bDate.getDate() === currentDay && bDate.getMonth() === currentMonth
          });
        }
      }

      // Anniversaries (Seniority or Hire Date)
      const refDate = emp.hireDate;
      if (refDate) {
        const aDate = new Date(refDate);
        if (aDate.getMonth() === currentMonth) {
          const years = now.getFullYear() - aDate.getFullYear();
          if (years > 0) {
            items.push({
              type: "ANNIVERSARY",
              employee: emp,
              date: aDate,
              day: aDate.getDate(),
              years,
              isToday: aDate.getDate() === currentDay && aDate.getMonth() === currentMonth
            });
          }
        }
      }

      return items;
    }).sort((a, b) => a.day - b.day);

    return NextResponse.json({ celebrations });
  } catch (error) {
    console.error("[Engagement API]", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
