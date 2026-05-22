import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const taskId = searchParams.get("taskId");

  if (!taskId) return NextResponse.json({ error: "Task ID required" }, { status: 400 });

  try {
    const subtasks = await prisma.altGorev.findMany({
      where: { gorev_id: taskId },
      orderBy: { id: "asc" }
    });

    return NextResponse.json(subtasks);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { gorev_id, alt_gorev_adi, durum, atanan_kullanici_id, bitis_tarihi } = body;

    const subtask = await prisma.altGorev.create({
      data: {
        gorev_id,
        alt_gorev_adi,
        durum: durum || "Beklemede",
        atanan_kullanici_id,
        bitis_tarihi: bitis_tarihi ? new Date(bitis_tarihi) : null
      }
    });

    return NextResponse.json(subtask);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const { id, durum } = body;

    const subtask = await prisma.altGorev.update({
      where: { id },
      data: { durum }
    });

    return NextResponse.json(subtask);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

    await prisma.altGorev.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
