import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma as prismaClient } from "@/lib/prisma";

const prisma = prismaClient as any;
import crypto from "crypto";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Yetkisiz erişim" }, { status: 401 });
  }

  const tenantId = session.user.tenantId;
  const data = await req.json();
  const { periodId, selections } = data; // selections: { SUBORDINATE: [], PEER: [], COLLEAGUE: [], EXTERNAL: [] }

  try {
    // 1. İç Katılımcıları İşle (SUBORDINATE, PEER, COLLEAGUE)
    const internalCategories = ["SUBORDINATE", "PEER", "COLLEAGUE"];
    
    for (const category of internalCategories) {
      const items = selections[category] || [];
      for (const emp of items) {
        await prisma.evalParticipant.upsert({
          where: {
            // Basitleştirilmiş kontrol: Evaluatee, Evaluator, Period ve Rel bazlı tekil olmalı
            // Prisma şemasında bu composite index olmayabilir, bu yüzden findFirst + create kullanıyoruz
            evaluateeId_evaluatorId_periodId: {
              evaluateeId: session.user.id,
              evaluatorId: emp.id,
              periodId
            }
          },
          update: { relationship: category as any },
          create: {
            tenantId,
            periodId,
            evaluateeId: session.user.id,
            evaluatorId: emp.id,
            relationship: category as any,
            status: "PENDING",
          }
        });

        // Bildirim Kuyruğuna Ekle (İç Katılımcı)
        await prisma.evalNotificationQueue.create({
          data: {
            tenantId,
            channel: "PORTAL",
            recipientId: emp.id,
            subject: "Yeni Değerlendirme Görevi",
            body: `${session.user.name} için bir 360° değerlendirme formu doldurmanız beklenmektedir.`,
            status: "PENDING",
            scheduledAt: new Date()
          }
        });
      }
    }

    // 2. Dış Katılımcıları İşle (EXTERNAL)
    if (selections.EXTERNAL?.length > 0) {
      for (const ext of selections.EXTERNAL) {
        const token = crypto.randomBytes(32).toString("hex");
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 30); // 30 gün geçerli

        const reviewer = await prisma.externalReviewer.create({
          data: {
            tenantId,
            name: ext.name,
            email: ext.email,
            token,
            expiresAt,
          }
        });

        await prisma.evalParticipant.create({
          data: {
            tenantId,
            periodId,
            evaluateeId: session.user.id,
            externalId: reviewer.id,
            relationship: "EXTERNAL",
            status: "PENDING",
          }
        });

        // Simülasyon için Kuyruğa Ekle
        await prisma.evalNotificationQueue.create({
          data: {
            tenantId,
            channel: "EMAIL",
            recipientId: null,
            externalEmail: ext.email,
            subject: "360° Değerlendirme Daveti",
            body: `Sayın ${ext.name}, ${session.user.name} için bir değerlendirme süreci başlatılmıştır. Katılmak için link: /public/eval/${token}`,
            status: "PENDING",
            scheduledAt: new Date()
          }
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Participants POST Error:", error);
    return NextResponse.json({ error: "Sunucu hatası" }, { status: 500 });
  }
}
