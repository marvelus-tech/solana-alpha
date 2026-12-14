# Trust Fund (trustfund-sol)

Solana USDC marketplace for **unmoderated remote user testing**. Phase 2 adds study creation, per-study vault funding on devnet, and the brand dashboard.

## Stack

- Next.js 15 App Router, TypeScript, Tailwind (dark crypto tokens)
- Wallet Adapter (Phantom + Solflare)
- SIWS-style message sign-in → JWT session cookie
- Prisma + PostgreSQL
- Anchor program `trustfund` (`create_study`, `fund_study`)
- `@solana/kit` for address validation; `@coral-xyz/anchor` + `@solana/spl-token` for funding UX

## Setup

1. Copy env:

```bash
cp .env.example .env.local
```

2. Set `DATABASE_URL` (Postgres or Supabase pooler), `AUTH_SECRET` (32+ random chars), and Solana vars.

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

5. Connect Phantom or Solflare on **devnet**, sign in, set role **Brand**, open `/brand`.

## Env reference

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection |
| `AUTH_SECRET` | Session JWT HMAC secret |
| `SOLANA_RPC_URL` | Devnet RPC |
| `USDC_MINT` / `NEXT_PUBLIC_USDC_MINT` | Devnet USDC mint |
| `TRUSTFUND_PROGRAM_ID` / `NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID` | Deployed `trustfund` program |
| `PLATFORM_FEE_BPS` | Fee on **payout** (not deposit) |
| `NEXT_PUBLIC_APP_URL` | SIWS URI + domain line |

## On-chain program (`trustfund`)

| Instruction | Purpose |
|-------------|---------|
| `create_study` | Init Study PDA + USDC vault ATA (PDA authority) |
| `fund_study` | Brand `transfer_checked` USDC into vault |

**PDA seeds (verify in repo and money map):**

- Study account: `["study", brand_pubkey, study_id_16_bytes]`
- Vault: SPL associated token account for `USDC_MINT` with owner = Study PDA

Off-chain `studies.chain_study_id` (32 hex chars) is the same 16-byte `study_id` passed to `create_study`.

### Build and test (local)

Requires Solana CLI, Rust stable (1.85+), and Anchor 0.31:

```bash
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
anchor build
# Refresh typed client artifacts after IDL changes:
cp target/idl/trustfund.json src/lib/trustfund/idl/
cp target/types/trustfund.ts src/lib/trustfund/types.ts
anchor test
```

`anchor test` runs a local validator, deploys the program, mints mock USDC, and exercises create + fund + overpayment guard.

### Devnet deploy (manual)

```bash
solana config set --url devnet
anchor build
anchor deploy --provider.cluster devnet
```

Update `TRUSTFUND_PROGRAM_ID` / `NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID` in `.env.local` to the deployed program id (`programs/trustfund/src/lib.rs` / `Anchor.toml`).

Fund your brand wallet with devnet SOL and devnet USDC for the mint in env before using **Fund with wallet** in the UI.

## App flows (Phase 2)

1. **Create study** (`/brand/studies/new`): title, description, tasks JSON, prototype URL, slots, payout per tester.
2. Dashboard shows required deposit = `slots × payout` (platform fee shown from env, charged on payout later).
3. **Fund** (`/brand/studies/[id]`): wallet signs `create_study` (if needed) + `fund_study`, then POST `/api/studies/[id]/confirm-fund` verifies the tx and moves status `DRAFT` → `FUNDED` → `ACTIVE`.

## Docs

- `docs/database-schema.md`
- Project store: `docs/money-map.md`, `internal/phase-2-report.md`

## Phase scope

Phase 2: no tester feed, MediaRecorder, or tester payouts (Phase 3–4). Status transitions `REVIEWING`, `COMPLETED`, `CANCELED` are stubbed server-side.