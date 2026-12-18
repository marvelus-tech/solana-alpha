# Trust Fund (trustfund-sol)

Solana USDC marketplace for **unmoderated remote user testing**. Brands fund per-study vaults on devnet; testers record sessions; brands review and pay USDC from the study vault (not a shared omnibus hot wallet).

## Stack

- Next.js 15 App Router, TypeScript, Tailwind (dark crypto tokens)
- Wallet Adapter (Phantom + Solflare)
- SIWS-style message sign-in → JWT session cookie
- Prisma + PostgreSQL
- Anchor program `trustfund` (`create_study`, `fund_study`, `approve_payout`)
- `@solana/kit` for address validation; `@coral-xyz/anchor` + `@solana/spl-token` for on-chain UX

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

5. Connect Phantom or Solflare on **devnet**, sign in, set role **Brand** or **Tester**, open `/brand` or `/tester`.

## Env reference

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection |
| `AUTH_SECRET` | Session JWT HMAC secret |
| `SOLANA_RPC_URL` | Devnet RPC |
| `USDC_MINT` / `NEXT_PUBLIC_USDC_MINT` | Devnet USDC mint |
| `TRUSTFUND_PROGRAM_ID` / `NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID` | Deployed `trustfund` program |
| `PLATFORM_FEE_BPS` | Fee on **payout** (not deposit), e.g. 500 = 5% |
| `NEXT_PUBLIC_APP_URL` | SIWS URI + domain line; on Vercel set to **production URL** (e.g. `https://trustfund.vercel.app`, no trailing slash) |

## Deploy on Vercel

The Vercel project should use **Root Directory** `trustfund-sol` (repo root is the monorepo). No `vercel.json` is required: Vercel detects Next.js and runs `npm run build` (`prisma generate` + `next build`; `postinstall` also runs `prisma generate`).

### Environment variables

Copy from [`.env.example`](.env.example) into the Vercel project (Production, and Preview if you test PRs). Required for a working deploy:

| Variable | Notes |
|----------|--------|
| `DATABASE_URL` | Postgres (Supabase pooler URL is fine); `sslmode=require` recommended |
| `AUTH_SECRET` | 32+ random characters; never commit |
| `SOLANA_RPC_URL` | e.g. `https://api.devnet.solana.com` or a dedicated RPC |
| `NEXT_PUBLIC_SOLANA_CLUSTER` | `devnet` until mainnet is approved |
| `USDC_MINT` / `NEXT_PUBLIC_USDC_MINT` | Devnet USDC mint (must match cluster) |
| `TRUSTFUND_PROGRAM_ID` / `NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID` | Deployed `trustfund` program id |
| `PLATFORM_FEE_BPS` | e.g. `500` for 5% |
| `NEXT_PUBLIC_APP_URL` | **Production site URL** users open in the browser (SIWS domain/URI); update when you add a custom domain |
| `MAX_RECORDING_UPLOAD_BYTES` | Default `524288000` |
| `RECORDING_CHUNK_BYTES` | Default `5242880` |

Optional (recording storage on Supabase):

| Variable | Notes |
|----------|--------|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only; bucket uploads |
| `SUPABASE_STORAGE_BUCKET` | Default `recordings` |

Install respects [`.npmrc`](.npmrc) (`legacy-peer-deps=true`) on Vercel.

### Database schema (before or after first deploy)

This app uses Prisma **without** checked-in migration history; apply the schema to your production database once:

```bash
cd trustfund-sol
export DATABASE_URL="postgresql://..."   # same value as Vercel Production
npx prisma db push
```

Re-run `db push` when `prisma/schema.prisma` changes. For a migrations-based workflow later, switch to `prisma migrate deploy` in CI or a one-off job.

### Smoke test

1. Open the production URL, connect a devnet wallet, sign in (SIWS).
2. Confirm `NEXT_PUBLIC_APP_URL` matches that origin or sign-in will fail domain checks.

## Devnet SOL and USDC

