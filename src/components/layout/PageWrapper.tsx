import React from 'react';

export default function PageWrapper({ children, title }: { children: React.ReactNode, title?: string }) {
  return (
    <div className="min-h-screen overflow-x-hidden w-full flex flex-col items-center">
      <div className="w-full max-w-[1600px] px-4 md:px-8 py-6 flex-1 flex flex-col">
        {title && <h1 className="text-2xl font-black text-slate-800 dark:text-white mb-6 uppercase tracking-tight">{title}</h1>}
        <div className="w-full max-w-full">
          {children}
        </div>
      </div>
    </div>
  );
}