import { z } from "zod";

const serverSchema = z.object({
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z.string().min(32),
  SOLANA_RPC_URL: z.string().url(),
  USDC_MINT: z.string().min(32),
  TRUSTFUND_PROGRAM_ID: z.string().min(32),
  PLATFORM_FEE_BPS: z.coerce.number().int().min(0).max(10_000),
  SUPABASE_URL: z.string().url().optional().or(z.literal("")),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_STORAGE_BUCKET: z.string().optional(),
  MAX_RECORDING_UPLOAD_BYTES: z.coerce.number().int().positive(),
  RECORDING_CHUNK_BYTES: z.coerce.number().int().positive(),
});

const publicSchema = z.object({
  NEXT_PUBLIC_APP_URL: z.string().url(),
  NEXT_PUBLIC_SOLANA_CLUSTER: z.enum(["devnet", "mainnet-beta", "testnet"]),
  NEXT_PUBLIC_USDC_MINT: z.string().min(32),
  NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID: z.string().min(32),
});

export type ServerEnv = z.infer<typeof serverSchema>;
export type PublicEnv = z.infer<typeof publicSchema>;

function loadServerEnv(): ServerEnv {
  return serverSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    AUTH_SECRET: process.env.AUTH_SECRET,
    SOLANA_RPC_URL: process.env.SOLANA_RPC_URL,
    USDC_MINT: process.env.USDC_MINT,
    TRUSTFUND_PROGRAM_ID:
      process.env.TRUSTFUND_PROGRAM_ID ??
      "B1qube1pAtQM3PAoXYMQERnHp59Tcg5YXknJnq52Ytez",
    PLATFORM_FEE_BPS: process.env.PLATFORM_FEE_BPS ?? "500",
    SUPABASE_URL: process.env.SUPABASE_URL ?? "",
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_STORAGE_BUCKET: process.env.SUPABASE_STORAGE_BUCKET ?? "recordings",
    MAX_RECORDING_UPLOAD_BYTES:
      process.env.MAX_RECORDING_UPLOAD_BYTES ?? "524288000",
    RECORDING_CHUNK_BYTES: process.env.RECORDING_CHUNK_BYTES ?? "5242880",
  });
}

export function getServerEnv(): ServerEnv {
  return loadServerEnv();
}

export function getPublicEnv(): PublicEnv {
  return publicSchema.parse({
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SOLANA_CLUSTER: process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "devnet",
    NEXT_PUBLIC_USDC_MINT: process.env.NEXT_PUBLIC_USDC_MINT,
    NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID:
      process.env.NEXT_PUBLIC_TRUSTFUND_PROGRAM_ID ??
      process.env.TRUSTFUND_PROGRAM_ID ??
      "B1qube1pAtQM3PAoXYMQERnHp59Tcg5YXknJnq52Ytez",
  });
}