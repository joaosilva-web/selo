import "server-only";
import { JWT } from "google-auth-library";
import { SignJWT, importPKCS8 } from "jose";
import type { Customer, Location, Merchant } from "@/db";
import { appUrl, pem } from "./env";
import { instagramUrl, mapsUrl, whatsappUrl } from "./brand";

// Docs: https://developers.google.com/wallet/retail/loyalty-cards
const BASE = "https://walletobjects.googleapis.com/walletobjects/v1";

let auth: JWT | undefined;

function issuer() {
  return process.env.GOOGLE_ISSUER_ID!;
}

async function accessToken() {
  auth ??= new JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: pem(process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY),
    scopes: ["https://www.googleapis.com/auth/wallet_object.issuer"],
  });
  const { token } = await auth.getAccessToken();
  if (!token) throw new Error("Google Wallet: não consegui gerar o access token");
  return token;
}

async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T | null> {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Google Wallet ${method} ${path}: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

export const classId = (m: Pick<Merchant, "id">) => `${issuer()}.m_${m.id.replace(/-/g, "")}`;
export const objectId = (c: Pick<Customer, "id">) => `${issuer()}.c_${c.id.replace(/-/g, "")}`;

function classBody(m: Merchant, locs: Location[]) {
  return {
    id: classId(m),
    issuerName: m.name,
    programName: `Fidelidade ${m.name}`,
    programLogo: {
      sourceUri: { uri: m.logoUrl || `${appUrl()}/logo-padrao.png` },
      contentDescription: { defaultValue: { language: "pt-BR", value: m.name } },
    },
    hexBackgroundColor: m.color,
    countryCode: "BR",
    reviewStatus: "UNDER_REVIEW",
    // Nearby Notifications: o Google decide raio, tempo e texto do aviso.
    merchantLocations: locs.slice(0, 10).map((l) => ({
      latitude: l.latitude,
      longitude: l.longitude,
    })),
    textModulesData: m.rules ? [{ id: "regras", header: "Regras do programa", body: m.rules.slice(0, 1000) }] : [],
    linksModuleData: { uris: storeLinks(m) },
  };
}

function storeLinks(m: Merchant) {
  const links = [
    [instagramUrl(m.instagram), `Instagram @${m.instagram}`, "instagram"],
    [whatsappUrl(m.whatsapp), "WhatsApp", "whatsapp"],
    [mapsUrl(m.address), m.address ?? "", "endereco"],
  ] as const;
  return links
    .filter(([uri]) => uri)
    .map(([uri, description, id]) => ({ uri: uri!, description, id }));
}

function points(c: Customer, m: Merchant) {
  return {
    loyaltyPoints: {
      label: "Selos",
      balance: { string: `${c.stamps}/${m.stampsRequired}` },
    },
    secondaryLoyaltyPoints: {
      label: "Prêmios",
      balance: { int: c.rewardsRedeemed },
    },
  };
}

function objectBody(c: Customer, m: Merchant) {
  return {
    id: objectId(c),
    classId: classId(m),
    state: "ACTIVE",
    accountId: shortCode(c.id),
    accountName: c.name,
    ...points(c, m),
    barcode: { type: "QR_CODE", value: c.id, alternateText: shortCode(c.id) },
    textModulesData: [
      {
        id: "premio",
        header: "Prêmio",
        body: `A cada ${m.stampsRequired} selos: ${m.rewardText}`,
      },
    ],
  };
}

export function shortCode(id: string) {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export async function upsertClass(m: Merchant, locs: Location[]) {
  const body = classBody(m, locs);
  const existing = await api("GET", `/loyaltyClass/${body.id}`);
  if (!existing) return api("POST", "/loyaltyClass", body);
  return api("PATCH", `/loyaltyClass/${body.id}`, body);
}

export async function ensureObject(c: Customer, m: Merchant) {
  const body = objectBody(c, m);
  const existing = await api("GET", `/loyaltyObject/${body.id}`);
  if (!existing) return api("POST", "/loyaltyObject", body);
  return api("PATCH", `/loyaltyObject/${body.id}`, body);
}

// notifyOnUpdate gera notificação no celular (máx. 3 por passe a cada 24 h).
export async function updateObjectPoints(c: Customer, m: Merchant, notify: boolean) {
  return api("PATCH", `/loyaltyObject/${objectId(c)}`, {
    ...points(c, m),
    ...(notify ? { notifyPreference: "notifyOnUpdate" } : {}),
  });
}

export async function saveUrl(c: Customer) {
  const key = await importPKCS8(pem(process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY), "RS256");
  const jwt = await new SignJWT({
    iss: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    aud: "google",
    typ: "savetowallet",
    origins: [appUrl()],
    payload: { loyaltyObjects: [{ id: objectId(c) }] },
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuedAt()
    .sign(key);
  return `https://pay.google.com/gp/v/save/${jwt}`;
}
