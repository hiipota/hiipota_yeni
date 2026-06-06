/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars, prefer-const */
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { checkBannedWords, logMarketplaceAction, checkAndExpireItems } from "@/lib/marketplace";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    // Auto-expire check
    await checkAndExpireItems();

    const searchParams = req.nextUrl.searchParams;
    const myItems = searchParams.get("myItems") === "true";
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const minPrice = searchParams.get("minPrice") ? parseFloat(searchParams.get("minPrice")!) : undefined;
    const maxPrice = searchParams.get("maxPrice") ? parseFloat(searchParams.get("maxPrice")!) : undefined;
    const sort = searchParams.get("sort") || "newest";

    const tenantId = session.user.tenantId;

    // Check external visibility setting for tenant
    const settings = await prisma.marketplaceSettings.findUnique({ where: { tenantId } });
    const externalEnabled = settings?.externalVisibilityEnabled || false;

    let whereClause: any = {};

    if (myItems) {
      // Owner only gets their own items
      whereClause.ownerId = session.user.id;
    } else {
      whereClause.status = "ACTIVE";

      if (externalEnabled) {
        // Can see own company items or items visible to other companies
        whereClause.OR = [
          { tenantId },
          { externalVisibility: true, status: "ACTIVE" }
        ];
      } else {
        // Can only see own company items
        whereClause.tenantId = tenantId;
      }

      if (category) {
        whereClause.category = category;
      }

      if (search) {
        whereClause.OR = [
          ...(whereClause.OR || []),
          { title: { contains: search } },
          { description: { contains: search } }
        ];
      }

      if (minPrice !== undefined || maxPrice !== undefined) {
        whereClause.price = {};
        if (minPrice !== undefined) whereClause.price.gte = minPrice;
        if (maxPrice !== undefined) whereClause.price.lte = maxPrice;
      }
    }

    let orderBy: any = { createdAt: "desc" };
    if (sort === "priceAsc") orderBy = { price: "asc" };
    else if (sort === "priceDesc") orderBy = { price: "desc" };

    const items = await prisma.marketplaceItem.findMany({
      where: whereClause,
      orderBy,
      include: {
        owner: {
          select: {
            id: true,
            tenantId: true
          }
        }
      }
    });

    // Anonymize owner details!
    const anonymizedItems = items.map(item => {
      const isMyItem = item.ownerId === session.user.id;
      return {
        ...item,
        ownerName: isMyItem ? "Siz" : "İlan Sahibi",
        ownerEmail: undefined,
        ownerPhone: undefined,
        isMine: isMyItem
      };
    });

    return NextResponse.json(anonymizedItems);
  } catch (error: any) {
    console.error("[MARKETPLACE_ITEMS_GET_ERROR]", error);
    return NextResponse.json({ error: "Sunucu hatası", details: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });

    const body = await req.json();
    const {
      category,
      customCategory,
      title,
      summary,
      description,
      price,
      negotiable,
      photos,
      video,
      durationDays,
      externalVisibility
    } = body;

    // Consent check
    const consent = await prisma.marketplaceConsent.findUnique({
      where: { userId: session.user.id }
    });
    if (!consent) {
      return NextResponse.json({ error: "Öncelikle kullanım sözleşmesini kabul etmelisiniz." }, { status: 400 });
    }

    // Input Validation
    if (!category || !title || !description || price === undefined || !photos || !Array.isArray(photos) || photos.length === 0) {
      return NextResponse.json({ error: "Zorunlu alanları eksiksiz doldurunuz. En az bir görsel gereklidir." }, { status: 400 });
    }

    if (photos.length > 7) {
      return NextResponse.json({ error: "Maksimum 7 adet görsel yükleyebilirsiniz." }, { status: 400 });
    }

    if (durationDays < 10 || durationDays > 90) {
      return NextResponse.json({ error: "İlan süresi 10 ile 90 gün arasında olmalıdır." }, { status: 400 });
    }

    // Banned Words Validation
    const checkTitle = await checkBannedWords(title);
    if (checkTitle.hasBanned) {
      return NextResponse.json({ error: `İlan başlığı yasaklı kelime içeriyor: "${checkTitle.word}"` }, { status: 400 });
    }

    const checkDesc = await checkBannedWords(description);
    if (checkDesc.hasBanned) {
      return NextResponse.json({ error: `İlan açıklaması yasaklı kelime içeriyor: "${checkDesc.word}"` }, { status: 400 });
    }

    // Check external visibility setting for tenant
    const settings = await prisma.marketplaceSettings.findUnique({ where: { tenantId: session.user.tenantId } });
    const externalEnabled = settings?.externalVisibilityEnabled || false;
    const finalExternalVisibility = externalEnabled ? !!externalVisibility : false;

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    const item = await prisma.marketplaceItem.create({
      data: {
        tenantId: session.user.tenantId,
        ownerId: session.user.id,
        category,
        customCategory: category === "Diğer" ? customCategory : null,
        title,
        summary,
        description,
        price: parseFloat(price),
        negotiable: !!negotiable,
        photos: JSON.stringify(photos),
        video: video || null,
        durationDays,
        externalVisibility: finalExternalVisibility,
        status: "ACTIVE",
        expiresAt
      }
    });

    await logMarketplaceAction(session.user.tenantId, session.user.id, "CREATE_ITEM", { itemId: item.id, title: item.title });

    return NextResponse.json({ success: true, item });
  } catch (error: any) {
    console.error("[MARKETPLACE_ITEMS_POST_ERROR]", error);
    return NextResponse.json({ error: "Sunucu hatası", details: error.message }, { status: 500 });
  }
}