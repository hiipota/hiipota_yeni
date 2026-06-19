"use client";

import dynamic from "next/dynamic";

export const AIInsightWidget = dynamic(() => import("@/components/AIInsightWidget"), { ssr: false });
export const GlobalSearch = dynamic(() => import("@/components/GlobalSearch"), { ssr: false });
export const UserActivityTracker = dynamic(() => import("@/components/UserActivityTracker"), { ssr: false });
export const VersionDisplay = dynamic(() => import("@/components/VersionDisplay"), { ssr: false });
export const RouteAlarmTracker = dynamic(() => import("@/components/RouteAlarmTracker"), { ssr: false });
export const GlobalWidgetModals = dynamic(() => import("@/components/DashboardWidgets").then((mod) => ({ default: mod.GlobalWidgetModals })), { ssr: false });
export const AnomalyPopup = dynamic(() => import("@/components/AnomalyPopup"), { ssr: false });
export const ModuleDisabledToast = dynamic(() => import("@/components/ModuleDisabledToast"), { ssr: false });
export const LastChangeStamp = dynamic(() => import("@/components/LastChangeStamp"), { ssr: false });
