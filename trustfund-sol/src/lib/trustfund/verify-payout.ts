import { Connection, PublicKey } from "@solana/web3.js";
import { getAccount } from "@solana/spl-token";
import * as anchor from "@coral-xyz/anchor";
import { Decimal } from "@prisma/client/runtime/library";

import idl from "./idl/trustfund.json";
import type { Trustfund } from "./types";
import {
  findPlatformFeeAuthority,
  findPlatformFeeVaultAta,
  findStudyPda,
  findStudyVaultAta,
} from "./pdas";
import { hexToChainStudyId } from "@/lib/chain-study-id";
import { usdcToBaseUnits } from "@/lib/usdc";

export type PayoutVerificationResult =
  | {
      ok: true;
      grossBaseUnits: bigint;
      testerBaseUnits: bigint;
      feeBaseUnits: bigint;
      testerWallet: string;
      platformFeeVault: string;
    }
  | {
      ok: false;
      code: "tx_failed" | "parse_failed" | "amount_mismatch" | "wrong_tester";
      message: string;
    };

function computeFeeAndNet(
  gross: bigint,
  platformFeeBps: number,
): { fee: bigint; net: bigint } {
  const fee = (gross * BigInt(platformFeeBps)) / BigInt(10_000);
  return { fee, net: gross - fee };
}

export async function verifyApprovePayoutTransaction(params: {
  connection: Connection;
  programId: string;
  usdcMint: string;
  brandWallet: string;
  chainStudyIdHex: string;
  expectedGrossUsdc: Decimal;
  platformFeeBps: number;
  testerWallet: string;
  txSignature: string;
}): Promise<PayoutVerificationResult> {
  const {
    connection,
    programId,
    usdcMint,
    brandWallet,
    chainStudyIdHex,
    platformFeeBps,
    testerWallet,
    txSignature,
  } = params;

  const status = await connection.getSignatureStatus(txSignature, {
    searchTransactionHistory: true,
  });
  if (!status.value || status.value.err) {
    return {
      ok: false,
      code: "tx_failed",
      message: "Payout transaction failed or was not found on chain",
    };
  }

  const grossBaseUnits = usdcToBaseUnits(params.expectedGrossUsdc);
  const { fee: feeBaseUnits, net: testerBaseUnits } = computeFeeAndNet(
    grossBaseUnits,
    platformFeeBps,
  );

  const programPk = new PublicKey(programId);
  const brandPk = new PublicKey(brandWallet);
  const mintPk = new PublicKey(usdcMint);
  const testerPk = new PublicKey(testerWallet);
  const chainStudyId = hexToChainStudyId(chainStudyIdHex);
  const [studyPda] = findStudyPda(programPk, brandPk, chainStudyId);
  const vaultAta = findStudyVaultAta(mintPk, studyPda);
  const [platformAuthority] = findPlatformFeeAuthority(programPk, mintPk);
  const platformFeeVault = findPlatformFeeVaultAta(mintPk, platformAuthority);

  const provider = new anchor.AnchorProvider(
    connection,
    new anchor.Wallet(anchor.web3.Keypair.generate()),
    { commitment: "confirmed" },
  );
  const program = new anchor.Program(
    idl as anchor.Idl,
    provider,
  ) as anchor.Program<Trustfund>;

  const tx = await connection.getTransaction(txSignature, {
    maxSupportedTransactionVersion: 0,
    commitment: "confirmed",
  });
  if (!tx?.meta?.logMessages) {
    return {
      ok: false,
      code: "parse_failed",
      message: "Could not read transaction logs",
    };
  }

  const { EventParser } = anchor;
  const parser = new EventParser(programPk, program.coder);
  const events = [...parser.parseLogs(tx.meta.logMessages)];
  const payoutEvt = events.find((e) => e.name === "payoutApproved");

  if (payoutEvt) {
    const data = payoutEvt.data as {
      tester: PublicKey;
      grossAmount: anchor.BN;
      testerAmount: anchor.BN;
      feeAmount: anchor.BN;
      platformFeeVault: PublicKey;
    };
    if (!data.tester.equals(testerPk)) {
      return {
        ok: false,
        code: "wrong_tester",
        message: "Payout recipient does not match submission tester",
      };
    }
    if (
      BigInt(data.grossAmount.toString()) !== grossBaseUnits ||
      BigInt(data.testerAmount.toString()) !== testerBaseUnits ||
      BigInt(data.feeAmount.toString()) !== feeBaseUnits
    ) {
      return {
        ok: false,
        code: "amount_mismatch",
        message: "On-chain payout amounts do not match study payout and fee bps",
      };
    }
    return {
      ok: true,
      grossBaseUnits,
      testerBaseUnits,
      feeBaseUnits,
      testerWallet,
      platformFeeVault: data.platformFeeVault.toBase58(),
    };
  }

  void vaultAta;
  try {
    await getAccount(connection, platformFeeVault);
  } catch {
    return {
      ok: false,
      code: "parse_failed",
      message: "Could not verify platform fee vault after payout",
    };
  }

  return {
    ok: false,
    code: "parse_failed",
    message: "PayoutApproved event not found in transaction logs",
  };
}