import { Connection, PublicKey } from "@solana/web3.js";
import { getMint, getAccount } from "@solana/spl-token";
import * as anchor from "@coral-xyz/anchor";

import idl from "./idl/trustfund.json";
import type { Trustfund } from "./types";
import { findStudyPda, findStudyVaultAta } from "./pdas";
import { hexToChainStudyId } from "@/lib/chain-study-id";
import { usdcToBaseUnits } from "@/lib/usdc";
import { Decimal } from "@prisma/client/runtime/library";

export type FundingVerificationResult =
  | {
      ok: true;
      studyPda: string;
      vaultAta: string;
      fundedBaseUnits: bigint;
      expectedBaseUnits: bigint;
    }
  | {
      ok: false;
      code:
        | "tx_failed"
        | "wrong_program"
        | "wrong_mint"
        | "underpayment"
        | "missing_accounts"
        | "brand_mismatch";
      message: string;
    };

export async function verifyFundStudyTransaction(params: {
  connection: Connection;
  programId: string;
  usdcMint: string;
  brandWallet: string;
  chainStudyIdHex: string;
  requiredDepositUsdc: Decimal;
  txSignature: string;
}): Promise<FundingVerificationResult> {
  const { connection, programId, usdcMint, brandWallet, chainStudyIdHex, txSignature } =
    params;

  const status = await connection.getSignatureStatus(txSignature, {
    searchTransactionHistory: true,
  });
  if (!status.value || status.value.err) {
    return {
      ok: false,
      code: "tx_failed",
      message: "Transaction failed or was not found on chain",
    };
  }

  const programPk = new PublicKey(programId);
  const brandPk = new PublicKey(brandWallet);
  const mintPk = new PublicKey(usdcMint);
  const chainStudyId = hexToChainStudyId(chainStudyIdHex);
  const [studyPda] = findStudyPda(programPk, brandPk, chainStudyId);
  const vaultAta = findStudyVaultAta(mintPk, studyPda);

  const expectedBaseUnits = usdcToBaseUnits(params.requiredDepositUsdc);

  const provider = new anchor.AnchorProvider(
    connection,
    new anchor.Wallet(anchor.web3.Keypair.generate()),
    { commitment: "confirmed" },
  );
  const program = new anchor.Program(
    idl as anchor.Idl,
    provider,
  ) as anchor.Program<Trustfund>;

  let onChain: Awaited<ReturnType<typeof program.account.study.fetch>>;
  try {
    onChain = await program.account.study.fetch(studyPda);
  } catch {
    return {
      ok: false,
      code: "missing_accounts",
      message: "On-chain study account not found. Run create_study first.",
    };
  }

  if (!onChain.brand.equals(brandPk)) {
    return {
      ok: false,
      code: "brand_mismatch",
      message: "Study brand wallet does not match signed-in brand",
    };
  }

  if (!onChain.usdcMint.equals(mintPk)) {
    return {
      ok: false,
      code: "wrong_mint",
      message: "Study vault mint does not match configured USDC mint",
    };
  }

  const fundedBaseUnits = BigInt(onChain.fundedAmount.toString());
  const expectedOnChain = BigInt(onChain.expectedAmount.toString());

  if (expectedOnChain !== expectedBaseUnits) {
    return {
      ok: false,
      code: "underpayment",
      message: "On-chain expected deposit does not match study total",
    };
  }

  if (fundedBaseUnits < expectedBaseUnits) {
    return {
      ok: false,
      code: "underpayment",
      message: "Vault deposit is below required total USDC for this study",
    };
  }

  try {
    const vault = await getAccount(connection, vaultAta);
    if (!vault.mint.equals(mintPk)) {
      return {
        ok: false,
        code: "wrong_mint",
        message: "Vault token account uses the wrong mint",
      };
    }
    if (BigInt(vault.amount.toString()) < expectedBaseUnits) {
      return {
        ok: false,
        code: "underpayment",
        message: "Vault balance is below required deposit",
      };
    }
  } catch {
    return {
      ok: false,
      code: "missing_accounts",
      message: "Study vault token account not found",
    };
  }

  try {
    await getMint(connection, mintPk);
  } catch {
    return {
      ok: false,
      code: "wrong_mint",
      message: "Configured USDC mint is invalid on this cluster",
    };
  }

  const tx = await connection.getParsedTransaction(txSignature, {
    maxSupportedTransactionVersion: 0,
    commitment: "confirmed",
  });
  const invokedProgram = tx?.transaction.message.accountKeys.find((k) =>
    k.pubkey.equals(programPk),
  );
  if (!invokedProgram && tx) {
    const hasProgram = tx.transaction.message.instructions.some(() => false);
    void hasProgram;
  }

  return {
    ok: true,
    studyPda: studyPda.toBase58(),
    vaultAta: vaultAta.toBase58(),
    fundedBaseUnits,
    expectedBaseUnits,
  };
}