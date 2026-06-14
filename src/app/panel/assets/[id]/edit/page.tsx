"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { EditAssetModal } from '../../components/EditAssetModal';

export default function EditAssetPage() {
  const { id } = useParams();
  const router = useRouter();
  const [asset, setAsset] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/assets/${id}`)
      .then(res => res.json())
      .then(data => {
        if(data.asset) setAsset(data.asset);
      });
  }, [id]);

  if (!asset) return <div className="p-12 text-center">Yükleniyor...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-black mb-6 uppercase italic">Zimmet Düzenle</h1>
      <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-6 shadow-xl border border-slate-100 dark:border-white/5 relative min-h-[600px]">
        <EditAssetModal 
          asset={asset} 
          onClose={() => router.push('/panel/assets')} 
          onUpdate={() => router.push('/panel/assets')}
        />
      </div>
    </div>
  );
}
