"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import {
  Mail, Save, Loader2, RotateCcw, Send, Eye, FileText, Code,
  Sparkles, ChevronRight, Zap,
} from "lucide-react";
import { clsx } from "clsx";
import { toast } from "sonner";
import TenantSelector from "@/components/TenantSelector";
import {
  MAIL_STUDIO_SYSTEM_TENANT_ID,
  mailStudioHref,
  useMailStudioScope,
} from "@/components/mail/mail-studio-scope";
import { renderTemplateVariables } from "@/lib/mail-render";
import { getSampleVarsForTemplate } from "@/lib/mail-studio/sample-vars";
import { formatDelayLabel } from "@/lib/mail-studio/trigger-defaults";

const SYSTEM_TENANT_ID = MAIL_STUDIO_SYSTEM_TENANT_ID;

type MailModule = {
  id: string;
  label: string;
  description: string;
  accent: string;
  templateCount?: number;
};

type TriggerInfo = {
  autoSend: boolean;
  delayMinutes: number;
  repeatHours: number | null;
  source: string;
  effectiveAutoSend: boolean;
};

type MailTemplateRow = {
  type: string;
  label: string;
  stage: string;
  recipient: string;
  description: string;
  variables: string[];
  subject: string;
  body: string;
  bodyHtml: string;
  source: string;
  isCustomized: boolean;
  isActive: boolean;
  trigger?: TriggerInfo;
};

type AutomationPolicy = "AUTO" | "MANUAL" | "CUSTOM";

function normalizeTemplateRow(t: MailTemplateRow): MailTemplateRow {
  return {
    ...t,
    bodyHtml: t.bodyHtml ?? "",
    variables: Array.isArray(t.variables) ? t.variables : [],
  };
}

function isReminderType(type: string) {
  return type === "REMINDER" || type.endsWith("_REMINDER") || type === "MISSING_FORM" || type === "MISSING_DOCUMENT" || type === "DOCUMENT_EXPIRY";
}

type MailStudioSection = "templates" | "automation" | "settings";

type AutomationProfile = {
  id: string;
  label: string;
  description: string;
  policy: AutomationPolicy;
};

type Props = {
  /** Başlangıç modülü */
  initialModule?: string;
  title?: string;
  /** Sekme: şablonlar / otomasyon / genel ayarlar */
  section?: MailStudioSection;
};

