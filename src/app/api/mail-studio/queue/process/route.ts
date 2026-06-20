import { NextRequest, NextResponse } from "next/server";
import { processMailSendQueue } from "@/lib/mail-studio/trigger-service";

/** Zamanlanmış mail kuyruğunu işler — cron veya dahili zamanlayıcı */
export async function POST(req: NextRequest) {
  try {
    const secret = req.headers.get("x-cron-secret");
    if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
      return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
    }

    const result = await processMailSendQueue();
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
