"use client";

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ShieldAlert, AlertTriangle, Send, CheckCircle2, Lock, FileText, User } from 'lucide-react';

export default function PublicWhistleblowingPage() {
  const params = useParams();
  const tenantId = params.tenantId as string;
  
  const [tenantName, setTenantName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [trackingId, setTrackingId] = useState('');
  const [error, setError] = useState('');

  // Fetch tenant info to verify it exists and show company name
  useEffect(() => {
    fetch(`/api/admin/tenants/${tenantId}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error && data.tenant) {
          setTenantName(data.tenant.name);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [tenantId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      setError('Lütfen konu ve açıklama alanlarını doldurun.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/public/whistleblowing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId,
          subject,
          description,
          isAnonymous,
          reporterFirstName: firstName,
          reporterLastName: lastName,
          reporterEmail: email,
          reporterPhone: phone
        })
      });

      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || 'Gönderim sırasında bir hata oluxtu.');
      }

      setTrackingId(data.trackingId);
      setSuccess(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="w-10 h-10 border-4 border-slate-1000 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  if (!tenantName) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <AlertTriangle className="w-16 h-16 text-red-500 mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Geçersiz Bağlantı</h1>
        <p className="text-slate-400 text-center">Bu ihbar bağlantısı geçersiz veya şŞirket bulunamadı.</p>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-green-500/30 rounded-3xl p-8 text-center shadow-2xl shadow-green-500/10">
          <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-black text-white mb-4">Bildiriminiz Alındı</h2>
          <p className="text-slate-400 mb-6 leading-relaxed">
            Etik bildiriminiz güvenli bir şekilde ilgili yöneticilere iletiÖlümixtir. Hassasiyetiniz için texekkür ederiz.
          </p>
          <div className="bg-slate-950 rounded-2xl p-4 border border-white/5 mb-8">
            <p className="text-sm text-slate-500 mb-1">İhbar Takip Numarası</p>
            <p className="text-xl font-mono font-bold text-slate-500">{trackingId}</p>
          </div>
          <button 
            onClick={() => window.location.reload()}
            className="text-slate-400 hover:text-white transition-colors text-sm font-bold"
          >
            Yeni Bir Bildirim Yap
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 py-12 px-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-slate-800/10 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="max-w-2xl mx-auto relative z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-slate-1000/20 text-slate-1000 mb-6 shadow-lg shadow-slate-1000/20 border border-slate-1000/30">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-white mb-2">{tenantName}</h1>
          <h2 className="text-xl font-bold text-slate-300">Etik ve İhbar Bildirim Formu</h2>
          <p className="mt-4 text-slate-400 text-sm max-w-xl mx-auto leading-relaxed">
            Bu form aracılığıyla şŞirket içindeki etik dışı davranışları, usulsüzlükleri veya kural ihlallerini güvenli bir şekilde bildirebilirsiniz. 
            <strong> Kimliğinizi gizli tutümayı seçebilirsiniz.</strong>
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-slate-900/80 border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl backdrop-blur-xl">
          
          <div className="space-y-6">
            {/* Subject */}
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
                İhbar Konusu (Kısa Baxlık) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="Örn: X Departümanında Usulsüzlük"
                className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-slate-1000 focus:ring-1 focus:ring-slate-1000 outline-none transition-all placeholder:text-slate-600"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-300 mb-2">
                <FileText className="w-4 h-4 text-slate-500" />
                Detayılı Açıklama <span className="text-red-500">*</span>
              </label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Lütfen olayı, tarihleri ve dahil olan kixileri olabildiğince net bir şekilde açıklayın..."
                className="w-full h-32 bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-slate-1000 focus:ring-1 focus:ring-slate-1000 outline-none transition-all resize-none placeholder:text-slate-600 custom-scrollbar"
                required
              />
            </div>

            <hr className="border-white/5 my-8" />

            {/* Anonymity Toggle */}
            <div className="bg-slate-1000/5 border border-slate-1000/20 rounded-2xl p-5">
              <div className="flex items-start gap-4">
                <div className="mt-1">
                  <Lock className="w-6 h-6 text-slate-500" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-white mb-1">Kimlik Gizliliği</h3>
                  <p className="text-sm text-slate-400 mb-4">
                    İhbarınızı anonim (isimsiz) olarak yapmayı seçebilirsiniz. Bu durumda sistem hiçbir kixisel verinizi kaydıetümez.
                  </p>
                  
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="radio" 
                        name="anonymity" 
                        checked={isAnonymous} 
                        onChange={() => setIsAnonymous(true)}
                        className="w-4 h-4 text-slate-800 bg-slate-900 border-white/20 focus:ring-slate-800 focus:ring-2"
                      />
                      <span className="text-sm font-bold text-slate-300">Anonim KaÖlümak İstiyorum</span>
                    </label>
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input 
                        type="radio" 
                        name="anonymity" 
                        checked={!isAnonymous} 
                        onChange={() => setIsAnonymous(false)}
                        className="w-4 h-4 text-slate-800 bg-slate-900 border-white/20 focus:ring-slate-800 focus:ring-2"
                      />
                      <span className="text-sm font-bold text-slate-300">Kimliğimi Bildirmek İstiyorum</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Personal Info Fields (Conditional) */}
              {!isAnonymous && (
                <div className="mt-6 pt-6 border-t border-slate-1000/10 grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Adıınız</label>
                    <input type="text" value={firstName} onChange={e => setFirstName(e.target.value)} className="w-full bg-slate-950/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-slate-1000 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Soyadınız</label>
                    <input type="text" value={lastName} onChange={e => setLastName(e.target.value)} className="w-full bg-slate-950/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-slate-1000 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">E-Posta Adıresiniz</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full bg-slate-950/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-slate-1000 outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1">Telefon Numaranız</label>
                    <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className="w-full bg-slate-950/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-slate-1000 outline-none" />
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-sm font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-slate-800 hover:bg-slate-1000 text-white py-4 rounded-xl font-black text-lg shadow-lg shadow-slate-1000/20 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <div className="w-6 h-6 border-2 border-white/20 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Bildirimi Güvenli Olarak Gönder
                </>
              )}
            </button>
            <p className="text-center text-xs text-slate-500 mt-4 flex items-center justify-center gap-1">
              <Lock className="w-3 h-3" /> Gönderilen veriler 256-bit şifreleme ile korunmaktadır.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
