/** Compare omnibus custody vs per-study PDA vaults (what we built). */
export function VaultIsolationDiagram() {
  return (
    <figure className="tf-card overflow-hidden p-0">
      <svg
        viewBox="0 0 720 200"
        className="h-auto w-full"
        role="img"
        aria-labelledby="vault-title vault-desc"
      >
        <title id="vault-title">Per-study vault isolation</title>
        <desc id="vault-desc">
          Trust Fund does not pool study budgets in a single platform wallet. Each study has a
          program-controlled vault; only approved payouts and configured refunds can move funds out.
        </desc>
        <rect width="720" height="200" fill="#0f1118" />

        <text x="180" y="32" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="600">
          What we avoid
        </text>
        <rect x="48" y="48" width="264" height="88" rx="12" fill="#121528" stroke="#f87171" strokeOpacity="0.5" />
        <rect x="72" y="72" width="72" height="40" rx="8" fill="#1f2433" />
        <rect x="152" y="72" width="72" height="40" rx="8" fill="#1f2433" />
        <rect x="232" y="72" width="56" height="40" rx="8" fill="#1f2433" />
        <text x="180" y="152" textAnchor="middle" fill="#8b93a8" fontSize="10">
          One shared “treasury” holding every brand’s budget
        </text>

        <text x="540" y="32" textAnchor="middle" fill="#2dd4a8" fontSize="12" fontWeight="600">
          Trust Fund
        </text>
        <rect x="408" y="48" width="264" height="88" rx="12" fill="#121528" stroke="#2dd4a8" strokeOpacity="0.6" />
        <rect x="432" y="68" width="64" height="48" rx="8" fill="#1f2433" stroke="#7c5cff" />
        <rect x="508" y="68" width="64" height="48" rx="8" fill="#1f2433" stroke="#7c5cff" />
        <rect x="584" y="68" width="64" height="48" rx="8" fill="#1f2433" stroke="#7c5cff" />
        <text x="464" y="98" textAnchor="middle" fill="#8b93a8" fontSize="9">
          Study A
        </text>
        <text x="540" y="98" textAnchor="middle" fill="#8b93a8" fontSize="9">
          Study B
        </text>
        <text x="616" y="98" textAnchor="middle" fill="#8b93a8" fontSize="9">
          Study C
        </text>
        <text x="540" y="152" textAnchor="middle" fill="#8b93a8" fontSize="10">
          Separate vault token account per study (PDA authority)
        </text>

        <path d="M336 92 H372" stroke="#8b93a8" strokeWidth="1.5" markerEnd="url(#vi-arrow)" />
        <text x="354" y="84" textAnchor="middle" fill="#8b93a8" fontSize="9">
          vs
        </text>
        <defs>
          <marker id="vi-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
            <path d="M0,0 L6,3 L0,6 Z" fill="#8b93a8" />
          </marker>
        </defs>
      </svg>
      <figcaption className="border-t border-tf-border px-4 py-3 text-sm text-tf-muted">
        Study money is identifiable on-chain: you can point a block explorer at the vault for your
        study and see the USDC sitting there until you approve payouts.
      </figcaption>
    </figure>
  );
}