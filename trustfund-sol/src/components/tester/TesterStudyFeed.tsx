"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type StudyRow = {
  id: string;
  title: string;
  estimatedMinutes: number;
  payoutUsdcPerTester: string;
  totalSlots: number;
  slotsFilled: number;
  prototypeUrl: string;
};

export function TesterStudyFeed() {
  const [studies, setStudies] = useState<StudyRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/tester/studies");
        if (!res.ok) {
          throw new Error("Could not load studies");
        }
        const json = (await res.json()) as { studies: StudyRow[] };
        if (!cancelled) setStudies(json.studies);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Load failed");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return <p className="text-tf-muted">Loading active studies…</p>;
  }
  if (error) {
    return <p className="text-tf-danger">{error}</p>;
  }
  if (studies.length === 0) {
    return (
      <p className="text-tf-muted">
        No active studies right now. Check back after brands fund studies on devnet.
      </p>
    );
  }

  return (
    <ul className="space-y-3">
      {studies.map((s) => {
        const slotsLeft = s.totalSlots - s.slotsFilled;
        return (
          <li key={s.id} className="tf-card flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">{s.title}</h2>
              <p className="text-sm text-tf-muted">
                ~{s.estimatedMinutes} min · {s.payoutUsdcPerTester} USDC on approval ·{" "}
                {slotsLeft} slot{slotsLeft === 1 ? "" : "s"} left
              </p>
            </div>
            <Link href={`/tester/studies/${s.id}`} className="tf-btn-primary text-center">
              View study
            </Link>
          </li>
        );
      })}
    </ul>
  );
}