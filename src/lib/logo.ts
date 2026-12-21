import "server-only";
import sharp from "sharp";
import { del, put } from "@vercel/blob";

export const LOGO_MAX_BYTES = 3 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp"];
const TRANSPARENT = { r: 0, g: 0, b: 0, alpha: 0 };

export function blobEnabled() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function validateLogo(file: unknown): string | null {
  if (!(file instanceof File) || file.size === 0) return "Escolha uma imagem";
  if (!TYPES.includes(file.type)) return "Use PNG, JPG ou WebP";
  if (file.size > LOGO_MAX_BYTES) return "A imagem precisa ter no máximo 3 MB";
  return null;
}

// Normaliza para PNG quadrado 660×660 (tamanho recomendado pelo Google Wallet).
export async function storeLogo(file: File, merchantId: string) {
  const input = Buffer.from(await file.arrayBuffer());
  const png = await sharp(input, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize(660, 660, { fit: "contain", background: TRANSPARENT })
    .png()
    .toBuffer();
  const blob = await put(`logos/${merchantId}.png`, png, {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/png",
    // Sem isso, as novas tentativas do Blob podem segurar o upload por minutos.
    abortSignal: AbortSignal.timeout(20_000),
  });
  return blob.url;
}

// Capa da página do cliente: 1600×900, cortada ao centro, em WebP.
export async function storeCover(file: File, merchantId: string) {
  const input = Buffer.from(await file.arrayBuffer());
  const webp = await sharp(input, { limitInputPixels: 40_000_000 })
    .rotate()
    .resize(1600, 900, { fit: "cover", position: "attention" })
    .webp({ quality: 80 })
    .toBuffer();
  const blob = await put(`covers/${merchantId}.webp`, webp, {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/webp",
    abortSignal: AbortSignal.timeout(20_000),
  });
  return blob.url;
}

export async function deleteStoredLogo(url: string | null) {
  if (!url || !url.includes(".blob.vercel-storage.com")) return;
  try {
    await del(url);
  } catch (e) {
    console.warn("Não consegui apagar a logo antiga", e);
  }
}

// Imagens do passe da Apple a partir da logo da loja (cai no padrão se falhar).
export async function appleImagesFromLogo(url: string) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`logo ${res.status}`);
  const src = Buffer.from(await res.arrayBuffer());
  const square = (s: number) =>
    sharp(src).resize(s, s, { fit: "contain", background: TRANSPARENT }).png().toBuffer();
  const strip = (h: number) =>
    sharp(src).resize(Math.round(h * 3.2), h, { fit: "inside" }).png().toBuffer();
  const [i1, i2, i3, l1, l2] = await Promise.all([square(29), square(58), square(87), strip(50), strip(100)]);
  return { "icon.png": i1, "icon@2x.png": i2, "icon@3x.png": i3, "logo.png": l1, "logo@2x.png": l2 };
}
