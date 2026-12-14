"use client";

import { useCallback, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import bs58 from "bs58";

export function WalletSignIn({ onSignedIn }: { onSignedIn?: () => void }) {
  const { publicKey, signMessage, connected } = useWallet();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = useCallback(async () => {
    if (!publicKey || !signMessage) {
      setError("Connect a wallet that supports message signing.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const wallet = publicKey.toBase58();
      const nonceRes = await fetch(`/api/auth/nonce?wallet=${wallet}`);
      if (!nonceRes.ok) throw new Error("Could not start sign-in.");
      const { message } = (await nonceRes.json()) as { message: string };
      const encoded = new TextEncoder().encode(message);
      const sig = await signMessage(encoded);
      const verifyRes = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          wallet,
          message,
          signature: bs58.encode(sig),
        }),
      });
      if (!verifyRes.ok) {
        const body = (await verifyRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? "Sign-in failed.");
      }
      onSignedIn?.();
      window.location.href = "/dashboard";
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setPending(false);
    }
  }, [onSignedIn, publicKey, signMessage]);

  return (
    <div className="flex flex-col gap-3">
      <WalletMultiButton className="!bg-tf-accent !h-11 !rounded-lg !font-medium" />
      {connected && (
        <button
          type="button"
          onClick={signIn}
          disabled={pending}
          className="tf-btn-primary disabled:opacity-50"
        >
          {pending ? "Signing…" : "Sign in with wallet"}
        </button>
      )}
      {error && <p className="text-sm text-tf-danger">{error}</p>}
    </div>
  );
}