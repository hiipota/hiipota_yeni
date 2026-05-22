import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { seedLeaveTypesAndBalances } from "@/lib/seed-leave";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Yetkisiz erişim. Sadece Super Admin bu işlemi yapabilir." }, { status: 403 });
    }

    await seedLeaveTypesAndBalances();

    return NextResponse.json({ message: "İzin türleri ve personel bakiyeleri tüm şirketler için başarıyla güncellendi." });
  } catch (error) {
    console.error("[POST /api/leave/setup-defaults]", error);
    return NextResponse.json({ error: "İşlem sırasında bir hata oluştu." }, { status: 500 });
  }
}
