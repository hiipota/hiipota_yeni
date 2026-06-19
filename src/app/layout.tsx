import { Suspense } from "react";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import Providers from "@/components/Providers";
import { Toaster } from "sonner";
import LinkProgressListener from "@/components/LinkProgressListener";
import MascotGaze from "@/components/animations/MascotGaze";
import MeshBackground from "@/components/animations/MeshBackground";

export const viewport = {
  themeColor: "#4f46e5",
};

export const metadata: Metadata = {
  title: "Hiipota Yönetim Platformu",
  description: "Yapay zeka destekli, güvenli ve kullanıcı dostu insan kaynakları platformu",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body
        className="antialiased bg-transparent text-slate-900 dark:text-slate-50"
      >
        <Providers>
          <Suspense fallback={null}>
          <LinkProgressListener />
        </Suspense>
          {children}
          <Toaster position="top-right" richColors />
          <MascotGaze />
          <MeshBackground />
        </Providers>
      </body>
    </html>
  );
}
