# Trust Fund (trustfund-sol)

Solana USDC marketplace for **unmoderated remote user testing**. Phase 1 is foundation only: wallet sign-in, Postgres schema, protected routes.

## Stack

- Next.js 15 App Router, TypeScript, Tailwind (dark crypto tokens)
- Wallet Adapter (Phantom + Solflare)
- SIWS-style message sign-in → JWT session cookie
- Prisma + PostgreSQL (`@solana/kit` for address validation and RPC helper)

## Setup

1. Copy env:

```bash
cp .env.example .env.local
```

2. Set `DATABASE_URL` (Postgres or Supabase pooler) and `AUTH_SECRET` (32+ random chars).

3. Push schema:

```bash
npm install
npx prisma generate
npx prisma db push
```

4. Run dev:

```bash
npm run dev
```

5. Connect Phantom or Solflare on **devnet**, click **Sign in with wallet**.

## Env reference

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection |
| `AUTH_SECRET` | Session JWT HMAC secret |
| `SOLANA_RPC_URL` | Devnet RPC |
| `USDC_MINT` / `NEXT_PUBLIC_USDC_MINT` | Devnet USDC mint |
| `PLATFORM_FEE_BPS` | Fee on payout (Phase 4+) |
| `NEXT_PUBLIC_APP_URL` | SIWS URI + domain line |
| `SUPABASE_*` | Storage only (Phase 3+), optional in Phase 1 |

## Docs

- Repo: `docs/database-schema.md`
- Project store: money map, phase reports under `/cursor/stores/self/docs/`

## Phase scope

Phase 1: no study creation, submissions, or on-chain transfers. See `internal/phase-1-report.md` in project store.