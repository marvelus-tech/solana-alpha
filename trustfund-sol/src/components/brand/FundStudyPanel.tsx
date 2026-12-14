"use client";

import { useCallback, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, Transaction } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";

import idl from "@/lib/trustfund/idl/trustfund.json";
import {
  findStudyPda,
  findStudyVaultAta,
  getTrustfundProgramId,
} from "@/lib/trustfund/pdas";
import { hexToChainStudyId } from "@/lib/chain-study-id";

type FundingMeta = {
  requiredDepositUsdc: string;
  platformFeeBps: number;
  usdcMint: string;
  programId: string;
  studyPda: string;
  vaultAta: string;
  chainStudyId: string;
};

type StudyRow = {
  id: string;
  status: string;
  title: string;
  totalSlots: number;
  slotsFilled: number;
};

export function FundStudyPanel({
  study,
  funding,
}: {
  study: StudyRow;
  funding: FundingMeta;
}) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const expectedLamports = useMemo(() => {
    const n = Number(funding.requiredDepositUsdc);
    return BigInt(Math.round(n * 1_000_000));
  }, [funding.requiredDepositUsdc]);

  const buildProgram = useCallback(() => {
    if (!wallet.publicKey || !wallet.signTransaction) return null;
    const provider = new anchor.AnchorProvider(
      connection,
      {
        publicKey: wallet.publicKey,
        signTransaction: wallet.signTransaction.bind(wallet),
        signAllTransactions:
          wallet.signAllTransactions?.bind(wallet) ??
          (async (txs) =>
            Promise.all(txs.map((t) => wallet.signTransaction!(t)))),
      },
      { commitment: "confirmed" },
    );
    return new anchor.Program(idl as anchor.Idl, provider);
  }, [connection, wallet]);

  async function fundStudy() {
    setError(null);
    setStatus(null);
    if (!wallet.publicKey || !wallet.signTransaction) {
      setError("Connect your wallet first");
      return;
    }
    const program = buildProgram();
    if (!program) return;

    setBusy(true);
    try {
      const programId = getTrustfundProgramId(funding.programId);
      const brand = wallet.publicKey;
      const mint = new PublicKey(funding.usdcMint);
      const studyId = hexToChainStudyId(funding.chainStudyId);
      const [studyPda] = findStudyPda(programId, brand, studyId);
      const vaultAta = findStudyVaultAta(mint, studyPda);
      const brandUsdc = getAssociatedTokenAddressSync(mint, brand);

      const tx = new Transaction();
      let createSig: string | undefined;

      const studyAccount = await connection.getAccountInfo(studyPda);
      if (!studyAccount) {
        const createIx = await program.methods
          .createStudy(Array.from(studyId), new BN(expectedLamports.toString()))
          .accounts({
            brand,
            study: studyPda,
            usdcMint: mint,
            studyVault: vaultAta,
            tokenProgram: TOKEN_PROGRAM_ID,
            associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
            systemProgram: anchor.web3.SystemProgram.programId,
            rent: anchor.web3.SYSVAR_RENT_PUBKEY,
          })
          .instruction();
        tx.add(createIx);
      }

      const fundIx = await program.methods
        .fundStudy(new BN(expectedLamports.toString()))
        .accounts({
          brand,
          study: studyPda,
          usdcMint: mint,
          brandUsdc,
          studyVault: vaultAta,
          tokenProgram: TOKEN_PROGRAM_ID,
        })
        .instruction();
      tx.add(fundIx);

      tx.feePayer = brand;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signed = await wallet.signTransaction(tx);
      const fundSig = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction(fundSig, "confirmed");

      if (!studyAccount) {
        createSig = fundSig;
      }

      setStatus("Confirming with server...");
      const res = await fetch(`/api/studies/${study.id}/confirm-fund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          txSignature: fundSig,
          createTxSignature: createSig,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Server rejected funding");
        return;
      }
      setStatus("Study is active on devnet.");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Transaction failed");
    } finally {
      setBusy(false);
    }
  }

  if (study.status !== "DRAFT") {
    return null;
  }

  return (
    <div className="tf-card space-y-3">
      <h3 className="font-semibold">Fund study vault</h3>
      <p className="text-sm text-tf-muted">
        Send {funding.requiredDepositUsdc} USDC to the study vault on devnet.
        Platform fee ({funding.platformFeeBps / 100}%) is taken when testers are
        paid, not now.
      </p>
      <button
        type="button"
        className="tf-btn-primary"
        disabled={busy}
        onClick={() => void fundStudy()}
      >
        {busy ? "Signing..." : "Fund with wallet"}
      </button>
      {status ? <p className="text-sm text-tf-success">{status}</p> : null}
      {error ? <p className="text-sm text-tf-danger">{error}</p> : null}
    </div>
  );
}