1. **SOL** (tx fees): `solana airdrop 2 <wallet> --url devnet`
2. **USDC mint** in `.env.example` is Circle devnet USDC (`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`). Confirm it still matches [Circle faucet docs](https://faucet.circle.com/) for your cluster.
3. **Get devnet USDC** (brand wallet, for study funding):
   - Use the Circle faucet for the mint above, or
   - On local `anchor test`, the suite mints mock USDC to the test brand wallet automatically.
4. After **deploying** an updated program to devnet, redeploy `trustfund` and update program id env vars before approve payouts in the UI.

Brands need USDC + SOL; testers receive USDC on approve (ATA created if needed, paid by brand signer).

## On-chain program (`trustfund`)

| Instruction | Purpose |
|-------------|---------|
| `create_study` | Init Study PDA + USDC vault ATA (PDA authority) |
| `fund_study` | Brand `transfer_checked` USDC into vault |
| `approve_payout` | Brand signs; gross USDC leaves study vault to tester ATA + platform fee vault PDA |

**PDA seeds:**

- Study: `["study", brand_pubkey, study_id_16_bytes]`
- Vault: SPL ATA for `USDC_MINT` with authority = Study PDA
- Platform fee vault authority: `["platform_fee", usdc_mint]` (ATA holds fees, not study funds)

Off-chain `studies.chain_study_id` (32 hex chars) matches the 16-byte `study_id` passed to `create_study`.

### Build and test (local)

Requires Solana CLI (Agave 2.3+), Rust stable, and Anchor 0.31 (`avm install 0.31.0`).

```bash
export PATH="$HOME/.local/share/solana/install/active_release/bin:$PATH"
cd programs/trustfund
cargo-build-sbf --tools-version v1.58
cd ../..
anchor idl build -p trustfund   # refresh IDL if needed
cp target/idl/trustfund.json src/lib/trustfund/idl/ 2>/dev/null || true
anchor test --skip-build --no-idl
```

`anchor test` covers create, fund, overpayment guard, and `approve_payout` (4 tests on local validator).

### Devnet program (Trust Fund Phase 4)

| Field | Value |
|-------|-------|
| **Program id** | `HesUzke1bLkdcYvKKPBFcZd5ThYWLZ1E7ZU2rxNHZuxJ` |
| **Explorer** | https://explorer.solana.com/address/HesUzke1bLkdcYvKKPBFcZd5ThYWLZ1E7ZU2rxNHZuxJ?cluster=devnet |
| **Deploy status** | **Live on devnet** — deployed from maintainer Mac (tx prefix `ZC9PhWT…`); program id `HesUzke…` above |
| **Local keypair (upgrade)** | Your program keypair JSON on disk (do not commit); must match devnet program id for `solana program deploy --program-id` |

Redeploy / upgrade after building SBF (use the keypair that owns the devnet program id):

```bash
solana config set --url devnet
cd programs/trustfund && cargo-build-sbf --tools-version v1.58 && cd ../..
solana program deploy target/deploy/trustfund.so \
  --program-id <path-to-program-keypair.json>
```

Set `TRUSTFUND_PROGRAM_ID` / `NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID` in `.env.local` to the program id above (matches `.env.example` on this branch).

## App flows

**Brand**

1. Create and fund study (`/brand/studies/new`, `/brand/studies/[id]`).
2. **Review queue** on study detail: playback, notes, **Approve + pay USDC** (wallet signs `approve_payout`) or **Reject** (off-chain hold release, no transfer).
3. Study status moves `ACTIVE` → `REVIEWING` when submissions arrive; `COMPLETED` when all slots are reviewed.

**Tester**

1. `/tester` feed, record session, upload.
2. `/tester/submissions`: payout pending vs approved/rejected; explorer link when paid.

**Ledger**

`payments` rows: `HOLD` on reserve, `CONFIRMED` on approve, `PAYOUT` + `FEE` with shared `tx_signature`, `RELEASED` on reject.

## Docs

- `docs/database-schema.md`
- Project store: `docs/money-map.md`, `internal/phase-4-report.md`

## Phase scope

Phase 4 delivers brand review + on-chain payout. Phase 5 (polish, mainnet path) is out of scope until approved.