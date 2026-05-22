import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { readFile } from "fs/promises";
import path from "path";

export async function GET(
  req: NextRequest,
  { params }: { params: { fileName: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session) return new Response("Unauthorized", { status: 401 });

  try {
    const filePath = path.join(process.cwd(), "uploads", "crm", "voice", params.fileName);
    const fileBuffer = await readFile(filePath);

    return new Response(fileBuffer, {
      headers: {
        "Content-Type": "audio/webm",
        "Content-Disposition": `attachment; filename="${params.fileName}"`,
      },
    });
  } catch (error) {
    return new Response("File not found", { status: 404 });
  }
}
