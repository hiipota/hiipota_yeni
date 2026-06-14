"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { hexToHsl, getContrastForegroundHsl } from "@/lib/colors";

export default function ThemeInjector() {
  const searchParams = useSearchParams();
  const tenantId = searchParams.get("tenantId");

  useEffect(() => {
    // We fetch the theme for the current tenant
    // To do this without a heavy query, we can use a small endpoint
    // that returns the theme for a specific tenantId.
    const fetchTheme = async () => {
      try {
        const res = await fetch(`/api/theme?tenantId=${tenantId || ""}`);
        if (!res.ok) return;
        const data = await res.json();
        
        if (data.theme) {
          const root = document.documentElement;
          const { light, dark } = data.theme;
          
          // Apply light theme variables
          if (light) {
            root.style.setProperty('--primary', hexToHsl(light.primary));
            root.style.setProperty('--primary-foreground', getContrastForegroundHsl(light.primary));
            if (light.background) root.style.setProperty('--background', hexToHsl(light.background));
            if (light.menuBackground) root.style.setProperty('--menu-bg', hexToHsl(light.menuBackground));
          }
          
          // Apply dark theme variables (via a scoped dark class or we can dynamically inject a style block)
          const styleId = "dynamic-tenant-theme";
          let styleEl = document.getElementById(styleId);
          if (!styleEl) {
            styleEl = document.createElement("style");
            styleEl.id = styleId;
            document.head.appendChild(styleEl);
          }
          
          styleEl.innerHTML = `
            .dark {
              --primary: ${dark?.primary ? hexToHsl(dark.primary) : hexToHsl(light?.primary || '#3b82f6')};
              --primary-foreground: ${dark?.primary ? getContrastForegroundHsl(dark.primary) : getContrastForegroundHsl(light?.primary || '#3b82f6')};
              ${dark?.background ? `--background: ${hexToHsl(dark.background)};` : ''}
              ${dark?.menuBackground ? `--menu-bg: ${hexToHsl(dark.menuBackground)};` : ''}
            }
          `;
        }
      } catch (err) {
        console.error("Failed to inject theme", err);
      }
    };

    fetchTheme();
  }, [tenantId]);

  return null;
}
