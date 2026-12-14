"use client";

import { useState } from "react";

const roles = [
  { id: "TESTER", label: "Tester", desc: "Complete studies and earn USDC." },
  { id: "BRAND", label: "Brand", desc: "Fund studies and review recordings." },
  { id: "BOTH", label: "Both", desc: "Run studies and participate as a tester." },
] as const;

export function RolePicker({ currentRole }: { currentRole: string }) {
  const [role, setRole] = useState(currentRole);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function save(next: string) {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/users/role", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: next }),
    });
    setSaving(false);
    if (res.ok) {
      setRole(next);
      setMsg("Role saved. Sign in again if middleware redirects oddly.");
    } else {
      setMsg("Could not save role.");
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-tf-muted">Account role (Phase 1 setup)</p>
      <div className="grid gap-2">
        {roles.map((r) => (
          <button
            key={r.id}
            type="button"
            disabled={saving}
            onClick={() => save(r.id)}
            className={`tf-card w-full text-left ${role === r.id ? "ring-1 ring-tf-accent" : ""}`}
          >
            <div className="font-medium text-tf-text">{r.label}</div>
            <div className="text-sm text-tf-muted">{r.desc}</div>
          </button>
        ))}
      </div>
      {msg && <p className="text-sm text-tf-muted">{msg}</p>}
    </div>
  );
}