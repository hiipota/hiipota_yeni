"use client";
import React, { useState, useEffect } from 'react';
import { X, Save, Award, Building2, User, FileText, Calendar } from 'lucide-react';
import FileUpload, { UploadedFile } from './FileUpload';
import TenantSelector from '@/components/TenantSelector';

interface RewardFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  tenantId?: string | null;
  isSuperAdmin?: boolean;
}

export default function RewardFormModal({ isOpen, onClose, onSuccess, tenantId, isSuperAdmin }: RewardFormModalProps) {
  const [loading, setLoading] = useState(false);
  const [isNewCategory, setIsNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  
  const [formData, setFormData] = useState({
    tenantId: tenantId || '',
    employeeId: '',
    categoryId: '',
    date: '',
    description: '',
    attachments: [] as UploadedFile[]
  });

  const [metadata, setMetadata] = useState<any>({
    tenants: [],
    employees: [],
    categories: []
  });

  const [employeeSearch, setEmployeeSearch] = useState('');
  const [showEmployeeDropdown, setShowEmployeeDropdown] = useState(false);

  const filteredEmployees = metadata.employees.filter((e: any) => 
    `${e.firstName} ${e.lastName} ${e.department}`.toLowerCase().includes(employeeSearch.toLowerCase())
  );

  useEffect(() => {
    if (isOpen) {
      const url = `/api/discipline/form-data${formData.tenantId ? `?tenantId=${formData.tenantId}` : ''}`;
      fetch(url)
        .then(r => r.json())
        .then(data => {
          if (!data.error) {
            setMetadata({
              tenants: data.tenants || [],
              employees: data.employees || [],
              categories: data.rewardCategories || []
            });
          }
        });
    }
  }, [isOpen, formData.tenantId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      let finalCategoryId = formData.categoryId;

      // Kategori oluşturma
      if (isNewCategory && newCategoryName.trim()) {
        const catRes = await fetch('/api/rewards/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tenantId: formData.tenantId, name: newCategoryName.trim() })
        });
        const catData = await catRes.json();
        if (catData.error) {
          alert("Kategori Eklenemedi: " + catData.error);
          setLoading(false);
          return;
        }
        finalCategoryId = catData.category.id;
      } else if (!finalCategoryId) {
        alert("Lütfen kategori seçin veya yeni ekleyin.");
        setLoading(false);
        return;
      }

      const res = await fetch('/api/rewards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, categoryId: finalCategoryId })
      });
      const data = await res.json();
      if (data.error) {
        alert("Hata: " + data.error);
      } else {
        onSuccess();
        onClose();
      }
    } catch (err) {
      console.error(err);
      alert("Sistem hatası oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      <div className="bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-500/30 rounded-3xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-white/5 bg-gradient-to-r from-orange-100/50 dark:from-orange-500/10 to-transparent shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-orange-100 dark:bg-orange-500/20 flex items-center justify-center">
              <Award className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Yeni Ödül & Teşekkür Kaydı</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Personele yeni bir ödül veya teşekkür kaydedin.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
          <form id="rewardForm" onSubmit={handleSubmit} className="space-y-6">
            
            {/* Şirket Seçimi (Sadece Super Admin ve globalden çağrıldıysa) */}
            {(isSuperAdmin && !tenantId) && (
              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 mb-2">
                  <Building2 className="w-4 h-4 text-orange-400" /> Şirket Seçimi <span className="text-red-500">*</span>
                </label>
                <TenantSelector
                  variant="dark"
                  tenants={metadata.tenants}
                  selectedTenantId={formData.tenantId || null}
                  onSelect={(id) => setFormData({ ...formData, tenantId: id || '', employeeId: '', categoryId: '' })}
                  showAllOption={false}
                  placeholder="Lütfen Şirket Seçin..."
                  fullWidth
                />
                {!formData.tenantId && <p className="text-xs text-orange-500 mt-2">Devam etmek için bir şirket seçmelisiniz.</p>}
              </div>
            )}

            {/* Diğer Alanlar - Sadece şirket seçiliyse aktif */}
            <div className={`space-y-6 transition-opacity duration-300 ${(!formData.tenantId && isSuperAdmin && !tenantId) ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 mb-2">
                    <User className="w-4 h-4 text-orange-400" /> Personel <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required={!formData.employeeId}
                      placeholder="Personel ara..."
                      value={employeeSearch}
                      onFocus={() => setShowEmployeeDropdown(true)}
                      onBlur={() => setTimeout(() => setShowEmployeeDropdown(false), 200)}
                      onChange={e => {
                        setEmployeeSearch(e.target.value);
                        setShowEmployeeDropdown(true);
                        if (formData.employeeId) setFormData({ ...formData, employeeId: '' });
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:border-orange-500 outline-none transition-all"
                    />
                    {showEmployeeDropdown && (
                      <div className="absolute z-50 w-full mt-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-xl shadow-xl max-h-60 overflow-y-auto custom-scrollbar">
                        {filteredEmployees.slice(0, 50).map((e: any) => (
                          <div 
                            key={e.id}
                            className="px-4 py-3 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer text-slate-900 dark:text-white flex flex-col border-b border-slate-100 dark:border-white/5 last:border-0"
                            onClick={() => {
                              setFormData({ ...formData, employeeId: e.id });
                              setEmployeeSearch(`${e.firstName} ${e.lastName}`);
                              setShowEmployeeDropdown(false);
                            }}
                          >
                            <span className="font-bold">{e.firstName} {e.lastName}</span>
                            <span className="text-xs text-slate-400">{e.department || 'Bölüm Yok'}</span>
                          </div>
                        ))}
                        {filteredEmployees.length === 0 && (
                          <div className="px-4 py-3 text-slate-400 text-sm">Personel bulunamadı</div>
                        )}
                        {filteredEmployees.length > 50 && (
                          <div className="px-4 py-2 text-orange-600 dark:text-orange-400 text-xs text-center border-t border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-slate-900/50">
                            Daha fazla sonuç var, lütfen aramayı daraltın.
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300">
                      <Award className="w-4 h-4 text-orange-400" /> Ödül Türü <span className="text-red-500">*</span>
                    </label>
                    <button 
                      type="button" 
                      onClick={() => { setIsNewCategory(!isNewCategory); setFormData({...formData, categoryId: ''}); setNewCategoryName(''); }}
                      className="text-xs font-bold text-orange-400 hover:text-orange-300 transition-colors bg-orange-400/10 px-2 py-1 rounded"
                    >
                      {isNewCategory ? 'Listeden Seç' : '+ Yeni Ekle'}
                    </button>
                  </div>
                  
                  {isNewCategory ? (
                    <input
                      type="text"
                      required
                      placeholder="Yeni ödül kategorisi adını yazın..."
                      value={newCategoryName}
                      onChange={e => setNewCategoryName(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:border-orange-500 outline-none transition-all"
                    />
                  ) : (
                    <select
                      required={!isNewCategory}
                      value={formData.categoryId}
                      onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:border-orange-500 outline-none transition-all"
                    >
                      <option value="">Ödül Türü Seçin...</option>
                      {metadata.categories.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 mb-2">
                  <Calendar className="w-4 h-4 text-orange-400" /> Veriliş Tarihi <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="w-full bg-slate-950 border border-white/10 rounded-xl px-4 py-3 text-white focus:border-orange-500 outline-none transition-all"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-bold text-slate-600 dark:text-slate-300 mb-2">
                  <FileText className="w-4 h-4 text-orange-400" /> Ödül Açıklaması <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  value={formData.description}
                  onChange={e => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Personelin neden ödüllendirildiğini açıklayın..."
                  className="w-full h-32 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-slate-900 dark:text-white focus:border-orange-500 outline-none transition-all resize-none custom-scrollbar placeholder:text-slate-400 dark:placeholder:text-slate-600"
                />
              </div>

              {/* Dosya / Kanıt Ekleme */}
              <div className="bg-slate-50 dark:bg-slate-900/50 p-5 rounded-2xl border border-slate-200 dark:border-white/5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-100/20 flex items-center justify-center text-slate-600 dark:text-slate-500">
                    📄
                  </div>
                  Kanıt ve Evraklar
                </h3>
                <FileUpload 
                  onUpload={(files) => setFormData(prev => ({ ...prev, attachments: files }))}
                  existingFiles={formData.attachments}
                  maxTotalSizeMB={10}
                  stage="İlk Kayıt"
                />
              </div>

            </div>

          </form>
        </div>
        
        {/* Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-white/5 bg-slate-50 dark:bg-slate-900 shrink-0 flex justify-end gap-3">
          <button 
            type="button" 
            onClick={onClose}
            className="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            İptal
          </button>
          <button
            form="rewardForm"
            type="submit"
            disabled={loading || (!formData.tenantId && isSuperAdmin && !tenantId)}
            className="bg-orange-500 hover:bg-orange-400 text-slate-900 px-8 py-3 rounded-xl font-black shadow-lg shadow-orange-500/20 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? <div className="w-5 h-5 border-2 border-slate-900/30 border-t-slate-900 rounded-full animate-spin" /> : <Save className="w-5 h-5" />}
            {loading ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>

      </div>
    </div>
  );
}
