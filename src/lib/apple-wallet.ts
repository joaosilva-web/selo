import "server-only";
import http2 from "node:http2";
import { PKPass } from "passkit-generator";
import type { Customer, Location, Merchant } from "@/db";
import { appleAssets } from "./apple-assets";
import { appUrl, pem } from "./env";
import { shortCode } from "./google-wallet";
import { appleImagesFromLogo } from "./logo";
import { formatPhone, instagramUrl, rgbString, textOn } from "./brand";

// Docs: https://developer.apple.com/documentation/walletpasses


export async function buildPass(c: Customer, m: Merchant, locs: Location[]) {
  let buffers: Record<string, Buffer> = Object.fromEntries(
    Object.entries(appleAssets).map(([name, b64]) => [name, Buffer.from(b64, "base64")]),
  );
  if (m.logoUrl) {
    try {
      buffers = await appleImagesFromLogo(m.logoUrl);
    } catch (e) {
      console.warn("Logo da loja indisponível, usando a padrão", e);
    }
  }
  const base = appUrl();
  const fg = rgbString(textOn(m.color, m.textColor));

  const pass = new PKPass(
    buffers,
    {
      wwdr: pem(process.env.APPLE_WWDR_PEM),
      signerCert: pem(process.env.APPLE_SIGNER_CERT_PEM),
      signerKey: pem(process.env.APPLE_SIGNER_KEY_PEM),
      signerKeyPassphrase: process.env.APPLE_SIGNER_KEY_PASSPHRASE || undefined,
    },
    {
      formatVersion: 1,
      passTypeIdentifier: process.env.APPLE_PASS_TYPE_ID!,
      teamIdentifier: process.env.APPLE_TEAM_ID!,
      serialNumber: c.id,
      organizationName: m.name,
      description: `Cartão fidelidade ${m.name}`,
      logoText: m.name,
      backgroundColor: rgbString(m.color),
      foregroundColor: fg,
      labelColor: fg,
      // A Apple só aceita web service em HTTPS.
      ...(base.startsWith("https://")
        ? { webServiceURL: `${base}/api/apple`, authenticationToken: c.authToken }
        : {}),
    },
  );

  pass.type = "storeCard";
  pass.primaryFields.push({
    key: "selos",
    label: "SELOS",
    value: `${c.stamps}/${m.stampsRequired}`,
    changeMessage: "Novo selo! Agora você tem %@",
  });
  pass.secondaryFields.push({ key: "premio", label: "PRÊMIO", value: m.rewardText });
  pass.auxiliaryFields.push({ key: "cliente", label: "CLIENTE", value: c.name });
  pass.backFields.push({
    key: "regra",
    label: "Como funciona",
    value: `A cada ${m.stampsRequired} selos você ganha: ${m.rewardText}. Mostre este cartão no caixa.`,
  });
  if (m.rules) pass.backFields.push({ key: "regras", label: "Regras do programa", value: m.rules });
  if (m.instagram) {
    pass.backFields.push({ key: "instagram", label: "Instagram", value: `@${m.instagram}`, attributedValue: `<a href="${instagramUrl(m.instagram)}">@${m.instagram}</a>` });
  }
  if (m.whatsapp) {
    pass.backFields.push({ key: "whatsapp", label: "WhatsApp", value: formatPhone(m.whatsapp), dataDetectorTypes: ["PKDataDetectorTypePhoneNumber"] });
  }
  if (m.address) {
    pass.backFields.push({ key: "endereco", label: "Endereço", value: m.address, dataDetectorTypes: ["PKDataDetectorTypeAddress"] });
  }
  pass.setBarcodes({
    message: c.id,
    format: "PKBarcodeFormatQR",
    messageEncoding: "iso-8859-1",
    altText: shortCode(c.id),
  });
  if (locs.length) {
    pass.setLocations(
      ...locs.slice(0, 10).map((l) => ({
        latitude: l.latitude,
        longitude: l.longitude,
        relevantText: l.relevantText || `Você está perto da ${m.name}!`,
      })),
    );
  }
  return pass.getAsBuffer();
}

// Push vazio pelo APNs: o iPhone chama o web service e baixa o passe novo.
export async function pushPassUpdate(pushTokens: string[]) {
  if (!pushTokens.length) return;
  const client = http2.connect("https://api.push.apple.com", {
    cert: pem(process.env.APPLE_SIGNER_CERT_PEM),
    key: pem(process.env.APPLE_SIGNER_KEY_PEM),
    passphrase: process.env.APPLE_SIGNER_KEY_PASSPHRASE || undefined,
  });
  // Sem este listener, uma falha de conexão derrubaria o processo.
  client.on("error", (e) => console.warn("APNs conexão", e.message));
  try {
    await Promise.all(
      pushTokens.map(
        (token) =>
          new Promise<void>((resolve) => {
            const req = client.request({
              ":method": "POST",
              ":path": `/3/device/${token}`,
              "apns-topic": process.env.APPLE_PASS_TYPE_ID!,
            });
            req.on("response", (h) => {
              if (h[":status"] !== 200) console.warn("APNs", token.slice(0, 8), h[":status"]);
            });
            req.on("error", (e) => {
              console.warn("APNs erro", e.message);
              resolve();
            });
            req.on("close", () => resolve());
            req.setTimeout(10_000, () => req.close());
            req.end("{}");
          }),
      ),
    );
  } finally {
    client.close();
  }
}
