// Utilitários de marca usados no servidor, nas carteiras e na prévia do painel.

export type TextMode = "auto" | "light" | "dark";
export type LogoStyle = "circle" | "plain" | "large";

export const LIGHT = "#ffffff";
export const DARK = "#111214";

function rgbOf(hex: string) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
}

// Luminância relativa (WCAG) para decidir texto claro ou escuro.
function luminance(hex: string) {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function textOn(bg: string, mode: TextMode = "auto") {
  if (mode === "light") return LIGHT;
  if (mode === "dark") return DARK;
  const l = luminance(bg);
  const contrastWhite = 1.05 / (l + 0.05);
  const contrastDark = (l + 0.05) / (luminance(DARK) + 0.05);
  return contrastWhite >= contrastDark ? LIGHT : DARK;
}

export function rgbString(hex: string) {
  const [r, g, b] = rgbOf(hex);
  return `rgb(${r}, ${g}, ${b})`;
}

export function defaultDescription(rewardText: string, stamps: number) {
  return `Ganhe ${rewardText.charAt(0).toLowerCase() + rewardText.slice(1)} a cada ${stamps} selos. O cartão fica na carteira do seu celular, sem app.`;
}

export function instagramUrl(handle: string | null) {
  return handle ? `https://instagram.com/${handle}` : null;
}

// Número brasileiro: acrescenta 55 se vier só com DDD.
export function whatsappUrl(phone: string | null) {
  if (!phone) return null;
  const d = phone.replace(/\D/g, "");
  if (d.length < 10) return null;
  return `https://wa.me/${d.length <= 11 ? "55" + d : d}`;
}

export function mapsUrl(address: string | null) {
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
}

export function formatPhone(phone: string) {
  const d = phone.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return phone;
}