export default function MailTemplateStudio({
  initialModule = "leave",
  title,
  section = "templates",
}: Props) {
  const sectionTitle =
    title ??
    (section === "settings"
      ? "Genel Mail Ayarları"
      : section === "automation"
        ? "Mail Otomasyonu"
        : "Mail Stüdyosu");
  const { data: session } = useSession();
  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const studioScope = useMailStudioScope();

  const [modules, setModules] = useState<MailModule[]>([]);
  const [selectedModule, setSelectedModule] = useState(initialModule);
  const [tenants, setTenants] = useState<{ id: string; name: string }[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState<string>("");
  const [templates, setTemplates] = useState<MailTemplateRow[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [active, setActive] = useState<MailTemplateRow | null>(null);
  const [editTab, setEditTab] = useState<"plain" | "html" | "preview">("plain");
  const [automationPolicy, setAutomationPolicy] = useState<AutomationPolicy>("AUTO");
  const [triggerSaving, setTriggerSaving] = useState<string | null>(null);
  const [profiles, setProfiles] = useState<AutomationProfile[]>([]);
  const [profileApplying, setProfileApplying] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const effectiveTenantId = studioScope
    ? studioScope.effectiveTenantId
    : isSuperAdmin
      ? selectedTenantId || SYSTEM_TENANT_ID
      : session?.user?.tenantId ?? "";

  const isSystemScope = studioScope ? studioScope.isSystemScope : effectiveTenantId === SYSTEM_TENANT_ID;
  const needsCompanyPick =
    !!studioScope?.isSuperAdmin &&
    studioScope.scopeMode === "company" &&
    !studioScope.selectedCompanyId;
  const canEditTriggers = isSystemScope || automationPolicy === "CUSTOM";
  const [sendRealSmtp, setSendRealSmtp] = useState(false);
  const [testSending, setTestSending] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openTemplate = useCallback((t: MailTemplateRow, tab: "plain" | "html" | "preview" = "preview") => {
    setActive(normalizeTemplateRow(t));
    setEditTab(tab);
  }, []);

  const moduleDef = modules.find((m) => m.id === selectedModule);
  const tenantQuery = effectiveTenantId ? `&tenantId=${effectiveTenantId}` : "";
  const moduleQuery = `module=${selectedModule}${tenantQuery}`;

  const previewVars = useMemo(() => {
    if (!active) return {};
    return getSampleVarsForTemplate(selectedModule, active.variables);
  }, [active, selectedModule]);

  const previewSubject = useMemo(() => {
    if (!active) return "";
    return renderTemplateVariables(active.subject, previewVars);
  }, [active, previewVars]);

  const previewBody = useMemo(() => {
    if (!active) return "";
    return renderTemplateVariables(active.body, previewVars);
  }, [active, previewVars]);

  const previewHtml = useMemo(() => {
    if (!active) return "";
    return renderTemplateVariables(active.bodyHtml, previewVars);
  }, [active, previewVars]);

  useEffect(() => {
    fetch("/api/mail-studio/modules")
      .then((r) => r.json())
      .then((d) => {
        const list = d.modules ?? [];
        setModules(list);
        if (list.length && !list.some((m: MailModule) => m.id === selectedModule)) {
          setSelectedModule(list[0].id);
        }
      })
      .catch(console.error);
  }, [selectedModule]);

  useEffect(() => {
    if (studioScope || !isSuperAdmin) return;
    fetch("/api/admin/tenants")
      .then((r) => r.json())
      .then((d) => {
        const list = d.tenants || [];
        setTenants([{ id: SYSTEM_TENANT_ID, name: "🌐 Sistem Varsayılanları" }, ...list]);
        if (!selectedTenantId) setSelectedTenantId(SYSTEM_TENANT_ID);
      });
  }, [isSuperAdmin, studioScope, selectedTenantId]);

  useEffect(() => {
    if (!studioScope && session?.user?.tenantId) {
      setSelectedTenantId(session.user.tenantId);
    }
  }, [studioScope, session?.user?.tenantId]);

  const load = useCallback(async () => {
    if (!effectiveTenantId || !selectedModule) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [tRes, sRes] = await Promise.all([
        fetch(
          `/api/mail-studio/templates?${moduleQuery}&includeTriggers=${section === "automation" ? "true" : "false"}`
        ),
        fetch(`/api/mail-studio/settings?tenantId=${effectiveTenantId}`),
      ]);
      if (tRes.ok) {
        const d = await tRes.json();
        const rows = (d.templates ?? []).map((row: MailTemplateRow) => normalizeTemplateRow(row));
        setTemplates(rows);
        if (d.automationPolicy) setAutomationPolicy(d.automationPolicy);
        if (rows.length === 0) {
          setLoadError("API boş liste döndürdü.");
        } else if (d.degraded) {
          setLoadError("Veritabanına bağlanılamadı; katalog şablonları gösteriliyor.");
        }
      } else {
        const err = await tRes.json().catch(() => ({}));
        const msg = err.error || `Şablonlar yüklenemedi (HTTP ${tRes.status})`;
        setLoadError(msg);
        toast.error(msg);
        setTemplates([]);
      }
      if (sRes.ok) {
        const d = await sRes.json();
        const s = d.settings ?? {
          enableMails: true,
          testModeActive: true,
          automationPolicy: "AUTO",
          corporateFooter: "",
          kvkkNotice: "",
        };
        setSettings(s);
        if (s.automationPolicy) setAutomationPolicy(s.automationPolicy);
      }
    } catch (e) {
      console.error(e);
      const msg = "Veriler yüklenemedi";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [effectiveTenantId, moduleQuery, selectedModule, section]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (section === "automation") {
      fetch("/api/mail-studio/profiles")
        .then((r) => r.json())
        .then((d) => setProfiles(d.profiles ?? []))
        .catch(console.error);
    }
  }, [section]);

  const saveTemplate = async () => {
    if (!active) return;
    setSaving(true);
    try {
      const res = await fetch("/api/mail-studio/templates", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module: selectedModule,
          type: active.type,
          subject: active.subject,
          body: active.body,
          bodyHtml: active.bodyHtml,
          isActive: active.isActive,
          tenantId: effectiveTenantId,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Şablon kaydedildi");
      setActive(null);
      load();
    } catch {
      toast.error("Kaydedilemedi");
    } finally {
      setSaving(false);
    }
  };

  const resetTemplate = async (type: string, all = false) => {
    if (effectiveTenantId === SYSTEM_TENANT_ID) {
      toast.error("Sistem şablonları sıfırlanamaz");
      return;
    }
    const msg = all
      ? "Bu modüldeki tüm mail özelleştirmeleri silinecek. Emin misiniz?"
      : "Bu şablon sistem varsayılanına dönecek. Emin misiniz?";
    if (!confirm(msg)) return;

    const q = all
      ? `?${moduleQuery}&all=true`
      : `?module=${selectedModule}&type=${type}${tenantQuery}`;
    const res = await fetch(`/api/mail-studio/templates${q}`, { method: "DELETE" });
    if (res.ok) {
      toast.success(all ? "Tüm şablonlar sisteme döndürüldü" : "Sistem varsayılanı kullanılıyor");
      setActive(null);
      load();
    } else {
      toast.error("Sıfırlama başarısız");
    }
  };

  const testSend = async () => {
    if (!active) return;
    setTestSending(true);
    try {
      const res = await fetch("/api/mail-studio/templates/test-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module: selectedModule,
          type: active.type,
          tenantId: effectiveTenantId === SYSTEM_TENANT_ID ? session?.user?.tenantId : effectiveTenantId,
          sendViaRealSmtp: sendRealSmtp,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      toast.success(d.hint || "Test maili işlendi");
    } catch (e: any) {
      toast.error(e.message || "Test gönderilemedi");
    } finally {
      setTestSending(false);
    }
  };

  const saveTrigger = async (
    type: string,
    patch: Partial<Pick<TriggerInfo, "autoSend" | "delayMinutes" | "repeatHours">>
  ) => {
    setTriggerSaving(type);
    const row = templates.find((t) => t.type === type);
    const current = row?.trigger;
    if (!current) return;

    const next = {
      autoSend: patch.autoSend ?? current.autoSend,
      delayMinutes: patch.delayMinutes ?? current.delayMinutes,
      repeatHours: patch.repeatHours !== undefined ? patch.repeatHours : current.repeatHours,
    };

    setTemplates((prev) =>
      prev.map((t) =>
        t.type === type
          ? {
              ...t,
              trigger: {
                ...current,
                ...next,
                effectiveAutoSend:
                  automationPolicy === "MANUAL" && !isSystemScope
                    ? false
                    : automationPolicy === "AUTO" && !isSystemScope
                      ? next.autoSend
                      : next.autoSend,
              },
            }
          : t
      )
    );

    try {
      const res = await fetch("/api/mail-studio/triggers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module: selectedModule,
          type,
          tenantId: effectiveTenantId,
          ...next,
        }),
      });
      if (!res.ok) throw new Error();
    } catch {
      toast.error("Tetik ayarı kaydedilemedi");
      load();
    } finally {
      setTriggerSaving(null);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/mail-studio/settings?tenantId=${effectiveTenantId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, automationPolicy }),
      });
      if (res.ok) toast.success("Mail ayarları kaydedildi");
    } catch {
      toast.error("Ayarlar kaydedilemedi");
    } finally {
      setSaving(false);
    }
  };

  const applyProfile = async (profileId: string) => {
    if (isSystemScope) {
      toast.error("Profiller yalnızca şirket kapsamında uygulanır");
      return;
    }
    setProfileApplying(profileId);
    try {
      const res = await fetch("/api/mail-studio/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, tenantId: effectiveTenantId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      toast.success(d.note ? `${d.note} — profil uygulandı` : "Profil uygulandı");
      load();
    } catch (e: any) {
      toast.error(e.message || "Profil uygulanamadı");
    } finally {
      setProfileApplying(null);
    }
  };

  const insertVariable = (v: string) => {
    if (!active) return;
    const token = `{{${v}}}`;
    if (editTab === "html") {
      setActive({ ...active, bodyHtml: active.bodyHtml + token });
    } else {
      setActive({ ...active, body: active.body + token });
    }
  };

  if (loading && !templates.length && !modules.length && !needsCompanyPick) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    );
  }

  if (needsCompanyPick) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
            <Mail className="w-6 h-6 text-indigo-600" />
            {sectionTitle}
          </h2>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-10 text-center">
          <p className="text-lg font-bold text-amber-900">Şirket seçilmedi</p>
          <p className="text-sm text-amber-800 mt-2 max-w-md mx-auto">
            Şirket adına işlem yapmak için üstteki <strong>Şirket Adına Yönet</strong> modunu
            açıp hedef şirketi seçin.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
            <Mail className="w-6 h-6 text-indigo-600" />
            {sectionTitle}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {section === "settings"
              ? "Şirket geneli e-posta bildirimleri, test modu, KVKK alt bilgisi ve otomasyon politikası."
              : section === "automation"
                ? "Hızlı profiller veya şablon bazında otomatik gönderim, gecikme ve hatırlatma kuralları."
                : "Tüm modüller için kurumsal bildirim şablonları — KVKK/4857 uyum notları, düz metin + HTML."}
          </p>
        </div>
        {isSuperAdmin && !studioScope && (
          <div className="min-w-[240px]">
            <TenantSelector
              variant="light"
              tenants={tenants}
              selectedTenantId={selectedTenantId || null}
              onSelect={(id) => {
                setSelectedTenantId(id || SYSTEM_TENANT_ID);
                setActive(null);
              }}
              showAllOption={false}
              placeholder="Şirket veya sistem…"
            />
          </div>
        )}
      </div>

      {/* Modül sekmeleri — genel ayarlarda gizli */}
      {section !== "settings" && (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {modules.map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setSelectedModule(m.id);
                  setActive(null);
                }}
                className={clsx(
                  "shrink-0 px-4 py-2 rounded-xl text-sm font-bold transition-all border",
                  selectedModule === m.id
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                    : "bg-white text-slate-600 border-slate-200 hover:border-indigo-300"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          {moduleDef && (
            <div className="bg-slate-50 border border-slate-100 rounded-xl px-4 py-3 flex items-center gap-2 text-sm text-slate-600">
              <ChevronRight className="w-4 h-4 text-indigo-500" />
              <span>{moduleDef.description}</span>
              <span className="ml-auto text-xs text-slate-400">
                {loading
                  ? "yükleniyor…"
                  : templates.length > 0
                    ? `${templates.length} şablon`
                    : `${moduleDef.templateCount ?? 0} şablon (liste boş)`}
              </span>
            </div>
          )}
        </>
      )}

      {effectiveTenantId === SYSTEM_TENANT_ID && isSuperAdmin && !studioScope && (
        <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 flex gap-3 text-sm text-indigo-800">
          <Sparkles className="w-5 h-5 shrink-0" />
          <p>Sistem varsayılanlarını düzenliyorsunuz. Yeni şirketler özelleştirme yapmadıkça bu metinleri kullanır.</p>
        </div>
      )}

      {studioScope?.scopeMode === "company" && studioScope.selectedCompanyName && (
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-sm text-emerald-800">
          <strong>{studioScope.selectedCompanyName}</strong> şirketinin mail şablonları, otomasyon
          kuralları ve ayarları üzerinde çalışıyorsunuz.
        </div>
      )}

      {section === "settings" && (
        <SettingsPanel
          settings={settings}
          setSettings={setSettings}
          automationPolicy={automationPolicy}
          setAutomationPolicy={setAutomationPolicy}
          isSystemScope={isSystemScope}
          effectiveTenantId={effectiveTenantId}
          saving={saving}
          onSave={saveSettings}
        />
      )}

      {section === "automation" && (
        <div className="space-y-6">
          {!isSystemScope ? (
            <div className="grid gap-3 sm:grid-cols-3">
              {profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={!!profileApplying}
                  onClick={() => applyProfile(p.id)}
                  className="text-left bg-white rounded-2xl border border-slate-100 p-5 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all disabled:opacity-60"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Zap className="w-4 h-4 text-indigo-600" />
                    <span className="text-sm font-bold text-slate-800">{p.label}</span>
                    {profileApplying === p.id && (
                      <Loader2 className="w-4 h-4 animate-spin text-indigo-500 ml-auto" />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{p.description}</p>
                </button>
              ))}
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm text-slate-600">
              Hızlı profiller şirket kapsamında uygulanır. Sistem kapsamında varsayılan tetik kurallarını aşağıdan düzenleyin.
            </div>
          )}

          {!isSystemScope && automationPolicy !== "CUSTOM" && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
              Şablon bazında ince ayar için{" "}
              <a href={mailStudioHref("/panel/settings/mail-studio/settings", effectiveTenantId)} className="font-bold underline">
                Genel Ayarlar
              </a>
              {" "}sekmesinden <strong>Şablon bazında</strong> politikasını seçin veya <strong>Sadece Zorunlu</strong> profilini uygulayın.
            </p>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
            </div>
          ) : (
            <div className="grid gap-3">
              {templates.map((t) => (
                <TemplateRow
                  key={t.type}
                  t={t}
                  showTriggers
                  showEdit
                  canEditTriggers={canEditTriggers}
                  isSystemScope={isSystemScope}
                  automationPolicy={automationPolicy}
                  triggerSaving={triggerSaving}
                  effectiveTenantId={effectiveTenantId}
                  onSaveTrigger={saveTrigger}
                  onEdit={() => openTemplate(t, "preview")}
                  onReset={() => resetTemplate(t.type)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {section === "templates" && (
        <div className="space-y-4">
          {effectiveTenantId !== SYSTEM_TENANT_ID && (
            <button
              onClick={() => resetTemplate("", true)}
              className="w-full sm:w-auto flex items-center justify-center gap-2 py-2.5 px-4 border border-rose-200 text-rose-600 rounded-xl text-sm font-bold hover:bg-rose-50"
            >
              <RotateCcw className="w-4 h-4" />
              Bu modülün tüm maillerini sisteme döndür
            </button>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-6 h-6 text-indigo-500 animate-spin" />
            </div>
          ) : templates.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 border-dashed rounded-xl p-10 text-center space-y-3">
              <p className="text-sm font-bold text-slate-700">Şablon listesi yüklenemedi</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {loadError ||
                  `Katalogda ${moduleDef?.templateCount ?? 0} şablon tanımlı ancak liste boş. Yeniden deneyin veya sunucu loglarına bakın.`}
              </p>
              <p className="text-[11px] text-slate-400 font-mono break-all">
                GET /api/mail-studio/templates?{moduleQuery}
              </p>
              <button
                type="button"
                onClick={() => load()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold"
              >
                Yeniden dene
              </button>
            </div>
          ) : (
            <div className="grid gap-3">
              {templates.map((t) => (
                <TemplateRow
                  key={t.type}
                  t={t}
                  showTriggers={false}
                  showEdit
                  canEditTriggers={canEditTriggers}
                  isSystemScope={isSystemScope}
                  automationPolicy={automationPolicy}
                  triggerSaving={triggerSaving}
                  effectiveTenantId={effectiveTenantId}
                  onSaveTrigger={saveTrigger}
                  onEdit={() => openTemplate(t, "preview")}
                  onReset={() => resetTemplate(t.type)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {mounted &&
        active &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
            onClick={() => setActive(null)}
          >
            <div
              className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
            >
            <div className="sticky top-0 bg-white border-b border-slate-100 p-5 flex justify-between items-start z-10">
              <div>
                <h3 id="mail-template-editor-title" className="font-bold text-slate-800">{active.label}</h3>
                <p className="text-xs text-slate-500 mt-0.5">{active.description}</p>
              </div>
              <button onClick={() => setActive(null)} className="text-slate-400 hover:text-slate-600 text-sm">Kapat</button>
            </div>

            <div className="p-5 space-y-4">
              <input
                value={active.subject}
                onChange={(e) => setActive({ ...active, subject: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium"
                placeholder="Konu satırı"
              />

              <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                {([
                  ["plain", "Düz Metin", FileText],
                  ["html", "HTML", Code],
                  ["preview", "Önizleme", Eye],
                ] as const).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    onClick={() => setEditTab(id)}
                    className={clsx(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all",
                      editTab === id ? "bg-white shadow text-indigo-600" : "text-slate-500"
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" /> {label}
                  </button>
                ))}
              </div>

              {editTab === "plain" && (
                <textarea
                  value={active.body}
                  onChange={(e) => setActive({ ...active, body: e.target.value })}
                  rows={12}
                  className="w-full border border-slate-200 rounded-xl p-4 text-sm font-mono"
                />
              )}
              {editTab === "html" && (
                <textarea
                  value={active.bodyHtml}
                  onChange={(e) => setActive({ ...active, bodyHtml: e.target.value })}
                  rows={12}
                  className="w-full border border-slate-200 rounded-xl p-4 text-sm font-mono"
                />
              )}
              {editTab === "preview" && (
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="bg-slate-50 px-4 py-2 text-xs font-bold text-slate-500">Konu: {previewSubject}</div>
                  <div className="p-4 border-t">
                    <pre className="text-xs whitespace-pre-wrap mb-4 text-slate-600">{previewBody}</pre>
                    <div className="border-t pt-4" dangerouslySetInnerHTML={{ __html: previewHtml }} />
                  </div>
                </div>
              )}

              <div className="bg-slate-50 rounded-xl p-4">
                <p className="text-xs font-bold text-slate-500 mb-2">Değişkenler — tıklayarak ekle</p>
                <div className="flex flex-wrap gap-1.5">
                  {active.variables.map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => insertVariable(v)}
                      className="px-2 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-mono hover:border-indigo-400"
                    >
                      {`{{${v}}}`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendRealSmtp}
                    onChange={(e) => setSendRealSmtp(e.target.checked)}
                    className="mt-1"
                  />
                  <div>
                    <p className="text-sm font-bold text-amber-900">Gerçek SMTP ile test gönder</p>
                    <p className="text-xs text-amber-800 mt-0.5">
                      Kapalıyken test maili sadece loga yazılır. Açıkken size ({session?.user?.email}) gerçek mail gider.
                    </p>
                  </div>
                </label>
                <button
                  onClick={testSend}
                  disabled={testSending}
                  className="flex items-center gap-2 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-bold"
                >
                  {testSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Bana Test Maili Gönder
                </button>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setActive(null)}
                  className="flex-1 py-3 border border-slate-200 rounded-xl text-sm font-bold text-slate-600"
                >
                  Vazgeç
                </button>
                <button
                  onClick={saveTemplate}
                  disabled={saving}
                  className="flex-1 py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Kaydet
                </button>
              </div>
            </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

function SettingsPanel({
  settings,
  setSettings,
  automationPolicy,
  setAutomationPolicy,
  isSystemScope,
  effectiveTenantId,
  saving,
  onSave,
}: {
  settings: any;
  setSettings: (s: any) => void;
  automationPolicy: AutomationPolicy;
  setAutomationPolicy: (p: AutomationPolicy) => void;
  isSystemScope: boolean;
  effectiveTenantId: string;
  saving: boolean;
  onSave: () => void;
}) {
  return (
    <div className="max-w-2xl">
      <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
        <h3 className="text-sm font-bold text-slate-700">Genel Mail Ayarları</h3>

        <ToggleRow
          label="E-posta bildirimleri"
          desc="Kapalıyken bu şirkette modül mailleri gönderilmez"
          checked={settings?.enableMails ?? true}
          onChange={(v) => setSettings({ ...settings, enableMails: v })}
        />
        <ToggleRow
          label="Test modu"
          desc="Açıkken mailler gerçekten gitmez; log/önizleme kaydı oluşur"
          checked={settings?.testModeActive ?? true}
          onChange={(v) => setSettings({ ...settings, testModeActive: v })}
          accent="amber"
        />

        {!isSystemScope && (
          <div className="p-3 bg-slate-50 rounded-xl space-y-2">
            <p className="text-sm font-semibold text-slate-700">Otomasyon politikası</p>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Çoğu şirket için <strong>Otomatik</strong> yeterlidir. İnce ayar için{" "}
              <strong>Şablon bazında</strong> seçin veya{" "}
              <a href={mailStudioHref("/panel/settings/mail-studio/automation", effectiveTenantId)} className="text-indigo-600 underline font-semibold">
                Otomasyon
              </a>
              {" "}sekmesindeki hızlı profilleri kullanın.
            </p>
            {([
              ["AUTO", "Otomatik", "Sistem varsayılanlarına göre gider"],
              ["MANUAL", "Manuel", "Hiçbir mail otomatik gitmez"],
              ["CUSTOM", "Şablon bazında", "Her mail için ayrı ayar (Otomasyon sekmesi)"],
            ] as const).map(([id, label, desc]) => (
              <label key={id} className="flex items-start gap-2 cursor-pointer text-sm">
                <input
                  type="radio"
                  name="automationPolicy"
                  checked={automationPolicy === id}
                  onChange={() => setAutomationPolicy(id)}
                  className="mt-1"
                />
                <span>
                  <span className="font-semibold text-slate-700">{label}</span>
                  <span className="block text-[11px] text-slate-500">{desc}</span>
                </span>
              </label>
            ))}
          </div>
        )}

        {isSystemScope && (
          <p className="text-xs text-indigo-700 bg-indigo-50 rounded-lg p-3">
            Sistem kapsamında genel ayarlar düzenlenemez. Tetik kuralları için{" "}
            <a href={mailStudioHref("/panel/settings/mail-studio/automation", effectiveTenantId)} className="font-bold underline">
              Otomasyon
            </a>
            {" "}sekmesine gidin.
          </p>
        )}

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Kurumsal alt bilgi</label>
          <textarea
            value={settings?.corporateFooter ?? ""}
            onChange={(e) => setSettings({ ...settings, corporateFooter: e.target.value })}
            rows={2}
            className="mt-1 w-full border border-slate-200 rounded-xl p-3 text-sm"
            placeholder="Tüm maillerin sonuna eklenir…"
          />
        </div>

        <div>
          <label className="text-xs font-bold text-slate-500 uppercase">Ek KVKK / uyum notu</label>
          <textarea
            value={settings?.kvkkNotice ?? ""}
            onChange={(e) => setSettings({ ...settings, kvkkNotice: e.target.value })}
            rows={2}
            className="mt-1 w-full border border-slate-200 rounded-xl p-3 text-sm"
            placeholder="Şirkete özel ek yasal bilgilendirme…"
          />
        </div>

        <button
          onClick={onSave}
          disabled={saving || effectiveTenantId === SYSTEM_TENANT_ID}
          className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-bold disabled:opacity-40"
        >
          Ayarları Kaydet
        </button>
        {effectiveTenantId === SYSTEM_TENANT_ID && (
          <p className="text-[11px] text-slate-400">Genel ayarlar şirket bazında düzenlenir.</p>
        )}
      </div>
    </div>
  );
}

function TemplateRow({
  t,
  showTriggers,
  showEdit,
  canEditTriggers,
  isSystemScope,
  automationPolicy,
  triggerSaving,
  effectiveTenantId,
  onSaveTrigger,
  onEdit,
  onReset,
}: {
  t: MailTemplateRow;
  showTriggers: boolean;
  showEdit: boolean;
  canEditTriggers: boolean;
  isSystemScope: boolean;
  automationPolicy: AutomationPolicy;
  triggerSaving: string | null;
  effectiveTenantId: string;
  onSaveTrigger: (type: string, patch: Partial<Pick<TriggerInfo, "autoSend" | "delayMinutes" | "repeatHours">>) => void;
  onEdit: () => void;
  onReset: () => void;
}) {
  return (
    <div
      className={clsx(
        "bg-white rounded-xl border border-slate-100 p-4 transition-all",
        showEdit && "cursor-pointer hover:border-indigo-300 hover:shadow-sm"
      )}
      role={showEdit ? "button" : undefined}
      tabIndex={showEdit ? 0 : undefined}
      onClick={showEdit ? onEdit : undefined}
      onKeyDown={
        showEdit
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onEdit();
              }
            }
          : undefined
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-sm font-bold text-slate-800">{t.label}</span>
            <SourceBadge source={t.source} isCustomized={t.isCustomized} />
          </div>
          <p className="text-xs text-slate-500">{t.stage} · {t.recipient}</p>
          <p className="text-xs text-slate-400 mt-1 line-clamp-1">{t.subject}</p>

          {showTriggers && t.trigger && (
            <div
              className="mt-3 flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <label className={clsx("flex items-center gap-2 text-xs", !canEditTriggers && "opacity-60")}>
                <input
                  type="checkbox"
                  checked={
                    isSystemScope || automationPolicy === "CUSTOM"
                      ? t.trigger.autoSend
                      : automationPolicy === "AUTO"
                        ? t.trigger.autoSend
                        : false
                  }
                  disabled={!canEditTriggers || triggerSaving === t.type}
                  onChange={(e) => onSaveTrigger(t.type, { autoSend: e.target.checked })}
                  className="rounded"
                />
                <span className="font-semibold text-slate-600">Otomatik gönder</span>
                {!t.trigger.effectiveAutoSend && automationPolicy !== "CUSTOM" && !isSystemScope && (
                  <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Kapalı (politika)</span>
                )}
              </label>

              {(canEditTriggers ? t.trigger.autoSend : t.trigger.effectiveAutoSend) && (
                <>
                  <label className={clsx("flex items-center gap-1.5 text-xs text-slate-600", !canEditTriggers && "opacity-60")}>
                    <span>Gecikme:</span>
                    <select
                      disabled={!canEditTriggers || triggerSaving === t.type}
                      value={t.trigger.delayMinutes}
                      onChange={(e) => onSaveTrigger(t.type, { delayMinutes: Number(e.target.value) })}
                      className="border border-slate-200 rounded-md px-2 py-0.5 text-xs"
                    >
                      <option value={0}>Hemen</option>
                      <option value={15}>15 dk</option>
                      <option value={60}>1 saat</option>
                      <option value={1440}>1 gün</option>
                      <option value={4320}>3 gün</option>
                    </select>
                  </label>

                  {isReminderType(t.type) && (
                    <label className={clsx("flex items-center gap-1.5 text-xs text-slate-600", !canEditTriggers && "opacity-60")}>
                      <span>Tekrar:</span>
                      <select
                        disabled={!canEditTriggers || triggerSaving === t.type}
                        value={t.trigger.repeatHours ?? 72}
                        onChange={(e) => onSaveTrigger(t.type, { repeatHours: Number(e.target.value) })}
                        className="border border-slate-200 rounded-md px-2 py-0.5 text-xs"
                      >
                        <option value={24}>24 saat</option>
                        <option value={48}>48 saat</option>
                        <option value={72}>3 gün</option>
                        <option value={168}>1 hafta</option>
                      </select>
                    </label>
                  )}
                </>
              )}

              {triggerSaving === t.type && (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500" />
              )}
              {!canEditTriggers && automationPolicy === "AUTO" && t.trigger.effectiveAutoSend && (
                <span className="text-[10px] text-slate-400">{formatDelayLabel(t.trigger.delayMinutes)}</span>
              )}
            </div>
          )}
        </div>
        {showEdit && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="px-3 py-1.5 text-xs font-bold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100"
            >
              Düzenle / Önizle
            </button>
            {t.isCustomized && effectiveTenantId !== SYSTEM_TENANT_ID && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onReset();
                }}
                title="Sistem varsayılanını kullan"
                className="p-1.5 text-slate-400 hover:text-rose-600"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SourceBadge({ source, isCustomized }: { source: string; isCustomized: boolean }) {
  if (isCustomized) {
    return <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">Özelleştirilmiş</span>;
  }
  if (source === "system") {
    return <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">Sistem</span>;
  }
  return <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">Katalog</span>;
}

function ToggleRow({
  label, desc, checked, onChange, accent = "indigo",
}: {
  label: string; desc: string; checked: boolean;
  onChange: (v: boolean) => void; accent?: "indigo" | "amber";
}) {
  const bg = checked ? (accent === "amber" ? "bg-amber-500" : "bg-indigo-600") : "bg-slate-300";
  return (
    <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 rounded-xl">
      <div>
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        <p className="text-[11px] text-slate-500">{desc}</p>
      </div>
      <button type="button" onClick={() => onChange(!checked)} className={clsx("relative w-11 h-6 rounded-full shrink-0", bg)}>
        <span className={clsx("absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform", checked ? "left-[22px]" : "left-0.5")} />
      </button>
    </div>
  );
}
