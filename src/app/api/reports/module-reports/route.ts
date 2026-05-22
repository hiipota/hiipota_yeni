import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { prisma } from "@/lib/prisma";

import { authOptions } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const moduleId = searchParams.get("moduleId");
  const reportId = searchParams.get("reportId");
  const tenantId = searchParams.get("tenantId");

  if (!moduleId || !reportId) {
    return NextResponse.json({ error: "moduleId and reportId required" }, { status: 400 });
  }

  const user = session.user as any;
  const role = user.role;
  const isAdmin = role === "SUPER_ADMIN" || role === "COMPANY_ADMIN";
  const isSuperAdmin = role === "SUPER_ADMIN";

  // Security: Only SUPER_ADMIN can override tenantId via query params
  const tid = (isSuperAdmin && tenantId && tenantId !== "null") 
    ? tenantId 
    : user.tenantId;

  if (!tid) {
    return NextResponse.json({ error: "Tenant ID required" }, { status: 400 });
  }

  // Security: Check module authorization for non-admins
  if (!isAdmin) {
    const authorizedModules = user.authorizedModules || [];
    if (!authorizedModules.includes(moduleId)) {
      return NextResponse.json({ error: "No permission for this module" }, { status: 403 });
    }
  }

  try {
    // Pass user info to generateReport for row-level filtering
    const result = await generateReport(moduleId, reportId, tid, user);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ columns: [], rows: [], error: err.message });
  }
}

