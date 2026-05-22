import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Fetch users with their tenant info to calculate "weight"
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        permissions: true,
        lastSeenAt: true,
        tenant: {
          select: {
            name: true,
            activeModules: true,
            moduleManagers: true
          }
        }
      },
      orderBy: { lastSeenAt: 'desc' },
      take: 100 // Limit to top 100 for performance
    });

    const diagnostics = users.map(u => {
      // Calculate estimated session weight (in characters)
      const permSize = u.permissions?.length || 0;
      const modulesSize = u.tenant?.activeModules?.length || 0;
      
      // Count how many modules this user manages
      let managedCount = 0;
      try {
        if (u.tenant?.moduleManagers) {
          const managers = JSON.parse(u.tenant.moduleManagers);
          Object.values(managers).forEach((ids: any) => {
            if (Array.isArray(ids) && ids.includes(u.id)) managedCount++;
            else if (ids === u.id) managedCount++;
          });
        }
      } catch (e) {}

      const totalWeight = permSize + modulesSize + (managedCount * 100);
      
      return {
        id: u.id,
        email: u.email,
        name: `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.username,
        role: u.role,
        tenantName: u.tenant?.name || "SİSTEM",
        permSize,
        managedCount,
        totalWeight,
        lastSeen: u.lastSeenAt,
        status: totalWeight > 1500 ? "CRITICAL" : totalWeight > 800 ? "WARNING" : "HEALTHY"
      };
    });

    // Sort by weight descending
    diagnostics.sort((a, b) => b.totalWeight - a.totalWeight);

    return NextResponse.json({ diagnostics });
  } catch (error) {
    console.error("User diagnostics error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { userId, action } = await req.json();

    if (action === "OPTIMIZE") {
      // Clear excessive permissions or reset metadata
      await prisma.user.update({
        where: { id: userId },
        data: { permissions: "[]" }
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: "Optimization failed" }, { status: 500 });
  }
}
