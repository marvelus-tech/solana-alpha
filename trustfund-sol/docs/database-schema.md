# Database schema (Phase 2)

Postgres via `DATABASE_URL`. Supabase is a valid host for Postgres and Storage buckets only. **No Supabase Auth**; sessions use wallet SIWS + JWT cookie.

## Entity overview

| Table | Purpose |
|-------|---------|
| `users` | Wallet address, role (`TESTER` \| `BRAND` \| `BOTH`), profile timestamps |
| `auth_nonces` | One-time SIWS nonces with expiry |
| `studies` | Brand study metadata, tasks JSON, funding fields, vault addresses |
| `submissions` | Tester participation rows (fill logic Phase 3) |
| `payments` | Deposit, hold, payout, refund, fee tracking |

See `prisma/schema.prisma` for fields and enums.

## Study fields (Phase 2)

| Field | Notes |
|-------|--------|
| `tasks` | JSON array of `{ id, title, instructions }` |
| `prototype_url` | URL testers open during sessions |
| `chain_study_id` | 16-byte id (hex) for on-chain PDA seeds |
| `total_slots` / `payout_usdc_per_tester` | `required_deposit_usdc = product` |
| `study_pda` / `vault_ata` | Set after successful `fund_study` |
| `deposit_tx_signature` | Confirmed funding transaction |

## Study status

`DRAFT` → `FUNDED` → `ACTIVE` on funding confirm. `REVIEWING`, `COMPLETED`, `CANCELED` reserved.

## Payment kinds (money map alignment)

| Kind | When |
|------|------|
| `DEPOSIT` | Brand funds study vault (Phase 2) |
| `HOLD` | Slot reserved on submission (Phase 3+) |
| `PAYOUT` | Tester paid from study vault (Phase 4+) |
| `REFUND` | Study complete/cancel returns unused USDC |
| `FEE` | Platform bps on payout |

## Migrations

```bash
cd trustfund-sol
cp .env.example .env.local   # set DATABASE_URL + AUTH_SECRET + program id
npx prisma db push
```