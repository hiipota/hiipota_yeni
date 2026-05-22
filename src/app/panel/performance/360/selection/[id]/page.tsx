"use client";

import { useEffect, useState } from "react";
import { 
  Users, UserPlus, Trash, CheckCircle2, 
  ChevronRight, ArrowLeft, Info, 
  Search, ShieldCheck, Mail, Globe, Zap, Loader2
} from "lucide-react";
import { useSession } from "next-auth/react";
import { clsx } from "clsx";
import PremiumLoader from "@/components/PremiumLoader";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ParticipantSelectionPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const { data: session } = useSession();
  const [employees, setEmployees] = useState<any[]>([]);
  const [selections, setSelections] = useState<any>({
    SUBORDINATE: [],
    PEER: [],
    COLLEAGUE: [],
    EXTERNAL: []
  });
  const [settings, setSettings] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [settingsRes, employeesRes] = await Promise.all([
        fetch("/api/performance/360/settings"),
        fetch("/api/employees")
      ]);
      
      const sData = await settingsRes.json();
      const eData = await employeesRes.json();
      
      const allEmployees = eData.data || [];
      setSettings(sData.settings);
      setEmployees(allEmployees);
      
      // Auto suggestions: Peers and Subordinates
      if (session?.user) {
        const currentUserEmail = session.user.email;
        const currentUser = allEmployees.find((e: any) => e.email === currentUserEmail);
        
        if (currentUser) {
          const peers = allEmployees.filter((e: any) => 
            e.department === currentUser.department && e.id !== currentUser.id
          ).slice(0, 3);
          
          const subordinates = allEmployees.filter((e: any) => 
            e.reportingManagerId === currentUser.id
          ).slice(0, 5);

          setSelections({
            SUBORDINATE: subordinates,
            PEER: peers,
            COLLEAGUE: [],
            EXTERNAL: []
          });
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Veriler yüklenirken bir hata oluştu.");
    } finally {
      setIsLoading(false);
    }
  };

  const applySystemSuggestions = () => {
    // Kriterlere göre otomatik eşleştirme simülasyonu
    const peers = employees.filter(e => e.department === (session?.user as any).department && e.id !== session?.user?.id).slice(0, 3);
    const subordinates = employees.filter(e => e.firstManagerId === session?.user?.id).slice(0, 5);
    
    setSelections({
      ...selections,
      PEER: peers,
      SUBORDINATE: subordinates
    });
    toast.success("Sistem önerileri başarıyla uygulandı!");
  };

  const addParticipant = (type: string, employee: any) => {
    const limit = settings?.[`max${type.charAt(0) + type.slice(1).toLowerCase()}`] || 5;
    if (selections[type].length >= limit) {
      toast.error(`Maksimum ${limit} kişi seçebilirsiniz.`);
      return;
    }
    if (selections[type].find((s: any) => s.id === employee.id)) {
      toast.error("Bu kişi zaten ekli.");
      return;
    }
    setSelections({
      ...selections,
      [type]: [...selections[type], employee]
    });
  };

  const removeParticipant = (type: string, id: string) => {
    setSelections({
      ...selections,
      [type]: selections[type].filter((s: any) => s.id !== id)
    });
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Validate minimums
      const errors = [];
      if (selections.SUBORDINATE.length < (settings?.minSubordinate || 0)) errors.push(`En az ${settings.minSubordinate} ast seçmelisiniz.`);
      
      if (errors.length > 0) {
        errors.forEach(e => toast.error(e));
        return;
      }

      const res = await fetch("/api/performance/360/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId: params.id, selections }),
      });

      if (res.ok) {
        toast.success("Seçimleriniz başarıyla kaydedildi.");
        router.push("/panel/performance/360");
      }
    } catch (err) {
      toast.error("Kaydedilirken bir hata oluşti.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) return <PremiumLoader />;

  return (
    <div className="max-w-7xl mx-auto space-y-10 animate-in fade-in duration-700 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="p-3 hover:bg-slate-100 rounded-2xl">
            <ArrowLeft className="w-6 h-6 text-slate-400" />
          </button>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">Katılımcılarınızı Seçin</h1>
            <p className="text-sm text-slate-400 font-medium tracking-tight">Size en yakın çalışanları seçerek objektif bir değerlendirme süreci oluşturun.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={applySystemSuggestions}
            className="px-6 py-4 bg-white border-2 border-slate-100 hover:border-indigo-600 text-slate-600 hover:text-indigo-600 rounded-[2rem] font-black transition-all flex items-center gap-2 shadow-sm"
          >
            <Zap className="w-5 h-5 text-indigo-600" />
            SİSTEM ÖNERİSİ
          </button>
          <button 
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-10 py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[2.5rem] font-black shadow-2xl shadow-indigo-100 flex items-center gap-3 active:scale-95 disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <ShieldCheck className="w-6 h-6" />}
            SEÇİMLERİ ONAYLA
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column - Selection Panels */}
        <div className="lg:col-span-8 space-y-8">
          <SelectionSection 
            title="ASTLAR" 
            desc="Size raporlayan çalışanlar" 
            items={selections.SUBORDINATE} 
            onRemove={(id: string) => removeParticipant("SUBORDINATE", id)} 
            min={settings?.minSubordinate}
            max={settings?.maxSubordinate}
          />
          <SelectionSection 
            title="PEER (ÜSTLER)" 
            desc="Üst yöneticileriniz veya kıdemli çalışanlar" 
            items={selections.PEER} 
            onRemove={(id: string) => removeParticipant("PEER", id)} 
            min={settings?.minPeer}
            max={settings?.maxPeer}
          />
          <SelectionSection 
            title="DENGİLER" 
            desc="Sizinle aynı seviyede çalışan mesai arkadaşlarınız" 
            items={selections.COLLEAGUE} 
            onRemove={(id: string) => removeParticipant("COLLEAGUE", id)} 
            min={settings?.minColleague}
            max={settings?.maxColleague}
          />
          
          <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-6">
             <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">DIŞ KATILIMCILAR</h3>
                  <p className="text-xs text-slate-400 font-medium tracking-tight">Şirket dışından geri bildirim almak istediğiniz müşteriler veya iş ortakları.</p>
                </div>
                <button className="px-6 py-3 bg-slate-900 text-white rounded-2xl font-black text-[10px] tracking-widest hover:bg-indigo-600 transition-all">EKLE</button>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selections.EXTERNAL.map((ext: any) => (
                  <div key={ext.email} className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-indigo-600">
                        <Globe className="w-5 h-5" />
                      </div>
                      <span className="font-bold text-indigo-900">{ext.name}</span>
                    </div>
                    <button className="text-red-400 hover:text-red-600"><Trash className="w-4 h-4" /></button>
                  </div>
                ))}
             </div>
          </div>
        </div>

        {/* Right Column - Employee Search/List */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-8 rounded-[3.5rem] border border-slate-100 shadow-xl sticky top-8 space-y-6">
            <div className="relative">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
              <input 
                type="text" 
                placeholder="Personel ara..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-14 pr-6 py-4 bg-slate-50 rounded-2xl border-none font-bold text-sm focus:ring-2 focus:ring-indigo-600 outline-none transition-all"
              />
            </div>

            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {employees.filter(e => 
                `${e.firstName} ${e.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
                e.title?.toLowerCase().includes(searchQuery.toLowerCase())
              ).map((emp) => (
                <div key={emp.id} className="p-4 bg-slate-50 hover:bg-indigo-50 rounded-2xl border border-transparent hover:border-indigo-100 transition-all flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-white rounded-xl border border-slate-100 flex items-center justify-center font-black text-slate-400">
                      {emp.firstName[0]}{emp.lastName[0]}
                    </div>
                    <div>
                      <p className="font-black text-slate-800 text-sm">{emp.firstName} {emp.lastName}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">{emp.title || 'Personel'}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                    <QuickAddBtn onClick={() => addParticipant("SUBORDINATE", emp)} label="Ast" />
                    <QuickAddBtn onClick={() => addParticipant("PEER", emp)} label="Üst" />
                    <QuickAddBtn onClick={() => addParticipant("COLLEAGUE", emp)} label="Dengi" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectionSection({ title, desc, items, onRemove, min, max }: any) {
  return (
    <div className="bg-white p-10 rounded-[3.5rem] border border-slate-100 shadow-xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-black text-slate-900 tracking-tight">{title}</h3>
            <span className="text-[10px] font-black text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full uppercase tracking-widest">
              {items.length} / {max}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium tracking-tight">{desc}</p>
        </div>
        {items.length < min && (
          <div className="flex items-center gap-1.5 text-[10px] font-black text-amber-600 bg-amber-50 px-3 py-1 rounded-full uppercase tracking-widest animate-pulse">
            <Info className="w-3 h-3" />
            Min {min} kişi gerekli
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item: any) => (
          <div key={item.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between group">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-bold text-slate-400 text-xs">
                {item.firstName[0]}{item.lastName[0]}
              </div>
              <span className="font-bold text-slate-700">{item.firstName} {item.lastName}</span>
            </div>
            <button onClick={() => onRemove(item.id)} className="p-2 hover:bg-white rounded-xl text-slate-400 hover:text-red-500 transition-all">
              <Trash className="w-4 h-4" />
            </button>
          </div>
        ))}
        {items.length === 0 && (
          <div className="col-span-2 py-8 text-center border-2 border-dashed border-slate-100 rounded-[2rem] flex flex-col items-center justify-center gap-2">
            <Users className="w-8 h-8 text-slate-100" />
            <p className="text-xs font-bold text-slate-300">Henüz kimse eklenmedi.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function QuickAddBtn({ onClick, label }: any) {
  return (
    <button 
      onClick={onClick}
      className="px-2 py-1 bg-white text-[8px] font-black text-indigo-600 border border-indigo-50 rounded-lg hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
    >
      {label}
    </button>
  );
}
