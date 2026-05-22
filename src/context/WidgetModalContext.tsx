"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

type ModalType = "NONE" | "TRAFFIC" | "WEATHER";

interface WidgetModalContextType {
  activeModal: ModalType;
  openModal: (type: ModalType) => void;
  closeModal: () => void;
}

const WidgetModalContext = createContext<WidgetModalContextType | undefined>(undefined);

export function WidgetModalProvider({ children }: { children: ReactNode }) {
  const [activeModal, setActiveModal] = useState<ModalType>("NONE");

  const openModal = (type: ModalType) => setActiveModal(type);
  const closeModal = () => setActiveModal("NONE");

  return (
    <WidgetModalContext.Provider value={{ activeModal, openModal, closeModal }}>
      {children}
    </WidgetModalContext.Provider>
  );
}

export const useWidgetModal = () => {
  const context = useContext(WidgetModalContext);
  if (!context) throw new Error("useWidgetModal must be used within WidgetModalProvider");
  return context;
};
