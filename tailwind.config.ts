import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "marquee-left": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" }
        },
        "marquee-right": {
          "0%": { transform: "translateX(-50%)" },
          "100%": { transform: "translateX(0)" }
        },
        progress: {
          "0%": { width: "0%" },
          "100%": { width: "100%" }
        },
        scan: {
          "0%": { transform: "translateY(0)", opacity: "0" },
          "10%": { opacity: "1" },
          "90%": { opacity: "1" },
          "100%": { transform: "translateY(400px)", opacity: "0" }
        },
        pointing: {
          "0%, 100%": { transform: "translateY(0) scale(1)", filter: "brightness(1)" },
          "50%": { transform: "translateY(20px) scale(1.1)", filter: "brightness(1.3)" }
        },
        "float-particle": {
          "0%": { transform: "translateY(0) opacity(0)", scale: "0" },
          "50%": { opacity: "1", scale: "1" },
          "100%": { transform: "translateY(40px) opacity(0)", scale: "0.5" }
        }
      },
      animation: {
        "progress-fast": "progress 1.5s ease-in-out infinite",
        "scan-line": "scan 2s ease-in-out infinite",
        "spin-slow": "spin 10s linear infinite",
        "mascot-pointing": "pointing 3s ease-in-out infinite",
        "particle-flow": "float-particle 2s linear infinite",
        "marquee-left": "marquee-left var(--duration, 40s) linear infinite",
        "marquee-right": "marquee-right var(--duration, 40s) linear infinite"
      }
    },
  },

  plugins: [],
};
export default config;
