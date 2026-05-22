"use client";

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

interface Props {
  data: any[];
  title: string;
  type: "pie" | "bar" | "area" | "line";
  dataKey: string;
  nameKey?: string;
  height?: number;
}

// Yükleme sırasında gösterilecek İskelet (Skeleton)
function SmartChartSkeleton({ height = 320 }: { height?: number }) {
  return (
    <div className="bg-white rounded-[3rem] border border-slate-100 p-8 shadow-sm flex flex-col items-center justify-center animate-pulse" style={{ height: height + 100 }}>
       <div className="flex flex-col items-center gap-4 opacity-50">
          <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
          <p className="text-[10px] font-black uppercase italic tracking-widest text-slate-400">Grafik Yükleniyor...</p>
       </div>
    </div>
  );
}

// Ağır recharts kütüphanesini ana JS paketinden çıkarıp, sadece grafik ekranda göründüğünde indiriyoruz (Lazy Loading)
const SmartChart = dynamic(() => import('./SmartChartBase'), {
  ssr: false,
  loading: () => <SmartChartSkeleton />
});

export default SmartChart;