async function generateReport(moduleId: string, reportId: string, tenantId: string | null, user: any) {
  const isEmployee = user.role === "EMPLOYEE";
  const employeeId = user.employeeId;

  // Base filter for multi-tenancy
  const where: any = tenantId ? { tenantId } : {};

  // Row-level security for employees
  if (isEmployee) {
    if (!employeeId) {
       throw new Error("Employee record not found for this user.");
    }
    
    // Add employee filter to the where clause for relevant tables
    // For some reports, we might want to block them entirely for employees
    const restrictedReports = [
      "emp_dept_dist", "emp_hire_exit", "emp_seniority", "emp_comparison",
      "emp_dept_analytics", "perf_dept", "perf_top_bottom", "perf_trend",
      "exp_employee", "ot_dept", "ot_budget", "prj_cost", "tkt_dept", "tkt_resolution"
    ];

    if (restrictedReports.includes(reportId)) {
      throw new Error("You do not have permission to view this corporate report.");
    }

    // Filter by employeeId for specific models
    const employeeFilteredModels = ["employee", "leaveBalance", "leaveRequest", "asset", "expense", "overtimePreApproval", "overtimeBudget", "workflowInstance", "candidate", "ticket"];
    // Note: In generateReport, we apply 'where' to different models.
    // We need to be careful inside the switch.
  }

  switch (reportId) {
    // ─── PERSONEL ───
    case "emp_active_list": {
      const emps = await prisma.employee.findMany({
        where: { ...where, employmentStatus: "ACTIVE", ...(isEmployee ? { id: employeeId } : {}) },
        select: { firstName: true, lastName: true, email: true, department: true, title: true, phone: true, hireDate: true },
        take: 500,
      });
      return {
        columns: ["Ad", "Soyad", "E-posta", "Departman", "Unvan", "Telefon", "İşe Giriş"],
        rows: emps.map(e => ({
          "Ad": e.firstName, "Soyad": e.lastName, "E-posta": e.email,
          "Departman": e.department || "-", "Unvan": e.title || "-",
          "Telefon": e.phone || "-", "İşe Giriş": e.hireDate ? new Date(e.hireDate).toLocaleDateString("tr-TR") : "-"
        }))
      };
    }
    case "emp_dept_dist": {
      const emps = await prisma.employee.findMany({ where: { ...where, employmentStatus: "ACTIVE" }, select: { department: true } });
      const deptMap: Record<string, number> = {};
      emps.forEach(e => { const d = e.department || "Tanımsız"; deptMap[d] = (deptMap[d] || 0) + 1; });
      return {
        columns: ["Departman", "Personel Sayısı", "Oran (%)"],
        rows: Object.entries(deptMap).sort((a, b) => b[1] - a[1]).map(([dept, count]) => ({
          "Departman": dept, "Personel Sayısı": count, "Oran (%)": ((count / emps.length) * 100).toFixed(1)
        }))
      };
    }
    case "emp_hire_exit": {
      const emps = await prisma.employee.findMany({
        where, select: { firstName: true, lastName: true, department: true, hireDate: true, terminationDate: true, employmentStatus: true },
      });
      return {
        columns: ["Ad Soyad", "Departman", "İşe Giriş", "İşten Çıkış", "Durum"],
        rows: emps.map(e => ({
          "Ad Soyad": `${e.firstName} ${e.lastName}`, "Departman": e.department || "-",
          "İşe Giriş": e.hireDate ? new Date(e.hireDate).toLocaleDateString("tr-TR") : "-",
          "İşten Çıkış": e.terminationDate ? new Date(e.terminationDate).toLocaleDateString("tr-TR") : "-",
          "Durum": e.employmentStatus === "ACTIVE" ? "Aktif" : "Pasif"
        }))
      };
    }
    case "emp_seniority": {
      const emps = await prisma.employee.findMany({
        where: { ...where, employmentStatus: "ACTIVE" },
        select: { firstName: true, lastName: true, department: true, hireDate: true },
      });
      const now = new Date();
      return {
        columns: ["Ad Soyad", "Departman", "İşe Giriş", "Kıdem (Yıl)", "Kıdem (Ay)"],
        rows: emps.filter(e => e.hireDate).map(e => {
          const diff = now.getTime() - new Date(e.hireDate!).getTime();
          const years = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
          const months = Math.floor(diff / (30.44 * 24 * 60 * 60 * 1000));
          return {
            "Ad Soyad": `${e.firstName} ${e.lastName}`, "Departman": e.department || "-",
            "İşe Giriş": new Date(e.hireDate!).toLocaleDateString("tr-TR"),
            "Kıdem (Yıl)": years, "Kıdem (Ay)": months
          };
        }).sort((a, b) => (b["Kıdem (Ay)"] as number) - (a["Kıdem (Ay)"] as number))
      };
    }
    case "emp_comparison": {
      const emps = await prisma.employee.findMany({
        where: { ...where, employmentStatus: "ACTIVE" },
        select: { id: true, firstName: true, lastName: true, department: true, title: true, email: true, phone: true, hireDate: true, salary: true, educationLevel: true },
        take: 100,
      });
      return {
        columns: ["Ad Soyad", "Departman", "Unvan", "E-posta", "İşe Giriş", "Eğitim"],
        rows: emps.map(e => ({
          "Ad Soyad": `${e.firstName} ${e.lastName}`, "Departman": e.department || "-",
          "Unvan": e.title || "-", "E-posta": e.email,
          "İşe Giriş": e.hireDate ? new Date(e.hireDate).toLocaleDateString("tr-TR") : "-",
          "Eğitim": e.educationLevel || "-"
        }))
      };
    }

    // ─── İZİN ───
    case "leave_balance": {
      const balances = await prisma.leaveBalance.findMany({
        where: { ...where, year: new Date().getFullYear(), ...(isEmployee ? { employeeId } : {}) },
        include: { employee: { select: { firstName: true, lastName: true, department: true } } },
      });
      return {
        columns: ["Ad Soyad", "Departman", "İzin Türü", "Hak Edilen", "Kullanılan", "Kalan"],
        rows: balances.map(b => ({
          "Ad Soyad": `${b.employee.firstName} ${b.employee.lastName}`,
          "Departman": b.employee.department || "-",
          "İzin Türü": b.leaveTypeCode, "Hak Edilen": b.entitledDays,
          "Kullanılan": b.usedDays, "Kalan": b.entitledDays - b.usedDays - b.pendingDays
        }))
      };
    }
    case "leave_pending": {
      const pending = await prisma.leaveRequest.findMany({
        where: { ...where, status: "PENDING", ...(isEmployee ? { employeeId } : {}) },
        include: { employee: { select: { firstName: true, lastName: true, department: true } } },
      });
      return {
        columns: ["Ad Soyad", "Departman", "Başlangıç", "Bitiş", "Gün", "İzin Türü"],
        rows: pending.map(l => ({
          "Ad Soyad": `${l.employee.firstName} ${l.employee.lastName}`,
          "Departman": l.employee.department || "-",
          "Başlangıç": new Date(l.startDate).toLocaleDateString("tr-TR"),
          "Bitiş": new Date(l.endDate).toLocaleDateString("tr-TR"),
          "Gün": l.workingDays, "İzin Türü": l.leaveTypeCode
        }))
      };
    }

    // ─── ZİMMET ───
    case "asset_active": {
      const assets = await prisma.asset.findMany({
        where: { ...where, status: "ASSIGNED", ...(isEmployee ? { employeeId } : {}) },
        include: { employee: { select: { firstName: true, lastName: true } } },
      });
      return {
        columns: ["Varlık Adı", "Kategori", "Seri No", "Atanan Personel", "Atanma Tarihi"],
        rows: assets.map(a => ({
          "Varlık Adı": a.name, "Kategori": a.category, "Seri No": a.serialNumber || "-",
          "Atanan Personel": a.employee ? `${a.employee.firstName} ${a.employee.lastName}` : "-",
          "Atanma Tarihi": a.assignedAt ? new Date(a.assignedAt).toLocaleDateString("tr-TR") : "-"
        }))
      };
    }
    case "asset_category": {
      const assets = await prisma.asset.findMany({ where, select: { category: true, status: true } });
      const catMap: Record<string, { total: number; assigned: number }> = {};
      assets.forEach(a => {
        if (!catMap[a.category]) catMap[a.category] = { total: 0, assigned: 0 };
        catMap[a.category].total++;
        if (a.status === "ASSIGNED") catMap[a.category].assigned++;
      });
      return {
        columns: ["Kategori", "Toplam", "Zimmetli", "Kullanılabilir"],
        rows: Object.entries(catMap).map(([cat, v]) => ({
          "Kategori": cat, "Toplam": v.total, "Zimmetli": v.assigned, "Kullanılabilir": v.total - v.assigned
        }))
      };
    }

    // ─── MASRAF ───
    case "exp_summary":
    case "exp_monthly": {
      const expenses = await prisma.expense.findMany({
        where: { ...where, ...(isEmployee ? { employeeId } : {}) }, include: { employee: { select: { firstName: true, lastName: true, department: true } } },
      });
      return {
        columns: ["Ad Soyad", "Departman", "Başlık", "Tutar", "Kategori", "Durum", "Tarih", "Para Birimi"],
        rows: expenses.map(e => ({
          "Ad Soyad": `${e.employee.firstName} ${e.employee.lastName}`,
          "Departman": e.employee.department || "-",
          "Başlık": e.title, "Tutar": e.amount.toLocaleString(), "Kategori": e.category, 
          "Durum": e.status === "APPROVED" ? "Onaylı" : e.status === "PENDING" ? "Bekleyen" : "Reddedilen",
          "Tarih": new Date(e.expenseDate).toLocaleDateString("tr-TR"),
          "Para Birimi": e.currency
        }))
      };
    }
    case "exp_pending":
    case "exp_waiting": {
      const pending = await prisma.expense.findMany({
        where: { ...where, status: "PENDING", ...(isEmployee ? { employeeId } : {}) },
        include: { employee: { select: { firstName: true, lastName: true, department: true } } },
      });
      return {
        columns: ["Ad Soyad", "Departman", "Masraf Başlığı", "Tutar", "Kategori", "Başvuru Tarihi"],
        rows: pending.map(e => ({
          "Ad Soyad": `${e.employee.firstName} ${e.employee.lastName}`,
          "Departman": e.employee.department || "-",
          "Masraf Başlığı": e.title, "Tutar": `${e.amount.toLocaleString()} ${e.currency}`,
          "Kategori": e.category, "Başvuru Tarihi": new Date(e.expenseDate).toLocaleDateString("tr-TR")
        }))
      };
    }

    // ─── TALEPLER ───
    case "tkt_status": {
      const tickets = await prisma.ticket.findMany({
        where: { ...where, ...(isEmployee ? { requesterId: user.id } : {}) }, include: { requester: { select: { firstName: true, lastName: true } }, template: { select: { name: true } } },
      });
      return {
        columns: ["Talep No", "Konu", "Şablon", "Talep Eden", "Durum", "Öncelik", "Tarih"],
        rows: tickets.map(t => ({
          "Talep No": t.id.slice(-6).toUpperCase(),
          "Konu": t.subject, "Şablon": t.template.name,
          "Talep Eden": `${t.requester.firstName} ${t.requester.lastName}`,
          "Durum": t.status, "Öncelik": t.priority,
          "Tarih": new Date(t.createdAt).toLocaleDateString("tr-TR")
        }))
      };
    }

    // ─── FİLO ───
    case "fleet_status": {
      const vehicles = await prisma.vehicleDetail.findMany({
        where: tenantId ? { asset: { tenantId } } : {},
        include: { asset: { select: { name: true, status: true, employee: { select: { firstName: true, lastName: true } } } } },
      });
      return {
        columns: ["Plaka", "Araç", "Durum", "Kullanıcı", "Sigorta", "Muayene", "Risk"],
        rows: vehicles.map(v => ({
          "Plaka": v.plate, "Araç": v.asset.name,
          "Durum": v.primaryStatus, "Kullanıcı": v.asset.employee ? `${v.asset.employee.firstName} ${v.asset.employee.lastName}` : "-",
          "Sigorta": v.insuranceStatus || "-", "Muayene": v.inspectionStatus || "-", "Risk": (v as any).riskLevel || "-"
        }))
      };
    }

    // ─── İZİN EK ───
    case "leave_dept_usage": {
      const reqs = await prisma.leaveRequest.findMany({ where: { ...where, status: "APPROVED" }, include: { employee: { select: { department: true } } } });
      const m: Record<string, number> = {};
      reqs.forEach(r => { const d = r.employee.department || "Tanımsız"; m[d] = (m[d] || 0) + r.workingDays; });
      return { columns: ["Departman", "Kullanılan Gün"], rows: Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([d,g])=>({"Departman":d,"Kullanılan Gün":g})) };
    }
    case "leave_trend": {
      const reqs = await prisma.leaveRequest.findMany({ where: { ...where, status: "APPROVED" }, select: { startDate: true, workingDays: true } });
      const m: Record<string, number> = {};
      reqs.forEach(r => { const k = new Date(r.startDate).toLocaleDateString("tr-TR",{year:"numeric",month:"long"}); m[k]=(m[k]||0)+r.workingDays; });
      return { columns: ["Ay", "Toplam Gün"], rows: Object.entries(m).map(([a,g])=>({"Ay":a,"Toplam Gün":g})) };
    }
    case "leave_top_users": {
      const reqs = await prisma.leaveRequest.findMany({ where: { ...where, status: "APPROVED" }, include: { employee: { select: { firstName: true, lastName: true, department: true } } } });
      const m: Record<string, { name: string; dept: string; days: number }> = {};
      reqs.forEach(r => { const k = `${r.employee.firstName} ${r.employee.lastName}`; if(!m[k]) m[k]={name:k,dept:r.employee.department||"-",days:0}; m[k].days+=r.workingDays; });
      return { columns: ["Ad Soyad","Departman","Toplam Gün"], rows: Object.values(m).sort((a,b)=>b.days-a.days).slice(0,20).map(v=>({"Ad Soyad":v.name,"Departman":v.dept,"Toplam Gün":v.days})) };
    }

    // ─── PERFORMANS ───
    case "perf_scores": {
      const revs = await prisma.performanceReview.findMany({ where: { ...where, ...(isEmployee ? { employeeId } : {}) }, include: { employee: { select: { firstName: true, lastName: true, department: true } } } });
      return { columns: ["Ad Soyad","Departman","Dönem","Genel Skor","Durum"], rows: revs.map(r=>({"Ad Soyad":`${r.employee.firstName} ${r.employee.lastName}`,"Departman":r.employee.department||"-","Dönem":r.period,"Genel Skor":r.overallScore?.toFixed(1)||"-","Durum":r.status})) };
    }
    case "perf_dept": {
      const revs = await prisma.performanceReview.findMany({ where, include: { employee: { select: { department: true } } } });
      const m: Record<string, { total: number; count: number }> = {};
      revs.forEach(r => { const d=r.employee.department||"Tanımsız"; if(!m[d]) m[d]={total:0,count:0}; if(r.overallScore){m[d].total+=r.overallScore;m[d].count++;} });
      return { columns: ["Departman","Ortalama Skor","Değerlendirilen"], rows: Object.entries(m).map(([d,v])=>({"Departman":d,"Ortalama Skor":v.count?( v.total/v.count).toFixed(1):"-","Değerlendirilen":v.count})) };
    }
    case "perf_goals": {
      const goals = await prisma.performanceGoal.findMany({ where: { ...where, ...(isEmployee ? { employeeId } : {}) }, include: { employee: { select: { firstName: true, lastName: true } } } });
      return { columns: ["Ad Soyad","Hedef","Ağırlık","İlerleme (%)","Durum"], rows: goals.map(g=>({"Ad Soyad":`${g.employee.firstName} ${g.employee.lastName}`,"Hedef":g.title,"Ağırlık":g.weight,"İlerleme (%)":g.progress,"Durum":g.status})) };
    }
    case "perf_top_bottom": {
      const revs = await prisma.performanceReview.findMany({ where, include: { employee: { select: { firstName: true, lastName: true, department: true } } }, orderBy: { overallScore: "desc" } });
      return { columns: ["Sıra","Ad Soyad","Departman","Skor"], rows: revs.filter(r=>r.overallScore).map((r,i)=>({"Sıra":i+1,"Ad Soyad":`${r.employee.firstName} ${r.employee.lastName}`,"Departman":r.employee.department||"-","Skor":r.overallScore?.toFixed(1)})) };
    }
    case "perf_trend": {
      const revs = await prisma.performanceReview.findMany({ where, select: { period: true, overallScore: true } });
      const m: Record<string, { total: number; count: number }> = {};
      revs.forEach(r => { if(!m[r.period]) m[r.period]={total:0,count:0}; if(r.overallScore){m[r.period].total+=r.overallScore;m[r.period].count++;} });
      return { columns: ["Dönem","Ortalama Skor","Katılımcı"], rows: Object.entries(m).map(([p,v])=>({"Dönem":p,"Ortalama Skor":v.count?(v.total/v.count).toFixed(1):"-","Katılımcı":v.count})) };
    }

    // ─── ZİMMET EK ───
    case "asset_employee": {
      const assets = await prisma.asset.findMany({ where: { ...where, status: "ASSIGNED" }, include: { employee: { select: { firstName: true, lastName: true, department: true } } } });
      const m: Record<string, { name: string; dept: string; count: number }> = {};
      assets.forEach(a => { if(a.employee){ const k=`${a.employee.firstName} ${a.employee.lastName}`; if(!m[k]) m[k]={name:k,dept:a.employee.department||"-",count:0}; m[k].count++; } });
      return { columns: ["Ad Soyad","Departman","Zimmet Sayısı"], rows: Object.values(m).sort((a,b)=>b.count-a.count).map(v=>({"Ad Soyad":v.name,"Departman":v.dept,"Zimmet Sayısı":v.count})) };
    }
    case "asset_history": {
      const assets = await prisma.asset.findMany({ where, include: { employee: { select: { firstName: true, lastName: true } } }, orderBy: { updatedAt: "desc" }, take: 100 });
      return { columns: ["Varlık","Kategori","Durum","Atanan","Tarih"], rows: assets.map(a=>({"Varlık":a.name,"Kategori":a.category,"Durum":a.status,"Atanan":a.employee?`${a.employee.firstName} ${a.employee.lastName}`:"-","Tarih":new Date(a.updatedAt).toLocaleDateString("tr-TR")})) };
    }
    case "asset_available": {
      const assets = await prisma.asset.findMany({ where: { ...where, status: { not: "ASSIGNED" } } });
      return { columns: ["Varlık","Kategori","Seri No","Durum"], rows: assets.map(a=>({"Varlık":a.name,"Kategori":a.category,"Seri No":a.serialNumber||"-","Durum":a.status})) };
    }

    // ─── MASRAF EK ───
    case "exp_category": {
      const exps = await prisma.expense.findMany({ where, select: { category: true, amount: true, currency: true } });
      const m: Record<string, { total: number; count: number }> = {};
      exps.forEach(e => { if(!m[e.category]) m[e.category]={total:0,count:0}; m[e.category].total+=e.amount; m[e.category].count++; });
      return { columns: ["Kategori","Toplam Tutar","Adet"], rows: Object.entries(m).sort((a,b)=>b[1].total-a[1].total).map(([c,v])=>({"Kategori":c,"Toplam Tutar":v.total.toLocaleString()+" TRY","Adet":v.count})) };
    }
    case "exp_employee": {
      const exps = await prisma.expense.findMany({ where, include: { employee: { select: { firstName: true, lastName: true, department: true } } } });
      const m: Record<string, { name: string; dept: string; total: number; count: number }> = {};
      exps.forEach(e => { const k=`${e.employee.firstName} ${e.employee.lastName}`; if(!m[k]) m[k]={name:k,dept:e.employee.department||"-",total:0,count:0}; m[k].total+=e.amount; m[k].count++; });
      return { columns: ["Ad Soyad","Departman","Toplam Tutar","Masraf Sayısı"], rows: Object.values(m).sort((a,b)=>b.total-a.total).map(v=>({"Ad Soyad":v.name,"Departman":v.dept,"Toplam Tutar":v.total.toLocaleString()+" TRY","Masraf Sayısı":v.count})) };
    }
    case "exp_trend": {
      const exps = await prisma.expense.findMany({ where, select: { expenseDate: true, amount: true } });
      const m: Record<string, number> = {};
      exps.forEach(e => { const k=new Date(e.expenseDate).toLocaleDateString("tr-TR",{year:"numeric",month:"long"}); m[k]=(m[k]||0)+e.amount; });
      return { columns: ["Ay","Toplam Tutar"], rows: Object.entries(m).map(([a,t])=>({"Ay":a,"Toplam Tutar":t.toLocaleString()+" TRY"})) };
    }

    // ─── FİLO EK ───
    case "fleet_insurance": {
      const vs = await prisma.vehicleDetail.findMany({ where: tenantId ? { asset: { tenantId } } : {}, include: { asset: { select: { name: true } } } });
      return { columns: ["Plaka","Araç","Sigorta Durumu","Kasko Durumu","Muayene"], rows: vs.map(v=>({"Plaka":v.plate,"Araç":(v as any).asset?.name || "-","Sigorta Durumu":v.insuranceStatus || "-","Kasko Durumu":(v as any).kaskoStatus||"-","Muayene":v.inspectionStatus || "-"})) };
    }
    case "fleet_maintenance": {
      const vs = await prisma.vehicleDetail.findMany({ where: tenantId ? { asset: { tenantId } } : {}, include: { asset: { select: { name: true } } } });
      return { columns: ["Plaka","Araç","Son Bakım","Sonraki Bakım","KM"], rows: vs.map(v=>({"Plaka":v.plate,"Araç":(v as any).asset?.name || "-","Son Bakım":(v as any).lastServiceDate?new Date((v as any).lastServiceDate).toLocaleDateString("tr-TR"):"-","Sonraki Bakım":(v as any).nextServiceDate?new Date((v as any).nextServiceDate).toLocaleDateString("tr-TR"):"-","KM":(v as any).currentKm||"-"})) };
    }
    case "fleet_cost": {
      const vs = await prisma.vehicleDetail.findMany({ where: tenantId ? { asset: { tenantId } } : {}, include: { asset: { select: { name: true } } } });
      return { columns: ["Plaka","Araç","Satın Alma","Yıllık Maliyet","Risk"], rows: vs.map(v=>({"Plaka":v.plate,"Araç":(v as any).asset?.name || "-","Satın Alma":((v as any).asset as any)?.purchasePrice?((v as any).asset as any).purchasePrice.toLocaleString()+" TRY":"-","Yıllık Maliyet":(v as any).annualCost?(v as any).annualCost.toLocaleString()+" TRY":"-","Risk":(v as any).riskLevel || "-"})) };
    }
    case "fleet_risk": {
      const vs = await prisma.vehicleDetail.findMany({ where: tenantId ? { asset: { tenantId } } : {}, include: { asset: { select: { name: true } } } });
      return { columns: ["Plaka", "Araç", "Risk Seviyesi", "Durum", "Sigorta", "Muayene"], rows: vs.sort((a, b) => ((b as any).riskScore || 0) - ((a as any).riskScore || 0)).map(v => ({ "Plaka": v.plate, "Araç": (v as any).asset?.name || "-", "Risk Seviyesi": (v as any).riskLevel || "-", "Durum": v.primaryStatus, "Sigorta": v.insuranceStatus || "-", "Muayene": v.inspectionStatus || "-" })) };
    }

    // ─── FAZLA MESAİ ───
    case "ot_employee": {
      const pas = await prisma.overtimePreApproval.findMany({ where: { ...where, ...(isEmployee ? { employeeId } : {}) }, include: { employee: { select: { firstName: true, lastName: true, department: true } } } });
      const m: Record<string, { name: string; dept: string; hours: number }> = {};
      pas.forEach(p => { const k=`${p.employee.firstName} ${p.employee.lastName}`; if(!m[k]) m[k]={name:k,dept:p.employee.department||"-",hours:0}; m[k].hours+=p.plannedHours; });
      return { columns: ["Ad Soyad","Departman","Toplam Saat"], rows: Object.values(m).sort((a,b)=>b.hours-a.hours).map(v=>({"Ad Soyad":v.name,"Departman":v.dept,"Toplam Saat":v.hours.toFixed(1)})) };
    }
    case "ot_dept": {
      const pas = await prisma.overtimePreApproval.findMany({ where, include: { employee: { select: { department: true } } } });
      const m: Record<string, number> = {};
      pas.forEach(p => { const d=p.employee.department||"Tanımsız"; m[d]=(m[d]||0)+p.plannedHours; });
      return { columns: ["Departman","Toplam Saat"], rows: Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([d,h])=>({"Departman":d,"Toplam Saat":h.toFixed(1)})) };
    }
    case "ot_trend": {
      const pas = await prisma.overtimePreApproval.findMany({ where, select: { requestedDate: true, plannedHours: true } });
      const m: Record<string, number> = {};
      pas.forEach(p => { const k=new Date(p.requestedDate).toLocaleDateString("tr-TR",{year:"numeric",month:"long"}); m[k]=(m[k]||0)+p.plannedHours; });
      return { columns: ["Ay","Toplam Saat"], rows: Object.entries(m).map(([a,h])=>({"Ay":a,"Toplam Saat":h.toFixed(1)})) };
    }
    case "ot_budget": {
      const budgets = await prisma.overtimeBudget.findMany({ where, include: { department: { select: { name: true } } } });
      return { columns: ["Departman","Yıl","Ay","Bütçe Saat","Kullanılan","Kalan"], rows: budgets.map(b=>({"Departman":b.department.name,"Yıl":b.year,"Ay":b.month,"Bütçe Saat":b.budgetHours,"Kullanılan":b.usedHours,"Kalan":(b.budgetHours-b.usedHours).toFixed(1)})) };
    }
    case "ot_legal": {
      const config = await prisma.overtimeConfig.findFirst({ where: tenantId ? { tenantId } : {} });
      const limit = config?.maxYearlyOvertimeHours || 270;
      const pas = await prisma.overtimePreApproval.findMany({ where: { ...where, status: "APPROVED", ...(isEmployee ? { employeeId } : {}) }, include: { employee: { select: { firstName: true, lastName: true, department: true } } } });
      const m: Record<string, { name: string; dept: string; hours: number }> = {};
      pas.forEach(p => { const k=`${p.employee.firstName} ${p.employee.lastName}`; if(!m[k]) m[k]={name:k,dept:p.employee.department||"-",hours:0}; m[k].hours+=p.plannedHours; });
      return { columns: ["Ad Soyad","Departman","Kullanılan Saat","Yasal Limit","Kalan","Uyarı"], rows: Object.values(m).sort((a,b)=>b.hours-a.hours).map(v=>({"Ad Soyad":v.name,"Departman":v.dept,"Kullanılan Saat":v.hours.toFixed(1),"Yasal Limit":limit,"Kalan":(limit-v.hours).toFixed(1),"Uyarı":v.hours>=limit*0.8?"⚠️ Limite Yakın":"✅ Normal"})) };
    }

    // ─── PROJE ───
    case "prj_status": {
      const projs = await prisma.proje.findMany({ where: tenantId?{sirket_id:tenantId}:{}, include: { _count: { select: { gorevler: true } } } });
      return { columns: ["Proje","Durum","Görev Sayısı","Başlangıç","Bitiş"], rows: projs.map(p=>({"Proje":p.proje_adi,"Durum":p.durum,"Görev Sayısı":p._count.gorevler,"Başlangıç":p.baslangic_tarihi?new Date(p.baslangic_tarihi).toLocaleDateString("tr-TR"):"-","Bitiş":p.bitis_tarihi?new Date(p.bitis_tarihi).toLocaleDateString("tr-TR"):"-"})) };
    }
    case "prj_completion": {
      const tasks = await prisma.gorev.findMany({ where: tenantId?{proje:{sirket_id:tenantId}}:{}, include: { proje: { select: { proje_adi: true } } } });
      return { columns: ["Görev","Proje","Durum","Öncelik","Tamamlanma (%)"], rows: tasks.map(t=>({"Görev":t.gorev_adi,"Proje":t.proje.proje_adi,"Durum":t.durum,"Öncelik":t.oncelik,"Tamamlanma (%)":t.tamamlanma_orani})) };
    }
    case "prj_workload": {
      const assigns = await prisma.gorevAtama.findMany({ 
        where: {
          ...(tenantId ? { gorev: { proje: { sirket_id: tenantId } } } : {}),
          ...(isEmployee ? { kullanici_id: user.id } : {})
        }, 
        include: { kullanici: { select: { firstName: true, lastName: true } }, gorev: { select: { durum: true } } } 
      });
      const m: Record<string, { name: string; total: number; done: number }> = {};
      assigns.forEach(a => { 
        const n = `${a.kullanici.firstName || ""} ${a.kullanici.lastName || ""}`.trim() || "?"; 
        if (!m[n]) m[n] = { name: n, total: 0, done: 0 }; 
        m[n].total++; 
        if (a.gorev.durum === "Tamamlandı") m[n].done++; 
      });
      return { columns: ["Personel", "Toplam Görev", "Tamamlanan", "Devam Eden"], rows: Object.values(m).sort((a, b) => b.total - a.total).map(v => ({ "Personel": v.name, "Toplam Görev": v.total, "Tamamlanan": v.done, "Devam Eden": v.total - v.done })) };
    }
    case "prj_time": {
      const logs = await prisma.zamanKaydi.findMany({ 
        where: tenantId ? { gorev: { proje: { sirket_id: tenantId } } } : {}, 
        include: { kullanici: { select: { firstName: true, lastName: true } }, gorev: { select: { gorev_adi: true } } } 
      });
      return { 
        columns: ["Personel", "Görev", "Süre (dk)", "Açıklama", "Tarih"], 
        rows: logs.map(l => ({ 
          "Personel": `${l.kullanici.firstName || ""} ${l.kullanici.lastName || ""}`.trim(), 
          "Görev": l.gorev.gorev_adi, 
          "Süre (dk)": l.sure_dakika, 
          "Açıklama": l.aciklama || "-", 
          "Tarih": new Date(l.tarih).toLocaleDateString("tr-TR") 
        })) 
      };
    }
    case "prj_cost": {
      const logs = await prisma.zamanKaydi.findMany({ where: tenantId?{gorev:{proje:{sirket_id:tenantId}}}:{}, include: { gorev: { select: { proje: { select: { proje_adi: true } } } } } });
      const m: Record<string, number> = {};
      logs.forEach(l => { const p=l.gorev.proje.proje_adi; m[p]=(m[p]||0)+l.sure_dakika; });
      return { columns: ["Proje","Toplam Süre (saat)","Toplam Süre (dk)"], rows: Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([p,d])=>({"Proje":p,"Toplam Süre (saat)":(d/60).toFixed(1),"Toplam Süre (dk)":d})) };
    }

    // ─── TALEPLER EK ───
    case "tkt_category": {
      const tkts = await prisma.ticket.findMany({ where, include: { template: { select: { name: true } } } });
      const m: Record<string, number> = {};
      tkts.forEach(t => { m[t.template.name]=(m[t.template.name]||0)+1; });
      return { columns: ["Kategori","Adet","Oran (%)"], rows: Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([c,n])=>({"Kategori":c,"Adet":n,"Oran (%)":(n/tkts.length*100).toFixed(1)})) };
    }
    case "tkt_sla": {
      const tkts = await prisma.ticket.findMany({ where, select: { status: true, priority: true, createdAt: true, updatedAt: true } });
      const total = tkts.length || 1;
      const resolved = tkts.filter(t => t.status === "RESOLVED" || t.status === "CLOSED").length;
      return { columns: ["Metrik","Değer"], rows: [{"Metrik":"Toplam Talep","Değer":tkts.length},{"Metrik":"Çözülen","Değer":resolved},{"Metrik":"Çözüm Oranı (%)","Değer":((resolved/total)*100).toFixed(1)},{"Metrik":"Açık Talep","Değer":tkts.filter(t=>t.status==="OPEN").length}] };
    }
    case "tkt_resolution": {
      const tkts = await prisma.ticket.findMany({ where, select: { createdAt: true, updatedAt: true, status: true, priority: true } });
      const byP: Record<string, { total: number; count: number }> = {};
      tkts.filter(t=>t.status==="RESOLVED"||t.status==="CLOSED").forEach(t => { if(!byP[t.priority]) byP[t.priority]={total:0,count:0}; byP[t.priority].total+=(new Date(t.updatedAt).getTime()-new Date(t.createdAt).getTime())/(1000*3600); byP[t.priority].count++; });
      return { columns: ["Öncelik","Ortalama Çözüm (saat)","Adet"], rows: Object.entries(byP).map(([p,v])=>({"Öncelik":p,"Ortalama Çözüm (saat)":v.count?(v.total/v.count).toFixed(1):"-","Adet":v.count})) };
    }
    case "tkt_dept": {
      const tkts = await prisma.ticket.findMany({ 
        where, 
        include: { requester: { include: { employee: { select: { department: true } } } } } 
      });
      const m: Record<string, number> = {};
      tkts.forEach(t => { 
        const d = t.requester.employee?.department || "Tanımsız"; 
        m[d] = (m[d] || 0) + 1; 
      });
      return { columns: ["Departman", "Talep Sayısı"], rows: Object.entries(m).sort((a, b) => b[1] - a[1]).map(([d, n]) => ({ "Departman": d, "Talep Sayısı": n })) };
    }

    // ─── PERSONEL EK ───
    case "emp_dept_analytics": {
      const emps = await prisma.employee.findMany({ where: { ...where, employmentStatus: "ACTIVE" }, select: { department: true, hireDate: true, salary: true } });
      const m: Record<string, { count: number; salaryTotal: number; tenures: number[] }> = {};
      const now = new Date();
      emps.forEach(e => { const d=e.department||"Tanımsız"; if(!m[d]) m[d]={count:0,salaryTotal:0,tenures:[]}; m[d].count++; if(e.salary) m[d].salaryTotal+=e.salary; if(e.hireDate) m[d].tenures.push(Math.floor((now.getTime()-new Date(e.hireDate).getTime())/(365.25*24*3600000))); });
      return { columns: ["Departman","Personel","Ort. Kıdem (Yıl)","Toplam Maaş"], rows: Object.entries(m).map(([d,v])=>({"Departman":d,"Personel":v.count,"Ort. Kıdem (Yıl)":v.tenures.length?(v.tenures.reduce((a,b)=>a+b,0)/v.tenures.length).toFixed(1):"-","Toplam Maaş":v.salaryTotal?v.salaryTotal.toLocaleString()+" TRY":"-"})) };
    }
    case "emp_qr_card":
    case "emp_doc_request":
    case "emp_org_chart": {
      const emps = await prisma.employee.findMany({ where: { ...where, employmentStatus: "ACTIVE" }, select: { firstName: true, lastName: true, department: true, title: true, email: true, phone: true }, take: 200 });
      return { columns: ["Ad Soyad","Departman","Unvan","E-posta","Telefon"], rows: emps.map(e=>({"Ad Soyad":`${e.firstName} ${e.lastName}`,"Departman":e.department||"-","Unvan":e.title||"-","E-posta":e.email,"Telefon":e.phone||"-"})) };
    }

    // ─── İŞ AKIŞLARI ───
    case "wf_status": {
      const instances = await prisma.workflowInstance.findMany({ 
        where, 
        include: { employee: { select: { firstName: true, lastName: true } }, workflowTemplate: { select: { name: true } } } 
      });
      return { 
        columns: ["Süreç Adı", "Personel", "Durum", "Başlangıç", "Son Güncelleme"], 
        rows: instances.map(i => ({ 
          "Süreç Adı": i.workflowTemplate.name, 
          "Personel": `${i.employee.firstName} ${i.employee.lastName}`, 
          "Durum": i.status, 
          "Başlangıç": new Date(i.createdAt).toLocaleDateString("tr-TR"), 
          "Son Güncelleme": new Date(i.updatedAt).toLocaleDateString("tr-TR") 
        })) 
      };
    }

    // ─── ANKETLER ───
    case "sr_employee_sat": {
      const surveys = await (prisma as any).survey.findMany({ 
        where, 
        include: { _count: { select: { responses: true } } } 
      });
      return { 
        columns: ["Anket Başlığı", "Katılım Sayısı", "Durum", "Bitiş Tarihi"], 
        rows: surveys.map((s: any) => ({ 
          "Anket Başlığı": s.title, 
          "Katılım Sayısı": s._count.responses, 
          "Durum": s.status, 
          "Bitiş Tarihi": s.endDate ? new Date(s.endDate).toLocaleDateString("tr-TR") : "-" 
        })) 
      };
    }
    case "sr_cma_extra_questions": {
      // Fetch custom questions across all companies (Super Admin context usually)
      const extraQuestions = await (prisma as any).cmaSoru.findMany({
        where: { 
          sistemSoru: false,
          konu: tenantId ? { sirketId: tenantId } : {} 
        },
        include: { 
          konu: { 
            include: { sirket: true } 
          }
        },
        orderBy: { id: 'desc' }
      });

      return {
        columns: ["Soru", "Şirket", "Konu", "Oluşturulma Tarihi"],
        rows: extraQuestions.map((q: any) => ({
          "Soru": q.soruMetni,
          "Şirket": q.konu.sirket?.name || "-",
          "Konu": q.konu.konuAdi,
          "Oluşturulma Tarihi": q.konu.createdAt ? new Date(q.konu.createdAt).toLocaleDateString("tr-TR") : "-"
        }))
      };
    }

    // ─── İŞE ALIM ───
    case "rc_pipeline": {
      const apps = await prisma.candidate.findMany({ 
        where, 
        include: { jobPosting: { select: { title: true } } } 
      });
      return { 
        columns: ["Aday", "Başvurulan Pozisyon", "Aşama", "Başvuru Tarihi"], 
        rows: apps.map(a => ({ 
          "Aday": `${a.firstName} ${a.lastName}`, 
          "Başvurulan Pozisyon": a.jobPosting.title, 
          "Aşama": a.status, 
          "Başvuru Tarihi": new Date(a.createdAt).toLocaleDateString("tr-TR") 
        })) 
      };
    }

    default: {
      return { columns: ["Bilgi"], rows: [{ "Bilgi": "Bu rapor için veri kaynağı henüz yapılandırılmadı." }] };
    }
  }
}
