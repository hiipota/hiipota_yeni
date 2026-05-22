import Link from "next/link";
import { Eye, GripVertical, MoreVertical, FileText, Calendar, Key, Edit2 } from "lucide-react";
import { Avatar, InfoTooltip, deptColor, Employee } from "./shared";
import { EmployeeFieldConfig } from "@/lib/employee-fields";
import { useState } from "react";
import { clsx } from "clsx";

interface EmployeeTableProps {
  employees: Employee[];
  fieldConfig: EmployeeFieldConfig[];
  colWidths: Record<string, number>;
  onResizeStart: (e: React.MouseEvent, key: string) => void;
  onEdit?: (emp: Employee) => void;
  canEdit?: boolean;
}

function QuickActions({ emp, onEdit, canEdit }: { emp: Employee, onEdit?: (e: Employee) => void, canEdit?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block text-left ml-2">
      <button onClick={() => setOpen(!open)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors">
        <MoreVertical className="w-4 h-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-20 py-1 overflow-hidden">
            {canEdit && onEdit && (
              <button 
                onClick={() => { onEdit(emp); setOpen(false); }}
                className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-blue-50 flex items-center gap-2 transition-colors font-bold"
              >
                <Edit2 className="w-3.5 h-3.5 text-blue-500" /> Bilgileri Düzenle
              </button>
            )}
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

export default function EmployeeTable({ employees, fieldConfig, colWidths, onResizeStart, onEdit, canEdit }: EmployeeTableProps) {

  const formatDate = (d?: string) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
  };

  const renderCellValue = (emp: Employee, field: EmployeeFieldConfig) => {
    // Relation handling for manager fields
    let val = emp[field.key];
    if (field.type === "user-select") {
      const relationKey = field.key.replace("Id", "");
      const relationData = (emp as any)[relationKey];
      if (relationData?.firstName) {
        return `${relationData.firstName} ${relationData.lastName}`;
      }
    }

    if (val === null || val === undefined || val === "") return <span className="text-slate-300">—</span>;

    switch (field.type) {
      case "date": return formatDate(val);
      case "currency": return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(val);
      case "select":
        if (field.key === "department") return <span className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold ${deptColor(val)}`}>{val}</span>;
        if (field.key === "gender") {
           if (val === "MALE") return "Erkek";
           if (val === "FEMALE") return "Kadın";
           return val;
        }
        return val;
      default: return val;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="text-sm border-collapse" style={{ tableLayout: "fixed", width: "max-content" }}>
          <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="w-[50px] px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider"></th>
                <th className="w-[200px] px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider text-left">Ad Soyad</th>
                {fieldConfig.filter(f => f.key !== "firstName" && f.key !== "lastName" && f.key !== "photo").map((field) => (
                  <th
                    key={field.key}
                    className="relative text-left px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider select-none border-l border-gray-100/30"
                    style={{ width: colWidths[field.key] || 150 }}
                  >
                    <div className="flex items-center gap-1">
                      {field.label}
                      {field.description && <InfoTooltip text={field.description} />}
                    </div>
                    <span
                      onMouseDown={(e) => onResizeStart(e, field.key)}
                      className="absolute right-0 top-0 h-full w-2 cursor-col-resize hover:bg-blue-400/20 transition-colors"
                    />
                  </th>
                ))}
                <th className="w-[120px] px-3 py-1 text-[10px] font-black text-slate-400 uppercase tracking-wider text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50/50">
              {employees.map((emp) => (
                <tr 
                  key={emp.id} 
                  className={clsx(
                    "hover:bg-blue-50/20 transition-colors group border-b border-gray-50/30 last:border-0",
                    canEdit && onEdit && "cursor-pointer"
                  )}
                  onDoubleClick={() => canEdit && onEdit && onEdit(emp)}
                >
                  <td className="px-3 py-0.5 text-center">
                    <Avatar name={`${emp.firstName} ${emp.lastName}`} size="sm" photoUrl={emp.photoUrl} />
                  </td>
                  <td className="px-3 py-0.5 font-bold text-slate-800 text-[11px] italic">
                    {emp.firstName} {emp.lastName}
                  </td>
                  {fieldConfig.filter(f => f.key !== "firstName" && f.key !== "lastName" && f.key !== "photo").map((field) => (
                    <td key={field.key} className="px-3 py-0.5 text-[11px] text-slate-600 truncate border-l border-gray-100/30 font-medium italic">
                      {renderCellValue(emp, field)}
                    </td>
                  ))}
                  <td className="px-3 py-0.5 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-0.5">
                      {canEdit && onEdit && (
                        <button 
                          onClick={() => onEdit(emp)}
                          className="p-1 rounded-lg hover:bg-indigo-50 text-indigo-600 transition-colors"
                          title="Düzenle"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <Link href={`/panel/employees/${emp.id}`} className="p-1 rounded-lg hover:bg-blue-50 text-blue-600 transition-colors">
                        <Eye className="w-3.5 h-3.5" />
                      </Link>
                      <QuickActions emp={emp} onEdit={onEdit} canEdit={canEdit} />
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-100 text-[10px] text-slate-400 flex items-center gap-1">
        <GripVertical className="w-3 h-3 rotate-90" />
        Sütunları başlıklarından tutup genişletebilirsiniz. Satıra çift tıklayarak düzenleyebilirsiniz.
      </div>
    </div>
  );
}
