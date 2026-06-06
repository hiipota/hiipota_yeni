/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { 
  ShoppingBasket, Send, AlertCircle, Loader2, ArrowLeft, Check, CheckCheck, RefreshCw
} from "lucide-react";
import ModuleBanner from "@/components/ModuleBanner";
import { toast } from "sonner";
import { clsx } from "clsx";
import { format } from "date-fns";

function MessagesContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);

  // Offer modal states
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [offerAmount, setOfferAmount] = useState("");
  const [offerSubmitting, setOfferSubmitting] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConvId = searchParams.get("convId");

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedConvId && conversations.length > 0) {
      const found = conversations.find(c => c.id === selectedConvId);
      if (found) {
        handleSelectConversation(found);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConvId, conversations]);

  useEffect(() => {
    if (activeConv) {
      fetchMessages(activeConv.id);
      
      // Auto-poll messages every 4 seconds for real-time feel
      const interval = setInterval(() => {
        fetchMessages(activeConv.id, true);
      }, 4000);
      return () => clearInterval(interval);
    }
  }, [activeConv]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/marketplace/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch {
      toast.error("Görüşmeler yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convId: string, silent = false) => {
    try {
      const res = await fetch(`/api/marketplace/conversations/${convId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch {
      if (!silent) toast.error("Mesajlar yüklenemedi.");
    }
  };

  const handleSelectConversation = (conv: any) => {
    setActiveConv(conv);
    router.replace(`/panel/marketplace/messages?convId=${conv.id}`);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeConv) return;

    const textToSend = inputText;
    setInputText("");

    try {
      const res = await fetch(`/api/marketplace/conversations/${activeConv.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: textToSend })
      });

      if (res.ok) {
        fetchMessages(activeConv.id);
      } else {
        const err = await res.json();
        toast.error(err.error || "Mesaj gönderilemedi.");
        setInputText(textToSend); // restore
      }
    } catch {
      toast.error("Bağlantı hatası.");
      setInputText(textToSend);
    }
  };

  // Submit new offer
  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offerAmount || isNaN(parseFloat(offerAmount)) || parseFloat(offerAmount) <= 0 || !activeConv) {
      toast.error("Lütfen geçerli bir teklif tutarı girin.");
      return;
    }

    setOfferSubmitting(true);
    try {
      const res = await fetch(`/api/marketplace/conversations/${activeConv.id}/offers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CREATE", amount: parseFloat(offerAmount) })
      });

      if (res.ok) {
        toast.success("Teklifiniz iletildi.");
        setShowOfferModal(false);
        setOfferAmount("");
        fetchMessages(activeConv.id);
      } else {
        const err = await res.json();
        toast.error(err.error || "Teklif gönderilemedi.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    } finally {
      setOfferSubmitting(false);
    }
  };

  // Accept / Reject / Counter an offer
  const handleOfferAction = async (action: "ACCEPT" | "REJECT" | "COUNTER", amount?: number) => {
    if (!activeConv) return;
    try {
      const res = await fetch(`/api/marketplace/conversations/${activeConv.id}/offers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, amount })
      });

      if (res.ok) {
        toast.success(action === "ACCEPT" ? "Teklifi kabul ettiniz." : action === "REJECT" ? "Teklifi reddettiniz." : "Karşı teklif iletildi.");
        fetchMessages(activeConv.id);
      } else {
        const err = await res.json();
        toast.error(err.error || "İşlem başarısız.");
      }
    } catch {
      toast.error("Bağlantı hatası.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="MESAJLARIM"
          subtitle="İlan içi yazışmalarınızı ve tekliflerinizi buradan takip edin."
          icon={<ShoppingBasket className="w-6 h-6 text-indigo-500" />}
          rightContent={
            <button
              onClick={() => router.push("/panel/marketplace")}
              className="flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-100 dark:border-white/5 rounded-2xl text-[10px] font-black uppercase italic tracking-wider transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>MARKETE DÖN</span>
            </button>
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl overflow-hidden shadow-sm min-h-[500px] h-[70vh]">
        {/* Left Side: Conversations list */}
        <div className={clsx(
          "border-r border-slate-100 dark:border-white/5 flex flex-col h-full",
          activeConv && "hidden lg:flex"
        )}>
          <div className="p-4 border-b border-slate-100 dark:border-white/5 flex justify-between items-center">
            <h3 className="text-xs font-black uppercase italic text-slate-400">KONUŞMALAR</h3>
            <button onClick={fetchConversations} className="p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-400">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-50 dark:divide-white/5">
            {loading ? (
              <div className="flex h-32 items-center justify-center">
                <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 italic">Henüz bir görüşme bulunmuyor.</div>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => handleSelectConversation(c)}
                  className={clsx(
                    "p-4 cursor-pointer hover:bg-slate-50/55 dark:hover:bg-white/5 transition-all flex items-center gap-3.5",
                    activeConv?.id === c.id && "bg-slate-50 dark:bg-white/5 border-l-4 border-indigo-650"
                  )}
                >
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0">
                    <img src={c.item.photos[0] || "/public/placeholder.png"} alt="item" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase italic text-slate-700 dark:text-slate-200 line-clamp-1">{c.item.title}</h4>
                      <span className="text-[9px] text-slate-400 font-bold shrink-0">
                        {c.lastMessage ? format(new Date(c.lastMessage.createdAt), "HH:mm") : ""}
                      </span>
                    </div>
                    <p className="text-[10px] font-black uppercase text-indigo-500 italic mb-1">{c.displayUser}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 leading-snug">
                      {c.lastMessage ? c.lastMessage.content : "Henüz mesaj yazılmadı."}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Side: Chat Message Area */}
        <div className={clsx(
          "lg:col-span-2 flex flex-col h-full bg-slate-50/20 dark:bg-slate-950/5",
          !activeConv && "hidden lg:flex items-center justify-center p-8 text-center"
        )}>
          {activeConv ? (
            <>
              {/* Active Conversation Header */}
              <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-white/5 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setActiveConv(null)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-white/5 rounded-xl lg:hidden text-slate-500"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                  <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-150 shrink-0">
                    <img src={activeConv.item.photos[0] || "/placeholder.png"} alt="item" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h4 
                      onClick={() => router.push(`/panel/marketplace/items/${activeConv.itemId}`)}
                      className="text-xs font-black uppercase italic text-slate-800 dark:text-white cursor-pointer hover:underline"
                    >
                      {activeConv.item.title}
                    </h4>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase italic">{activeConv.displayUser}</span>
                      <span className="w-1 h-1 bg-slate-300 rounded-full" />
                      <span className="text-[10px] font-black italic text-indigo-600 dark:text-indigo-400">
                        {activeConv.item.price.toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Offer Submission Toggle */}
                {activeConv.item.status === "ACTIVE" && (
                  <button
                    onClick={() => setShowOfferModal(true)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[9px] font-black uppercase italic tracking-wider transition-all"
                  >
                    FİYAT TEKLİFİ VER
                  </button>
                )}
              </div>

              {/* Chat Thread Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Contact Warning Banner */}
                <div className="bg-amber-50/50 dark:bg-amber-950/15 border border-amber-100/50 dark:border-amber-500/10 rounded-2xl p-3 flex items-start gap-2.5 shadow-sm">
                  <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 italic leading-normal">
                    <strong>Güvenlik Uyarısı:</strong> İletişim bilgilerinizi (telefon, e-posta) paylaşırken lütfen güvenliğinizi göz önünde bulundurun. Başkalarına ait kişisel bilgilerin paylaşılması kesinlikle yasaktır.
                  </p>
                </div>

                {messages.map((msg) => {
                  const isMe = msg.senderId === session?.user?.id;
                  
                  // Check if message is a system message representing an offer
                  const isOfferMsg = msg.content.includes("Gönderildi:") || msg.content.includes("Kabul Edildi:") || msg.content.includes("Reddedildi.") || msg.content.includes("Karşı Teklif Gönderildi:");

                  // Find out if the sender is the listing owner (seller)
                  // "ilan sahibinin mesajları farklı renkte"
                  const isListingOwnerSender = msg.senderId === activeConv.sellerId;

                  return (
                    <div 
                      key={msg.id}
                      className={clsx(
                        "flex w-full",
                        isMe ? "justify-end" : "justify-start"
                      )}
                    >
                      <div className={clsx(
                        "max-w-[70%] rounded-2xl p-3.5 shadow-sm text-xs relative",
                        isMe 
                          ? "bg-indigo-600 text-white rounded-tr-none" 
                          : isListingOwnerSender
                            ? "bg-purple-100 dark:bg-purple-950/20 text-purple-800 dark:text-purple-300 border border-purple-200/50 rounded-tl-none"
                            : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-white/5 rounded-tl-none"
                      )}>
                        {/* Message content */}
                        <div className="leading-relaxed whitespace-pre-line pb-4 break-words">
                          {msg.content}
                        </div>

                        {/* If it's a pending offer card, display controls inside chat! */}
                        {isOfferMsg && msg.content.includes("Gönderildi:") && !isMe && activeConv.item.status === "ACTIVE" && (
                          <div className="mt-3 p-3 bg-white/10 rounded-xl border border-white/15 flex flex-col gap-2">
                            <span className="text-[9px] font-black uppercase italic tracking-wider">TEKLİF KONTROLÜ</span>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleOfferAction("ACCEPT")}
                                className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-[8px] font-black uppercase"
                              >
                                KABUL ET
                              </button>
                              <button
                                onClick={() => handleOfferAction("REJECT")}
                                className="flex-1 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-lg text-[8px] font-black uppercase"
                              >
                                REDDET
                              </button>
                              <button
                                onClick={() => {
                                  const amt = prompt("Karşı Teklif Tutarını Yazın (₺):");
                                  if (amt && !isNaN(parseFloat(amt))) {
                                    handleOfferAction("COUNTER", parseFloat(amt));
                                  }
                                }}
                                className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-[8px] font-black uppercase"
                              >
                                KARŞI TEKLİF
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Status + Time */}
                        <div className="absolute bottom-1 right-2.5 flex items-center gap-1 opacity-70 text-[8px] font-bold">
                          <span>{format(new Date(msg.createdAt), "HH:mm")}</span>
                          {isMe && (
                            msg.isRead ? (
                              <CheckCheck className="w-3 h-3 text-emerald-300" />
                            ) : (
                              <Check className="w-3 h-3" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Bar */}
              <form onSubmit={handleSendMessage} className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-white/5 flex gap-3 shadow-inner">
                <input
                  type="text"
                  placeholder="Mesajınızı yazın..."
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  className="flex-1 bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-5 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <button
                  type="submit"
                  className="p-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow transition-all active:scale-95 shrink-0"
                >
                  <Send className="w-5 h-5" />
                </button>
              </form>
            </>
          ) : (
            <div className="text-center p-8 space-y-4">
              <ShoppingBasket className="w-16 h-16 text-slate-300 mx-auto" />
              <div>
                <h3 className="text-sm font-black uppercase italic text-slate-700 dark:text-slate-300">Mesajlaşma Paneli</h3>
                <p className="text-xs text-slate-550 dark:text-slate-400">Sohbet başlatmak veya mesajlarınızı okumak için sol menüden bir görüşme seçiniz.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* PRICE OFFER MODAL */}
      {showOfferModal && activeConv && (
        <div className="fixed inset-0 z-55 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-white/5 rounded-3xl p-6 lg:p-8 max-w-md w-full shadow-2xl space-y-6">
            <div>
              <h3 className="text-lg font-black uppercase italic text-slate-800 dark:text-white">Fiyat Teklifi Ver</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">İlan için satıcıya iletilecek fiyat teklifinizi giriniz.</p>
            </div>

            <form onSubmit={handleSendOffer} className="space-y-4">
              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">ORİJİNAL FİYAT</label>
                <div className="text-base font-black text-slate-500 dark:text-slate-350 italic">
                  {activeConv.item.price.toLocaleString("tr-TR", { style: "currency", currency: "TRY" })}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase italic text-slate-400 mb-1.5">TEKLİFİNİZ (₺) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="0.00"
                  value={offerAmount}
                  onChange={e => setOfferAmount(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-none rounded-2xl px-4 py-3.5 text-xs font-black italic text-indigo-650 dark:text-indigo-400 outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOfferModal(false)}
                  className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 dark:text-slate-350 text-xs font-black uppercase italic rounded-2xl transition-all"
                >
                  İPTAL
                </button>
                <button
                  type="submit"
                  disabled={offerSubmitting}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase italic rounded-2xl transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20"
                >
                  {offerSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <span>TEKLİFİ İLET</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
import { Suspense } from "react";

export default function MarketplaceMessagesPage() {
  return (
    <Suspense fallback={
      <div className="flex h-[60vh] items-center justify-center">
        <Loader2 className="w-8 h-8 text-indigo-650 animate-spin" />
      </div>
    }>
      <MessagesContent />
    </Suspense>
  );
}
