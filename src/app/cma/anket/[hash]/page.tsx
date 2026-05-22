import { prisma } from "@/lib/prisma";
import CmaSurveyForm from "@/components/cma/CmaSurveyForm";
import { Info } from "lucide-react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import crypto from "crypto";

export const dynamic = "force-dynamic";

export default async function CmaPublicSurveyPage(props: { params: Promise<{ hash: string }> }) {
  const params = await props.params;
  const hash = params.hash;

  let status: any = null;
  let finalHash = hash;

  const anketId = parseInt(hash);
  const isAnonymousOrDirectLink = !isNaN(anketId);

  if (isAnonymousOrDirectLink) {
    // 1. Kullanıcı panelden (veya anonim linkten) anket ID'si ile geldi
    const anket = await prisma.$queryRawUnsafe<any[]>(`
      SELECT id as anket_id, adi as anket_adi, donem 
      FROM cma_anket 
      WHERE id = ? AND durum IN ('yayinda', 'taslak')
    `, anketId);

    if (anket && anket.length > 0) {
      const anketData = anket[0];
      const session = await getServerSession(authOptions);

      // Taslak anketleri sadece adminler görebilir
      if (anketData.durum === 'taslak' && (!session || !['SUPER_ADMIN', 'COMPANY_ADMIN'].includes(session.user.role))) {
         // Erişim engellendi - status null kalarak Geçersiz Bağlantı gösterecek
      } else {
        status = { 
          durum: 'bekliyor', 
          anket_id: anketData.anket_id, 
          anket_adi: anketData.anket_adi, 
          donem: anketData.donem 
        };

        // Tam anonimlik ve mükerrer oy kontrolü için tutarlı hash üretimi
        if (session?.user?.email) {
          finalHash = crypto.createHash('md5').update(session.user.email + anketId).digest('hex');
          
          const existingStatus = await prisma.$queryRawUnsafe<any[]>(`
            SELECT durum FROM cma_yanit_durum WHERE uuid_hash = ? AND anket_id = ?
          `, finalHash, anketId);
          
          if (existingStatus && existingStatus.length > 0) {
            status.durum = existingStatus[0].durum;
          }
        } else {
          finalHash = crypto.randomUUID();
        }
      }
    }
  } else {
    // 2. Kullanıcı e-posta ile gelen orijinal UUID hash'i ile geldi
    const responseStatus = await prisma.$queryRawUnsafe<any[]>(`
      SELECT y.durum, y.anket_id, a.adi as anket_adi, a.donem
      FROM cma_yanit_durum y
      JOIN cma_anket a ON y.anket_id = a.id
      WHERE y.uuid_hash = ?
    `, hash);

    status = responseStatus?.[0];
  }

  if (!status) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-10">
        <div className="max-w-md w-full bg-white p-12 rounded-[3rem] shadow-xl text-center space-y-6">
           <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto">
              <Info className="w-10 h-10" />
           </div>
           <h1 className="text-2xl font-black italic uppercase text-slate-900">Geçersiz Bağlantı</h1>
           <p className="text-sm font-bold text-slate-500 italic">Bu anket bağlantısı geçersiz veya süresi dolmuş olabilir.</p>
        </div>
      </div>
    );
  }

  // Fetch questions for this survey (Asıl sorular)
  const sorular = await prisma.$queryRawUnsafe<any[]>(`
    SELECT s.id, s.soru_metni, s.likert_skala, k.konu_adi
    FROM cma_soru s
    JOIN cma_konu k ON s.konu_id = k.id
    WHERE k.anket_id = ${status.anket_id} AND s.aktif = 1 AND s.yedek_soru_mu = 0
    ORDER BY k.sira, s.id
  `);

  return (
    <CmaSurveyForm 
      anketAdi={status.anket_adi}
      donem={status.donem}
      sorular={sorular}
      anketId={status.anket_id}
      uuidHash={finalHash}
    />
  );
}
