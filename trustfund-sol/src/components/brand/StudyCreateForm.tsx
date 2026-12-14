"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type TaskDraft = { id: string; title: string; instructions: string };

const emptyTask = (): TaskDraft => ({
  id: crypto.randomUUID().slice(0, 8),
  title: "",
  instructions: "",
});

export function StudyCreateForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [prototypeUrl, setPrototypeUrl] = useState("");
  const [totalSlots, setTotalSlots] = useState(5);
  const [payout, setPayout] = useState(10);
  const [tasks, setTasks] = useState<TaskDraft[]>([emptyTask()]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const totalUsdc = totalSlots * payout;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/studies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || undefined,
          prototypeUrl,
          totalSlots,
          payoutUsdcPerTester: payout,
          tasks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create study");
        return;
      }
      router.push(`/brand/studies/${data.study.id}`);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="tf-card mx-auto max-w-2xl space-y-6">
      <div>
        <h2 className="text-lg font-semibold">New study</h2>
        <p className="text-sm text-tf-muted">
          Testers will open your prototype URL and complete the tasks you list.
        </p>
      </div>

      <label className="block space-y-1">
        <span className="text-sm text-tf-muted">Title</span>
        <input
          className="w-full rounded-lg border border-tf-border bg-tf-bg px-3 py-2"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm text-tf-muted">Description</span>
        <textarea
          className="min-h-24 w-full rounded-lg border border-tf-border bg-tf-bg px-3 py-2"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </label>

      <label className="block space-y-1">
        <span className="text-sm text-tf-muted">Prototype URL</span>
        <input
          type="url"
          className="w-full rounded-lg border border-tf-border bg-tf-bg px-3 py-2"
          placeholder="https://"
          value={prototypeUrl}
          onChange={(e) => setPrototypeUrl(e.target.value)}
          required
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-sm text-tf-muted">Total slots</span>
          <input
            type="number"
            min={1}
            className="w-full rounded-lg border border-tf-border bg-tf-bg px-3 py-2"
            value={totalSlots}
            onChange={(e) => setTotalSlots(Number(e.target.value))}
            required
          />
        </label>
        <label className="block space-y-1">
          <span className="text-sm text-tf-muted">Payout per tester (USDC)</span>
          <input
            type="number"
            min={0.01}
            step={0.01}
            className="w-full rounded-lg border border-tf-border bg-tf-bg px-3 py-2"
            value={payout}
            onChange={(e) => setPayout(Number(e.target.value))}
            required
          />
        </label>
      </div>

      <div className="rounded-lg border border-tf-border bg-tf-bg/60 px-4 py-3 text-sm">
        <p className="font-medium">Deposit before funding</p>
        <p className="text-tf-muted">
          {totalUsdc.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 6,
          })}{" "}
          USDC ({totalSlots} × {payout}). Platform fee applies on payout to
          testers, not on this deposit.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Tasks</h3>
          <button
            type="button"
            className="text-sm text-tf-accent hover:underline"
            onClick={() => setTasks((t) => [...t, emptyTask()])}
          >
            Add task
          </button>
        </div>
        {tasks.map((task, i) => (
          <div
            key={task.id}
            className="space-y-2 rounded-lg border border-tf-border p-3"
          >
            <input
              className="w-full rounded border border-tf-border bg-tf-bg px-2 py-1.5 text-sm"
              placeholder="Task title"
              value={task.title}
              onChange={(e) => {
                const next = [...tasks];
                next[i] = { ...task, title: e.target.value };
                setTasks(next);
              }}
              required
            />
            <textarea
              className="min-h-20 w-full rounded border border-tf-border bg-tf-bg px-2 py-1.5 text-sm"
              placeholder="What should the tester do?"
              value={task.instructions}
              onChange={(e) => {
                const next = [...tasks];
                next[i] = { ...task, instructions: e.target.value };
                setTasks(next);
              }}
              required
            />
          </div>
        ))}
      </div>

      {error ? <p className="text-sm text-tf-danger">{error}</p> : null}

      <button type="submit" className="tf-btn-primary w-full" disabled={submitting}>
        {submitting ? "Saving..." : "Save draft"}
      </button>
    </form>
  );
}