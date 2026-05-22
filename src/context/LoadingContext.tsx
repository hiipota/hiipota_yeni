"use client";

import React, { createContext, useContext, useCallback } from "react";

interface LoadingContextType {
  startLoading: () => void;
  stopLoading: () => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingProvider({ children }: { children: React.ReactNode }) {
  // We keep startLoading and stopLoading as no-op functions to maintain compatibility
  // with any legacy calls, but we no longer attach global click event listeners
  // or perform manual DOM manipulation. Next.js 15 uses native transitions
  // and nextjs-toploader handles progress indication natively.
  const startLoading = useCallback(() => {}, []);
  const stopLoading = useCallback(() => {}, []);

  return (
    <LoadingContext.Provider value={{ startLoading, stopLoading }}>
      {children}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error("useLoading must be used within a LoadingProvider");
  }
  return context;
}
