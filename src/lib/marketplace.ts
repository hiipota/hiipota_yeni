import { prisma } from "@/lib/prisma";

export async function checkBannedWords(text: string): Promise<{ hasBanned: boolean; word?: string }> {
  if (!text) return { hasBanned: false };
  const bannedWords = await prisma.marketplaceBannedWord.findMany({
    select: { word: true }
  });
  
  const lowerText = text.toLowerCase();
  for (const item of bannedWords) {
    const word = item.word.toLowerCase();
    if (lowerText.includes(word)) {
      return { hasBanned: true, word: item.word };
    }
  }
  return { hasBanned: false };
}

export async function logMarketplaceAction(
  tenantId: string,
  userId: string,
  action: string,
  details: any,
  ipAddress?: string
) {
  try {
    await prisma.marketplaceLog.create({
      data: {
        tenantId,
        userId,
        action,
        details: typeof details === "string" ? details : JSON.stringify(details),
        ipAddress: ipAddress || null
      }
    });
  } catch (err) {
    console.error("[MARKETPLACE_LOG_ERROR]", err);
  }
}

export async function checkAndExpireItems() {
  try {
    const now = new Date();
    
    // 1. Check expired items (expiresAt < now)
    const expiredItems = await prisma.marketplaceItem.findMany({
      where: {
        status: "ACTIVE",
        expiresAt: { lt: now }
      }
    });

    for (const item of expiredItems) {
      await prisma.marketplaceItem.update({
        where: { id: item.id },
        data: { 
          status: "CLOSED", 
          closeReason: "Süreç Tamamlandı", 
          closeDescription: "İlan süresi otomatik olarak doldu." 
        }
      });

      await logMarketplaceAction(item.tenantId, item.ownerId, "AUTO_EXPIRY", {
        itemId: item.id,
        title: item.title
      });

      await prisma.notification.create({
        data: {
          userId: item.ownerId,
          title: "İlanınızın Süresi Doldu",
          content: `"${item.title}" başlıklı ilanınızın yayın süresi dolduğu için otomatik olarak yayından kaldırılmıştır.`,
          type: "INFO",
          link: "/panel/marketplace/my-items"
        }
      });
    }

    // 2. Check items expiring in 3 days (expiresAt < now + 3 days)
    const threeDaysLater = new Date();
    threeDaysLater.setDate(threeDaysLater.getDate() + 3);

    const expiringSoonItems = await prisma.marketplaceItem.findMany({
      where: {
        status: "ACTIVE",
        expiresAt: {
          gt: now,
          lt: threeDaysLater
        }
      }
    });

    for (const item of expiringSoonItems) {
      // Check if warning notification was already sent
      const existingWarning = await prisma.notification.findFirst({
        where: {
          userId: item.ownerId,
          category: "MARKETPLACE_EXPIRY_WARNING",
          targetId: item.id
        }
      });

      if (!existingWarning) {
        await prisma.notification.create({
          data: {
            userId: item.ownerId,
            title: "İlanınızın Süresi Dolmak Üzere",
            content: `"${item.title}" başlıklı ilanınızın yayın süresi 3 gün içinde dolacaktır.`,
            type: "WARNING",
            category: "MARKETPLACE_EXPIRY_WARNING",
            targetId: item.id,
            link: "/panel/marketplace/my-items"
          }
        });

        await logMarketplaceAction(item.tenantId, item.ownerId, "EXPIRY_WARNING_SENT", {
          itemId: item.id,
          title: item.title
        });
      }
    }

  } catch (err) {
    console.error("[MARKETPLACE_EXPIRY_CHECK_ERROR]", err);
  }
}