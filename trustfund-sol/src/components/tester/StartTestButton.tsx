"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Props = {
  studyId: string;
  existingSubmissionId?: string | null;
};

export function StartTestButton({ studyId, existingSubmissionId }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      let submissionId = existingSubmissionId ?? null;
      if (!submissionId) {
        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studyId }),
        });
        const json = (await res.json()) as {
          submissionId?: string;
          error?: string;
          code?: string;
        };
        if (!res.ok) {
          if (json.code === "already_pending" && existingSubmissionId) {
            submissionId = existingSubmissionId;
          } else {
            throw new Error(json.error ?? "Could not reserve slot");
          }
        } else {
          submissionId = json.submissionId ?? null;
        }
      }
      if (!submissionId) {
        throw new Error("Missing submission id");
      }
      router.push(`/tester/studies/${studyId}/session?submission=${submissionId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Start failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        className="tf-btn-primary w-full sm:w-auto"
        disabled={busy}
        onClick={() => void start()}
      >
        {busy ? "Reserving slot…" : "Start test"}
      </button>
      {error ? <p className="text-sm text-tf-danger">{error}</p> : null}
    </div>
  );
}