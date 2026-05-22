import Link from "next/link";
import { Mail, MoreVertical, FileText, Calendar, Key } from "lucide-react";
import { Avatar, deptColor, Employee } from "./shared";
import { useState } from "react";

interface EmployeeGridProps {
  employees: Employee[];
}

function QuickActions({ emp }: { emp: Employee }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block text-left ml-auto">
      <button 
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(!open); }} 
        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors z-10 relative"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(false); }} />
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-30 py-1 overflow-hidden" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
            <button className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-blue-50 flex items-center gap-2 transition-colors">
              <Calendar className="w-3.5 h-3.5 text-blue-500" /> İzin Ata
            </button>
            <button className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-purple-50 flex items-center gap-2 transition-colors">
              <FileText className="w-3.5 h-3.5 text-purple-500" /> Zimmet Ver
            </button>
            <button className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-rose-50 flex items-center gap-2 transition-colors">
              <Key className="w-3.5 h-3.5 text-rose-500" /> Şifre Sıfırla
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function EmployeeGrid({ employees }: EmployeeGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {employees.map((emp) => (
        <Link key={emp.id} href={`/panel/employees/${emp.id}`} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all group relative block">
          <div className="flex items-start gap-3 mb-3">
            <Avatar name={`${emp.firstName} ${emp.lastName}`} photoUrl={emp.photoUrl} />
            <div>
              <h3 className="font-bold text-slate-800 text-sm">{emp.firstName} {emp.lastName}</h3>
              <p className="text-xs text-slate-500">{emp.title || "Ünvan Yok"}</p>
            </div>
            <QuickActions emp={emp} />
          </div>
          <div className="space-y-1 mt-3 pt-3 border-t border-gray-50">
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Mail className="w-3 h-3" /> {emp.email}
            </p>
            {emp.department && (
              <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold ${deptColor(emp.department)}`}>
                {emp.department}
              </span>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
