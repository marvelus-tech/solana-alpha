/** Isolated per-study vaults — hero signature graphic (CSS/SVG only). */
export function VaultHeroVisual() {
  return (
    <div
      className="landing-vault-visual relative aspect-[5/4] w-full max-w-md justify-self-end"
      aria-hidden
    >
      <svg viewBox="0 0 400 320" className="h-full w-full" role="presentation">
        <defs>
          <linearGradient id="vault-grid" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--tf-accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--tf-success)" stopOpacity="0.12" />
          </linearGradient>
        </defs>
        <rect width="400" height="320" rx="16" fill="var(--tf-surface)" stroke="var(--tf-border)" />
        <path
          d="M0 80 H400 M0 160 H400 M0 240 H400 M80 0 V320 M160 0 V320 M240 0 V320 M320 0 V320"
          stroke="var(--tf-border)"
          strokeWidth="1"
          opacity="0.6"
        />
        <rect
          x="88"
          y="48"
          width="96"
          height="72"
          rx="10"
          className="landing-vault-cell"
          fill="url(#vault-grid)"
          stroke="var(--tf-accent)"
          strokeOpacity="0.7"
        />
        <rect
          x="216"
          y="48"
          width="96"
          height="72"
          rx="10"
          className="landing-vault-cell landing-vault-cell-delay"
          fill="var(--tf-bg)"
          stroke="var(--tf-success)"
          strokeOpacity="0.55"
        />
        <rect
          x="88"
          y="176"
          width="96"
          height="72"
          rx="10"
          fill="var(--tf-bg)"
          stroke="var(--tf-border)"
        />
        <rect
          x="216"
          y="176"
          width="96"
          height="72"
          rx="10"
          className="landing-vault-cell"
          fill="var(--tf-bg)"
          stroke="var(--tf-accent)"
          strokeOpacity="0.45"
        />
        <text
          x="136"
          y="92"
          textAnchor="middle"
          fill="var(--tf-muted)"
          fontSize="11"
          fontFamily="var(--font-geist-mono), ui-monospace, monospace"
        >
          Study A
        </text>
        <text
          x="136"
          y="108"
          textAnchor="middle"
          fill="var(--tf-success)"
          fontSize="14"
          fontWeight="600"
          fontFamily="var(--font-geist-mono), ui-monospace, monospace"
        >
          USDC
        </text>
        <text
          x="264"
          y="92"
          textAnchor="middle"
          fill="var(--tf-muted)"
          fontSize="11"
          fontFamily="var(--font-geist-mono), ui-monospace, monospace"
        >
          Study B
        </text>
        <text
          x="264"
          y="108"
          textAnchor="middle"
          fill="var(--tf-success)"
          fontSize="14"
          fontWeight="600"
          fontFamily="var(--font-geist-mono), ui-monospace, monospace"
        >
          USDC
        </text>
        <text
          x="200"
          y="292"
          textAnchor="middle"
          fill="var(--tf-muted)"
          fontSize="11"
          fontFamily="var(--font-geist-sans), system-ui, sans-serif"
        >
          One vault per study · PDA authority
        </text>
      </svg>
    </div>
  );
}