"use client";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { LoadingProvider } from "@/context/LoadingContext";
import { MockEmailProvider } from "@/context/MockEmailContext";

import RouteAlarmTracker from './RouteAlarmTracker';
import { WidgetModalProvider } from "@/context/WidgetModalContext";
import { GlobalWidgetModals } from "./DashboardWidgets";

import { LanguageProvider } from "@/context/LanguageContext";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem storageKey="theme">
        <LanguageProvider>
          <LoadingProvider>
            <MockEmailProvider>
              <WidgetModalProvider>
                {children}
                <GlobalWidgetModals />
                <RouteAlarmTracker />
              </WidgetModalProvider>
            </MockEmailProvider>
          </LoadingProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
