"use client";

import { useSession } from "next-auth/react";
import { Briefcase, Clock, CheckCircle2, Users } from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import DashboardStats from "@/components/DashboardStats";

export default function ReportsView() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";

  const barData = [
    { name: "Ocak", gun: 40 }, { name: "Şub", gun: 70 }, { name: "Mart", gun: 45 },
    { name: "Nis", gun: 90 }, { name: "May", gun: 65 }, { name: "Haz", gun: 30 },
    { name: "Tem", gun: 85 }, { name: "Ağu", gun: 50 }, { name: "Eyl", gun: 60 },
    { name: "Eki", gun: 40 }, { name: "Kas", gun: 30 }, { name: "Ara", gun: 20 }
  ];

  const pieData = [
    { name: "Yıllık Ücretli İzin", value: 65, color: "#4f46e5" },
    { name: "Mazeret İzni", value: 20, color: "#f59e0b" },
    { name: "Hastalık İzni", value: 10, color: "#ef4444" },
    { name: "Diğer", value: 5, color: "#94a3b8" }
  ];

  return (
    <div className="space-y-10">
       <DashboardStats 
         isSuperAdmin={isSuperAdmin}
         stats={[
           {
             id: 'total_used',
             title: 'Toplam Kullanılan',
             value: '450 Gün',
             subtitle: 'Şirket Geneli',
             icon: <Briefcase className="w-5 h-5" />,
             colorClass: 'bg-indigo-600',
             detailType: 'table'
           },
           {
             id: 'avg_leave',
             title: 'Ortalama İzin',
             value: '12 Gün',
             subtitle: 'Kişi Başı',
             icon: <Users className="w-5 h-5" />,
             colorClass: 'bg-emerald-600',
             detailType: 'table'
           },
           {
             id: 'active_on_leave',
             title: 'Aktif İzinliler',
             value: '12 Kişi',
             subtitle: 'Şu An İzinli',
             icon: <Clock className="w-5 h-5" />,
             colorClass: 'bg-amber-500',
             detailType: 'table'
           },
           {
             id: 'pending_reports',
             title: 'Bekleyen Onaylar',
             value: '8 Adet',
             subtitle: 'Yönetici Onayı',
             icon: <CheckCircle2 className="w-5 h-5" />,
             colorClass: 'bg-rose-500',
             detailType: 'table'
           }
         ]}
       />
       <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-slate-50 dark:bg-white/5 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 h-[400px]">
             <h4 className="text-[11px] font-black text-slate-400 uppercase italic tracking-widest mb-8">Aylık İzin Dağılımı</h4>
             <ResponsiveContainer width="100%" height="80%">
                <BarChart data={barData}>
                   <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                   <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                   <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 'bold' }} />
                   <Tooltip 
                     contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '16px', color: '#fff' }}
                     itemStyle={{ color: '#fff', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}
                   />
                   <Bar dataKey="gun" fill="#4f46e5" radius={[6, 6, 0, 0]} barSize={20} />
                </BarChart>
             </ResponsiveContainer>
          </div>
          <div className="bg-slate-50 dark:bg-white/5 p-8 rounded-[3rem] border border-slate-100 dark:border-white/5 h-[400px]">
             <h4 className="text-[11px] font-black text-slate-400 uppercase italic tracking-widest mb-8">İzin Türü Dağılımı</h4>
             <ResponsiveContainer width="100%" height="80%">
                <PieChart>
                   <Pie
                     data={pieData}
                     innerRadius={60}
                     outerRadius={100}
                     paddingAngle={5}
                     dataKey="value"
                   >
                     {pieData.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={entry.color} />
                     ))}
                   </Pie>
                   <Tooltip />
                   <Legend verticalAlign="bottom" height={36} formatter={(value) => <span className="text-[10px] font-black uppercase italic text-slate-500">{value}</span>} />
                </PieChart>
             </ResponsiveContainer>
          </div>
       </div>
    </div>
  );
}
