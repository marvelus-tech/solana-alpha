"use client";

import { useState } from "react";

type Props = {
  submissionId: string;
  label: string;
};

export function SubmissionPlayback({ submissionId, label }: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function loadPlayback() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/brand/submissions/${submissionId}/playback`);
      const json = (await res.json()) as { playbackUrl?: string; error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "Playback failed");
      }
      setUrl(json.playbackUrl ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Playback failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PlaybackShell>
      <p className="text-sm font-medium">{label}</p>
      <button
        type="button"
        className="mt-2 rounded-lg border border-tf-border px-3 py-1.5 text-xs hover:border-tf-accent"
        disabled={loading}
        onClick={() => void loadPlayback()}
      >
        {loading ? "Loading…" : "Load signed playback URL"}
      </button>
      {error ? <p className="mt-2 text-xs text-tf-danger">{error}</p> : null}
      {url ? (
        <video className="mt-3 w-full rounded-lg border border-tf-border" controls src={url} />
      ) : null}
    </PlaybackShell>
  );
}

function PlaybackShell({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-tf-border bg-black/20 p-3">{children}</div>;
}