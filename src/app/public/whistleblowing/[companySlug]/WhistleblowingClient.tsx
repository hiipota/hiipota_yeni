"use client";

import React, { useState } from 'react';
import { ShieldAlert, Send, CheckCircle2, LockKeyhole, Info } from 'lucide-react';

export default function WhistleblowingClient({ tenantId }: { tenantId: string }) {
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  
  const [submitted, setSubmitted] = useState(false);
  const [ticketNumber, setTicketNumber] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    
    setSaving(true);
    try {
      const res = await fetch(`/api/whistleblowing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenantId, subject, description, isAnonymous })
      });
      
      const data = await res.json();
      if (res.ok && data.success) {
        setTicketNumber(data.ticketNumber);
        setSubmitted(true);
      }
    } catch (error) {
      console.error(error);
    }
    setSaving(false);
  };

  if (submitted) {
    return (
      <div className="bg-slate-900 border border-green-500/30 rounded-3xl p-8 text-center shadow-2xl">
        <CheckCircle2 className="w-20 h-20 text-green-500 mx-auto mb-6" />
        <h2 className="text-2xl font-bold text-white mb-2">Bildiriminiz Alındı</h2>
        <p className="text-slate-400 mb-6">
          Etik ve ihbar bildiriminiz yetkili kurula güvenli bir şekilde iletiÖlümixtir.
        </p>
        <div className="bg-slate-950 border border-white/5 p-4 rounded-xl inline-block">
          <p className="text-xs text-slate-500 uppercase font-bold mb-1">Takip Numaranız</p>
          <p className="text-2xl font-mono text-white font-black tracking-widest">{ticketNumber}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl">
      <div className="bg-red-500/10 p-6 md:p-8 border-b border-red-500/20">
        <div className="flex items-start gap-4">
          <div className="bg-red-500/20 p-3 rounded-2xl text-red-400 shrink-0">
            <LockKeyhole className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-red-400 mb-2">Güvenli ve Gizli Bildirim</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Bu form aracılığıyla şŞirket içindeki etik dışı davranışları, usulsüzlükleri, zorbalık (mobbing) veya yasa dışı faaliyetleri tamamen gizlilik içinde bildirebilirsiniz. 
              Anonim seçeneği ixaretli olduğunda IP adresiniz, tarayıcı bilgileriniz veya kimliğiniz KESİNLİKLE kaydıediÖlümez.
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
        <div>
          <label className="block text-sm font-bold text-slate-300 mb-2">Konu Özeti</label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Kısaca bildiriminiİzin konusu nedir?"
            required
            className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 transition-all"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-300 mb-2">Detayılı Açıklama</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Lütfen olayı, kixileri, yeri ve zamanı (biliyorsanız) detaylı şekilde açıklayınız..."
            required
            className="w-full h-48 bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 resize-none transition-all"
          />
        </div>

        <div className="bg-slate-950 border border-white/5 rounded-xl p-4 flex items-center justify-between cursor-pointer" onClick={() => setIsAnonymous(!isAnonymous)}>
          <div className="flex items-center gap-3">
            <div className={`w-6 h-6 rounded-md flex items-center justify-center border transition-colors ${isAnonymous ? 'bg-red-500 border-red-500' : 'bg-slate-800 border-slate-600'}`}>
              {isAnonymous && <CheckCircle2 className="w-4 h-4 text-white" />}
            </div>
            <div>
              <p className="font-bold text-white">Anonim KaÖlümak İstiyorum</p>
              <p className="text-xs text-slate-500">Kimliğimi kesinlikle paylaxma</p>
            </div>
          </div>
          <ShieldAlert className={`w-6 h-6 ${isAnonymous ? 'text-red-500' : 'text-slate-600'}`} />
        </div>

        {!isAnonymous && (
          <div className="bg-slate-500/10 border border-slate-500/20 rounded-xl p-4 flex gap-3 text-blue-400 text-sm">
            <Info className="w-5 h-5 shrink-0" />
            <p>Eğer sisteme giriş yapmış bir çalışaİnsanız, kimlik bilgileriniz kurulla paylaşılacaktır. Giriş yapmadıysanız yine anonim olarak kaydıedilirsiniz.</p>
          </div>
        )}

        <button
          type="submit"
          disabled={saving || !subject.trim() || !description.trim()}
          className="w-full bg-red-600 hover:bg-red-500 disabled:bg-slate-800 disabled:text-slate-500 text-white py-4 rounded-xl font-bold shadow-lg shadow-red-500/20 transition-all flex items-center justify-center gap-2"
        >
          <Send className="w-5 h-5" />
          {saving ? 'Gönderiliyor...' : 'Bildirimi Güvenle Gönder'}
        </button>
      </form>
    </div>
  );
}
