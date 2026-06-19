"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export default function MeshBackground() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const isDark = resolvedTheme === "dark";

  return (
    <div className="fixed inset-0 -z-50 overflow-hidden pointer-events-none transition-colors duration-1000">
      {/* Base Background */}
      <div className={`absolute inset-0 ${isDark ? "bg-[#020617]" : "bg-[#f8fafc]"}`} />

      {/* Decorative Blobs */}
      <div
        className={`absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-blob-morph ${
          isDark ? "bg-indigo-900" : "bg-indigo-200"
        }`}
      />
      <div
        className={`absolute top-[20%] right-[-10%] w-[50%] h-[50%] rounded-full mix-blend-multiply filter blur-[100px] opacity-30 animate-blob-morph ${
          isDark ? "bg-purple-900" : "bg-purple-200"
        }`}
        style={{ animationDelay: "2s" }}
      />
      <div
        className={`absolute bottom-[-20%] left-[20%] w-[60%] h-[60%] rounded-full mix-blend-multiply filter blur-[120px] opacity-30 animate-blob-morph ${
          isDark ? "bg-pink-900" : "bg-pink-200"
        }`}
        style={{ animationDelay: "4s" }}
      />
      
      {/* Grid Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02]" 
        style={{
          backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")'
        }}
      />
    </div>
  );
}
