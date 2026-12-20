import "server-only";

export function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL)
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export function googleEnabled() {
  return Boolean(
    process.env.GOOGLE_ISSUER_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
  );
}

export function appleEnabled() {
  return Boolean(
    process.env.APPLE_PASS_TYPE_ID &&
      process.env.APPLE_TEAM_ID &&
      process.env.APPLE_WWDR_PEM &&
      process.env.APPLE_SIGNER_CERT_PEM &&
      process.env.APPLE_SIGNER_KEY_PEM,
  );
}

// Chaves PEM em variáveis de ambiente costumam chegar com "\n" literais.
export function pem(value: string | undefined) {
  return (value ?? "").replace(/\\n/g, "\n");
}
