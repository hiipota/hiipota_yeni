import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const body = await req.json();

  // Log detaylarını konsola yaz (Terminalde görebilmeniz için)
  console.log("-----------------------------------------");
  console.log(`[EVENT LOG] ${new Date().toISOString()}`);
  console.log(`User: ${session?.user?.email || "Anonymous"}`);
  console.log(`Event: ${body.event}`);
  console.log(`Details:`, JSON.stringify(body.details, null, 2));
  console.log("-----------------------------------------");

  // İleride buraya logları veritabanına yazma kodu eklenebilir.
  return NextResponse.json({ success: true });
}
