"use client";

import { useState, useEffect } from "react";
import { 
  UserPlus, Megaphone, Briefcase, 
  Settings, Loader2, Clock, 
  CircleDot, ShieldCheck, CreditCard 
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { tr } from "date-fns/locale";
import { clsx } from "clsx";

interface Activity {
  id: string;
  type: string;
  content: string;
  createdAt: string;
  user?: { username: string };
}

const TYPE_ICONS: Record<string, any> = {
  EMPLOYEE_CREATED: { icon: UserPlus, color: "text-blue-600 bg-blue-50" },
  ANNOUNCEMENT_PUBLISHED: { icon: Megaphone, color: "text-amber-600 bg-amber-50" },
  ASSET_ASSIGNED: { icon: Briefcase, color: "text-indigo-600 bg-indigo-50" },
  ASSET_RETURNED: { icon: Briefcase, color: "text-slate-600 bg-slate-50" },
  CARD_DEFINED: { icon: CreditCard, color: "text-emerald-600 bg-emerald-50" },
  SECURITY_UPDATE: { icon: ShieldCheck, color: "text-red-600 bg-red-50" },
  SYSTEM: { icon: Settings, color: "text-slate-600 bg-slate-100" },
};

export default function ActivityFeed() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/activities")
      .then(r => r.json())
      .then(d => {
        setActivities(d.activities ?? []);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 border-2 border-dashed border-gray-100 rounded-3xl bg-gray-50/50">
        <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-gray-100 rounded-3xl bg-gray-50/50 text-slate-400">
        <CircleDot className="w-10 h-10 mb-3 opacity-20" />
        <p className="text-sm font-medium">Henüz bir aktivite bulunmuyor.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-200">
      {activities.map((act) => {
        const typeInfo = TYPE_ICONS[act.type] || TYPE_ICONS.SYSTEM;
        return (
          <div key={act.id} className="flex gap-4 group">
            <div className="relative">
              <div className={clsx("w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110", typeInfo.color)}>
                <typeInfo.icon className="w-5 h-5" />
              </div>
              <div className="absolute top-10 left-1/2 -translate-x-1/2 w-0.5 h-full bg-gray-100 group-last:hidden" />
            </div>
            <div className="flex-1 pb-6">
              <div className="flex justify-between items-start mb-1">
                <p className="text-sm font-bold text-slate-800 leading-tight">
                  {act.content}
                </p>
                <div className="flex items-center gap-1 text-[10px] text-slate-400 font-bold uppercase whitespace-nowrap bg-slate-50 px-2 py-0.5 rounded-full">
                  <Clock className="w-3 h-3" />
                  {formatDistanceToNow(new Date(act.createdAt), { addSuffix: true, locale: tr })}
                </div>
              </div>
              <p className="text-xs text-slate-500">
                {act.user ? (
                  <>İşlemi Yapan: <span className="font-bold text-slate-700">{act.user.username}</span></>
                ) : (
                  "Sistem İşlemi"
                )}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
