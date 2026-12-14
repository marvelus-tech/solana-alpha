"use client";

import { useCallback, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, Transaction } from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";

import idl from "@/lib/trustfund/idl/trustfund.json";

type Props = {
  submissionId: string;
  label: string;
  payoutUsdc: string;
};

type ApproveMeta = {
  payoutBaseUnits: string;
  platformFeeBps: number;
  programId: string;
  usdcMint: string;
  brand: string;
  tester: string;
  studyPda: string;
  studyVault: string;
  platformFeeAuthority: string;
  platformFeeVault: string;
  chainStudyId: string;
};

export function SubmissionReviewCard({
  submissionId,
  label,
  payoutUsdc,
}: Props) {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"idle" | "playback" | "approve" | "reject">(
    "idle",
  );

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

  const feeHint = useMemo(() => {
    const gross = Number(payoutUsdc);
    if (Number.isNaN(gross)) return null;
    return `Gross ${payoutUsdc} USDC from study vault (fee applied on-chain).`;
  }, [payoutUsdc]);

  async function loadPlayback() {
    setBusy("playback");
    setError(null);
    try {
      const res = await fetch(`/api/brand/submissions/${submissionId}/playback`);
      const json = (await res.json()) as { playbackUrl?: string; error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Playback failed");
      }
      setPlaybackUrl(json.playbackUrl ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Playback failed");
    } finally {
      setBusy("idle");
    }
  }

  async function rejectSubmission() {
    setBusy("reject");
    setError(null);
    setStatus(null);
    try {
      const res = await fetch(`/api/brand/submissions/${submissionId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notes: notes.trim() || undefined }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Reject failed");
      }
      setStatus("Submission rejected. Hold released; no payout.");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reject failed");
    } finally {
      setBusy("idle");
    }
  }

  async function approvePayout() {
    setError(null);
    setStatus(null);
    if (!wallet.publicKey || !wallet.signTransaction) {
      setError("Connect your brand wallet first");
      return;
    }
    const program = buildProgram();
    if (!program) return;

    setBusy("approve");
    try {
      const metaRes = await fetch(
        `/api/brand/submissions/${submissionId}/approve-meta`,
      );
      const meta = (await metaRes.json()) as ApproveMeta & { error?: string };
      if (!metaRes.ok) {
        throw new Error(meta.error ?? "Could not load payout accounts");
      }

      const brand = wallet.publicKey;
      const mint = new PublicKey(meta.usdcMint);
      const tester = new PublicKey(meta.tester);
      const studyPda = new PublicKey(meta.studyPda);
      const testerUsdc = getAssociatedTokenAddressSync(mint, tester);

      const ix = await program.methods
        .approvePayout(
          new BN(meta.payoutBaseUnits),
          meta.platformFeeBps,
        )
        .accounts({
          brand,
          study: studyPda,
          usdcMint: mint,
          studyVault: new PublicKey(meta.studyVault),
          tester,
          testerUsdc,
          platformFeeAuthority: new PublicKey(meta.platformFeeAuthority),
          platformFeeVault: new PublicKey(meta.platformFeeVault),
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .instruction();

      const tx = new Transaction().add(ix);
      tx.feePayer = brand;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
      const signed = await wallet.signTransaction(tx);
      const sig = await connection.sendRawTransaction(signed.serialize());
      await connection.confirmTransaction(sig, "confirmed");

      setStatus("Confirming payout with server...");
      const res = await fetch(
        `/api/brand/submissions/${submissionId}/confirm-approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            txSignature: sig,
            notes: notes.trim() || undefined,
          }),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? "Server rejected payout confirmation");
      }
      setStatus("Payout confirmed on devnet.");
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Approve failed");
    } finally {
      setBusy("idle");
    }
  }

  return (
    <div className="rounded-lg border border-tf-border bg-black/20 p-4 space-y-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {feeHint ? <p className="text-xs text-tf-muted">{feeHint}</p> : null}
      </div>

      <button
        type="button"
        className="rounded-lg border border-tf-border px-3 py-1.5 text-xs hover:border-tf-accent"
        disabled={busy !== "idle"}
        onClick={() => void loadPlayback()}
      >
        {busy === "playback" ? "Loading…" : "Load recording"}
      </button>
      {playbackUrl ? (
        <video
          className="w-full rounded-lg border border-tf-border"
          controls
          src={playbackUrl}
        />
      ) : null}

      <label className="block text-xs text-tf-muted">
        Review notes (optional)
        <textarea
          className="mt-1 w-full rounded-lg border border-tf-border bg-transparent px-2 py-1.5 text-sm"
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Feedback for internal records"
        />
      </label>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="tf-btn-primary text-sm"
          disabled={busy !== "idle"}
          onClick={() => void approvePayout()}
        >
          {busy === "approve" ? "Signing payout…" : "Approve + pay USDC"}
        </button>
        <button
          type="button"
          className="rounded-lg border border-tf-danger px-3 py-2 text-sm text-tf-danger hover:bg-tf-danger/10"
          disabled={busy !== "idle"}
          onClick={() => void rejectSubmission()}
        >
          {busy === "reject" ? "Rejecting…" : "Reject"}
        </button>
      </div>

      {status ? <p className="text-sm text-tf-success">{status}</p> : null}
      {error ? <p className="text-sm text-tf-danger">{error}</p> : null}
    </div>
  );
}