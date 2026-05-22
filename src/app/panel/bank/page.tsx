"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  CreditCard, Building2, User, Plus, Search, 
  MoreVertical, Trash2, Edit2, CheckCircle2, 
  Wallet, Landmark, ArrowRight, ShieldCheck,
  CreditCard as CardIcon, Loader2, Info, Clock
} from "lucide-react";
import { toast } from "sonner";
import { clsx } from "clsx";
import TenantSelector from "@/components/TenantSelector";
import { AddAccountModal, AddCardModal } from "./BankModals";
import ModuleBanner from "@/components/ModuleBanner";
import DashboardStats from "@/components/DashboardStats";

interface BankAccount {
  id: string;
  bankName: string;
  accountName?: string;
  iban: string;
  isPrimary: boolean;
  employee: { firstName: string; lastName: string; email: string };
  tenant: { name: string };
}

interface CorporateCard {
  id: string;
  cardHolderName: string;
  cardNumberLast4: string;
  cardProvider: string;
  expiryDate: string;
  cardType: string;
  status: string;
  tenant: { name: string };
}

export default function BankAndCardsPage() {
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const [activeTab, setActiveTab] = useState<"accounts" | "cards">("accounts");
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [cards, setCards] = useState<CorporateCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showCardModal, setShowCardModal] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    const tid = selectedTenantId ?? "";
    const [accRes, cardRes] = await Promise.all([
      fetch(`/api/bank/accounts?tenantId=${tid}`).then(r => r.json()),
      fetch(`/api/bank/cards?tenantId=${tid}`).then(r => r.json())
    ]);
    setAccounts(accRes.accounts ?? []);
    setCards(cardRes.cards ?? []);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [selectedTenantId]);

  const filteredAccounts = accounts.filter(acc => 
    `${acc.employee.firstName} ${acc.employee.lastName}`.toLowerCase().includes(search.toLowerCase()) ||
    acc.bankName.toLowerCase().includes(search.toLowerCase()) ||
    acc.iban.includes(search)
  );

  const filteredCards = cards.filter(card => 
    card.cardHolderName.toLowerCase().includes(search.toLowerCase()) ||
    card.cardProvider.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4 pb-20">
      <div className="-mt-6 lg:-mt-10">
        <ModuleBanner 
          title="BANKA VE KART YÖNETİMİ"
          subtitle="Personel maaş hesaplarını, kurumsal kredi kartlarını ve finansal yetkilendirmeleri güvenle yönetin."
          icon={<Landmark className="w-6 h-6 text-indigo-500" />}
          onSearch={(q) => setSearch(q)}
          searchPlaceholder="Personel, IBAN, kart sahibi veya banka ara..."
          rightContent={
            <div className="flex items-center gap-3">
              <TenantSelector selectedTenantId={selectedTenantId} onSelect={setSelectedTenantId} />
              <button 
                onClick={() => activeTab === "accounts" ? setShowAccountModal(true) : setShowCardModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-black text-[10px] uppercase italic transition-all shadow-lg shadow-indigo-600/20 group"
              >
                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                <span>{activeTab === "accounts" ? "HESAP EKLE" : "KART TANIMLA"}</span>
              </button>
            </div>
          }
        />
      </div>

      <div id="module-stats" className="-mt-4">
        <DashboardStats 
          isSuperAdmin={isSuperAdmin}
          stats={[
            {
              id: 'total_bank_accounts',
              title: 'Toplam Hesap',
              value: accounts.length,
              subtitle: 'Personel Maaş Hesabı',
              icon: <Wallet className="w-5 h-5" />,
              colorClass: 'bg-blue-600',
              detailType: 'table'
            },
            {
              id: 'active_corporate_cards',
              title: 'Aktif Kartlar',
              value: cards.filter(c => c.status === "ACTIVE").length,
              subtitle: 'Kurumsal Harcama',
              icon: <CardIcon className="w-5 h-5" />,
              colorClass: 'bg-indigo-600',
              detailType: 'table'
            },
            {
              id: 'pending_bank_verifications',
              title: 'Bekleyen Onay',
              value: 3,
              subtitle: 'IBAN Doğrulama',
              icon: <Clock className="w-5 h-5" />,
              colorClass: 'bg-amber-500',
              detailType: 'table'
            },
            {
              id: 'financial_security_score',
              title: 'Finansal Güvenlik',
              value: '%98',
              subtitle: 'Uyum Oranı',
              icon: <ShieldCheck className="w-5 h-5" />,
              colorClass: 'bg-emerald-600',
              detailType: 'performance',
              perfValue: 98
            }
          ]}
        />
      </div>

      {/* Tabs */}
      <div className="flex p-1 bg-gray-100/50 dark:bg-white/5 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab("accounts")}
          className={clsx(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all",
            activeTab === "accounts" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          )}
        >
          <Wallet className="w-4 h-4" />
          Personel Hesapları
        </button>
        <button
          onClick={() => setActiveTab("cards")}
          className={clsx(
            "flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase italic transition-all",
            activeTab === "cards" ? "bg-white dark:bg-white/10 text-indigo-600 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
          )}
        >
          <CardIcon className="w-4 h-4" />
          Kurumsal Kartlar
        </button>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-blue-500 animate-spin" /></div>
      ) : activeTab === "accounts" ? (
        /* PERSONEL HESAPLARI LISTESI */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAccounts.map((acc) => (
            <div key={acc.id} className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-all group border-b-4 border-b-blue-500">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600">
                  <Landmark className="w-6 h-6" />
                </div>
                <div className="flex gap-1">
                  {acc.isPrimary && (
                    <span className="px-2 py-1 bg-blue-600 text-white text-[10px] font-bold rounded-lg flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Maaş Hesabı
                    </span>
                  )}
                  <button className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-gray-100 rounded-lg transition-all">
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className="space-y-1 mb-4">
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">{acc.bankName}</p>
                <h3 className="font-bold text-slate-900 text-lg leading-tight">
                  {acc.employee.firstName} {acc.employee.lastName}
                </h3>
                <p className="text-xs text-slate-500">{acc.employee.email}</p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 space-y-2 border border-slate-100">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">IBAN</p>
                <p className="font-mono text-sm text-slate-700 tracking-wider font-bold">
                  {acc.iban.replace(/(.{4})/g, '$1 ')}
                </p>
              </div>

              {isSuperAdmin && (
                <div className="mt-4 pt-4 border-t border-gray-50 flex items-center gap-2 text-xs text-blue-500 font-medium">
                  <Building2 className="w-3.5 h-3.5" />
                  {acc.tenant.name}
                </div>
              )}
            </div>
          ))}
          {filteredAccounts.length === 0 && (
            <div className="col-span-full py-12 text-center text-slate-400 bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
              <p>Banka hesabı bulunamadı.</p>
            </div>
          )}
        </div>
      ) : (
        /* KURUMSAL KARTLAR LISTESI */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCards.map((card) => (
            <div key={card.id} className="relative group">
              {/* Virtual Card UI */}
              <div className={clsx(
                "h-52 rounded-[2rem] p-8 text-white shadow-xl relative overflow-hidden flex flex-col justify-between transition-transform duration-300 group-hover:-translate-y-1",
                card.cardProvider === "VISA" ? "bg-gradient-to-br from-slate-900 to-slate-800" : "bg-gradient-to-br from-indigo-700 to-blue-900"
              )}>
                {/* Patterns */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />
                
                <div className="flex items-start justify-between relative z-10">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest">{card.cardType === "CREDIT" ? "KURUMSAL KREDİ KARTI" : "BANKA KARTI"}</p>
                    <p className="font-black text-lg">{card.cardProvider}</p>
                  </div>
                  <div className="bg-white/20 p-2 rounded-xl backdrop-blur-sm">
                    <ShieldCheck className="w-5 h-5 text-white" />
                  </div>
                </div>

                <div className="relative z-10">
                  <p className="font-mono text-xl tracking-[0.2em] font-medium mb-4">
                    ••••  ••••  ••••  {card.cardNumberLast4}
                  </p>
                  <div className="flex justify-between items-end">
                    <div className="space-y-0.5">
                      <p className="text-[9px] text-white/50 font-bold uppercase tracking-wider">KART SAHİBİ</p>
                      <p className="font-bold text-sm truncate max-w-[150px]">{card.cardHolderName}</p>
                    </div>
                    <div className="text-right space-y-0.5">
                      <p className="text-[9px] text-white/50 font-bold uppercase tracking-wider">S.T.T</p>
                      <p className="font-bold text-sm">{card.expiryDate}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions Overlay */}
              <div className="mt-4 flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  <div className={clsx("w-2 h-2 rounded-full", card.status === "ACTIVE" ? "bg-green-500" : "bg-red-500")} />
                  <span className="text-[10px] font-bold text-slate-500 uppercase">{card.status === "ACTIVE" ? "AKTİF" : "KİLİTLİ"}</span>
                </div>
                <div className="flex gap-1">
                  <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {filteredCards.length === 0 && (
            <div className="col-span-full py-20 text-center text-slate-400 bg-white rounded-[2rem] border border-gray-100 shadow-sm border-dashed">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-8 h-8 text-slate-200" />
              </div>
              <p className="font-bold text-slate-600">Henüz kart tanımlanmamış</p>
              <p className="text-sm mt-1">Şirketinize ait kurumsal kredi kartlarını buraya ekleyin.</p>
            </div>
          )}
        </div>
      )}

      {showAccountModal && (
        <AddAccountModal 
          isSuperAdmin={isSuperAdmin}
          onClose={() => setShowAccountModal(false)}
          onSuccess={() => { setShowAccountModal(false); fetchData(); }}
        />
      )}

      {showCardModal && (
        <AddCardModal 
          isSuperAdmin={isSuperAdmin}
          onClose={() => setShowCardModal(false)}
          onSuccess={() => { setShowCardModal(false); fetchData(); }}
        />
      )}
    </div>
  );
}
