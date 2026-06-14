/**
 * Converts a HEX color string to HSL format used by Tailwind CSS variables.
 * @param hex The hex color string (e.g. #3b82f6)
 * @returns String in "H S% L%" format
 */
export function hexToHsl(hex: string): string {
  // Remove hash if present
  hex = hex.replace(/^#/, '');

  if (hex.length === 3) {
    hex = hex.split('').map(x => x + x).join('');
  }

  const r = parseInt(hex.slice(0, 2), 16) / 255;
  const g = parseInt(hex.slice(2, 4), 16) / 255;
  const b = parseInt(hex.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Calculates the relative luminance of a color to determine contrast.
 * Returns either Black or White HSL value to ensure readability.
 * @param hex The background hex color
 * @returns HSL string for foreground (black or white)
 */
export function getContrastForegroundHsl(hex: string): string {
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) {
    hex = hex.split('').map(x => x + x).join('');
  }

  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);

  // Calculate YIQ contrast
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  
  // If color is light, return dark text (foreground), else light text
  return yiq >= 128 ? "222.2 84% 4.9%" : "210 40% 98%";
}
