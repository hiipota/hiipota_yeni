import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const logs = await prisma.assetServiceLog.findMany({
    where: { assetId: params.id },
    orderBy: { serviceDate: "desc" }
  });

  return NextResponse.json({ logs });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

  const body = await req.json();
  const { type, description, cost, serviceDate } = body;

  try {
    const log = await prisma.assetServiceLog.create({
      data: {
        assetId: params.id,
        type,
        description,
        cost,
        serviceDate: new Date(serviceDate),
        status: "COMPLETED"
      }
    });

    return NextResponse.json({ success: true, log });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
