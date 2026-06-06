"use client";

import { User, Mail, Phone, MapPin, Calendar, Briefcase, Building2, ShieldCheck, GraduationCap, Heart, CreditCard, Fingerprint, Star, Award, Zap, Edit2 } from "lucide-react";
import { clsx } from "clsx";
import Image from "next/image";
import Link from "next/link";

interface Props {
  employee: any;
  onEdit?: (emp: any) => void;
  onNavigateManager?: (managerId: string) => void;
}

export default function EmployeeCV({ employee, onEdit, onNavigateManager }: Props) {
  const formatDate = (d: any) => d ? new Date(d).toLocaleDateString("tr-TR") : "—";

  return (
    <div className="bg-white p-12 max-w-4xl mx-auto shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] border border-slate-100 rounded-[3rem] relative overflow-hidden print:shadow-none print:border-none print:p-0 print:rounded-none">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50/50 rounded-full -mr-32 -mt-32 blur-3xl opacity-50" />
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-50/50 rounded-full -ml-32 -mb-32 blur-3xl opacity-50" />
      
      {/* Top Branding Bar */}
      <div className="flex justify-between items-center mb-12 border-b border-slate-50 pb-6 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
             {/* eslint-disable-next-line @next/next/no-img-element */}
             <img src="/logo.png" alt="" className="w-6 h-6 object-contain invert brightness-0" />
          </div>
          <div>
            <h2 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.3em] italic leading-none">Hiipota HR</h2>
            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1">Smart Talent Management</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
           <div className="text-right">
              <h3 className="text-[10px] font-black text-slate-800 uppercase italic leading-none">{employee.tenant?.name || "Kumsal Holding"}</h3>
              <p className="text-[8px] font-bold text-blue-600 uppercase tracking-widest mt-1">KURUMSAL KİMLİK KARTI</p>
           </div>
           <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-100 p-2 flex items-center justify-center">
             {employee.tenant?.logoUrl ? (
               // eslint-disable-next-line @next/next/no-img-element
               <img src={employee.tenant.logoUrl} alt="" className="w-full h-full object-contain" />
             ) : (
               <Building2 className="w-6 h-6 text-slate-300" />
             )}
           </div>
        </div>
      </div>

      {/* Profile Header */}
      <div className="flex items-start gap-10 mb-12 relative z-10">
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-tr from-indigo-600 to-blue-400 rounded-[2.5rem] blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
          <div className="relative w-40 h-40 rounded-[2.5rem] bg-slate-100 overflow-hidden border-4 border-white shadow-2xl shrink-0">
            {employee.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={employee.photoUrl} alt="" className="w-full h-full object-cover scale-105" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-4xl font-black text-indigo-200 uppercase italic">
                {employee.firstName?.[0]}{employee.lastName?.[0]}
              </div>
            )}
          </div>
          <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-white rounded-2xl shadow-xl flex items-center justify-center border border-slate-50">
             <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center text-white">
                <ShieldCheck className="w-5 h-5" />
             </div>
          </div>
        </div>

        <div className="flex-1 pt-4">
          <div className="flex items-center gap-3 mb-2">
            <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[8px] font-black uppercase italic rounded-full border border-indigo-100">DOĞRULANMIŞ PERSONEL</span>
            <span className="px-3 py-1 bg-emerald-50 text-emerald-600 text-[8px] font-black uppercase italic rounded-full border border-emerald-100">AKTİF</span>
          </div>
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">{employee.firstName} {employee.lastName}</h1>
              <p className="text-xl font-bold text-blue-600 uppercase tracking-[0.2em] mt-3 italic">{employee.title || "Senior Expert"}</p>
            </div>
            {onEdit && (
              <button 
                onClick={() => onEdit(employee)}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-[10px] font-black uppercase italic transition-all shadow-xl shadow-indigo-600/20 active:scale-95 no-print"
              >
                <Edit2 className="w-4 h-4" /> BİLGİLERİ DÜZENLE
              </button>
            )}
          </div>
          
          <div className="grid grid-cols-2 gap-6 mt-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[7px] font-black text-slate-400 uppercase italic">E-Posta Adresi</p>
                <p className="text-[11px] font-bold text-slate-700">{employee.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[7px] font-black text-slate-400 uppercase italic">Mobil Telefon</p>
                <p className="text-[11px] font-bold text-slate-700">{employee.phone || "—"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-10 relative z-10">
        {/* Left Stats/Info */}
        <div className="col-span-4 space-y-8">
           <section className="bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                <Heart className="w-12 h-12" />
              </div>
              <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2 italic">
                <Heart className="w-3.5 h-3.5 text-rose-500" /> VİTAL BİLGİLER
              </h3>
              <div className="space-y-4">
                 <div className="flex justify-between items-center">
                    <span className="text-[9px] font-black text-slate-400 uppercase italic">Kan Grubu</span>
                    <span className="text-xs font-black text-slate-800 italic">{employee.bloodType || "—"}</span>
                 </div>
                 <div className="flex justify-between items-center">
                    <span className="text-[9px] font-black text-slate-400 uppercase italic">Doğum Tarihi</span>
                    <span className="text-xs font-black text-slate-800 italic">{formatDate(employee.birthDate)}</span>
                 </div>
                 <div className="flex justify-between items-center">
                    <span className="text-[9px] font-black text-slate-400 uppercase italic">Cinsiyet</span>
                    <span className="text-xs font-black text-slate-800 italic">{employee.gender || "—"}</span>
                 </div>
              </div>
           </section>

           <section className="bg-indigo-600 p-6 rounded-[2rem] text-white shadow-xl shadow-indigo-600/20 relative overflow-hidden group">
              <div className="absolute -bottom-6 -right-6 opacity-20 group-hover:scale-110 transition-transform duration-500">
                <Award className="w-24 h-24" />
              </div>
              <h3 className="text-[10px] font-black uppercase tracking-widest mb-4 flex items-center gap-2 italic">
                <Zap className="w-3.5 h-3.5" /> KURUMSAL STATÜ
              </h3>
              <div className="space-y-4 relative z-10">
                 <div>
                    <span className="text-[8px] font-black text-indigo-200 uppercase italic block">Kıdem Süresi</span>
                    <span className="text-lg font-black italic">4 Yıl 2 Ay</span>
                 </div>
                 <div className="h-px bg-white/10" />
                 
                 <div>
                    <span className="text-[8px] font-black text-indigo-200 uppercase italic block">Bağlı Olduğu Birim</span>
                    <span className="text-xs font-black italic uppercase">{employee.department || "Teknoloji"}</span>
                 </div>
                 <div className="h-px bg-white/10" />
                 <div>
                    <span className="text-[8px] font-black text-indigo-200 uppercase italic block">Çalışma Modeli</span>
                    <span className="text-xs font-black italic uppercase">{employee.workMode || "Çalışma Modeli"}</span>
                 </div>

              </div>
           </section>

           <section className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm">
              <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-4 flex items-center gap-2 italic">
                <CreditCard className="w-3.5 h-3.5 text-blue-500" /> BANKA & ÖDEME
              </h3>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <span className="text-[8px] font-black text-slate-400 uppercase italic block mb-1">IBAN No</span>
                <span className="text-[9px] font-mono font-bold text-slate-800 break-all">{employee.iban || "TR00 0000 0000 0000 0000 0000 00"}</span>
              </div>
           </section>
        </div>

        {/* Main Content Area */}
        <div className="col-span-8 space-y-10">
           <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em] italic shrink-0">KARİYER YOLCULUĞU</h3>
                <div className="h-px bg-slate-100 flex-1" />
              </div>
              
              <div className="space-y-8">
                 <div className="relative pl-10 border-l-2 border-slate-100 py-2">
                    <div className="absolute -left-[11px] top-4 w-5 h-5 rounded-full bg-white border-4 border-indigo-600 shadow-sm"></div>
                    <div className="bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100 group hover:border-indigo-200 transition-colors">
                       <div className="flex justify-between items-start mb-2">
                          <h4 className="text-sm font-black text-slate-900 uppercase italic">{employee.tenant?.name || "Kurumsal Şirket"}</h4>
                          <span className="px-2 py-0.5 bg-indigo-600 text-white text-[8px] font-black rounded-full italic uppercase">GÜNCEL GÖREV</span>
                       </div>
                       <p className="text-xs font-bold text-blue-600 italic uppercase tracking-wider">{employee.title || "Uzman"}</p>
                       <div className="flex gap-6 mt-4">
                          <div className="flex items-center gap-2">
                             <Calendar className="w-3.5 h-3.5 text-slate-400" />
                             <span className="text-[10px] font-bold text-slate-500 uppercase italic">Giriş: {formatDate(employee.hireDate)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                             <MapPin className="w-3.5 h-3.5 text-slate-400" />
                             <span className="text-[10px] font-bold text-slate-500 uppercase italic">İİstanbul, TR</span>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
           
           {employee.employmentHistories && employee.employmentHistories.length > 0 && (
           <section className="mt-8">
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em] italic shrink-0">ÖNCEKİ İŞ DENEYİMLERİ</h3>
                <div className="h-px bg-slate-100 flex-1" />
              </div>
              <div className="space-y-4">
                 {employee.employmentHistories.map((eh: any, idx: number) => (
                    <div key={idx} className="relative pl-10 border-l-2 border-slate-100 py-2">
                       <div className="absolute -left-[11px] top-4 w-5 h-5 rounded-full bg-slate-100 border-4 border-slate-300 shadow-sm"></div>
                       <div className="bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">
                          <div className="flex justify-between items-start mb-2">
                             <h4 className="text-sm font-black text-slate-900 uppercase italic">{eh.companyName}</h4>
                             <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[8px] font-black rounded-full italic uppercase">{eh.sector || "Sektör Belirtilmedi"}</span>
                          </div>
                          <p className="text-xs font-bold text-slate-600 italic uppercase tracking-wider">{eh.position || "Pozisyon Belirtilmedi"}</p>
                          <div className="flex gap-6 mt-4">
                             <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase italic">Başlangıç: {new Date(eh.startDate).toLocaleDateString("tr-TR")}</span>
                             </div>
                             {eh.endDate && (
                             <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase italic">Bitiş: {new Date(eh.endDate).toLocaleDateString("tr-TR")}</span>
                             </div>
                             )}
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           </section>
           )}
           </section>
           <section>
              <div className="flex items-center gap-4 mb-6">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em] italic shrink-0">YÖNETİM & HİYERARŞİ</h3>

                <div className="h-px bg-slate-100 flex-1" />
              </div>
              <div className="grid grid-cols-2 gap-6">
                 <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 group hover:border-blue-100 transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                       <User className="w-6 h-6" />
                    </div>
                    <div>
                       <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block leading-none mb-1">DİREKT YÖNETİCİ</span>
                       <p className="text-xs font-black text-slate-900 italic uppercase">
                          {employee.reportingManager ? (
                            onNavigateManager ? (
                              <button 
                                onClick={() => onNavigateManager(employee.reportingManager.id)} 
                                className="text-xs font-black text-blue-600 hover:text-blue-800 hover:underline italic uppercase text-left block"
                              >
                                {employee.reportingManager.firstName} {employee.reportingManager.lastName}
                              </button>
                            ) : (
                              <Link 
                                href={`/panel/employees/${employee.reportingManager.id}/hierarchy-report`}
                                className="text-xs font-black text-blue-600 hover:text-blue-800 hover:underline italic uppercase block"
                              >
                                {employee.reportingManager.firstName} {employee.reportingManager.lastName}
                              </Link>
                            )
                          ) : "BİLGİ YOK"}
                       </p>
                    </div>
                 </div>
                 <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 group hover:border-emerald-100 transition-colors">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
                       <ShieldCheck className="w-6 h-6" />
                    </div>
                    <div>
                       <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest block leading-none mb-1">İZİN ONAYCI</span>
                       <p className="text-xs font-black text-slate-900 italic uppercase">
                          {employee.leaveApprover1 ? (
                            onNavigateManager ? (
                              <button 
                                onClick={() => onNavigateManager(employee.leaveApprover1.id)} 
                                className="text-xs font-black text-emerald-600 hover:text-emerald-800 hover:underline italic uppercase text-left block"
                              >
                                {employee.leaveApprover1.firstName} {employee.leaveApprover1.lastName}
                              </button>
                            ) : (
                              <Link 
                                href={`/panel/employees/${employee.leaveApprover1.id}/hierarchy-report`}
                                className="text-xs font-black text-emerald-600 hover:text-emerald-800 hover:underline italic uppercase block"
                              >
                                {employee.leaveApprover1.firstName} {employee.leaveApprover1.lastName}
                              </Link>
                            )
                          ) : "BİLGİ YOK"}
                       </p>
                    </div>
                 </div>
              </div>
           </section>
        </div>
      </div>

      {/* Security QR/Code Section */}
      <div className="mt-16 pt-10 border-t border-slate-50 flex justify-between items-end relative z-10">
         <div className="space-y-2">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.3em] italic">Hiipota HR – Akıllı Personel Yönetim Sistemi</p>
            <p className="text-[7px] text-slate-300 font-medium tracking-widest">DOSYA NO: {employee.id?.slice(-8).toUpperCase() || "HHR-99827"}</p>
         </div>
         <div className="flex items-center gap-3">
            <div className="text-right">
               <p className="text-[8px] font-black text-slate-800 uppercase italic leading-none">DİJİTAL ONAYLI</p>
               <p className="text-[7px] text-slate-400 mt-1 font-bold italic">{new Date().toLocaleString("tr-TR")}</p>
            </div>
            <div className="w-12 h-12 bg-slate-50 rounded-xl border border-slate-100 p-2 opacity-50">
               <Fingerprint className="w-full h-full text-slate-400" />
            </div>
         </div>
      </div>
    </div>
  );
}
