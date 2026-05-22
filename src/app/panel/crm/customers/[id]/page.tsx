"use client";

import { 
  Building2, User, Phone, Mail, 
  ShieldCheck, Star, FileText, 
  Plus, CheckCircle2, Clock,
  MapPin, Calendar, Navigation, Eye,
  Mic, StopCircle, MessageCircle, Play, 
  Download, Trash2, Info, ShieldAlert, Lock,
  TrendingUp, Target, Save, AlertCircle, Map
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { Lead, CRMStatus } from "../../types";

const DB_NAME = "CRM_VOICE_CACHE";
const STORE_NAME = "recordings";

const initDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
};

const saveLocal = async (id: string, blob: Blob) => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).put(blob, id);
  return new Promise((res) => (tx.oncomplete = res));
};

const getLocal = async (id: string): Promise<Blob | null> => {
  const db = await initDB();
  const tx = db.transaction(STORE_NAME, "readonly");
  const request = tx.objectStore(STORE_NAME).get(id);
  return new Promise((res) => {
    request.onsuccess = () => res(request.result || null);
    request.onerror = () => res(null);
  });
};

export default function Customer360Page() {
  const { id } = useParams();
  const router = useRouter();
  const [customer, setCustomer] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [newNote, setNewNote] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [localCache, setLocalCache] = useState<Record<string, boolean>>({});
  const [isConsentGiven, setIsConsentGiven] = useState(false);
  
  // Edit State
  const [editMode, setEditMode] = useState(false);
  const [editData, setEditData] = useState<Partial<Lead>>({});

  const timerRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    fetchCustomerData();
    checkLocalCache();
  }, [id]);

  const fetchCustomerData = async () => {
    try {
      const res = await fetch(`/api/crm/leads/${id}`);
      if (!res.ok) throw new Error("Yükleme hatası");
      const data = await res.json();
      setCustomer(data);
      setEditData(data);
      setLoading(false);
    } catch (error) {
      toast.error("Müşteri bilgileri yüklenemedi");
      setLoading(false);
    }
  };

  const checkLocalCache = async () => {
    try {
      const db = await initDB();
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const keysRequest = store.getAllKeys();
      keysRequest.onsuccess = () => {
        const cache: Record<string, boolean> = {};
        (keysRequest.result as string[]).forEach(k => cache[k] = true);
        setLocalCache(cache);
      };
    } catch(e) {}
  };

  const handleUpdate = async () => {
    try {
      const res = await fetch(`/api/crm/leads/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editData)
      });
      if (res.ok) {
        toast.success("Bilgiler güncellendi");
        setEditMode(false);
        fetchCustomerData();
      }
    } catch (error) {
      toast.error("Güncelleme hatası");
    }
  };

  const addTextNote = async () => {
    if (!newNote.trim()) return;
    try {
      // Assuming we have an activity API
      await fetch(`/api/crm/leads/${id}/activities`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'NOTE', content: newNote })
      });
      toast.success("Not eklendi");
      setNewNote("");
      fetchCustomerData();
    } catch (error) {
      // Fallback if API not ready
      toast.error("Not kaydedilemedi");
    }
  };

  const startRecording = async () => {
    if (!isConsentGiven) {
      toast.error("Yasal bilgilendirmeyi onaylamalısınız.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (e) => chunksRef.current.push(e.data);
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const fileName = `voice_${id}_${Date.now()}.webm`;
        await saveLocal(fileName, audioBlob);
        
        const formData = new FormData();
        formData.append('file', audioBlob);
        formData.append('leadId', id as string);
        formData.append('duration', recordingTime.toString());

        try {
          await fetch('/api/crm/voice/upload', { method: 'POST', body: formData });
          toast.success("Sesli rapor kaydedildi");
          fetchCustomerData();
          checkLocalCache();
        } catch (e) {
          toast.error("Sunucu bağlantı hatası.");
        }
      };
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);
      timerRef.current = setInterval(() => setRecordingTime(prev => prev + 1), 1000);
    } catch (error) {
      toast.error("Mikrofon hatası");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach(t => t.stop());
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  const playOrSync = async (fileName: string) => {
    const localBlob = await getLocal(fileName);
    if (localBlob) {
      const url = URL.createObjectURL(localBlob);
      new Audio(url).play();
      toast.success("Yerel kayıttan çalınıyor");
    } else {
      toast.error("Kayıt bulutta, henüz indirilemedi.");
    }
  };

  if (loading || !customer) return <div className="p-20 text-center font-black animate-pulse">YÜKLENİYOR...</div>;

  return (
    <div className="space-y-8 pb-10">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title={customer.companyName}
          subtitle={`${customer.contactPerson} • ${customer.industry || 'Sektör Belirtilmemiş'}`}
          icon={<Building2 className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <div className="flex items-center gap-4">
               <div className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border shadow-sm ${
                  customer.status === 'WON' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' :
                  customer.status === 'LOST' ? 'bg-rose-500/10 text-rose-600 border-rose-500/20' :
                  'bg-indigo-500/10 text-indigo-600 border-indigo-500/20'
               }`}>
                  {customer.status}
               </div>
               <button 
                  onClick={() => setEditMode(!editMode)}
                  className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-white/10 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-50 transition-all"
               >
                  {editMode ? 'İptal' : 'Düzenle'}
               </button>
            </div>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 -mt-10">
        {/* Left Side: Customer Info & Status Update */}
        <div className="lg:col-span-4 space-y-6">
           <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-gray-100 dark:border-white/5 shadow-sm">
              <h3 className="text-sm font-black uppercase tracking-[0.2em] text-slate-400 mb-6 flex items-center gap-2">
                 <Info className="w-4 h-4" /> Müşteri Bilgileri
              </h3>
              
              <div className="space-y-6">
                 <div className="flex items-center gap-4 group">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 flex items-center justify-center text-indigo-600 shrink-0">
                       <User className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                       <p className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">Yetkili</p>
                       <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{customer.contactPerson}</p>
                    </div>
                 </div>

                 <div className="flex items-center gap-4 group">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0">
                       <Phone className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                       <p className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">Telefon</p>
                       <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{customer.phone}</p>
                    </div>
                 </div>

                 <div className="flex items-center gap-4 group">
                    <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-blue-600 shrink-0">
                       <Mail className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                       <p className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">E-Posta</p>
                       <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{customer.email}</p>
                    </div>
                 </div>

                 <div className="flex items-center gap-4 group">
                    <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0">
                       <TrendingUp className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                       <p className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">Potansiyel Değer</p>
                       <p className="text-lg font-black italic tracking-tighter text-slate-900 dark:text-white">₺{customer.potentialValue?.toLocaleString('tr-TR')}</p>
                    </div>
                 </div>

                 <div className="flex items-start gap-4 group">
                    <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center text-rose-600 shrink-0 mt-1">
                       <MapPin className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                       <p className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1">Adres</p>
                       <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed">{customer.address || 'Adres bilgisi girilmemiş.'}</p>
                    </div>
                 </div>
              </div>

              {editMode && (
                <div className="mt-8 pt-8 border-t border-gray-100 dark:border-white/5 space-y-4">
                   <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Durum Güncelle</label>
                      <select 
                        value={editData.status}
                        onChange={(e) => setEditData({...editData, status: e.target.value as CRMStatus})}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-white/5 rounded-2xl text-xs font-bold outline-none border-2 border-transparent focus:border-indigo-500/20 transition-all"
                      >
                         <option value="NEW">YENİ ADAY</option>
                         <option value="CONTACTED">İLK GÖRÜŞME</option>
                         <option value="PROPOSAL_SENT">TEKLİF GÖNDERİLDİ</option>
                         <option value="NEGOTIATION">PAZARLIK</option>
                         <option value="WON">KAZANILDI</option>
                         <option value="LOST">KAYBEDİLDİ</option>
                      </select>
                   </div>
                   <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Değer (TL)</label>
                      <input 
                        type="number"
                        value={editData.potentialValue}
                        onChange={(e) => setEditData({...editData, potentialValue: Number(e.target.value)})}
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-white/5 rounded-2xl text-xs font-black outline-none border-2 border-transparent focus:border-indigo-500/20 transition-all"
                      />
                   </div>
                   <button 
                    onClick={handleUpdate}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20 hover:scale-[1.02] active:scale-100 transition-all flex items-center justify-center gap-2"
                   >
                      <Save className="w-4 h-4" /> DEĞİŞİKLİKLERİ KAYDET
                   </button>
                </div>
              )}
           </div>

           <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border border-gray-100 dark:border-white/5 shadow-sm overflow-hidden relative group">
              <div className="flex items-center gap-3 mb-6">
                <AlertCircle className="w-5 h-5 text-rose-500" />
                <h3 className="text-xs font-black uppercase tracking-widest">Yasal Denetim</h3>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-500 font-medium mb-4">
                 KVKK gereği bu adayla yapılan tüm görüşmeler ve ses kayıtları şirket politikası gereği denetim altındadır.
              </p>
              <div className="flex items-center gap-2 bg-rose-50 dark:bg-rose-500/5 px-3 py-2 rounded-xl border border-rose-100 dark:border-rose-500/10">
                 <ShieldCheck className="w-4 h-4 text-rose-600" />
                 <span className="text-[9px] font-black text-rose-600 uppercase">KVKK AKTİF</span>
              </div>
           </div>
        </div>

        {/* Right Side: Activity, Notes, Voice */}
        <div className="lg:col-span-8 space-y-6">
          {/* Note & Action Area */}
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-sm overflow-hidden">
             <div className="p-8">
                <div className="flex items-center justify-between mb-6">
                   <h3 className="text-xl font-black italic uppercase tracking-tighter flex items-center gap-2">
                      <MessageCircle className="w-6 h-6 text-indigo-500" /> Yeni Aktivite
                   </h3>
                </div>

                <div className="space-y-6">
                   <div className="relative">
                      <textarea 
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-3xl p-6 text-sm font-medium min-h-[150px] outline-none transition-all resize-none"
                        placeholder="Görüşme notlarınızı buraya yazın..."
                      />
                      <button 
                        onClick={addTextNote}
                        disabled={!newNote.trim()}
                        className="absolute bottom-4 right-4 bg-indigo-600 text-white px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-500/20 hover:scale-105 transition-all disabled:opacity-50"
                      >
                        <Save className="w-4 h-4 mr-2 inline-block" /> NOTU KAYDET
                      </button>
                   </div>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100 dark:border-white/5">
                      {/* Voice Recording Control */}
                      <div className="bg-slate-50 dark:bg-white/5 p-6 rounded-[2rem] border border-gray-100 dark:border-white/5">
                         <div className="flex items-center justify-between mb-4">
                            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Sesli Rapor</span>
                            {isRecording && <span className="w-2 h-2 bg-rose-600 rounded-full animate-ping" />}
                         </div>
                         
                         {!isRecording ? (
                           <div className="space-y-4">
                              <div className="flex items-start gap-3 mb-2">
                                 <input 
                                    type="checkbox" 
                                    id="consent" 
                                    checked={isConsentGiven}
                                    onChange={(e) => setIsConsentGiven(e.target.checked)}
                                    className="w-4 h-4 mt-0.5 accent-indigo-600"
                                 />
                                 <label htmlFor="consent" className="text-[9px] font-bold text-slate-500 leading-tight cursor-pointer">Ses kaydının KVKK kapsamında işlenmesini onaylıyorum.</label>
                              </div>
                              <button 
                                onClick={startRecording}
                                disabled={!isConsentGiven}
                                className="w-full py-4 bg-indigo-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg shadow-indigo-500/20"
                              >
                                 <Mic className="w-4 h-4" /> KAYDA BAŞLA
                              </button>
                           </div>
                         ) : (
                           <div className="flex flex-col items-center">
                              <span className="text-3xl font-black italic mb-4">{Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}</span>
                              <button 
                                onClick={stopRecording}
                                className="w-full py-4 bg-rose-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg shadow-rose-500/20"
                              >
                                 <StopCircle className="w-4 h-4" /> KAYDI DURDUR
                              </button>
                           </div>
                         )}
                      </div>

                      {/* Reminder / Next Action */}
                      <div className="bg-indigo-50 dark:bg-indigo-500/5 p-6 rounded-[2rem] border border-indigo-100 dark:border-indigo-500/10 flex flex-col justify-center">
                         <span className="text-[10px] font-black uppercase text-indigo-400 tracking-widest mb-2">Bir Sonraki Aksiyon</span>
                         <div className="flex items-center gap-3 bg-white dark:bg-slate-800 p-3 rounded-2xl border border-indigo-50 dark:border-white/5 mb-4 shadow-sm">
                            <Calendar className="w-5 h-5 text-indigo-600" />
                            <input 
                              type="date"
                              className="bg-transparent text-[11px] font-black uppercase outline-none flex-1"
                            />
                         </div>
                         <button className="w-full py-3 bg-white dark:bg-slate-800 text-indigo-600 rounded-2xl text-[10px] font-black uppercase tracking-widest border border-indigo-100 dark:border-indigo-500/20 hover:bg-indigo-50 transition-all">RANDEVU PLANLA</button>
                      </div>
                   </div>
                </div>
             </div>
          </div>

          {/* Activity Timeline */}
          <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-gray-100 dark:border-white/5 shadow-sm p-8">
             <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-black italic uppercase tracking-tighter flex items-center gap-2">
                   <Clock className="w-6 h-6 text-emerald-500" /> Aktivite Geçmişi
                </h3>
             </div>

             <div className="space-y-6 relative before:absolute before:left-[23px] before:top-4 before:bottom-4 before:w-0.5 before:bg-gray-100 dark:before:bg-white/5">
                {(customer.activities || []).length > 0 ? (customer.activities || []).map((activity: any, i: number) => (
                  <div key={i} className="relative flex gap-6 group">
                     <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 z-10 shadow-sm ${
                        activity.type === 'VOICE' ? 'bg-amber-500 text-white' : 
                        activity.type === 'NOTE' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                     }`}>
                        {activity.type === 'VOICE' ? <Mic className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                     </div>
                     <div className="flex-1 bg-gray-50/50 dark:bg-white/2 p-5 rounded-[2rem] border border-gray-50 dark:border-white/5 group-hover:border-indigo-500/20 transition-all">
                        <div className="flex justify-between items-start mb-2">
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                              {new Date(activity.createdAt).toLocaleString('tr-TR')} • {activity.type}
                           </p>
                           {activity.type === 'VOICE' && (
                             <button 
                              onClick={() => playOrSync(JSON.parse(activity.metadata || '{}').fileName)}
                              className="p-2 bg-amber-100 text-amber-600 rounded-xl hover:bg-amber-500 hover:text-white transition-all shadow-sm"
                             >
                                <Play className="w-4 h-4" />
                             </button>
                           )}
                        </div>
                        <p className="text-sm font-medium text-slate-700 dark:text-gray-300 leading-relaxed">
                           {activity.content || (activity.type === 'VOICE' ? 'Sesli görüşme raporu kaydedildi.' : '')}
                        </p>
                     </div>
                  </div>
                )) : (
                  <div className="text-center py-10 italic text-slate-400 text-xs font-medium">Henüz bir aktivite kaydı bulunmuyor.</div>
                )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
