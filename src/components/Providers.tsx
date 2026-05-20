"use client";
import { SessionProvider } from "next-auth/react";
import { LoadingProvider } from "@/context/LoadingContext";
import { MockEmailProvider } from "@/context/MockEmailContext";

import { WidgetModalProvider } from "@/context/WidgetModalContext";
import { GlobalWidgetModals } from "./DashboardWidgets";

import { LanguageProvider } from "@/context/LanguageContext";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <LanguageProvider>
        <LoadingProvider>
          <MockEmailProvider>
            <WidgetModalProvider>
              {children}
              <GlobalWidgetModals />
            </WidgetModalProvider>
          </MockEmailProvider>
        </LoadingProvider>
      </LanguageProvider>
    </SessionProvider>
  );
}
