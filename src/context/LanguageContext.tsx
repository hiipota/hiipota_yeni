"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

type Language = "TR" | "EN";

const translations = {
  TR: {
    dashboard: "Panel",
    employees: "Personel",
    leave: "İzinler",
    fleet: "Filo",
    settings: "Ayarlar",
    billing: "Abonelik",
    compliance: "Hukuki Uyum",
    search: "Ara...",
    welcome: "Hoş Geldiniz",
    // Add more as needed
  },
  EN: {
    dashboard: "Dashboard",
    employees: "Employees",
    leave: "Leaves",
    fleet: "Fleet",
    settings: "Settings",
    billing: "Billing",
    compliance: "Compliance",
    search: "Search...",
    welcome: "Welcome",
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>("TR");

  useEffect(() => {
    const saved = localStorage.getItem("Hiipota_lang") as Language;
    if (saved) setLanguage(saved);
  }, []);

  const handleSetLanguage = (lang: Language) => {
    setLanguage(lang);
    localStorage.setItem("Hiipota_lang", lang);
  };

  const t = (key: string) => {
    return (translations[language] as any)[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
