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
    const comments = await prisma.gorevYorum.findMany({
      where: { gorev_id: taskId },
      include: {
        kullanici: { select: { id: true, firstName: true, lastName: true, photoUrl: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(comments);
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
    const { gorev_id, yorum_metni } = body;

    const comment = await prisma.gorevYorum.create({
      data: {
        gorev_id,
        yorum_metni,
        kullanici_id: session.user.id
      },
      include: {
        kullanici: { select: { id: true, firstName: true, lastName: true, photoUrl: true } }
      }
    });

    return NextResponse.json(comment);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
