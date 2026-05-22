import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const { plate, kmReading, fuelAmount, fuelPrice, totalCost, notes, date } = body;

    if (!plate || !kmReading) {
      return NextResponse.json({ error: "Plaka ve KM bilgisi gereklidir" }, { status: 400 });
    }

    const vehicleDetail = await prisma.vehicleDetail.findUnique({
      where: { plate }
    });

    if (!vehicleDetail) {
      return NextResponse.json({ error: "Araç bulunamadı" }, { status: 404 });
    }

    // Update current KM on vehicle
    await prisma.vehicleDetail.update({
      where: { id: vehicleDetail.id },
      data: { 
        currentKm: Math.max(vehicleDetail.currentKm || 0, kmReading)
      }
    });

    // Create Fuel Log if fuel info provided
    if (fuelAmount || totalCost) {
      await (prisma as any).vehicleFuelLog.create({
        data: {
          vehicleDetailId: vehicleDetail.id,
          date: date ? new Date(date) : new Date(),
          kmReading: parseInt(kmReading),
          fuelAmount: parseFloat(fuelAmount || 0),
          fuelPrice: parseFloat(fuelPrice || 0),
          totalCost: parseFloat(totalCost || 0),
          employeeId: session.user.id,
          notes
        }
      });
    } else {
        // Just a KM update / movement log? 
        // We could create a separate log for just KM updates if needed, 
        // but for now we'll assume the driver enters it with fuel.
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    // Find vehicle assigned to this employee
    const asset = await prisma.asset.findFirst({
        where: { employeeId: session.user.id, vehicleDetail: { isNot: null } },
        include: { vehicleDetail: true }
    });

    return NextResponse.json({ vehicle: asset });
}
