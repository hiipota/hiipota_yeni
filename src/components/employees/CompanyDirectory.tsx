"use client";

import { useState, useEffect } from "react";
import { Search, Mail } from "lucide-react";
import { Avatar, deptColor, Employee } from "./shared";
import PremiumLoader from "@/components/PremiumLoader";

export default function CompanyDirectory() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [departments, setDepartments] = useState<string[]>([]);
  const [filterDept, setFilterDept] = useState("");

  useEffect(() => {
    fetch("/api/employees?directory=true&limit=100")
      .then(res => res.json())
      .then(data => {
        if (data.employees) {
          setEmployees(data.employees);
          
          // Extract unique departments
          const depts = new Set<string>();
          data.employees.forEach((emp: Employee) => {
            if (emp.department) depts.add(emp.department);
          });
          setDepartments(Array.from(depts).sort());
        }
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) return <PremiumLoader />;

  const filtered = employees.filter(emp => {
    if (filterDept && emp.department !== filterDept) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        emp.firstName.toLowerCase().includes(q) ||
        emp.lastName.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-3 shadow-sm flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="İsim veya e-posta ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select 
          value={filterDept} 
          onChange={(e) => setFilterDept(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">Tüm Departmanlar</option>
          {departments.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-slate-400">
           <p>Eşleşen personel bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((emp) => (
            <div key={emp.id} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-3">
                <Avatar name={`${emp.firstName} ${emp.lastName}`} photoUrl={emp.photoUrl} />
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">{emp.firstName} {emp.lastName}</h3>
                  <p className="text-xs text-slate-500">{emp.title || "Ünvan Yok"}</p>
                </div>
              </div>
              <div className="space-y-2 mt-3 pt-3 border-t border-gray-50">
                <a href={`mailto:${emp.email}`} className="text-[11px] text-slate-500 hover:text-blue-600 flex items-center gap-1.5 transition-colors">
                  <Mail className="w-3.5 h-3.5" /> {emp.email}
                </a>
                {emp.department && (
                  <span className={`inline-block px-2 py-0.5 rounded-lg text-[9px] font-bold ${deptColor(emp.department)}`}>
                    {emp.department}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
