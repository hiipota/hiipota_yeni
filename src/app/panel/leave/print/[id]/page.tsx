"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase, MapPin, Phone, Calendar, User, ShieldCheck } from "lucide-react";

export default function LeavePrintPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/leave/requests/${params.id}`)
      .then(res => res.json())
      .then(d => {
        if (!d.error) {
          setData({
            employeeName: d.employee?.firstName + ' ' + d.employee?.lastName,
            department: d.employee?.department || 'Personel',
            leaveType: d.leaveType?.name,
            startDate: new Date(d.startDate).toLocaleDateString('tr-TR'),
            endDate: new Date(d.endDate).toLocaleDateString('tr-TR'),
            duration: d.workingDays + ' İş Günü',
            emergencyContact: d.employee?.emergencyName ? (d.employee.emergencyName + ' - ' + (d.employee.emergencyPhone || '')) : '-',
            reason: d.reason || '-',
            companyName: d.employee?.tenant?.name || 'Şirket Adı',
            requestDate: new Date(d.createdAt).toLocaleDateString('tr-TR')
          });
          const searchParams = new URLSearchParams(window.location.search);
          if (searchParams.get('preview') !== 'true') {
            setTimeout(() => window.print(), 1000);
          }
        }
      });
  }, [params.id]);

  if (!data) return <div className="p-10 italic">Yükleniyor...</div>;

  return (
    <div className="max-w-[800px] mx-auto p-12 bg-white text-slate-900 font-serif">
      {/* Header */}
      <div className="flex justify-between items-start border-b-2 border-slate-900 pb-8 mb-10">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter italic mb-1">{data.companyName}</h1>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500 italic">Resmi İzin Talep ve Onay Formu</p>
        </div>
        <div className="text-right">
          <p className="text-xs font-bold uppercase italic text-slate-400">Form No: HR-{new Date().getFullYear()}/204</p>
          <p className="text-xs font-bold uppercase italic text-slate-400">Tarih: {data.requestDate}</p>
        </div>
      </div>

      {/* Content Grid */}
      <div className="space-y-10">
        <section>
          <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-4 border-l-4 border-indigo-600 pl-3">Personel Bilgileri</h2>
          <div className="grid grid-cols-2 gap-y-4 border border-slate-100 p-6 rounded-2xl bg-slate-50/50">
            <div>
               <span className="text-[9px] font-bold uppercase text-slate-400 block">Ad Soyad</span>
               <span className="text-sm font-black uppercase italic">{data.employeeName}</span>
            </div>
            <div>
               <span className="text-[9px] font-bold uppercase text-slate-400 block">Departman / Bölüm</span>
               <span className="text-sm font-black uppercase italic">{data.department}</span>
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 mb-4 border-l-4 border-indigo-600 pl-3">İzin Detayları</h2>
          <div className="grid grid-cols-3 gap-6 border border-slate-100 p-6 rounded-2xl">
            <div>
               <span className="text-[9px] font-bold uppercase text-slate-400 block">İzin Türü</span>
               <span className="text-xs font-black uppercase italic text-indigo-600">{data.leaveType}</span>
            </div>
            <div>
               <span className="text-[9px] font-bold uppercase text-slate-400 block">Süre</span>
               <span className="text-xs font-black uppercase italic">{data.duration}</span>
            </div>
            <div>
               <span className="text-[9px] font-bold uppercase text-slate-400 block">Tarih Aralığı</span>
               <span className="text-xs font-black uppercase italic">{data.startDate} - {data.endDate}</span>
            </div>
            <div className="col-span-3 pt-4 border-t border-slate-100">
               <span className="text-[9px] font-bold uppercase text-slate-400 block">Acil Durum İletişim</span>
               <span className="text-xs font-black italic">{data.emergencyContact}</span>
            </div>
            <div className="col-span-3 pt-4 border-t border-slate-100">
               <span className="text-[9px] font-bold uppercase text-slate-400 block">Açıklama / Mazeret</span>
               <p className="text-xs font-medium italic leading-relaxed">{data.reason}</p>
            </div>
          </div>
        </section>

        {/* Legal Notice */}
        <div className="p-6 bg-slate-900 text-white rounded-3xl">
           <p className="text-[10px] font-medium italic leading-relaxed opacity-80">
             İşbu form 4857 sayılı İş Kanunu ve ilgili yönetmelikler gereğince düzenlenmiştir. Personel, izin süresinin sonunda işbaşı yapacağını taahhüt eder. İzin süresince meydana gelebilecek adres ve iletişim değişikliklerini kuruma bildirmekle yükümlüdür.
           </p>
        </div>

        {/* Signature Area */}
        <div className="grid grid-cols-3 gap-12 pt-12">
          <div className="space-y-16">
             <div className="border-b border-slate-300 pb-2 text-center">
                <span className="text-[9px] font-black uppercase italic text-slate-400">Çalışan İmzası</span>
             </div>
             <p className="text-[10px] text-center font-bold italic">{data.employeeName}</p>
          </div>
          <div className="space-y-16">
             <div className="border-b border-slate-300 pb-2 text-center">
                <span className="text-[9px] font-black uppercase italic text-slate-400">Yönetici Onayı</span>
             </div>
             <p className="text-[10px] text-center font-bold italic">Kaşe / İmza</p>
          </div>
          <div className="space-y-16">
             <div className="border-b border-slate-300 pb-2 text-center">
                <span className="text-[9px] font-black uppercase italic text-slate-400">İK / Genel Müdürlük</span>
             </div>
             <div className="relative flex flex-col items-center">
                <p className="text-[10px] text-center font-bold italic">Final Onay</p>
                {/* Approved Stamp */}
                <div className="absolute -top-12 border-4 border-emerald-500 text-emerald-500 font-black uppercase italic px-4 py-2 rounded-xl rotate-12 opacity-80 animate-in zoom-in duration-500">
                   ONAYLANDI
                   <div className="text-[7px] text-center mt-0.5">HİİPOTA VERIFIED</div>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-20 pt-8 border-t border-slate-100 text-center">
         <p className="text-[8px] font-bold uppercase tracking-widest text-slate-300 italic">Hiipota Cloud HCM - İzin Yönetimi Modülü Çıktısıdır.</p>
      </div>

      <style jsx global>{`
        @media print {
          body { background: white !important; -webkit-print-color-adjust: exact; }
          .no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
}
