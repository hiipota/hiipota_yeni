"use client";

import { useState } from "react";
import { 
  Bell, Activity, X, ShieldCheck
} from "lucide-react";
import { toast } from "sonner";

// --- Bulk Reminder Modal ---
export function BulkReminderModal({ users, onClose, onSend, onToggleUser, isSuperAdmin }: any) {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-3xl rounded-[2rem] shadow-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-gradient-to-r from-amber-50 to-white rounded-t-[2rem]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center">
              <Bell className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Toplu Hatırlatma</h2>
              <p className="text-xs font-medium text-slate-500">Anketi henüz doldurmamış personeller</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 bg-slate-100 text-slate-500 rounded-xl transition-colors">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
          <div className="flex justify-between items-center px-2">
            <span className="text-sm font-bold text-slate-700">{users.filter((u: any) => u.selected).length} kişi seçili</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="max-h-[50vh] overflow-y-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="p-3 w-12 text-center">Durum</th>
                    <th className="p-3 font-bold text-slate-600">Personel</th>
                    <th className="p-3 font-bold text-slate-600 text-center">Uyarı Sayısı</th>
                    <th className="p-3 font-bold text-slate-600">Şirket</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u: any) => (
                    <tr key={u.id} className={`hover:bg-slate-50 cursor-pointer transition-colors ${u.selected ? 'bg-amber-50/30' : ''}`} onClick={() => onToggleUser(u.id)}>
                      <td className="p-3 text-center">
                        <input type="checkbox" checked={u.selected} readOnly className="w-4 h-4 text-amber-600 rounded border-slate-300 pointer-events-none" />
                      </td>
                      <td className="p-3">
                        <p className="font-bold text-slate-800">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="p-3 text-center">
                        {u.reminderCount > 0 ? (
                          <span className="inline-flex items-center justify-center bg-rose-100 text-rose-700 px-2 py-0.5 rounded-md text-xs font-black border border-rose-200">
                            {u.reminderCount} Kez
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center bg-slate-100 text-slate-400 px-2 py-0.5 rounded-md text-[10px] font-medium border border-slate-200">
                            Gönderilmedi
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-600">{u.company}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="p-6 border-t border-slate-100 flex justify-end gap-3 shrink-0 bg-white rounded-b-[2rem]">
          <button onClick={onClose} className="px-6 py-3 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors">İptal</button>
          <button onClick={onSend} className="flex items-center gap-2 px-8 py-3 bg-amber-500 text-white rounded-xl text-sm font-black hover:bg-amber-600 transition-all shadow-md hover:shadow-amber-500/30">
            <Bell className="w-4 h-4" /> Seçililere Hatırlatma At
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Simulated Email Modal ---
export function SimulatedEmailModal({ details, onClose }: any) {
  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="bg-slate-800 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-slate-700 rounded-full flex items-center justify-center">
              <Bell className="w-4 h-4 text-slate-300" />
            </div>
            <div>
              <h3 className="text-white font-bold text-sm">Sistem E-Posta Gönderimi</h3>
              <p className="text-slate-400 text-xs">{details.to} kişiye gönderiliyor...</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">✕</button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Kime ({details.to} Kişi)</p>
            <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-600 border border-slate-100 max-h-20 overflow-y-auto">
              {details.targets || "..."}
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Konu</p>
            <p className="font-medium text-slate-800">{details.subject}</p>
          </div>
          <div className="h-px bg-slate-100" />
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">İçerik</p>
            <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-700 whitespace-pre-line border border-slate-100">
              {details.body}
            </div>
          </div>
        </div>
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button onClick={onClose} className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 transition-colors shadow-md">Tamam</button>
        </div>
      </div>
    </div>
  );
}

// --- Reminder Stats Modal ---
export function ReminderStatsModal({ stats, onClose }: any) {
  return (
    <div className="fixed inset-0 z-[1100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-4xl rounded-[2rem] shadow-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50 rounded-t-[2rem]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
              <Activity className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Hatırlatma Gönderim Raporu</h2>
              <p className="text-xs font-medium text-slate-500">Hangi personele, kim tarafından kaç mail atıldı</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 bg-slate-100 text-slate-500 rounded-xl transition-colors">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 bg-white">
          {Object.keys(stats).length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-medium">Henüz kimseye hatırlatma gönderilmemiş.</div>
          ) : (
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-4 font-bold text-slate-600">Personel</th>
                    <th className="p-4 font-bold text-slate-600">Şirket</th>
                    <th className="p-4 font-bold text-slate-600 text-center">Süper Admin</th>
                    <th className="p-4 font-bold text-slate-600 text-center">Şirket Yöneticisi</th>
                    <th className="p-4 font-bold text-slate-600 text-center">Yetkili Personel</th>
                    <th className="p-4 font-black text-indigo-600 text-center">Toplam Mail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {Object.values(stats).map((stat: any, idx) => {
                    const total = stat.counts['Süper Admin'] + stat.counts['Şirket Yöneticisi'] + stat.counts['Yetkili Personel'];
                    return (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-4 font-bold text-slate-800">{stat.name}</td>
                        <td className="p-4 text-slate-600">{stat.company}</td>
                        <td className="p-4 text-center text-slate-500">{stat.counts['Süper Admin']}</td>
                        <td className="p-4 text-center text-slate-500">{stat.counts['Şirket Yöneticisi']}</td>
                        <td className="p-4 text-center text-slate-500">{stat.counts['Yetkili Personel']}</td>
                        <td className="p-4 text-center font-black text-indigo-600 bg-indigo-50/30">{total}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// --- User Reminder History Modal ---
export function UserReminderHistoryModal({ history, name, onClose }: any) {
  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-lg rounded-[2rem] shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-amber-50 rounded-t-[2rem]">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-amber-600" />
            <h2 className="text-lg font-black text-slate-900">Hatırlatma Geçmişi</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-amber-100 text-amber-600 rounded-xl transition-colors">✕</button>
        </div>
        <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
          {history && history.length > 0 ? (
            history.map((h: any, i: number) => (
              <div key={i} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center border border-amber-100 text-amber-600 font-bold text-xs">
                  {i + 1}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-800">{h.role} tarafından hatırlatıldı</p>
                  <p className="text-[10px] text-slate-500">{h.timestamp}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-12 text-slate-400">
               Henüz bir hatırlatma kaydı bulunmuyor.
            </div>
          )}
        </div>
        <div className="p-6 border-t border-slate-100 flex justify-end">
          <button onClick={onClose} className="px-6 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-colors">Kapat</button>
        </div>
      </div>
    </div>
  );
}
