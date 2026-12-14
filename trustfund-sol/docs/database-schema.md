# Database schema (Phase 1)

Postgres via `DATABASE_URL`. Supabase is a valid host for Postgres and Storage buckets only. **No Supabase Auth**; sessions use wallet SIWS + JWT cookie.

## Entity overview

| Table | Purpose |
|-------|---------|
| `users` | Wallet address, role (`TESTER` \| `BRAND` \| `BOTH`), profile timestamps |
| `auth_nonces` | One-time SIWS nonces with expiry |
| `studies` | Brand-owned study metadata; `vault_pda` reserved for Phase 2 |
| `submissions` | Tester participation rows (no upload logic Phase 1) |
| `payments` | Deposit, hold, payout, refund, fee tracking |

See `prisma/schema.prisma` for fields and enums.

## Payment kinds (money map alignment)

| Kind | When (future phases) |
|------|----------------------|
| `DEPOSIT` | Brand funds study vault |
| `HOLD` | Slot reserved on submission |
| `PAYOUT` | Tester paid from study vault |
| `RELEASE` | *(status on hold row)* reject releases reserved slot |
| `REFUND` | Study complete/cancel returns unused USDC |
| `FEE` | Platform bps on payout |

`PaymentStatus.RELEASED` marks hold release without payout.

## Migrations

```bash
cd trustfund-sol
cp .env.example .env.local   # set DATABASE_URL + AUTH_SECRET
npx prisma db push
```