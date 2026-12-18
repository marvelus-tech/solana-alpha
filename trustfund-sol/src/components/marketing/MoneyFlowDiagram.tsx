/** USDC path: brand wallet → per-study vault → tester + platform fee on approve. */
export function MoneyFlowDiagram() {
  return (
    <figure className="tf-card overflow-hidden p-0">
      <svg
        viewBox="0 0 720 220"
        className="h-auto w-full"
        role="img"
        aria-labelledby="money-flow-title money-flow-desc"
      >
        <title id="money-flow-title">Study USDC money flow</title>
        <desc id="money-flow-desc">
          Brand deposits USDC into a study-specific vault. On approval, USDC moves to
          the tester wallet and a small platform fee; unused funds can return to the brand.
        </desc>
        <defs>
          <linearGradient id="mf-accent" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7c5cff" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#2dd4a8" stopOpacity="0.25" />
          </linearGradient>
          <marker
            id="mf-arrow"
            markerWidth="8"
            markerHeight="8"
            refX="6"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L6,3 L0,6 Z" fill="#8b93a8" />
          </marker>
        </defs>
        <rect width="720" height="220" fill="#0f1118" />
        <rect x="24" y="72" width="140" height="76" rx="12" fill="#121528" stroke="#1f2433" />
        <text x="94" y="104" textAnchor="middle" fill="#e8eaf2" fontSize="13" fontWeight="600">
          Brand wallet
        </text>
        <text x="94" y="126" textAnchor="middle" fill="#8b93a8" fontSize="11">
          funds study
        </text>

        <rect x="220" y="56" width="160" height="108" rx="12" fill="#121528" stroke="#7c5cff" strokeWidth="1.5" />
        <text x="300" y="96" textAnchor="middle" fill="#e8eaf2" fontSize="13" fontWeight="600">
          Study vault
        </text>
        <text x="300" y="118" textAnchor="middle" fill="#8b93a8" fontSize="11">
          PDA-owned USDC
        </text>
        <text x="300" y="138" textAnchor="middle" fill="#8b93a8" fontSize="10">
          one vault per study
        </text>

        <rect x="436" y="40" width="124" height="64" rx="12" fill="#121528" stroke="#2dd4a8" strokeWidth="1.2" />
        <text x="498" y="72" textAnchor="middle" fill="#e8eaf2" fontSize="12" fontWeight="600">
          Tester
        </text>
        <text x="498" y="90" textAnchor="middle" fill="#8b93a8" fontSize="10">
          net payout
        </text>

        <rect x="436" y="116" width="124" height="64" rx="12" fill="#121528" stroke="#1f2433" />
        <text x="498" y="148" textAnchor="middle" fill="#e8eaf2" fontSize="12" fontWeight="600">
          Platform fee
        </text>
        <text x="498" y="166" textAnchor="middle" fill="#8b93a8" fontSize="10">
          on approve only
        </text>

        <path
          d="M164 110 H210"
          stroke="#8b93a8"
          strokeWidth="1.5"
          fill="none"
          markerEnd="url(#mf-arrow)"
        />
        <text x="187" y="98" textAnchor="middle" fill="#8b93a8" fontSize="9">
          deposit
        </text>

        <path
          d="M380 90 L420 72"
          stroke="#8b93a8"
          strokeWidth="1.5"
          fill="none"
          markerEnd="url(#mf-arrow)"
        />
        <text x="404" y="68" textAnchor="middle" fill="#2dd4a8" fontSize="9">
          approve
        </text>

        <path
          d="M380 130 L420 148"
          stroke="#8b93a8"
          strokeWidth="1.5"
          fill="none"
          markerEnd="url(#mf-arrow)"
        />

        <rect x="588" y="72" width="108" height="76" rx="12" fill="#121528" stroke="#1f2433" strokeDasharray="4 3" />
        <text x="642" y="104" textAnchor="middle" fill="#e8eaf2" fontSize="12" fontWeight="600">
          Refund
        </text>
        <text x="642" y="126" textAnchor="middle" fill="#8b93a8" fontSize="10">
          unused USDC
        </text>

        <path
          d="M300 164 C300 190 642 190 642 148"
          stroke="#8b93a8"
          strokeWidth="1"
          fill="none"
          strokeDasharray="5 4"
          markerEnd="url(#mf-arrow)"
        />
        <text x="470" y="198" textAnchor="middle" fill="#8b93a8" fontSize="9">
          when study ends (roadmap)
        </text>

        <rect x="24" y="16" width="672" height="28" rx="6" fill="url(#mf-accent)" opacity="0.5" />
        <text x="360" y="34" textAnchor="middle" fill="#e8eaf2" fontSize="11">
          No commingled hot wallet — study funds stay in that study{"'"}s vault until rules fire
        </text>
      </svg>
      <figcaption className="border-t border-tf-border px-4 py-3 text-sm text-tf-muted">
        Every funded study gets its own on-chain USDC account. We only take a fee when you approve a
        payout, not when you deposit.
      </figcaption>
    </figure>
  );
}