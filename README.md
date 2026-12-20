# Selo · cartão fidelidade na carteira do celular

SaaS multi-lojista de cartão fidelidade para **Google Wallet** e **Apple Wallet**. O cliente escaneia o QR do
balcão, cria o cartão e salva na carteira. O caixa soma selos pela câmera do celular, e o saldo atualiza na
carteira com notificação. As unidades da loja viram coordenadas no passe, e o celular mostra o cartão quando o
cliente passa perto.

Stack: Next.js 16 (App Router, Cache Components), TypeScript, Drizzle ORM + Postgres, `jose`, `google-auth-library`,
`passkit-generator`, `html5-qrcode`.

## Como funciona

| Rota | Quem usa | O que faz |
| --- | --- | --- |
| `/cadastro`, `/entrar` | lojista | conta do lojista (e-mail e senha, sessão em cookie JWT) |
| `/painel` | lojista | números do dia, QR do balcão, últimos movimentos |
| `/painel/caixa` | atendente | lê o QR do cartão (ou o código de 8 letras), +1 selo, resgate |
| `/painel/clientes` | lojista | lista e busca de clientes |
| `/painel/config` | lojista | nome, cor, logo, meta de selos, prêmio e unidades (até 10) |
| `/painel/qr` | lojista | cartaz pronto para imprimir |
| `/c/[slug]` | cliente | página que o QR abre: cadastro do cartão |
| `/c/[slug]/cartao/[id]` | cliente | cartão no navegador + botões das carteiras |
| `/api/google/save/[id]` | cliente | cria classe/objeto no Google e redireciona para “Salvar” |
| `/api/apple/pass/[id]` | cliente | baixa o `.pkpass` assinado |
| `/api/apple/v1/*` | iPhone | web service da Apple Wallet (registro, atualização, log) |

- **Google:** uma `LoyaltyClass` por loja (com `merchantLocations`) e um `LoyaltyObject` por cliente. Cada selo
  faz `PATCH` com `notifyPreference: "notifyOnUpdate"` (o Google limita a 3 notificações por passe a cada 24 h).
- **Apple:** um único Pass Type ID para o SaaS; cada cliente é um `serialNumber`. Cada selo envia um push vazio
  pelo APNs, e o iPhone baixa o passe novo pelo web service.
- Toda consulta do painel filtra por `merchantId`. A sincronização com as carteiras roda em `after()`, então uma
  falha no Google ou na Apple nunca trava o caixa.

## Rodar localmente

```bash
cp .env.example .env.local   # preencha DATABASE_URL e SESSION_SECRET
npm install
npm run db:migrate
npm run dev
```

Sem as variáveis das carteiras o app funciona inteiro: o cartão aparece no navegador com QR, só os botões de
salvar na carteira ficam escondidos.

## Deploy na Vercel

1. **Banco:** no projeto da Vercel, aba Storage → Marketplace → Neon (Postgres). Ele cria a `DATABASE_URL`.
2. **Variáveis:** `SESSION_SECRET` (gere com `openssl rand -base64 48`) e, depois de ter domínio próprio,
   `APP_URL`. As migrações rodam sozinhas no `npm run build`.
3. Faça um novo deploy.

## Ligar o Google Wallet

1. No [Google Pay & Wallet Console](https://pay.google.com/business/console), abra **Google Wallet API** e
   copie o **Issuer ID** → `GOOGLE_ISSUER_ID`.
2. No Google Cloud, ative a **Google Wallet API**, crie uma **conta de serviço** e baixe a chave JSON.
3. No Wallet Console → **Usuários**, convide o e-mail da conta de serviço com permissão de Desenvolvedor.
4. Na Vercel: `GOOGLE_SERVICE_ACCOUNT_EMAIL` = `client_email` do JSON e
   `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` = `private_key` do JSON (pode colar com os `\n`).
5. Enquanto a conta estiver em modo demo, só os testadores cadastrados no Console conseguem salvar passes.
   Para liberar ao público, peça acesso de produção no Console.

## Ligar a Apple Wallet (quando tiver a conta Apple Developer)

1. Em Certificates, Identifiers & Profiles crie um **Pass Type ID** (ex.: `pass.com.seudominio.selo`) e gere
   o certificado dele.
2. Exporte o certificado e a chave em PEM, e baixe o certificado **WWDR G4** da Apple.
3. Preencha `APPLE_PASS_TYPE_ID`, `APPLE_TEAM_ID`, `APPLE_WWDR_PEM`, `APPLE_SIGNER_CERT_PEM`,
   `APPLE_SIGNER_KEY_PEM` e, se houver, `APPLE_SIGNER_KEY_PASSPHRASE`.
4. O web service exige HTTPS: em produção ele usa `APP_URL` (ou o domínio da Vercel) + `/api/apple`.

## Próximos passos para virar produto

- Cobrança dos lojistas (Stripe/Asaas) e planos por número de clientes.
- Logins de atendente separados do dono e registro de quem deu cada selo.
- Upload de logo (Vercel Blob) em vez de link.
- Limite de tentativas no login e no cadastro de clientes.
- Termos de uso e política de privacidade (LGPD) na página do cliente.
