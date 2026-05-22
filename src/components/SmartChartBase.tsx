"use client";

import { useState } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area, LineChart, Line
} from "recharts";
import { BarChart3, PieChart as PieIcon, TrendingUp, Activity, LayoutGrid } from "lucide-react";

const COLORS = ['#4f46e5', '#7c3aed', '#db2777', '#ea580c', '#16a34a', '#0891b2', '#2563eb'];

interface Props {
  data: any[];
  title: string;
  type: "pie" | "bar" | "area" | "line";
  dataKey: string;
  nameKey?: string;
  height?: number;
}

export default function SmartChart({ data, title, type: initialType, dataKey, nameKey = "name", height = 320 }: Props) {
  const [currentType, setCurrentType] = useState(initialType);

  const renderChart = () => {
    switch (currentType) {
      case "pie":
        return (
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={80}
              outerRadius={120}
              paddingAngle={5}
              dataKey={dataKey}
              nameKey={nameKey}
            >
              {data?.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
              ))}
            </Pie>
            <Tooltip 
              contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.1)' }}
              itemStyle={{ fontWeight: '800', textTransform: 'uppercase', fontSize: '10px' }}
            />
            <Legend iconType="circle" />
          </PieChart>
        );
      case "bar":
        return (
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey={nameKey} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} />
            <Tooltip 
              contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.1)' }}
            />
            <Bar dataKey={dataKey} fill="#4f46e5" radius={[10, 10, 0, 0]} />
          </BarChart>
        );
      case "area":
        return (
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey={nameKey} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} />
            <Tooltip 
              contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.1)' }}
            />
            <Area type="monotone" dataKey={dataKey} stroke="#4f46e5" strokeWidth={4} fillOpacity={1} fill="url(#colorValue)" />
          </AreaChart>
        );
      case "line":
        return (
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey={nameKey} axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} />
            <Tooltip 
              contentStyle={{ borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.1)' }}
            />
            <Line type="monotone" dataKey={dataKey} stroke="#4f46e5" strokeWidth={4} dot={{ r: 6, fill: '#4f46e5', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 8 }} />
          </LineChart>
        );
      default:
        return null;
    }
  };

  return (
    <div className="bg-white rounded-[3rem] border border-slate-100 p-8 shadow-xl hover:shadow-2xl transition-all h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-xl font-black text-slate-900 flex items-center gap-3">
          {currentType === "pie" ? <PieIcon className="w-6 h-6 text-indigo-600" /> : <BarChart3 className="w-6 h-6 text-indigo-600" />}
          {title}
        </h3>
        <div className="flex items-center bg-slate-50 p-1 rounded-2xl border border-slate-100">
           <button 
             onClick={() => setCurrentType(initialType === "pie" ? "pie" : "bar")}
             className={`p-2 rounded-xl transition-all ${currentType === (initialType === "pie" ? "pie" : "bar") ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
           >
             {initialType === "pie" ? <PieIcon className="w-4 h-4" /> : <BarChart3 className="w-4 h-4" />}
           </button>
           <button 
             onClick={() => setCurrentType(initialType === "pie" ? "bar" : "line")}
             className={`p-2 rounded-xl transition-all ${currentType === (initialType === "pie" ? "bar" : "line") ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
           >
             {initialType === "pie" ? <BarChart3 className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
           </button>
           {(initialType === "area" || initialType === "line") && (
              <button 
                onClick={() => setCurrentType("area")}
                className={`p-2 rounded-xl transition-all ${currentType === "area" ? 'bg-white shadow-sm text-indigo-600' : 'text-slate-400 hover:text-slate-600'}`}
              >
                <TrendingUp className="w-4 h-4" />
              </button>
           )}
        </div>
      </div>
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height={height}>
          {renderChart() || <div>Veri Yok</div>}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
