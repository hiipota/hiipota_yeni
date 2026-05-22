"use client";

import { useState, useEffect } from "react";
import { User, FileText, AlertCircle, Printer, ArrowLeft } from "lucide-react";
import EmployeeCV from "@/components/EmployeeCV";
import Link from "next/link";

interface Employee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  department?: string;
  title?: string;
  employmentStatus: string;
  hireDate?: string;
  contractType?: string;
  photoUrl?: string | null;
  [key: string]: any;
}

export default function MyProfileView({ employee }: { employee: Employee | null }) {
  const [view, setView] = useState<"menu" | "cv">("menu");
  const [onboardingStatus, setOnboardingStatus] = useState<any>(null);

  useEffect(() => {
    if (employee?.email) {
      fetch("/api/onboarding/tracking")
        .then(r => r.json())
        .then(data => {
           if (Array.isArray(data)) {
             const myData = data.find((e: any) => e.email === employee.email);
             if (myData) setOnboardingStatus(myData);
           }
        })
        .catch(() => {});
    }
  }, [employee]);

  if (!employee) {
    return (
      <div className="bg-white rounded-[3rem] p-12 text-center border border-slate-100 shadow-xl">
        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <User className="w-10 h-10 text-slate-200" />
        </div>
        <h2 className="text-xl font-black text-slate-900">Profil Bilgisi Bulunamadı</h2>
        <p className="text-slate-500 mt-2">Sistemde size ait bir personel kaydı bulunmamaktadır.</p>
      </div>
    );
  }

  const hasMissingDocs = onboardingStatus && onboardingStatus.progress < 100;

  if (view === "cv") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm no-print">
           <button 
             onClick={() => setView("menu")}
             className="flex items-center gap-2 text-sm font-black text-slate-500 hover:text-slate-900 transition-all uppercase italic"
           >
             <ArrowLeft className="w-4 h-4" /> Menüye Dön
           </button>
           <button 
             onClick={() => window.print()}
             className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-xl font-black text-xs hover:bg-black transition-all shadow-lg uppercase italic"
           >
             <Printer className="w-4 h-4" /> Yazdır / PDF İndir
           </button>
        </div>
        <div className="animate-in fade-in zoom-in-95 duration-500">
           <EmployeeCV employee={employee} />
        </div>
        <p className="text-center text-[10px] text-slate-400 font-bold uppercase italic mt-8 no-print">
           * Bilgilerinizde bir hata olduğunu düşünüyorsanız lütfen İK departmanı ile iletişime geçiniz.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* CV View Button Card */}
      <div 
        onClick={() => setView("cv")}
        className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all cursor-pointer group relative overflow-hidden"
      >
        <div className="absolute right-0 top-0 w-32 h-32 bg-blue-600/5 -mr-16 -mt-16 rounded-full group-hover:scale-150 transition-transform duration-700" />
        <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center text-white mb-8 shadow-lg shadow-blue-200">
           <FileText className="w-8 h-8" />
        </div>
        <h3 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter">Personel Bilgilerimi Görüntüle</h3>
        <p className="text-slate-400 text-sm font-bold uppercase mt-2 italic">Tüm özlük ve iş bilgilerini CV formatında inceleyin</p>
        <div className="mt-8 flex items-center gap-2 text-blue-600 font-black text-xs uppercase italic">
           GÖRÜNTÜLE &rarr;
        </div>
      </div>

      {/* Onboarding View Button Card */}
      {hasMissingDocs ? (
        <Link 
          href="/panel/onboarding/tracking"
          className="bg-rose-500 rounded-[3rem] p-10 text-white shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all group relative overflow-hidden"
        >
          <div className="absolute right-0 top-0 w-32 h-32 bg-white/10 -mr-16 -mt-16 rounded-full group-hover:scale-150 transition-transform duration-700" />
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center text-white mb-8">
             <AlertCircle className="w-8 h-8 animate-pulse" />
          </div>
          <h3 className="text-2xl font-black uppercase italic tracking-tighter">Eksik Belgelerimi Görüntüle</h3>
          <p className="text-rose-100 text-sm font-bold uppercase mt-2 italic">Henüz tamamlanmamış {onboardingStatus.totalDocs - onboardingStatus.completedDocs} adet belgeniz bulunuyor</p>
          <div className="mt-8 flex items-center gap-2 text-white font-black text-xs uppercase italic">
             BELGELERİ TAMAMLA &rarr;
          </div>
        </Link>
      ) : (
        <div className="bg-emerald-50 rounded-[3rem] p-10 border border-emerald-100 flex flex-col justify-center items-center text-center opacity-60">
           <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600 mb-6">
              <User className="w-8 h-8" />
           </div>
           <h3 className="text-xl font-black text-emerald-900 uppercase italic">Belgeleriniz Tamam</h3>
           <p className="text-emerald-600 text-[10px] font-bold uppercase mt-2">Sistemde bekleyen evrak eksiğiniz bulunmuyor.</p>
        </div>
      )}
    </div>
  );
}
