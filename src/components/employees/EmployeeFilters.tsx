import { Search, Table2, LayoutGrid } from "lucide-react";
import { clsx } from "clsx";

interface EmployeeFiltersProps {
  search: string;
  setSearch: (s: string) => void;
  filterDept: string;
  setFilterDept: (d: string) => void;
  departments: string[];
  filterStatus: string;
  setFilterStatus: (s: string) => void;
  view: "grid" | "table";
  switchView: (v: "grid" | "table") => void;
}

export default function EmployeeFilters({
  search, setSearch, filterDept, setFilterDept, departments, filterStatus, setFilterStatus, view, switchView
}: EmployeeFiltersProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-3 shadow-sm flex flex-wrap gap-2 items-center">
      <div className="relative flex-1 min-w-[180px]">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          type="text"
          placeholder="İsim, e-posta, departman ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)}
        className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
        <option value="">Tüm Departmanlar</option>
        {departments.map((d) => <option key={d} value={d}>{d}</option>)}
      </select>

      <div className="flex rounded-xl border border-gray-200 overflow-hidden">
        {[{ value: "", label: "Tümü" }, { value: "ACTIVE", label: "Aktif" }, { value: "PASSIVE", label: "Pasif" }].map((opt) => (
          <button key={opt.value} onClick={() => setFilterStatus(opt.value)}
            className={clsx("px-3 py-2 text-xs font-medium transition-colors",
              filterStatus === opt.value ? "bg-blue-600 text-white" : "bg-white text-slate-600 hover:bg-gray-50")}>
            {opt.label}
          </button>
        ))}
      </div>

      <div className="flex rounded-xl border border-gray-200 overflow-hidden ml-auto">
        <button onClick={() => switchView("table")}
          className={clsx("px-3 py-2 flex items-center gap-1.5 text-xs font-medium transition-colors",
            view === "table" ? "bg-blue-600 text-white" : "bg-white text-slate-600 hover:bg-gray-50")}>
          <Table2 className="w-3.5 h-3.5" />
          Tablo
        </button>
        <button onClick={() => switchView("grid")}
          className={clsx("px-3 py-2 flex items-center gap-1.5 text-xs font-medium transition-colors",
            view === "grid" ? "bg-blue-600 text-white" : "bg-white text-slate-600 hover:bg-gray-50")}>
          <LayoutGrid className="w-3.5 h-3.5" />
          Kart
        </button>
      </div>
    </div>
  );
}
