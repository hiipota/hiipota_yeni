"use client";

import React, { useState } from 'react';
import { X, Building2, User, Phone, Mail, DollarSign, Target, MapPin } from "lucide-react";
import { toast } from 'react-hot-toast';

interface AddLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddLeadModal({ isOpen, onClose, onSuccess }: AddLeadModalProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    companyName: '',
    contactPerson: '',
    phone: '',
    email: '',
    potentialValue: 0,
    industry: '',
    address: '',
    source: 'WEB',
    priority: 'NORMAL',
    status: 'NEW'
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/crm/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (res.ok) {
        toast.success("Yeni aday başarıyla eklendi");
        onSuccess();
        onClose();
      }
    } catch (error) {
      toast.error("Hata oluştu");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md transition-opacity" onClick={onClose} />
      
      <div className="relative bg-white dark:bg-slate-900 w-full max-w-xl rounded-[40px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-gray-100 dark:border-white/5 flex justify-between items-center bg-indigo-600 text-white">
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                <Target className="w-6 h-6" />
             </div>
             <div>
                <h2 className="text-xl font-black italic tracking-tighter uppercase">YENİ ADAY EKLE</h2>
                <p className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Satış fırsatını sisteme kaydedin</p>
             </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
           <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Firma Adı</label>
                 <div className="relative">
                    <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                       required
                       type="text" 
                       value={formData.companyName}
                       onChange={(e) => setFormData({...formData, companyName: e.target.value})}
                       className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all" 
                       placeholder="Örn: Hiipota A.Ş."
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Yetkili Kişi</label>
                 <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                       required
                       type="text" 
                       value={formData.contactPerson}
                       onChange={(e) => setFormData({...formData, contactPerson: e.target.value})}
                       className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all" 
                       placeholder="Ad Soyad"
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Telefon</label>
                 <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                       type="tel" 
                       value={formData.phone}
                       onChange={(e) => setFormData({...formData, phone: e.target.value})}
                       className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all" 
                       placeholder="+90 5..."
                    />
                 </div>
              </div>

              <div className="col-span-2 space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Firma Adresi</label>
                 <div className="relative">
                    <MapPin className="absolute left-4 top-4 w-4 h-4 text-gray-400" />
                    <textarea 
                       value={formData.address}
                       onChange={(e) => setFormData({...formData, address: e.target.value})}
                       className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all resize-none h-20" 
                       placeholder="Sokak, Mahalle, İlçe, İl"
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">E-Posta</label>
                 <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                       type="email" 
                       value={formData.email}
                       onChange={(e) => setFormData({...formData, email: e.target.value})}
                       className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all" 
                       placeholder="ornek@firma.com"
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Potansiyel Değer (TL)</label>
                 <div className="relative">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                       type="number" 
                       value={formData.potentialValue}
                       onChange={(e) => setFormData({...formData, potentialValue: Number(e.target.value)})}
                       className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all font-bold" 
                    />
                 </div>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Sektör</label>
                 <select 
                    value={formData.industry}
                    onChange={(e) => setFormData({...formData, industry: e.target.value})}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all appearance-none"
                 >
                    <option value="">SEKTÖR SEÇİN</option>
                    <option value="Teknoloji">TEKNOLOJİ</option>
                    <option value="İnşaat">İNŞAAT</option>
                    <option value="Sağlık">SAĞLIK</option>
                    <option value="Eğitim">EĞİTİM</option>
                    <option value="Gıda">GIDA</option>
                    <option value="Diğer">DİĞER</option>
                 </select>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Kaynak</label>
                 <select 
                    value={formData.source}
                    onChange={(e) => setFormData({...formData, source: e.target.value})}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all appearance-none"
                 >
                    <option value="WEB">WEB SİTESİ</option>
                    <option value="PHONE">TELEFON</option>
                    <option value="REFERRAL">REFERANS</option>
                    <option value="SOCIAL">SOSYAL MEDYA</option>
                    <option value="EVENT">ETKİNLİK</option>
                 </select>
              </div>

              <div className="space-y-2">
                 <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Öncelik</label>
                 <select 
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value})}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-white/5 border-2 border-transparent focus:border-indigo-500/20 rounded-2xl text-sm outline-none transition-all appearance-none"
                 >
                    <option value="NORMAL">NORMAL</option>
                    <option value="IMPORTANT">ÖNEMLİ</option>
                    <option value="CRITICAL">KRİTİK</option>
                 </select>
              </div>
           </div>

           <div className="pt-6 border-t border-gray-100 dark:border-white/5 flex gap-4">
              <button 
                type="button" 
                onClick={onClose}
                className="flex-1 py-4 text-sm font-black uppercase tracking-widest text-muted-foreground hover:bg-gray-50 dark:hover:bg-white/5 rounded-2xl transition-colors"
              >
                 İptal
              </button>
              <button 
                type="submit" 
                disabled={loading}
                className="flex-[2] py-4 bg-indigo-600 text-white text-sm font-black uppercase tracking-widest rounded-2xl shadow-xl shadow-indigo-500/30 hover:bg-indigo-700 hover:scale-[1.02] active:scale-100 transition-all disabled:opacity-50"
              >
                 {loading ? 'KAYDEDİLİYOR...' : 'ADAYI KAYDET'}
              </button>
           </div>
        </form>
      </div>
    </div>
  );
}
