"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, Clock, User, Tag, Calendar, 
  MessageSquare, History, CheckCircle2, 
  AlertCircle, ChevronRight, Hash, Layers, 
  ShieldCheck, Send, XCircle, CheckCircle,
  AlertTriangle, Paperclip, Kanban
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import { toast } from "sonner";
import { clsx } from "clsx";
import { useSession } from "next-auth/react";

export default function TicketDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session } = useSession();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"details" | "messages" | "history">("details");
  const [message, setMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [converting, setConverting] = useState(false);
  const router = useRouter();

  const fetchTicket = () => {
    fetch(`/api/tickets/${id}`)
      .then(res => res.json())
      .then(data => {
        setTicket(data);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Talep yüklenemedi");
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchTicket();
  }, [id]);

  const updateTicket = async (data: any) => {
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error("Güncellenemedi");
      toast.success("Talep güncellendi");
      fetchTicket();
    } catch (err) {
      toast.error("İşlem sırasında hata oluştu");
    }
  };

  const sendMessage = async () => {
    if (!message.trim()) return;
    setSendingMessage(true);
    try {
      const res = await fetch(`/api/tickets/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message })
      });
      if (!res.ok) throw new Error("Gönderilemedi");
      setMessage("");
      fetchTicket();
      toast.success("Mesaj gönderildi");
    } catch (err) {
      toast.error("Mesaj gönderilemedi");
    } finally {
      setSendingMessage(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/projects");
      if (res.ok) setProjects(await res.json());
    } catch (e) {}
  };

  const convertToTask = async () => {
    if (!selectedProjectId) return;
    setConverting(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gorev_adi: `Talep: ${ticket.subject}`,
          aciklama: `Talep #${ticket.id.slice(-8)} kaynaklı görev.\n\n${ticket.description || ""}`,
          proje_id: selectedProjectId,
          atanan_id: ticket.assigneeId || null,
          oncelik: ticket.priority === "HIGH" || ticket.priority === "CRITICAL" ? "Yüksek" : "Orta"
        })
      });
      if (res.ok) {
        toast.success("Talep başarıyla göreve dönüştürüldü");
        setShowConvertModal(false);
        await updateTicket({ note: "Bu talep bir göreve dönüştürüldü." });
      } else {
        throw new Error();
      }
    } catch (err) {
      toast.error("Dönüştürme başarısız oldu");
    } finally {
      setConverting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "OPEN": return <span className="px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-black border border-blue-500/20 uppercase tracking-widest">AÇIK</span>;
      case "IN_PROGRESS": return <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 text-[10px] font-black border border-amber-500/20 uppercase tracking-widest">İŞLEMDE</span>;
      case "RESOLVED": return <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-black border border-emerald-500/20 uppercase tracking-widest">ÇÖZÜLDÜ</span>;
      case "CLOSED": return <span className="px-3 py-1 rounded-full bg-slate-500/10 text-slate-400 text-[10px] font-black border border-slate-500/20 uppercase tracking-widest">KAPALI</span>;
      default: return null;
    }
  };

  const getApprovalBadge = (status: string) => {
    switch (status) {
      case "PENDING": return <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-500 text-[10px] font-black border border-amber-500/20 uppercase tracking-widest"><Clock className="w-3 h-3" /> ONAY BEKLİYOR</span>;
      case "APPROVED": return <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-black border border-emerald-500/20 uppercase tracking-widest"><CheckCircle className="w-3 h-3" /> ONAYLANDI</span>;
      case "REJECTED": return <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 text-red-500 text-[10px] font-black border border-red-500/20 uppercase tracking-widest"><XCircle className="w-3 h-3" /> REDDEDİLDİ</span>;
      default: return null;
    }
  };

  if (loading) return <div className="p-20 text-center font-black animate-pulse text-slate-500 uppercase tracking-widest italic">Talep Detayları Yükleniyor...</div>;
  if (!ticket) return <div className="p-20 text-center text-red-500 font-black">TALEP BULUNAMADI</div>;

  const isApprover = ticket.approverId === session?.user?.id;
  const isAssignee = ticket.assigneeId === session?.user?.id;
  const isRequester = ticket.requesterId === session?.user?.id;
  const isAdmin = ["SUPER_ADMIN", "COMPANY_ADMIN"].includes(session?.user?.role || "");

  return (
    <div className="p-6 max-w-7xl mx-auto animate-in fade-in duration-500 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-slate-900/40 p-8 rounded-[3rem] border border-slate-800/50">
        <div className="flex items-center gap-6">
          <button 
            onClick={() => router.back()}
            className="w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-all shadow-xl"
          >
            <ArrowLeft className="w-7 h-7" />
          </button>
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="text-[10px] font-black px-2 py-0.5 rounded bg-slate-800 text-slate-400 uppercase tracking-tighter">#{ticket.id.slice(-8).toUpperCase()}</span>
              {getStatusBadge(ticket.status)}
              {getApprovalBadge(ticket.approvalStatus)}
            </div>
            <h1 className="text-4xl font-black text-white tracking-tighter uppercase italic">{ticket.subject}</h1>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           {ticket.slaDueDate && ticket.status !== "RESOLVED" && (
             <div className={clsx(
               "px-6 py-3 rounded-2xl border flex flex-col items-end",
               new Date() > new Date(ticket.slaDueDate) ? "bg-red-500/10 border-red-500/20 text-red-400" : "bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
             )}>
                <span className="text-[9px] font-black uppercase tracking-widest opacity-60">SLA HEDEFİ</span>
                <span className="text-sm font-black italic">{formatDistanceToNow(new Date(ticket.slaDueDate), { locale: tr, addSuffix: true })}</span>
             </div>
           )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-3 space-y-8">
          
          {/* Tabs Navigation */}
          <div className="flex gap-2 p-1.5 bg-slate-900/50 border border-slate-800 rounded-2xl w-fit">
            {[
              { id: "details", label: "TALEP DETAYI", icon: Layers },
              { id: "messages", label: "MESAJLAR", icon: MessageSquare },
              { id: "history", label: "GEÇMİŞ", icon: History },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={clsx(
                  "flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black transition-all uppercase tracking-widest",
                  activeTab === tab.id ? "bg-indigo-600 text-white shadow-lg" : "text-slate-500 hover:text-white"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="min-h-[400px]">
            {activeTab === "details" && (
              <div className="space-y-6 animate-in slide-in-from-bottom-2 duration-300">
                <div className="bg-slate-900/50 border border-slate-800 rounded-[2.5rem] p-8 space-y-10">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    {ticket.template.fields.map((field: any) => {
                      const val = ticket.fieldValues.find((fv: any) => fv.fieldId === field.id)?.value;
                      return (
                        <div key={field.id} className="group">
                          <div className="text-[10px] font-black text-slate-500 uppercase tracking-[0.25em] mb-2 group-hover:text-indigo-400 transition-colors">{field.label}</div>
                          <div className="text-xl font-black text-white italic border-l-4 border-indigo-600/30 pl-4">{val || "-"}</div>
                        </div>
                      );
                    })}
                  </div>

                  {ticket.description && (
                    <div className="bg-slate-950/50 p-6 rounded-3xl border border-slate-800 italic">
                      <div className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-2">AÇIKLAMA</div>
                      <p className="text-slate-300 leading-relaxed font-medium">{ticket.description}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "messages" && (
              <div className="flex flex-col h-[600px] bg-slate-900/50 border border-slate-800 rounded-[2.5rem] overflow-hidden animate-in slide-in-from-bottom-2 duration-300">
                {/* Messages List */}
                <div className="flex-1 overflow-y-auto p-8 space-y-6 scrollbar-hide">
                  {ticket.messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 space-y-4">
                      <MessageSquare className="w-12 h-12 opacity-10" />
                      <p className="text-xs font-black uppercase tracking-widest italic opacity-40">Henüz mesaj yok</p>
                    </div>
                  ) : (
                    ticket.messages.map((msg: any) => {
                      const isMe = msg.userId === session?.user?.id;
                      return (
                        <div key={msg.id} className={clsx("flex flex-col", isMe ? "items-end" : "items-start")}>
                          <div className={clsx(
                            "max-w-[80%] p-4 rounded-2xl text-sm font-medium",
                            isMe ? "bg-indigo-600 text-white rounded-br-none" : "bg-slate-800 text-slate-200 rounded-bl-none"
                          )}>
                            {msg.content}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[9px] font-bold text-slate-500 uppercase italic">
                            <span>{msg.user.firstName} {msg.user.lastName}</span>
                            <span>•</span>
                            <span>{format(new Date(msg.createdAt), "HH:mm")}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Message Input */}
                <div className="p-6 bg-slate-950/50 border-t border-slate-800">
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="Mesajınızı yazın..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-2xl py-4 px-6 pr-16 text-sm text-white font-medium focus:ring-2 focus:ring-indigo-600 outline-none transition-all italic"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                    />
                    <button 
                      onClick={sendMessage}
                      disabled={sendingMessage || !message.trim()}
                      className="absolute right-2 top-2 bottom-2 w-12 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-all shadow-lg"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "history" && (
              <div className="bg-slate-900/50 border border-slate-800 rounded-[2.5rem] p-8 animate-in slide-in-from-bottom-2 duration-300">
                <div className="space-y-10 relative before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
                  {ticket.statusHistory.map((h: any, idx: number) => (
                    <div key={h.id} className="relative pl-10">
                      <div className={clsx(
                        "absolute left-0 top-1.5 w-6 h-6 rounded-full border-4 border-slate-950 flex items-center justify-center",
                        idx === 0 ? "bg-indigo-600 scale-125 shadow-xl" : "bg-slate-800"
                      )}>
                        {idx === 0 && <CheckCircle2 className="w-3 h-3 text-white" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-4 mb-2">
                          <span className="text-xs font-black text-white uppercase tracking-widest">{h.newStatus}</span>
                          <span className="text-[10px] font-bold text-slate-500 italic">{format(new Date(h.createdAt), "d MMMM yyyy, HH:mm", { locale: tr })}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-400 italic mb-3">{h.note}</p>
                        <div className="flex items-center gap-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest bg-indigo-400/5 w-fit px-3 py-1 rounded-full border border-indigo-400/10">
                          <User className="w-3 h-3" />
                          {h.user.firstName} {h.user.lastName}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Actions / Info */}
        <div className="space-y-6">
          {/* Action Center */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-[2rem] p-6 space-y-6">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] italic">Aksiyon Merkezi</h3>
            
            <div className="space-y-3">
              {/* Approval Actions */}
              {ticket.approvalStatus === "PENDING" && (isApprover || isAdmin) && (
                <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-800">
                  <button 
                    onClick={() => updateTicket({ approvalStatus: "APPROVED" })}
                    className="flex flex-col items-center justify-center p-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl transition-all shadow-lg"
                  >
                    <CheckCircle className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-black uppercase italic">ONAYLA</span>
                  </button>
                  <button 
                    onClick={() => updateTicket({ approvalStatus: "REJECTED" })}
                    className="flex flex-col items-center justify-center p-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl transition-all shadow-lg"
                  >
                    <XCircle className="w-6 h-6 mb-1" />
                    <span className="text-[10px] font-black uppercase italic">REDDET</span>
                  </button>
                </div>
              )}

              {/* Status Actions */}
              {ticket.status === "OPEN" && (isAssignee || isAdmin) && (
                <button 
                  onClick={() => updateTicket({ status: "IN_PROGRESS", note: "Çalışma başlatıldı." })}
                  className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3 uppercase italic text-xs tracking-widest"
                >
                  <Clock className="w-5 h-5" /> İşe Başla
                </button>
              )}

              {ticket.status === "IN_PROGRESS" && (isAssignee || isAdmin) && (
                <button 
                  onClick={() => updateTicket({ status: "RESOLVED", note: "Talep başarıyla çözüldü." })}
                  className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3 uppercase italic text-xs tracking-widest"
                >
                  <CheckCircle2 className="w-5 h-5" /> Çözüldü İşaretle
                </button>
              )}

              {(isAssignee || isRequester || isAdmin) && ticket.status !== "CLOSED" && (
                <button 
                  onClick={() => updateTicket({ status: "CLOSED", note: "Talep kapatıldı." })}
                  className="w-full py-4 bg-slate-800 hover:bg-slate-700 text-slate-300 font-black rounded-2xl transition-all flex items-center justify-center gap-3 uppercase italic text-xs tracking-widest"
                >
                  <XCircle className="w-5 h-5" /> Talebi Kapat
                </button>
              )}

              {(isAssignee || isAdmin) && (
                <button 
                  onClick={() => { fetchProjects(); setShowConvertModal(true); }}
                  className="w-full py-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black rounded-2xl transition-all flex items-center justify-center gap-3 uppercase italic text-xs tracking-widest border border-slate-200"
                >
                  <Kanban className="w-5 h-5 text-indigo-600" /> Göreve Dönüştür
                </button>
              )}
            </div>
          </div>

          {/* User Info Card */}
          <div className="bg-slate-900/50 border border-slate-800 rounded-[2rem] p-6 space-y-6">
             <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] italic">Taraflar</h3>
             
             <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 font-black italic">
                    {ticket.requester?.firstName?.[0] || "?"}
                  </div>
                  <div>
                    <div className="text-[9px] font-black text-slate-500 uppercase">TALEP EDEN</div>
                    <div className="text-sm font-black text-white italic">{ticket.requester.firstName} {ticket.requester.lastName}</div>
                  </div>
                </div>

                <div className="h-px bg-slate-800" />

                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-indigo-600/20 flex items-center justify-center text-indigo-400 font-black italic">
                    {ticket.assignee?.firstName?.[0] || "?"}
                  </div>
                  <div>
                    <div className="text-[9px] font-black text-indigo-400 uppercase">SORUMLU</div>
                    <div className="text-sm font-black text-white italic">
                      {ticket.assignee ? `${ticket.assignee.firstName} ${ticket.assignee.lastName}` : "HENÜZ ATANMADI"}
                    </div>
                  </div>
                </div>

                {ticket.approver && (
                  <>
                    <div className="h-px bg-slate-800" />
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-amber-600/20 flex items-center justify-center text-amber-500 font-black italic">
                        {ticket.approver?.firstName?.[0] || "?"}
                      </div>
                      <div>
                        <div className="text-[9px] font-black text-amber-500 uppercase">ONAYLAYACAK</div>
                        <div className="text-sm font-black text-white italic">{ticket.approver.firstName} {ticket.approver.lastName}</div>
                      </div>
                    </div>
                  </>
                )}
             </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-indigo-600/10 border border-indigo-600/20 rounded-[2rem] p-6">
             <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-4 h-4 text-indigo-400" />
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Oluşturulma</span>
             </div>
             <div className="text-xl font-black text-white italic">{format(new Date(ticket.createdAt), "dd MMMM yyyy", { locale: tr })}</div>
             <p className="text-[10px] font-bold text-indigo-300/60 mt-1 uppercase italic">{format(new Date(ticket.createdAt), "EEEE", { locale: tr })}</p>
          </div>
        </div>
      </div>

      {/* Convert to Task Modal */}
      {showConvertModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
           <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl animate-in zoom-in-95 duration-300 overflow-hidden">
              <div className="p-10 space-y-8">
                 <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter">GÖREVE DÖNÜŞTÜR</h2>
                    <button onClick={() => setShowConvertModal(false)} className="text-slate-400 hover:text-slate-900 transition-colors font-black">İPTAL</button>
                 </div>

                 <div className="space-y-6">
                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">DÖNÜŞTÜRÜLECEK TALEP</p>
                       <p className="text-sm font-bold text-slate-700">{ticket.subject}</p>
                    </div>

                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">HEDEF PROJE SEÇİN</label>
                       <select 
                        className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-600 font-bold transition-all text-sm"
                        value={selectedProjectId}
                        onChange={(e) => setSelectedProjectId(e.target.value)}
                       >
                          <option value="">Proje Seçin...</option>
                          {projects.map(p => (
                            <option key={p.id} value={p.id}>{p.proje_adi}</option>
                          ))}
                       </select>
                    </div>
                 </div>

                 <button 
                  disabled={!selectedProjectId || converting}
                  onClick={convertToTask}
                  className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-sm shadow-xl shadow-indigo-100 transition-all uppercase tracking-widest italic flex items-center justify-center gap-3 disabled:opacity-50"
                 >
                    {converting ? "İŞLENİYOR..." : "DÖNÜŞTÜRMEYİ TAMAMLA"}
                    {!converting && <ChevronRight className="w-5 h-5" />}
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
