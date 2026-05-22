"use client";

import { 
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend
} from "recharts";
import { Activity } from "lucide-react";

export function FleetComplianceChart({ data }: { data: any }) {
  return (
    <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-xl">
       <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-8 italic flex items-center gap-2">
         <Activity className="w-4 h-4 text-indigo-500" /> Uyumluluk Matrisi
       </h3>
       <div className="h-[280px]">
         <ResponsiveContainer width="100%" height="100%">
           <PieChart>
              <Pie data={data || []} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">
                {(data || []).map((entry: any, index: number) => <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />)}
              </Pie>
              <Tooltip />
              <Legend iconType="circle" />
           </PieChart>
         </ResponsiveContainer>
       </div>
    </div>
  );
}
