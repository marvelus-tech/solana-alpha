"use client";

import { useEffect, useState } from "react";

import { isSupportedTesterBrowser } from "@/lib/browser";

type Props = {
  children: React.ReactNode;
};

export function BrowserGate({ children }: Props) {
  const [check, setCheck] = useState<{ ok: boolean; reason?: string } | null>(null);

  useEffect(() => {
    setCheck(isSupportedTesterBrowser(navigator.userAgent));
  }, []);

  if (check === null) {
    return <p className="text-tf-muted">Checking browser…</p>;
  }

  if (!check.ok) {
    return (
      <div className="tf-card space-y-3 border-tf-danger/40">
        <h2 className="text-lg font-semibold text-tf-danger">Browser not supported</h2>
        <p className="text-sm">{check.reason}</p>
        <p className="text-sm text-tf-muted">
          Trust Fund MVP records screen and microphone with Chrome desktop APIs. Safari
          support is on the roadmap after we validate a stable capture path.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}